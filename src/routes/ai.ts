import { Router, Request, Response, NextFunction } from 'express';
import Joi from 'joi';
import { AIService } from '../services/AIService';
import { createValidationError } from '../middleware/errorHandler';
import DatabaseConnection from '../database/connection';
import { Project, Tag } from '../models';

const router = Router();

// Initialize AI service only if API key is available
let aiService: AIService | null = null;
//fixme
try {
  if (true) {
    aiService = new AIService('AIzaSyAd7E2g9BS4dYM6H9cDn7plxe7CzOzQXNU');
  }
} catch (error) {
  console.warn('AI service not available:', error instanceof Error ? error.message : 'Unknown error');
}

// Simplified validation schema - only need input text
const parseTaskSchema = Joi.object({
  input: Joi.string().min(1).max(1000).required()
});

// Validation middleware
function validateBody(schema: Joi.ObjectSchema) {
  return (req: Request, res: Response, next: NextFunction) => {
    const { error, value } = schema.validate(req.body);
    console.log('Validation input:', req.body);
    if (error) {
      console.log('Validation error details:', error.details);
      return next(createValidationError('Invalid request body', error.details));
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
router.post('/parse-task', 
  validateBody(parseTaskSchema),
  async (req: Request, res: Response, next: NextFunction) => {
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
    } catch (error) {
      console.error('Error in AI parse-task:', error);
      next(error);
    }
  }
);

/**
 * POST /api/v1/ai/suggest-improvements
 * Get AI suggestions for improving task description or organization
 */
router.post('/suggest-improvements',
  validateBody(Joi.object({
    taskTitle: Joi.string().min(1).max(500).required(),
    taskDescription: Joi.string().max(2000).allow('', null),
    currentPriority: Joi.number().integer().min(1).max(4),
    projectContext: Joi.string().max(200).allow('', null)
  })),
  async (req: Request, res: Response, next: NextFunction) => {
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
    } catch (error) {
      next(error);
    }
  }
);

/**
 * GET /api/v1/ai/health
 * Check AI service health and configuration
 */
router.get('/health', async (req: Request, res: Response, next: NextFunction) => {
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
  } catch (error) {
    next(error);
  }
});

export default router;