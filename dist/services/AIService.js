"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.AIService = void 0;
const generative_ai_1 = require("@google/generative-ai");
const connection_1 = __importDefault(require("../database/connection"));
class AIService {
    genAI;
    model;
    constructor(apiKey) {
        if (!apiKey) {
            throw new Error('Google Gemini API key is required');
        }
        this.genAI = new generative_ai_1.GoogleGenerativeAI(apiKey);
        this.model = this.genAI.getGenerativeModel({ model: 'gemini-2.0-flash' });
    }
    async parseTaskDescription(request) {
        try {
            const context = this.buildContext(request.context);
            const prompt = await this.buildPrompt(request.input, context);
            console.log(prompt);
            const result = await this.model.generateContent(prompt);
            const response = await result.response;
            const text = response.text();
            return this.parseAIResponse(text, context);
        }
        catch (error) {
            console.error('AI parsing failed:', error);
            // Fallback: extract basic information
            return this.fallbackParsing(request.input);
        }
    }
    buildContext(requestContext) {
        return {
            currentDateTime: requestContext?.currentDateTime || new Date(),
            projects: requestContext?.availableProjects || [],
            tags: requestContext?.availableTags || []
        };
    }
    async buildPrompt(input, context) {
        // Fetch tags from database
        const db = connection_1.default;
        await db.connect(); // Ensure connection
        let tags = [];
        let projects = [];
        try {
            tags = await db.all('SELECT id, name FROM tags ORDER BY name');
            projects = await db.all('SELECT id, name FROM projects ORDER BY name');
        }
        catch (error) {
            console.warn('Failed to fetch from database:', error);
            // Use fallback data if database query fails
            tags = [
                { id: 1, name: 'work', color: '#ef4444' },
                { id: 2, name: 'personal', color: '#3b82f6' },
                { id: 3, name: 'design', color: '#a855f7' },
                { id: 4, name: 'development', color: '#22c55e' },
                { id: 5, name: 'marketing', color: '#f97316' }
            ];
            projects = [
                { id: 1, name: 'Inbox', emoji: '📥', color: '#78716c', createdAt: new Date(), updatedAt: new Date() }
            ];
        }
        const tagsList = tags.map(t => `${t.id}: ${t.name}`).join(', ');
        const projectsList = projects.map(p => `${p.id}: ${p.name}`).join(', ');
        return `
You are a task parsing assistant. Extract structured information from the user's natural language task description.

Current date and time: ${context.currentDateTime.toISOString()}

Available projects: ${projectsList || 'None'}
Available tags: ${tagsList || 'None'}

Task description: "${input}". The time if exist in this description in GMT+7. Nếu thời gian có vẻ đã qua thời gian hiện tại (deadline 8h nhưng giờ là 10h sáng thì deadline sẽ là 1h sáng)

Extract the following information and respond ONLY with a valid JSON object:
{
  "title": "extracted task title (required, string, max 200 chars)",
  "description": "additional details (optional, string or null, max 2000 chars)",
  "dueDate": "ISO 8601 date-time or null (parse relative dates like 'tomorrow', 'next Friday')",
  "priority": "1-4 integer (1=Low, 2=Medium, 3=High, 4=Urgent, infer from context)",
  "projectId": "matching project ID or null (match project names in input)",
  "tagIds": "array of matching tag IDs (extract hashtags and match with available tags)",
  "reminder": "object with reminder info or null",
  "confidence": "0.0-1.0 confidence score for the extraction"
}

Reminder format (if reminder phrases detected):
{
  "type": "relative" | "absolute",
  "value": "for relative: '5-minutes', '1-hours', '2-days' etc. For absolute: ISO 8601 datetime",
  "label": "human readable description like '5 minutes before', '1 hour before'"
}

Rules:
- Title should be concise but descriptive
- Parse relative dates based on current datetime
- Infer priority from words like "urgent", "asap", "important", "low priority"
- Match project names case-insensitively
- Extract hashtags and match with available tags
- For reminders, detect phrases like "remind me", "alert me", "notification", "before", "at"
  - "remind me 1 hour before" -> {"type": "relative", "value": "1-hours", "label": "1 hour before"}
  - "remind me at 2pm" -> {"type": "absolute", "value": "2024-12-15T14:00:00Z", "label": "at 2pm"}
  - "alert 30 minutes before" -> {"type": "relative", "value": "30-minutes", "label": "30 minutes before"}
- If no exact match for projects/tags, use null/empty array
- Confidence should reflect how certain you are about the extraction

Respond only with the JSON object, no additional text.
`;
    }
    async parseAIResponse(text, context) {
        try {
            // Clean the response to extract JSON
            const cleanText = text.trim();
            let jsonText = cleanText;
            console.log(cleanText);
            // Try to extract JSON from the response
            const jsonMatch = cleanText.match(/\{[\s\S]*\}/);
            if (jsonMatch) {
                jsonText = jsonMatch[0];
            }
            const parsed = JSON.parse(jsonText);
            // Fetch current data from database for validation
            const db = connection_1.default;
            let projects = [];
            let tags = [];
            try {
                projects = await db.all('SELECT id, name FROM projects');
                tags = await db.all('SELECT id, name FROM tags');
            }
            catch (error) {
                console.warn('Failed to fetch validation data from database:', error);
            }
            // Validate and sanitize the response
            return {
                title: this.sanitizeTitle(parsed.title),
                description: this.sanitizeDescription(parsed.description),
                dueDate: this.parseDueDate(parsed.dueDate),
                priority: this.sanitizePriority(parsed.priority),
                projectId: this.validateProjectId(parsed.projectId, projects),
                tagIds: this.validateTagIds(parsed.tagIds, tags),
                reminder: this.validateReminder(parsed.reminder),
                confidence: this.sanitizeConfidence(parsed.confidence)
            };
        }
        catch (error) {
            console.error('Failed to parse AI response:', error);
            throw new Error('AI response parsing failed');
        }
    }
    fallbackParsing(input) {
        // Basic fallback parsing when AI fails
        const title = input.length > 200 ? input.substring(0, 200).trim() : input.trim();
        // Extract hashtags
        const hashtagRegex = /#(\w+)/g;
        const hashtags = Array.from(input.matchAll(hashtagRegex), m => m[1]);
        // Detect urgency keywords
        const urgentKeywords = ['urgent', 'asap', 'emergency', 'critical'];
        const highKeywords = ['important', 'high', 'priority'];
        const lowKeywords = ['low', 'maybe', 'sometime'];
        let priority = 2; // Default medium
        const lowerInput = input.toLowerCase();
        if (urgentKeywords.some(keyword => lowerInput.includes(keyword))) {
            priority = 4;
        }
        else if (highKeywords.some(keyword => lowerInput.includes(keyword))) {
            priority = 3;
        }
        else if (lowKeywords.some(keyword => lowerInput.includes(keyword))) {
            priority = 1;
        }
        return {
            title,
            description: null,
            dueDate: null,
            priority,
            projectId: null,
            tagIds: [], // Would need context to match hashtags to tag IDs
            reminder: null,
            confidence: 0.3 // Low confidence for fallback
        };
    }
    sanitizeTitle(title) {
        if (typeof title !== 'string' || !title.trim()) {
            throw new Error('Title is required and must be a non-empty string');
        }
        return title.trim().substring(0, 200);
    }
    sanitizeDescription(description) {
        if (description === null || description === undefined) {
            return null;
        }
        if (typeof description !== 'string') {
            return null;
        }
        const trimmed = description.trim();
        return trimmed.length > 0 ? trimmed.substring(0, 2000) : null;
    }
    parseDueDate(dueDate) {
        if (!dueDate)
            return null;
        try {
            const parsed = new Date(dueDate);
            if (isNaN(parsed.getTime())) {
                return null;
            }
            return parsed;
        }
        catch {
            return null;
        }
    }
    sanitizePriority(priority) {
        if (typeof priority === 'number' && priority >= 1 && priority <= 4) {
            return Math.floor(priority);
        }
        return 2; // Default to medium priority
    }
    validateProjectId(projectId, projects) {
        if (typeof projectId === 'number') {
            const exists = projects.some(p => p.id === projectId);
            return exists ? projectId : null;
        }
        return null;
    }
    validateTagIds(tagIds, tags) {
        if (!Array.isArray(tagIds)) {
            return [];
        }
        const validIds = tags.map(t => t.id);
        return tagIds.filter(id => typeof id === 'number' && validIds.includes(id));
    }
    sanitizeConfidence(confidence) {
        if (typeof confidence === 'number' && confidence >= 0 && confidence <= 1) {
            return Math.max(0, Math.min(1, confidence));
        }
        return 0.5; // Default confidence
    }
    validateReminder(reminder) {
        if (!reminder || typeof reminder !== 'object') {
            return null;
        }
        const { type, value, label } = reminder;
        // Validate type
        if (type !== 'relative' && type !== 'absolute') {
            return null;
        }
        // Validate value
        if (typeof value !== 'string' || !value.trim()) {
            return null;
        }
        // Validate label  
        if (typeof label !== 'string' || !label.trim()) {
            return null;
        }
        // Additional validation for relative reminders
        if (type === 'relative') {
            const validRelativePattern = /^\d+-(minutes|hours|days)$/;
            if (!validRelativePattern.test(value)) {
                return null;
            }
        }
        // Additional validation for absolute reminders
        if (type === 'absolute') {
            try {
                const date = new Date(value);
                if (isNaN(date.getTime())) {
                    return null;
                }
            }
            catch {
                return null;
            }
        }
        return { type, value: value.trim(), label: label.trim() };
    }
    // Health check for the AI service
    async parseTaskFromText(input, context) {
        const request = { input, context };
        return this.parseTaskDescription(request);
    }
    async suggestTaskImprovements(task) {
        try {
            const prompt = `
Analyze this task and provide improvement suggestions:

Title: "${task.title}"
Description: "${task.description || 'No description'}"
Current Priority: ${task.priority || 'Not set'}
Project Context: "${task.projectContext || 'No project context'}"

Please provide:
1. 3 alternative title suggestions that are clearer and more actionable
2. 3 description improvements or additions that would make the task clearer
3. A recommended priority level (1-4) with reasoning
4. 3-5 relevant tags that would help categorize this task

Return JSON format:
{
  "titleSuggestions": ["suggestion1", "suggestion2", "suggestion3"],
  "descriptionSuggestions": ["suggestion1", "suggestion2", "suggestion3"],
  "prioritySuggestion": number,
  "priorityReason": "explanation",
  "tags": ["tag1", "tag2", "tag3"]
}`;
            const result = await this.model.generateContent(prompt);
            const response = await result.response;
            const text = response.text();
            try {
                const parsed = JSON.parse(text);
                return {
                    titleSuggestions: parsed.titleSuggestions || [],
                    descriptionSuggestions: parsed.descriptionSuggestions || [],
                    prioritySuggestion: parsed.prioritySuggestion || task.priority || 1,
                    tags: parsed.tags || []
                };
            }
            catch {
                // Fallback if JSON parsing fails
                return {
                    titleSuggestions: [task.title],
                    descriptionSuggestions: [],
                    prioritySuggestion: task.priority || 1,
                    tags: []
                };
            }
        }
        catch (error) {
            console.error('AI suggestion failed:', error);
            return {
                titleSuggestions: [task.title],
                descriptionSuggestions: [],
                prioritySuggestion: task.priority || 1,
                tags: []
            };
        }
    }
    isConfigured() {
        return !!this.genAI;
    }
    async healthCheck() {
        try {
            const result = await this.model.generateContent('Say "OK" if you can respond.');
            const response = await result.response;
            const text = response.text();
            return text.toLowerCase().includes('ok');
        }
        catch {
            return false;
        }
    }
}
exports.AIService = AIService;
//# sourceMappingURL=AIService.js.map