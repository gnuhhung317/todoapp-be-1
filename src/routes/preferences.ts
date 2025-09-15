import { Router, Request, Response, NextFunction } from 'express';

const router = Router();

/**
 * GET /api/v1/preferences
 * Get user preferences (placeholder)
 */
router.get('/', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const defaultPreferences = {
      theme: 'light',
      defaultPriority: 1,
      notificationsEnabled: true,
      defaultProject: null,
      autoCompleteSubtasks: false,
      showCompletedTasks: false
    };
    
    res.json({ data: defaultPreferences });
  } catch (error) {
    next(error);
  }
});

export default router;