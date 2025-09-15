import { Tag, TagCreateData, TagUpdateData } from '../models';
export declare class TagService {
    private db;
    /**
     * Get all tags
     */
    getAllTags(): Promise<Tag[]>;
    /**
     * Get tag by ID
     */
    getTagById(id: number): Promise<Tag | null>;
    /**
     * Create a new tag
     */
    createTag(data: TagCreateData): Promise<Tag>;
    /**
     * Update a tag
     */
    updateTag(id: number, data: TagUpdateData): Promise<Tag | null>;
    /**
     * Delete a tag
     */
    deleteTag(id: number): Promise<boolean>;
    /**
     * Get tags usage statistics
     */
    getTagsWithStats(): Promise<Array<Tag & {
        usageCount: number;
    }>>;
    /**
     * Initialize default tags if none exist
     */
    initializeDefaultTags(): Promise<void>;
    /**
     * Map database row to Tag object
     */
    private mapRowToTag;
}
//# sourceMappingURL=TagService.d.ts.map