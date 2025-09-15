"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const joi_1 = __importDefault(require("joi"));
const TaskService_1 = require("../services/TaskService");
const errorHandler_1 = require("../middleware/errorHandler");
const router = (0, express_1.Router)();
const taskService = new TaskService_1.TaskService();
// Validation schemas
const createTaskSchema = joi_1.default.object({
    title: joi_1.default.string().min(1).max(500).required(),
    description: joi_1.default.string().max(2000).allow('', null),
    dueDate: joi_1.default.date().iso().allow(null),
    priority: joi_1.default.number().integer().min(1).max(4).default(1),
    projectId: joi_1.default.number().integer().positive().default(1), // Default to Inbox project (id=1)
    tagIds: joi_1.default.array().items(joi_1.default.number().integer().positive()).default([]),
    parentTaskId: joi_1.default.number().integer().positive().allow(null),
    estimatedDuration: joi_1.default.number().integer().positive().allow(null),
    notes: joi_1.default.string().max(2000).allow('', null)
});
const updateTaskSchema = joi_1.default.object({
    title: joi_1.default.string().min(1).max(500),
    description: joi_1.default.string().max(2000).allow('', null),
    dueDate: joi_1.default.date().iso().allow(null),
    priority: joi_1.default.number().integer().min(1).max(4),
    projectId: joi_1.default.number().integer().positive().default(1), // Default to Inbox project (id=1)
    tagIds: joi_1.default.array().items(joi_1.default.number().integer().positive()),
    parentTaskId: joi_1.default.number().integer().positive().allow(null),
    estimatedDuration: joi_1.default.number().integer().positive().allow(null),
    notes: joi_1.default.string().max(2000).allow('', null),
    completed: joi_1.default.boolean()
});
const filterSchema = joi_1.default.object({
    completed: joi_1.default.boolean(),
    priority: joi_1.default.number().integer().min(1).max(4),
    projectId: joi_1.default.number().integer().positive(),
    tagIds: joi_1.default.array().items(joi_1.default.number().integer().positive()),
    dueDate: joi_1.default.date().iso(),
    dueBefore: joi_1.default.date().iso(),
    dueAfter: joi_1.default.date().iso(),
    hasParent: joi_1.default.boolean(),
    parentId: joi_1.default.number().integer().positive(),
    search: joi_1.default.string().max(100)
});
const sortSchema = joi_1.default.object({
    field: joi_1.default.string().valid('title', 'dueDate', 'priority', 'createdAt', 'updatedAt').default('createdAt'),
    direction: joi_1.default.string().valid('asc', 'desc').default('desc')
});
const paginationSchema = joi_1.default.object({
    page: joi_1.default.number().integer().positive().default(1),
    limit: joi_1.default.number().integer().min(1).max(100).default(20)
});
// Helper function to safely parse ID
function parseId(id) {
    if (!id)
        throw new Error('ID is required');
    const parsed = parseInt(id, 10);
    if (isNaN(parsed))
        throw new Error('Invalid ID format');
    return parsed;
}
// Validation middleware
function validateBody(schema) {
    return (req, res, next) => {
        const { error, value } = schema.validate(req.body);
        if (error) {
            return next((0, errorHandler_1.createValidationError)('Invalid request body', error.details));
        }
        req.body = value;
        next();
    };
}
function validateQuery(schema) {
    return (req, res, next) => {
        const { error, value } = schema.validate(req.query);
        if (error) {
            return next((0, errorHandler_1.createValidationError)('Invalid query parameters', error.details));
        }
        req.query = value;
        next();
    };
}
/**
 * GET /api/v1/tasks
 * Get all tasks with optional filtering, sorting, and pagination
 */
