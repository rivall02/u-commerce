import { Router, Request, Response } from 'express';
import db from '../database';
import authMiddleware from '../middleware/auth';

const router = Router();

// GET unread notification count for the logged-in user
router.get('/unread-count', authMiddleware, async (req: Request, res: Response) => {
  const userId = req.user?.id;
  if (!userId) {
    return res.status(401).json({ message: 'Unauthorized' });
  }

  try {
    // For now, return 0 as there is no notification system implemented yet.
    // In a real application, this would query a notifications table.
    res.json({ message: 'success', count: 0 });
  } catch (error: any) {
    res.status(500).json({ message: 'Failed to get unread notification count', error: error.message });
  }
});

export default router;
