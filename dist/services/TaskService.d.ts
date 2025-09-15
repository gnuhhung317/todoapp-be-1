import { TaskWithRelations, TaskCreateData, TaskUpdateData, TaskFilters, TaskSortOptions, PaginationMeta } from '../models';
export declare class TaskService {
    private db;
    getAllTasks(filters?: TaskFilters, sort?: TaskSortOptions, limit?: number, offset?: number): Promise<{
        tasks: TaskWithRelations[];
        meta: PaginationMeta;
    }>;
    getTaskById(id: number): Promise<TaskWithRelations | null>;
    createTask(data: TaskCreateData): Promise<TaskWithRelations>;
    updateTask(id: number, data: TaskUpdateData): Promise<TaskWithRelations>;
    deleteTask(id: number): Promise<boolean>;
    markCompleted(id: number): Promise<TaskWithRelations | null>;
    markIncomplete(id: number): Promise<TaskWithRelations | null>;
    getSubtasks(parentId: number): Promise<TaskWithRelations[]>;
    getTaskHierarchy(): Promise<TaskWithRelations[]>;
    toggleTaskCompletion(id: number, completed: boolean): Promise<TaskWithRelations>;
    private mapRowToTask;
    private getSortColumn;
    private getTaskTags;
    private getSubtasksInternal;
    private getTaskReminders;
    private associateTaskTags;
    private updateTaskTags;
}
//# sourceMappingURL=TaskService.d.ts.map