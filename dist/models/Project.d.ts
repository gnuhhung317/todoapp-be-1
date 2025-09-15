export interface Project {
    id: number;
    name: string;
    emoji: string;
    color: string;
    createdAt: Date;
    updatedAt: Date;
}
export interface ProjectWithStats extends Project {
    taskCount: number;
    completedTaskCount: number;
}
export interface ProjectCreateData {
    name: string;
    emoji: string;
    color: string;
}
export interface ProjectUpdateData extends Partial<ProjectCreateData> {
}
//# sourceMappingURL=Project.d.ts.map