import { Router, Request, Response } from 'express';
import db from '../database';
import authMiddleware from '../middleware/auth';

const router = Router();

// GET all reviews for a specific product
router.get('/:productId', async (req: Request, res: Response) => {
  const productId = parseInt(req.params.productId);

  if (isNaN(productId)) {
    return res.status(400).json({ message: 'Invalid product ID' });
  }

  try {
    const reviews = await new Promise((resolve, reject) => {
      const sql = `
        SELECT 
          r.id,
          r.product_id,
          r.user_id,
          r.rating,
          r.comment,
          r.created_at,
          u.name as user_name,
          u.avatar as user_avatar
        FROM reviews r
        JOIN users u ON r.user_id = u.id
        WHERE r.product_id = ?
        ORDER BY r.created_at DESC
      `;
      db.all(sql, [productId], (err, rows) => {
        if (err) return reject(err);
        resolve(rows);
      });
    });
    res.json({ message: 'success', data: reviews });
  } catch (error: any) {
    res.status(500).json({ message: 'Failed to get reviews', error: error.message });
  }
});

// POST add a new review for a product
router.post('/', authMiddleware, async (req: Request, res: Response) => {
  const userId = req.user?.id;
  const { productId, rating, comment } = req.body;

  if (!userId) {
    return res.status(401).json({ message: 'Unauthorized' });
  }
  if (!productId || !rating || rating < 1 || rating > 5) {
    return res.status(400).json({ message: 'Product ID and a rating between 1 and 5 are required.' });
  }

  try {
    // Check if user has already reviewed this product
    const existingReview = await new Promise((resolve, reject) => {
      db.get('SELECT id FROM reviews WHERE product_id = ? AND user_id = ?', [productId, userId], (err, row) => {
        if (err) return reject(err);
        resolve(row);
      });
    });

    if (existingReview) {
      return res.status(409).json({ message: 'You have already reviewed this product.' });
    }

    const reviewId = await new Promise((resolve, reject) => {
      const sql = `INSERT INTO reviews (product_id, user_id, rating, comment) VALUES (?, ?, ?, ?)`;
      db.run(sql, [productId, userId, rating, comment], function (err) {
        if (err) return reject(err);
        resolve(this.lastID);
      });
    });

    // Update product's average rating
    await new Promise<void>((resolve, reject) => {
      const updateProductRatingSql = `
        UPDATE products
        SET rating = (SELECT AVG(rating) FROM reviews WHERE product_id = ?)
        WHERE id = ?
      `;
      db.run(updateProductRatingSql, [productId, productId], (err) => {
        if (err) return reject(err);
        resolve();
      });
    });

    res.status(201).json({ message: 'Review added successfully', reviewId });
  } catch (error: any) {
    res.status(500).json({ message: 'Failed to add review', error: error.message });
  }
});

// PUT update an existing review
router.put('/:id', authMiddleware, async (req: Request, res: Response) => {
  const userId = req.user?.id;
  const reviewId = parseInt(req.params.id);
  const { rating, comment } = req.body;

  if (!userId) {
    return res.status(401).json({ message: 'Unauthorized' });
  }
  if (isNaN(reviewId)) {
    return res.status(400).json({ message: 'Invalid review ID' });
  }
  if (!rating || rating < 1 || rating > 5) {
    return res.status(400).json({ message: 'A rating between 1 and 5 is required.' });
  }

  try {
    // Verify review belongs to user
    const existingReview = await new Promise<{ product_id: number, user_id: number } | undefined>((resolve, reject) => {
      db.get('SELECT product_id, user_id FROM reviews WHERE id = ?', [reviewId], (err, row: { product_id: number, user_id: number } | undefined) => {
        if (err) return reject(err);
        resolve(row);
      });
    });

    if (!existingReview || existingReview.user_id !== userId) {
      return res.status(403).json({ message: 'Forbidden: Review does not belong to user' });
    }

    await new Promise<void>((resolve, reject) => {
      const sql = `UPDATE reviews SET rating = ?, comment = ? WHERE id = ?`;
      db.run(sql, [rating, comment, reviewId], function (err) {
        if (err) return reject(err);
        if (this.changes === 0) return reject(new Error('Review not found or no changes made'));
        resolve();
      });
    });

    // Update product's average rating
    await new Promise<void>((resolve, reject) => {
      const updateProductRatingSql = `
        UPDATE products
        SET rating = (SELECT AVG(rating) FROM reviews WHERE product_id = ?)
        WHERE id = ?
      `;
      db.run(updateProductRatingSql, [existingReview.product_id, existingReview.product_id], (err) => {
        if (err) return reject(err);
        resolve();
      });
    });

    res.status(200).json({ message: 'Review updated successfully' });
  } catch (error: any) {
    res.status(500).json({ message: 'Failed to update review', error: error.message });
  }
});

// DELETE a review
router.delete('/:id', authMiddleware, async (req: Request, res: Response) => {
  const userId = req.user?.id;
  const reviewId = parseInt(req.params.id);

  if (!userId) {
    return res.status(401).json({ message: 'Unauthorized' });
  }
  if (isNaN(reviewId)) {
    return res.status(400).json({ message: 'Invalid review ID' });
  }

  try {
    // Verify review belongs to user
    const existingReview = await new Promise<{ product_id: number, user_id: number } | undefined>((resolve, reject) => {
      db.get('SELECT product_id, user_id FROM reviews WHERE id = ?', [reviewId], (err, row: { product_id: number, user_id: number } | undefined) => {
        if (err) return reject(err);
        resolve(row);
      });
    });

    if (!existingReview || existingReview.user_id !== userId) {
      return res.status(403).json({ message: 'Forbidden: Review does not belong to user' });
    }

    await new Promise<void>((resolve, reject) => {
      db.run('DELETE FROM reviews WHERE id = ?', [reviewId], function (err) {
        if (err) return reject(err);
        if (this.changes === 0) return reject(new Error('Review not found'));
        resolve();
      });
    });

    // Update product's average rating
    await new Promise<void>((resolve, reject) => {
      const updateProductRatingSql = `
        UPDATE products
        SET rating = (SELECT AVG(rating) FROM reviews WHERE product_id = ?)
        WHERE id = ?
      `;
      db.run(updateProductRatingSql, [existingReview.product_id, existingReview.product_id], (err) => {
        if (err) return reject(err);
        resolve();
      });
    });

    res.status(200).json({ message: 'Review deleted successfully' });
  } catch (error: any) {
    res.status(500).json({ message: 'Failed to delete review', error: error.message });
  }
});

export default router;
