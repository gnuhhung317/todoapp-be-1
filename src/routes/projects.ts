import { Router, Request, Response, NextFunction } from 'express';
import Joi from 'joi';
import { createValidationError, createNotFoundError } from '../middleware/errorHandler';

const router = Router();

// Mock project service - we'll implement this later
const projects = [
  { id: 1, name: 'Work', emoji: '💼', color: '#3B82F6', createdAt: new Date(), updatedAt: new Date() },
  { id: 2, name: 'Personal', emoji: '🏠', color: '#10B981', createdAt: new Date(), updatedAt: new Date() }
];

/**
 * GET /api/v1/projects
 * Get all projects
 */
router.get('/', async (req: Request, res: Response, next: NextFunction) => {
  try {
    res.json({ data: projects });
  } catch (error) {
    next(error);
  }
});

/**
 * GET /api/v1/projects/:id
 * Get a specific project by ID
 */
router.get('/:id', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const id = parseInt(req.params.id!, 10);
    
    if (isNaN(id)) {
      return next(createValidationError('Invalid project ID'));
    }

    const project = projects.find(p => p.id === id);
    
    if (!project) {
      return next(createNotFoundError('Project'));
    }

    res.json({ data: project });
  } catch (error) {
    next(error);
  }
});

export default router;