"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const joi_1 = __importDefault(require("joi"));
const AIService_1 = require("../services/AIService");
const errorHandler_1 = require("../middleware/errorHandler");
const router = (0, express_1.Router)();
// Initialize AI service only if API key is available
let aiService = null;
//fixme
try {
    if (true) {
        aiService = new AIService_1.AIService('AIzaSyAd7E2g9BS4dYM6H9cDn7plxe7CzOzQXNU');
    }
}
catch (error) {
    console.warn('AI service not available:', error instanceof Error ? error.message : 'Unknown error');
}
// Simplified validation schema - only need input text
const parseTaskSchema = joi_1.default.object({
    input: joi_1.default.string().min(1).max(1000).required()
});
// Validation middleware
function validateBody(schema) {
    return (req, res, next) => {
        const { error, value } = schema.validate(req.body);
        console.log('Validation input:', req.body);
        if (error) {
            console.log('Validation error details:', error.details);
            return next((0, errorHandler_1.createValidationError)('Invalid request body', error.details));
        }
        req.body = value;
        next();
    };
}
/**
 * POST /api/v1/ai/parse-task
 * Parse natural language input into structured task data
 * Backend automatically fetches projects and tags from database
 */
router.post('/parse-task', validateBody(parseTaskSchema), async (req, res, next) => {
    try {
        if (!aiService) {
            res.status(503).json({
                error: 'AI service not available',
                code: 'AI_SERVICE_UNAVAILABLE',
                message: 'Gemini API key not configured'
            });
            return;
        }
        const { input } = req.body;
        // AIService will fetch tags and projects from database automatically
        // Just need to provide current datetime context
        const context = {
            currentDateTime: new Date(),
            projects: [], // AIService will fetch from DB
            tags: [] // AIService will fetch from DB
        };
        console.log('Sending to AI service:', {
            input: input.substring(0, 50) + '...',
            timestamp: new Date().toISOString()
        });
        const result = await aiService.parseTaskFromText(input, context);
        res.json({
            data: result,
            meta: {
                originalInput: input,
                timestamp: new Date().toISOString(),
                note: 'Tags and projects fetched automatically from database'
            }
        });
    }
    catch (error) {
        console.error('Error in AI parse-task:', error);
        next(error);
    }
});
/**
 * POST /api/v1/ai/suggest-improvements
 * Get AI suggestions for improving task description or organization
 */
router.post('/suggest-improvements', validateBody(joi_1.default.object({
    taskTitle: joi_1.default.string().min(1).max(500).required(),
    taskDescription: joi_1.default.string().max(2000).allow('', null),
    currentPriority: joi_1.default.number().integer().min(1).max(4),
    projectContext: joi_1.default.string().max(200).allow('', null)
})), async (req, res, next) => {
    try {
        if (!aiService) {
            res.status(503).json({
                error: 'AI service not available',
                code: 'AI_SERVICE_UNAVAILABLE',
                message: 'Gemini API key not configured'
            });
            return;
        }
        const { taskTitle, taskDescription, currentPriority, projectContext } = req.body;
        const suggestions = await aiService.suggestTaskImprovements({
            title: taskTitle,
            description: taskDescription,
            priority: currentPriority,
            projectContext
        });
        res.json({
            data: suggestions,
            meta: {
                timestamp: new Date().toISOString()
            }
        });
    }
    catch (error) {
        next(error);
    }
});
/**
 * GET /api/v1/ai/health
 * Check AI service health and configuration
 */
router.get('/health', async (req, res, next) => {
    try {
        const isConfigured = aiService?.isConfigured() || false;
        res.json({
            data: {
                configured: isConfigured,
                service: 'Google Gemini',
                features: [
                    'task_parsing',
                    'natural_language_processing',
                    'task_suggestions'
                ]
            }
        });
    }
    catch (error) {
        next(error);
    }
});
exports.default = router;
//# sourceMappingURL=ai.js.map