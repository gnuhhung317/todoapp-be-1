export interface AIParseRequest {
    input: string;
    context?: {
        currentDateTime?: Date;
        availableProjects?: Array<{
            id: number;
            name: string;
        }>;
        availableTags?: Array<{
            id: number;
            name: string;
        }>;
    };
}
export interface AIParseResponse {
    title: string;
    description?: string | null;
    dueDate?: Date | null;
    priority: 1 | 2 | 3 | 4;
    projectId?: number | null;
    tagIds: number[];
    reminder?: {
        type: 'relative' | 'absolute';
        value: string;
        label: string;
    } | null;
    confidence: number;
}
export interface AIParseContext {
    currentDateTime: Date;
    projects: Array<{
        id: number;
        name: string;
    }>;
    tags: Array<{
        id: number;
        name: string;
    }>;
}
//# sourceMappingURL=AI.d.ts.map