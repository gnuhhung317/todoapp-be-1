"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const errorHandler_1 = require("../middleware/errorHandler");
const router = (0, express_1.Router)();
// Mock project service - we'll implement this later
const projects = [
    { id: 1, name: 'Work', emoji: '💼', color: '#3B82F6', createdAt: new Date(), updatedAt: new Date() },
    { id: 2, name: 'Personal', emoji: '🏠', color: '#10B981', createdAt: new Date(), updatedAt: new Date() }
];
/**
 * GET /api/v1/projects
 * Get all projects
 */
router.get('/', async (req, res, next) => {
    try {
        res.json({ data: projects });
    }
    catch (error) {
        next(error);
    }
});
/**
 * GET /api/v1/projects/:id
 * Get a specific project by ID
 */
router.get('/:id', async (req, res, next) => {
    try {
        const id = parseInt(req.params.id, 10);
        if (isNaN(id)) {
            return next((0, errorHandler_1.createValidationError)('Invalid project ID'));
        }
        const project = projects.find(p => p.id === id);
        if (!project) {
            return next((0, errorHandler_1.createNotFoundError)('Project'));
        }
        res.json({ data: project });
    }
    catch (error) {
        next(error);
    }
});
exports.default = router;
//# sourceMappingURL=projects.js.map