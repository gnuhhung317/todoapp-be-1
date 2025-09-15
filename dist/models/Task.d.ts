import { Reminder, Tag } from ".";
import { Project } from "./Project";
export interface Task {
    id: number;
    title: string;
    description?: string | null;
    dueDate?: Date | null;
    priority: 1 | 2 | 3 | 4;
    completed: boolean;
    projectId?: number | null;
    parentTaskId?: number | null;
    createdAt: Date;
    updatedAt: Date;
}
export interface TaskWithRelations extends Task {
    project?: Project | null;
    tags?: Tag[];
    subtasks?: Task[];
    reminders?: Reminder[];
}
export interface TaskCreateData {
    title: string;
    description?: string;
    dueDate?: Date;
    priority?: 1 | 2 | 3 | 4;
    projectId?: number;
    parentTaskId?: number;
    tagIds?: number[];
}
export interface TaskUpdateData extends Partial<TaskCreateData> {
    completed?: boolean;
}
export interface TaskFilters {
    projectId?: number;
    completed?: boolean;
    parentId?: number | null;
    search?: string;
    tagIds?: number[];
}
export interface TaskSortOptions {
    sortBy?: 'createdAt' | 'dueDate' | 'priority' | 'title';
    sortOrder?: 'asc' | 'desc';
}
//# sourceMappingURL=Task.d.ts.map