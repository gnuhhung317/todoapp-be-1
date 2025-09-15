"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const errorHandler_1 = require("../middleware/errorHandler");
const TagService_1 = require("../services/TagService");
const router = (0, express_1.Router)();
const tagService = new TagService_1.TagService();
/**
 * GET /api/v1/tags
 * Get all tags
 */
router.get('/', async (req, res, next) => {
    try {
        const tags = await tagService.getAllTags();
        res.json({ data: tags });
    }
    catch (error) {
        next(error);
    }
});
/**
 * POST /api/v1/tags
 * Create a new tag
 */
router.post('/', async (req, res, next) => {
    try {
        const { name, color } = req.body;
        if (!name || !color) {
            return next((0, errorHandler_1.createValidationError)('Name and color are required'));
        }
        const tag = await tagService.createTag({ name, color });
        res.status(201).json({ data: tag });
    }
    catch (error) {
        next(error);
    }
});
/**
 * PUT /api/v1/tags/:id
 * Update a tag
 */
router.put('/:id', async (req, res, next) => {
    try {
        const idParam = req.params.id;
        if (!idParam) {
            return next((0, errorHandler_1.createValidationError)('Tag ID is required'));
        }
        const id = parseInt(idParam);
        if (isNaN(id)) {
            return next((0, errorHandler_1.createValidationError)('Invalid tag ID'));
        }
        const { name, color } = req.body;
        const tag = await tagService.updateTag(id, { name, color });
        if (!tag) {
            return next((0, errorHandler_1.createNotFoundError)('Tag not found'));
        }
        res.json({ data: tag });
    }
    catch (error) {
        next(error);
    }
});
/**
 * DELETE /api/v1/tags/:id
 * Delete a tag
 */
router.delete('/:id', async (req, res, next) => {
    try {
        const idParam = req.params.id;
        if (!idParam) {
            return next((0, errorHandler_1.createValidationError)('Tag ID is required'));
        }
        const id = parseInt(idParam);
        if (isNaN(id)) {
            return next((0, errorHandler_1.createValidationError)('Invalid tag ID'));
        }
        const success = await tagService.deleteTag(id);
        if (!success) {
            return next((0, errorHandler_1.createNotFoundError)('Tag not found'));
        }
        res.status(204).send();
    }
    catch (error) {
        next(error);
    }
});
exports.default = router;
//# sourceMappingURL=tags.js.map