import { Router, Request, Response } from 'express';
import db from '../database';

const router = Router();

router.get('/', (req: Request, res: Response) => {
  const searchQuery = req.query.query as string;
  let sql = 'SELECT * FROM services';
  const params: any[] = [];

  if (searchQuery) {
    sql += ` WHERE name LIKE ? OR description LIKE ?`;
    params.push(`%${searchQuery}%`, `%${searchQuery}%`);
  }

  db.all(sql, params, (err, rows) => {
    if (err) {
      res.status(500).json({ error: err.message });
      return;
    }
    res.json({
      message: 'success',
      data: rows
    });
  });
});

export default router;
