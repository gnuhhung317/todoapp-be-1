import { Router, Request, Response, NextFunction } from 'express';
import { createValidationError, createNotFoundError } from '../middleware/errorHandler';
import { TagService } from '../services/TagService';

const router = Router();
const tagService = new TagService();

/**
 * GET /api/v1/tags
 * Get all tags
 */
router.get('/', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const tags = await tagService.getAllTags();
    res.json({ data: tags });
  } catch (error) {
    next(error);
  }
});

/**
 * POST /api/v1/tags
 * Create a new tag
 */
router.post('/', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { name, color } = req.body;
    
    if (!name || !color) {
      return next(createValidationError('Name and color are required'));
    }
    
    const tag = await tagService.createTag({ name, color });
    res.status(201).json({ data: tag });
  } catch (error) {
    next(error);
  }
});

/**
 * PUT /api/v1/tags/:id
 * Update a tag
 */
router.put('/:id', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const idParam = req.params.id;
    if (!idParam) {
      return next(createValidationError('Tag ID is required'));
    }
    
    const id = parseInt(idParam);
    if (isNaN(id)) {
      return next(createValidationError('Invalid tag ID'));
    }
    
    const { name, color } = req.body;
    const tag = await tagService.updateTag(id, { name, color });
    
    if (!tag) {
      return next(createNotFoundError('Tag not found'));
    }
    
    res.json({ data: tag });
  } catch (error) {
    next(error);
  }
});

/**
 * DELETE /api/v1/tags/:id
 * Delete a tag
 */
router.delete('/:id', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const idParam = req.params.id;
    if (!idParam) {
      return next(createValidationError('Tag ID is required'));
    }
    
    const id = parseInt(idParam);
    if (isNaN(id)) {
      return next(createValidationError('Invalid tag ID'));
    }
    
    const success = await tagService.deleteTag(id);
    
    if (!success) {
      return next(createNotFoundError('Tag not found'));
    }
    
    res.status(204).send();
  } catch (error) {
    next(error);
  }
});

export default router;