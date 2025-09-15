export * from './Task';
export * from './Project';
export * from './Tag';
export * from './Reminder';
export * from './UserPreferences';
export * from './AI';
export interface ApiResponse<T> {
    data: T;
    error?: string;
    meta?: Record<string, unknown>;
}
export interface PaginationMeta {
    total: number;
    limit: number;
    offset: number;
    hasMore: boolean;
}
export interface PaginationOptions {
    page: number;
    limit: number;
}
export interface SortOption {
    field: string;
    direction: 'asc' | 'desc';
}
export interface TaskFilter {
    completed?: boolean;
    priority?: number;
    projectId?: number;
    tagIds?: number[];
    dueDate?: Date;
    dueBefore?: Date;
    dueAfter?: Date;
    hasParent?: boolean;
    parentId?: number;
    search?: string;
}
export interface ApiError {
    message: string;
    code?: string;
    statusCode: number;
    details?: Record<string, unknown>;
}
//# sourceMappingURL=index.d.ts.map