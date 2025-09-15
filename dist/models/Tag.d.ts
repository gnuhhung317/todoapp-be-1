export interface Tag {
    id: number;
    name: string;
    color: string;
    createdAt?: Date;
    updatedAt?: Date;
}
export interface TagWithStats extends Tag {
    usageCount: number;
}
export interface TagCreateData {
    name: string;
    color: string;
}
export interface TagUpdateData extends Partial<TagCreateData> {
}
//# sourceMappingURL=Tag.d.ts.map