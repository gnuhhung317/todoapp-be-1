import { Router, Request, Response, NextFunction } from 'express';

const router = Router();

/**
 * GET /api/v1/reminders
 * Get all reminders (placeholder)
 */
router.get('/', async (req: Request, res: Response, next: NextFunction) => {
  try {
    res.json({ data: [] });
  } catch (error) {
    next(error);
  }
});

export default router;