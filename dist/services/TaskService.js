"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.TaskService = void 0;
const connection_1 = __importDefault(require("../database/connection"));
class TaskService {
    db = connection_1.default;
    async getAllTasks(filters = {}, sort = {}, limit = 50, offset = 0) {
        let whereClause = 'WHERE 1=1';
        const params = [];
        // Apply filters
        if (filters.projectId !== undefined) {
            whereClause += ' AND t.project_id = ?';
            params.push(filters.projectId);
        }
        if (filters.completed !== undefined) {
            whereClause += ' AND t.completed = ?';
            params.push(filters.completed);
        }
        if (filters.parentId !== undefined) {
            if (filters.parentId === null) {
                whereClause += ' AND t.parent_task_id IS NULL';
            }
            else {
                whereClause += ' AND t.parent_task_id = ?';
                params.push(filters.parentId);
            }
        }
        if (filters.search) {
            whereClause += ' AND (t.title LIKE ? OR t.description LIKE ?)';
            const searchTerm = `%${filters.search}%`;
            params.push(searchTerm, searchTerm);
        }
        // Build sort clause
        const { sortBy = 'createdAt', sortOrder = 'desc' } = sort;
        const sortColumn = this.getSortColumn(sortBy);
        const orderClause = `ORDER BY ${sortColumn} ${sortOrder.toUpperCase()}`;
        // Get total count
        const countQuery = `
      SELECT COUNT(*) as total
      FROM tasks t
      ${whereClause}
    `;
        const countResult = await this.db.get(countQuery, params);
        const total = countResult?.total || 0;
        // Get tasks with relationships
        const query = `
      SELECT 
        t.*,
        p.id as project_id,
        p.name as project_name,
        p.emoji as project_emoji,
        p.color as project_color
      FROM tasks t
      LEFT JOIN projects p ON t.project_id = p.id
      ${whereClause}
      ${orderClause}
      LIMIT ? OFFSET ?
    `;
        const rows = await this.db.all(query, [...params, limit, offset]);
        const tasks = [];
        for (const row of rows) {
            const task = this.mapRowToTask(row);
            // Get tags for this task
            const tags = await this.getTaskTags(task.id);
            // Get subtasks if this is a parent task
            const subtasks = await this.getSubtasks(task.id);
            // Get reminders for this task
            const reminders = await this.getTaskReminders(task.id);
            tasks.push({
                ...task,
                project: row.project_id ? {
                    id: row.project_id,
                    name: row.project_name,
                    emoji: row.project_emoji,
                    color: row.project_color,
                    createdAt: new Date(), // These would come from a join if needed
                    updatedAt: new Date()
                } : null,
                tags,
                subtasks,
                reminders
            });
        }
        const meta = {
            total,
            limit,
            offset,
            hasMore: offset + limit < total
        };
        return { tasks, meta };
    }
    async getTaskById(id) {
        const query = `
      SELECT 
        t.*,
        p.id as project_id,
        p.name as project_name,
        p.emoji as project_emoji,
        p.color as project_color
      FROM tasks t
      LEFT JOIN projects p ON t.project_id = p.id
      WHERE t.id = ?
    `;
        const row = await this.db.get(query, [id]);
        if (!row)
            return null;
        const task = this.mapRowToTask(row);
        const tags = await this.getTaskTags(task.id);
        const subtasks = await this.getSubtasks(task.id);
        const reminders = await this.getTaskReminders(task.id);
        return {
            ...task,
            project: row.project_id ? {
                id: row.project_id,
                name: row.project_name,
                emoji: row.project_emoji,
                color: row.project_color,
                createdAt: new Date(),
                updatedAt: new Date()
            } : null,
            tags,
            subtasks,
            reminders
        };
    }
    async createTask(data) {
        return await this.db.transaction(async () => {
            // Ensure projectId has a default value (1 = Inbox)
            const projectId = data.projectId || 1;
            // Insert task
            const result = await this.db.run(`
        INSERT INTO tasks (title, description, due_date, priority, project_id, parent_task_id)
        VALUES (?, ?, ?, ?, ?, ?)
      `, [
                data.title,
                data.description || null,
                data.dueDate?.toISOString() || null,
                data.priority || 2,
                projectId,
                data.parentTaskId || null
            ]);
            const taskId = result.lastID;
            // Associate tags if provided
            if (data.tagIds && data.tagIds.length > 0) {
                await this.associateTaskTags(taskId, data.tagIds);
            }
            // Return the created task with relationships
            const createdTask = await this.getTaskById(taskId);
            if (!createdTask) {
                throw new Error('Failed to retrieve created task');
            }
            return createdTask;
        });
    }
    async updateTask(id, data) {
        return await this.db.transaction(async () => {
            const updateFields = [];
            const params = [];
            if (data.title !== undefined) {
                updateFields.push('title = ?');
                params.push(data.title);
            }
            if (data.description !== undefined) {
                updateFields.push('description = ?');
                params.push(data.description);
            }
            if (data.dueDate !== undefined) {
                updateFields.push('due_date = ?');
                params.push(data.dueDate?.toISOString() || null);
            }
            if (data.priority !== undefined) {
                updateFields.push('priority = ?');
                params.push(data.priority);
            }
            if (data.completed !== undefined) {
                updateFields.push('completed = ?');
                params.push(data.completed);
            }
            if (data.projectId !== undefined) {
                updateFields.push('project_id = ?');
                // Ensure projectId always has a valid value (default to 1 = Inbox)
                const projectId = data.projectId || 1;
                params.push(projectId);
            }
            if (updateFields.length > 0) {
                updateFields.push('updated_at = CURRENT_TIMESTAMP');
                params.push(id);
                await this.db.run(`
          UPDATE tasks 
          SET ${updateFields.join(', ')}
          WHERE id = ?
        `, params);
            }
            // Update tags if provided
            if (data.tagIds !== undefined) {
                await this.updateTaskTags(id, data.tagIds);
            }
            // Return updated task
            const updatedTask = await this.getTaskById(id);
            if (!updatedTask) {
                throw new Error('Task not found');
            }
            return updatedTask;
        });
    }
    async deleteTask(id) {
        try {
            const result = await this.db.run('DELETE FROM tasks WHERE id = ?', [id]);
            return result.changes > 0;
        }
        catch (error) {
            console.error('Error deleting task:', error);
            throw new Error('Failed to delete task');
        }
    }
    async markCompleted(id) {
        return await this.updateTask(id, { completed: true });
    }
    async markIncomplete(id) {
        return await this.updateTask(id, { completed: false });
    }
    async getSubtasks(parentId) {
        const rows = await this.db.all(`
      SELECT t.*, p.name as project_name, p.color as project_color
      FROM tasks t
      LEFT JOIN projects p ON t.project_id = p.id
      WHERE t.parent_task_id = ?
      ORDER BY t.created_at DESC
    `, [parentId]);
        const tasks = [];
        for (const row of rows) {
            const rowData = row;
            const task = this.mapRowToTask(rowData);
            const tags = await this.getTaskTags(task.id);
            const reminders = await this.getTaskReminders(task.id);
            const subtasks = await this.getSubtasksInternal(task.id);
            const taskWithRelations = {
                ...task,
                project: rowData.project_name ? {
                    id: rowData.project_id,
                    name: rowData.project_name,
                    emoji: '📝',
                    color: rowData.project_color,
                    createdAt: new Date(),
                    updatedAt: new Date()
                } : null,
                tags,
                reminders,
                subtasks
            };
            tasks.push(taskWithRelations);
        }
        return tasks;
    }
    async getTaskHierarchy() {
        // Get all root tasks (no parent)
        const rootTasks = await this.getAllTasks({ parentId: null });
        // Build hierarchy recursively
        const buildHierarchy = async (task) => {
            const subtasks = await this.getSubtasks(task.id);
            return {
                ...task,
                subtasks: await Promise.all(subtasks.map(buildHierarchy))
            };
        };
        return Promise.all(rootTasks.tasks.map(buildHierarchy));
    }
    async toggleTaskCompletion(id, completed) {
        return await this.updateTask(id, { completed });
    }
    // Private helper methods
    mapRowToTask(row) {
        return {
            id: row.id,
            title: row.title,
            description: row.description,
            dueDate: row.due_date ? new Date(row.due_date) : null,
            priority: row.priority,
            completed: Boolean(row.completed),
            projectId: row.project_id,
            parentTaskId: row.parent_task_id,
            createdAt: new Date(row.created_at),
            updatedAt: new Date(row.updated_at)
        };
    }
    getSortColumn(sortBy) {
        switch (sortBy) {
            case 'dueDate':
                return 't.due_date';
            case 'priority':
                return 't.priority';
            case 'title':
                return 't.title';
            case 'createdAt':
            default:
                return 't.created_at';
        }
    }
    async getTaskTags(taskId) {
        return await this.db.all(`
      SELECT t.id, t.name, t.color
      FROM tags t
      JOIN task_tags tt ON t.id = tt.tag_id
      WHERE tt.task_id = ?
      ORDER BY t.name
    `, [taskId]);
    }
    async getSubtasksInternal(taskId) {
        const rows = await this.db.all(`
      SELECT * FROM tasks 
      WHERE parent_task_id = ?
      ORDER BY created_at ASC
    `, [taskId]);
        return rows.map(row => this.mapRowToTask(row));
    }
    async getTaskReminders(taskId) {
        return await this.db.all(`
      SELECT * FROM reminders 
      WHERE task_id = ?
      ORDER BY created_at ASC
    `, [taskId]);
    }
    async associateTaskTags(taskId, tagIds) {
        for (const tagId of tagIds) {
            await this.db.run(`
        INSERT OR IGNORE INTO task_tags (task_id, tag_id)
        VALUES (?, ?)
      `, [taskId, tagId]);
        }
    }
    async updateTaskTags(taskId, tagIds) {
        // Remove existing associations
        await this.db.run('DELETE FROM task_tags WHERE task_id = ?', [taskId]);
        // Add new associations
        if (tagIds.length > 0) {
            await this.associateTaskTags(taskId, tagIds);
        }
    }
}
exports.TaskService = TaskService;
//# sourceMappingURL=TaskService.js.map