router.get('/', validateQuery(filterSchema.concat(sortSchema).concat(paginationSchema)), async (req, res, next) => {
    try {
        const { page, limit, field, direction, ...filterParams } = req.query;
        const filter = filterParams;
        const sort = { field, direction };
        const offset = (page - 1) * limit;
        const result = await taskService.getAllTasks(filter, sort, limit, offset);
        res.json({
            data: result.tasks,
            pagination: {
                page: Math.floor(result.meta.offset / result.meta.limit) + 1,
                limit: result.meta.limit,
                total: result.meta.total,
                pages: Math.ceil(result.meta.total / result.meta.limit)
            }
        });
    }
    catch (error) {
        next(error);
    }
});
/**
 * GET /api/v1/tasks/:id
 * Get a specific task by ID
 */
router.get('/:id', async (req, res, next) => {
    try {
        const id = parseId(req.params.id);
        const task = await taskService.getTaskById(id);
        if (!task) {
            return next((0, errorHandler_1.createNotFoundError)('Task'));
        }
        res.json({ data: task });
    }
    catch (error) {
        if (error instanceof Error && error.message.includes('Invalid')) {
            return next((0, errorHandler_1.createValidationError)(error.message));
        }
        next(error);
    }
});
/**
 * POST /api/v1/tasks
 * Create a new task
 */
router.post('/', validateBody(createTaskSchema), async (req, res, next) => {
    try {
        const taskData = req.body;
        const task = await taskService.createTask(taskData);
        res.status(201).json({ data: task });
    }
    catch (error) {
        next(error);
    }
});
/**
 * PUT /api/v1/tasks/:id
 * Update a task
 */
router.put('/:id', validateBody(updateTaskSchema), async (req, res, next) => {
    try {
        const id = parseId(req.params.id);
        const updateData = req.body;
        const task = await taskService.updateTask(id, updateData);
        if (!task) {
            return next((0, errorHandler_1.createNotFoundError)('Task'));
        }
        res.json({ data: task });
    }
    catch (error) {
        if (error instanceof Error && error.message.includes('Invalid')) {
            return next((0, errorHandler_1.createValidationError)(error.message));
        }
        next(error);
    }
});
/**
 * DELETE /api/v1/tasks/:id
 * Delete a task
 */
router.delete('/:id', async (req, res, next) => {
    try {
        const id = parseId(req.params.id);
        const success = await taskService.deleteTask(id);
        if (!success) {
            return next((0, errorHandler_1.createNotFoundError)('Task'));
        }
        res.status(204).send();
    }
    catch (error) {
        if (error instanceof Error && error.message.includes('Invalid')) {
            return next((0, errorHandler_1.createValidationError)(error.message));
        }
        next(error);
    }
});
/**
 * PATCH /api/v1/tasks/:id/complete
 * Mark task as completed
 */
router.patch('/:id/complete', async (req, res, next) => {
    try {
        const id = parseId(req.params.id);
        const task = await taskService.markCompleted(id);
        if (!task) {
            return next((0, errorHandler_1.createNotFoundError)('Task'));
        }
        res.json({ data: task });
    }
    catch (error) {
        if (error instanceof Error && error.message.includes('Invalid')) {
            return next((0, errorHandler_1.createValidationError)(error.message));
        }
        next(error);
    }
});
/**
 * PATCH /api/v1/tasks/:id/incomplete
 * Mark task as incomplete
 */
router.patch('/:id/incomplete', async (req, res, next) => {
    try {
        const id = parseId(req.params.id);
        const task = await taskService.markIncomplete(id);
        if (!task) {
            return next((0, errorHandler_1.createNotFoundError)('Task'));
        }
        res.json({ data: task });
    }
    catch (error) {
        if (error instanceof Error && error.message.includes('Invalid')) {
            return next((0, errorHandler_1.createValidationError)(error.message));
        }
        next(error);
    }
});
/**
 * GET /api/v1/tasks/:id/subtasks
 * Get all subtasks of a task
 */
router.get('/:id/subtasks', async (req, res, next) => {
    try {
        const id = parseId(req.params.id);
        const subtasks = await taskService.getSubtasks(id);
        res.json({ data: subtasks });
    }
    catch (error) {
        if (error instanceof Error && error.message.includes('Invalid')) {
            return next((0, errorHandler_1.createValidationError)(error.message));
        }
        next(error);
    }
});
exports.default = router;
//# sourceMappingURL=tasks.js.map