import { Router, Request, Response, NextFunction } from 'express';
import Joi from 'joi';
import { TaskService } from '../services/TaskService';
import { createValidationError, createNotFoundError } from '../middleware/errorHandler';
import { TaskCreateData, TaskUpdateData, TaskFilter } from '../models';

const router = Router();
const taskService = new TaskService();

// Validation schemas
const createTaskSchema = Joi.object({
  title: Joi.string().min(1).max(500).required(),
  description: Joi.string().max(2000).allow('', null),
  dueDate: Joi.date().iso().allow(null),
  priority: Joi.number().integer().min(1).max(4).default(1),
  projectId: Joi.number().integer().positive().default(1), // Default to Inbox project (id=1)
  tagIds: Joi.array().items(Joi.number().integer().positive()).default([]),
  parentTaskId: Joi.number().integer().positive().allow(null),
  estimatedDuration: Joi.number().integer().positive().allow(null),
  notes: Joi.string().max(2000).allow('', null)
});

const updateTaskSchema = Joi.object({
  title: Joi.string().min(1).max(500),
  description: Joi.string().max(2000).allow('', null),
  dueDate: Joi.date().iso().allow(null),
  priority: Joi.number().integer().min(1).max(4),
  projectId: Joi.number().integer().positive().default(1), // Default to Inbox project (id=1)
  tagIds: Joi.array().items(Joi.number().integer().positive()),
  parentTaskId: Joi.number().integer().positive().allow(null),
  estimatedDuration: Joi.number().integer().positive().allow(null),
  notes: Joi.string().max(2000).allow('', null),
  completed: Joi.boolean()
});

const filterSchema = Joi.object({
  completed: Joi.boolean(),
  priority: Joi.number().integer().min(1).max(4),
  projectId: Joi.number().integer().positive(),
  tagIds: Joi.array().items(Joi.number().integer().positive()),
  dueDate: Joi.date().iso(),
  dueBefore: Joi.date().iso(),
  dueAfter: Joi.date().iso(),
  hasParent: Joi.boolean(),
  parentId: Joi.number().integer().positive(),
  search: Joi.string().max(100)
});

const sortSchema = Joi.object({
  field: Joi.string().valid('title', 'dueDate', 'priority', 'createdAt', 'updatedAt').default('createdAt'),
  direction: Joi.string().valid('asc', 'desc').default('desc')
});

const paginationSchema = Joi.object({
  page: Joi.number().integer().positive().default(1),
  limit: Joi.number().integer().min(1).max(100).default(20)
});

// Helper function to safely parse ID
function parseId(id: string | undefined): number {
  if (!id) throw new Error('ID is required');
  const parsed = parseInt(id, 10);
  if (isNaN(parsed)) throw new Error('Invalid ID format');
  return parsed;
}

// Validation middleware
function validateBody(schema: Joi.ObjectSchema) {
  return (req: Request, res: Response, next: NextFunction) => {
    const { error, value } = schema.validate(req.body);
    if (error) {
      return next(createValidationError('Invalid request body', error.details));
    }
    req.body = value;
    next();
  };
}

function validateQuery(schema: Joi.ObjectSchema) {
  return (req: Request, res: Response, next: NextFunction) => {
    const { error, value } = schema.validate(req.query);
    if (error) {
      return next(createValidationError('Invalid query parameters', error.details));
    }
    req.query = value;
    next();
  };
}

/**
 * GET /api/v1/tasks
 * Get all tasks with optional filtering, sorting, and pagination
 */
router.get('/', 
  validateQuery(filterSchema.concat(sortSchema).concat(paginationSchema)),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { page, limit, field, direction, ...filterParams } = req.query as any;
      
      const filter: TaskFilter = filterParams;
      const sort = { field, direction };
      const offset = (page - 1) * limit;

      const result = await taskService.getAllTasks(filter as any, sort as any, limit, offset);
      
      res.json({
        data: result.tasks,
        pagination: {
          page: Math.floor(result.meta.offset / result.meta.limit) + 1,
          limit: result.meta.limit,
          total: result.meta.total,
          pages: Math.ceil(result.meta.total / result.meta.limit)
        }
      });
    } catch (error) {
      next(error);
    }
  }
);

/**
 * GET /api/v1/tasks/:id
 * Get a specific task by ID
 */
router.get('/:id', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const id = parseId(req.params.id);
    const task = await taskService.getTaskById(id);
    
    if (!task) {
      return next(createNotFoundError('Task'));
    }

    res.json({ data: task });
  } catch (error) {
    if (error instanceof Error && error.message.includes('Invalid')) {
      return next(createValidationError(error.message));
    }
    next(error);
  }
});

/**
 * POST /api/v1/tasks
 * Create a new task
 */
router.post('/', 
  validateBody(createTaskSchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const taskData: TaskCreateData = req.body;
      const task = await taskService.createTask(taskData);
      
      res.status(201).json({ data: task });
    } catch (error) {
      next(error);
    }
  }
);

/**
 * PUT /api/v1/tasks/:id
 * Update a task
 */
router.put('/:id',
  validateBody(updateTaskSchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const id = parseId(req.params.id);
      const updateData: TaskUpdateData = req.body;
      const task = await taskService.updateTask(id, updateData);
      
      if (!task) {
        return next(createNotFoundError('Task'));
      }

      res.json({ data: task });
    } catch (error) {
      if (error instanceof Error && error.message.includes('Invalid')) {
        return next(createValidationError(error.message));
      }
      next(error);
    }
  }
);

/**
 * DELETE /api/v1/tasks/:id
 * Delete a task
 */
router.delete('/:id', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const id = parseId(req.params.id);
    const success = await taskService.deleteTask(id);
    
    if (!success) {
      return next(createNotFoundError('Task'));
    }

    res.status(204).send();
  } catch (error) {
    if (error instanceof Error && error.message.includes('Invalid')) {
      return next(createValidationError(error.message));
    }
    next(error);
  }
});

/**
 * PATCH /api/v1/tasks/:id/complete
 * Mark task as completed
 */
router.patch('/:id/complete', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const id = parseId(req.params.id);
    const task = await taskService.markCompleted(id);
    
    if (!task) {
      return next(createNotFoundError('Task'));
    }

    res.json({ data: task });
  } catch (error) {
    if (error instanceof Error && error.message.includes('Invalid')) {
      return next(createValidationError(error.message));
    }
    next(error);
  }
});

/**
 * PATCH /api/v1/tasks/:id/incomplete
 * Mark task as incomplete
 */
router.patch('/:id/incomplete', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const id = parseId(req.params.id);
    const task = await taskService.markIncomplete(id);
    
    if (!task) {
      return next(createNotFoundError('Task'));
    }

    res.json({ data: task });
  } catch (error) {
    if (error instanceof Error && error.message.includes('Invalid')) {
      return next(createValidationError(error.message));
    }
    next(error);
  }
});

/**
 * GET /api/v1/tasks/:id/subtasks
 * Get all subtasks of a task
 */
router.get('/:id/subtasks', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const id = parseId(req.params.id);
    const subtasks = await taskService.getSubtasks(id);
    
    res.json({ data: subtasks });
  } catch (error) {
    if (error instanceof Error && error.message.includes('Invalid')) {
      return next(createValidationError(error.message));
    }
    next(error);
  }
});

export default router;