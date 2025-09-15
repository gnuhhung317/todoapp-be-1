import { AIParseRequest, AIParseResponse, AIParseContext } from '../models/AI';
export declare class AIService {
    private genAI;
    private model;
    constructor(apiKey: string);
    parseTaskDescription(request: AIParseRequest): Promise<AIParseResponse>;
    private buildContext;
    private buildPrompt;
    private parseAIResponse;
    private fallbackParsing;
    private sanitizeTitle;
    private sanitizeDescription;
    private parseDueDate;
    private sanitizePriority;
    private validateProjectId;
    private validateTagIds;
    private sanitizeConfidence;
    private validateReminder;
    parseTaskFromText(input: string, context: AIParseContext): Promise<AIParseResponse>;
    suggestTaskImprovements(task: {
        title: string;
        description?: string | null;
        priority?: number;
        projectContext?: string | null;
    }): Promise<{
        titleSuggestions: string[];
        descriptionSuggestions: string[];
        prioritySuggestion: number;
        tags: string[];
    }>;
    isConfigured(): boolean;
    healthCheck(): Promise<boolean>;
}
//# sourceMappingURL=AIService.d.ts.map