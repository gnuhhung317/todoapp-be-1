"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.TagService = void 0;
const connection_1 = __importDefault(require("../database/connection"));
class TagService {
    db = connection_1.default;
    /**
     * Get all tags
     */
    async getAllTags() {
        const rows = await this.db.all(`
      SELECT id, name, color, created_at, updated_at
      FROM tags
      ORDER BY name ASC
    `);
        return rows.map((row) => this.mapRowToTag(row));
    }
    /**
     * Get tag by ID
     */
    async getTagById(id) {
        const row = await this.db.get(`
      SELECT id, name, color, created_at, updated_at
      FROM tags
      WHERE id = ?
    `, [id]);
        return row ? this.mapRowToTag(row) : null;
    }
    /**
     * Create a new tag
     */
    async createTag(data) {
        // Check if tag name already exists
        const existing = await this.db.get(`
      SELECT id FROM tags WHERE LOWER(name) = LOWER(?)
    `, [data.name]);
        if (existing) {
            throw new Error('Tag name already exists');
        }
        const result = await this.db.run(`
      INSERT INTO tags (name, color)
      VALUES (?, ?)
    `, [data.name.trim(), data.color]);
        const tagId = result.lastID;
        if (!tagId) {
            throw new Error('Failed to create tag');
        }
        const tag = await this.getTagById(tagId);
        if (!tag) {
            throw new Error('Failed to retrieve created tag');
        }
        return tag;
    }
    /**
     * Update a tag
     */
    async updateTag(id, data) {
        // Check if tag exists
        const existing = await this.getTagById(id);
        if (!existing) {
            return null;
        }
        // Check if new name conflicts with another tag
        if (data.name) {
            const nameConflict = await this.db.get(`
        SELECT id FROM tags WHERE LOWER(name) = LOWER(?) AND id != ?
      `, [data.name, id]);
            if (nameConflict) {
                throw new Error('Tag name already exists');
            }
        }
        // Build update query dynamically
        const updates = [];
        const values = [];
        if (data.name !== undefined) {
            updates.push('name = ?');
            values.push(data.name.trim());
        }
        if (data.color !== undefined) {
            updates.push('color = ?');
            values.push(data.color);
        }
        if (updates.length === 0) {
            return existing; // No changes
        }
        values.push(id);
        await this.db.run(`
      UPDATE tags 
      SET ${updates.join(', ')}, updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `, values);
        return await this.getTagById(id);
    }
    /**
     * Delete a tag
     */
    async deleteTag(id) {
        // Check if tag exists
        const existing = await this.getTagById(id);
        if (!existing) {
            return false;
        }
        // Delete tag (task_tags will be deleted by CASCADE)
        const result = await this.db.run(`
      DELETE FROM tags WHERE id = ?
    `, [id]);
        return result.changes > 0;
    }
    /**
     * Get tags usage statistics
     */
    async getTagsWithStats() {
        const rows = await this.db.all(`
      SELECT 
        t.id, t.name, t.color, t.created_at, t.updated_at,
        COUNT(tt.task_id) as usage_count
      FROM tags t
      LEFT JOIN task_tags tt ON t.id = tt.tag_id
      GROUP BY t.id, t.name, t.color, t.created_at, t.updated_at
      ORDER BY usage_count DESC, t.name ASC
    `);
        return rows.map((row) => ({
            ...this.mapRowToTag(row),
            usageCount: row.usage_count || 0
        }));
    }
    /**
     * Initialize default tags if none exist
     */
    async initializeDefaultTags() {
        const existingTags = await this.getAllTags();
        if (existingTags.length === 0) {
            const defaultTags = [
                { name: 'work', color: '#ef4444' },
                { name: 'personal', color: '#3b82f6' },
                { name: 'design', color: '#a855f7' },
                { name: 'development', color: '#22c55e' },
                { name: 'marketing', color: '#f97316' },
                { name: 'urgent', color: '#EF4444' },
                { name: 'important', color: '#F59E0B' },
                { name: 'meeting', color: '#8B5CF6' },
                { name: 'research', color: '#06B6D4' }
            ];
            for (const tagData of defaultTags) {
                try {
                    await this.createTag(tagData);
                }
                catch (error) {
                    console.warn(`Failed to create default tag "${tagData.name}":`, error);
                }
            }
        }
    }
    /**
     * Map database row to Tag object
     */
    mapRowToTag(row) {
        return {
            id: row.id,
            name: row.name,
            color: row.color,
            createdAt: new Date(row.created_at),
            updatedAt: new Date(row.updated_at)
        };
    }
}
exports.TagService = TagService;
//# sourceMappingURL=TagService.js.map