import { Router, Request, Response } from 'express';
import db from '../database';
import authMiddleware from '../middleware/auth';
import upload from '../middleware/upload'; // Import the upload middleware

const router = Router();

// Extend Request type to include file information from multer
interface MulterRequest extends Request {
  files: Express.Multer.File[];
}

// POST /api/products - Create a new product with image upload
router.post('/', authMiddleware, upload.array('images', 8), (req: Request, res: Response) => {
  console.log('Product POST req.body:', req.body);
  const { name, price, shop_id, description, stock, promo_price, is_featured } = req.body;
  const files = (req as MulterRequest).files;
  const sellerId = req.user?.id; // Get sellerId from authenticated user

  if (!sellerId) {
    return res.status(401).json({ message: 'Unauthorized: Seller ID not found.' });
  }

  if (!name || !price) { // shop_id is now derived from sellerId, so not required in body
    return res.status(400).json({ message: 'Please provide name and price.' });
  }

  let image_url = '';
  if (files && files.length > 0) {
    image_url = `/uploads/products/${files[0].filename}`; // Store path relative to server root
  } else {
    image_url = '/assets/products/placeholder.jpg'; // Default placeholder if no image uploaded
  }

  const sql = 'INSERT INTO products (name, price, promo_price, is_featured, image_url, shop_id, rating, description, stock) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)';
  // Add a default rating for now
  const defaultRating = (Math.random() * (5 - 4) + 4).toFixed(1); 

  db.run(sql, [name, price, promo_price || null, is_featured || 0, image_url, sellerId, defaultRating, description, stock], function (err) {
    if (err) {
      return res.status(500).json({ message: 'Failed to create product', error: err.message });
    }
    res.status(201).json({ message: 'Product created successfully', productId: this.lastID, image_url: image_url });
  });
});

// PUT /api/products/:id - Update a product with optional image upload
router.put('/:id', authMiddleware, upload.array('images', 8), async (req: Request, res: Response) => {
  console.log('Product PUT req.body:', req.body);
  const { id } = req.params;
  const { name, price, description, stock, promo_price, is_featured } = req.body;
  const files = (req as MulterRequest).files;
  const sellerId = req.user?.id;

  if (!sellerId) {
    return res.status(401).json({ message: 'Unauthorized: Seller ID not found.' });
  }

  if (!name || !price) {
    return res.status(400).json({ message: 'Please provide name and price.' });
  }

  try {
    // Verify product ownership
    const product = await new Promise<any>((resolve, reject) => {
      db.get('SELECT shop_id FROM products WHERE id = ?', [id], (err, row) => {
        if (err) return reject(err);
        resolve(row);
      });
    });

    if (!product) {
      return res.status(404).json({ message: 'Product not found.' });
    }
    if (product.shop_id !== sellerId) {
      return res.status(403).json({ message: 'Forbidden: You do not own this product.' });
    }

    let image_url_update = '';
    if (files && files.length > 0) {
      image_url_update = `, image_url = '/uploads/products/${files[0].filename}'`;
    }

    const sql = `UPDATE products SET name = ?, price = ?, description = ?, stock = ?, promo_price = ?, is_featured = ? ${image_url_update} WHERE id = ?`;
    const params = [name, price, description, stock, promo_price || null, is_featured || 0, id];

    await new Promise<void>((resolve, reject) => {
      db.run(sql, params, function (err) {
        if (err) return reject(err);
        if (this.changes === 0) return reject(new Error('Product not found or no changes made.'));
        resolve();
      });
    });
    res.status(200).json({ message: 'Product updated successfully', image_url: image_url_update ? `/uploads/products/${files[0].filename}` : undefined });
  } catch (error: any) {
    res.status(500).json({ message: 'Failed to update product', error: error.message });
  }
});

// DELETE /api/products/:id - Delete a product
router.delete('/:id', authMiddleware, async (req: Request, res: Response) => {
  const { id } = req.params;
  const sellerId = req.user?.id;

  if (!sellerId) {
    return res.status(401).json({ message: 'Unauthorized: Seller ID not found.' });
  }

  try {
    // Verify product ownership
    const product = await new Promise<any>((resolve, reject) => {
      db.get('SELECT shop_id FROM products WHERE id = ?', [id], (err, row) => {
        if (err) return reject(err);
        resolve(row);
      });
    });

    if (!product) {
      return res.status(404).json({ message: 'Product not found.' });
    }
    if (product.shop_id !== sellerId) {
      return res.status(403).json({ message: 'Forbidden: You do not own this product.' });
    }

    const sql = 'DELETE FROM products WHERE id = ?';
    await new Promise<void>((resolve, reject) => {
      db.run(sql, [id], function (err) {
        if (err) return reject(err);
        if (this.changes === 0) return reject(new Error('Product not found or no changes made.'));
        resolve();
      });
    });
    res.status(200).json({ message: 'Product deleted successfully' });
  } catch (error: any) {
    res.status(500).json({ message: 'Failed to delete product', error: error.message });
  }
});

// PUT /api/products/:id/status - Update product status
router.put('/:id/status', authMiddleware, async (req: Request, res: Response) => {
  const { id } = req.params;
  const { status } = req.body;
  const sellerId = req.user?.id;

  if (!sellerId) {
    return res.status(401).json({ message: 'Unauthorized: Seller ID not found.' });
  }
  if (!status) {
    return res.status(400).json({ message: 'Status is required.' });
  }

  const validStatuses = ['active', 'inactive'];
  if (!validStatuses.includes(status)) {
    return res.status(400).json({ message: 'Invalid status provided. Must be "active" or "inactive".' });
  }

  try {
    // Verify product ownership
    const product = await new Promise<any>((resolve, reject) => {
      db.get('SELECT shop_id FROM products WHERE id = ?', [id], (err, row) => {
        if (err) return reject(err);
        resolve(row);
      });
    });

    if (!product) {
      return res.status(404).json({ message: 'Product not found.' });
    }
    if (product.shop_id !== sellerId) {
      return res.status(403).json({ message: 'Forbidden: You do not own this product.' });
    }

    const sql = 'UPDATE products SET status = ? WHERE id = ?';
    await new Promise<void>((resolve, reject) => {
      db.run(sql, [status, id], function (err) {
        if (err) return reject(err);
        if (this.changes === 0) return reject(new Error('Product not found or no changes made.'));
        resolve();
      });
    });
    res.status(200).json({ message: `Product status updated to ${status} successfully.` });
  } catch (error: any) {
    res.status(500).json({ message: 'Failed to update product status', error: error.message });
  }
});

router.get('/', async (req: Request, res: Response) => {
  const searchQuery = req.query.query as string;
  const shopId = req.query.shop_id as string;
  let sql = `
    SELECT 
      p.id,
      p.name,
      p.price,
      p.promo_price,
      p.is_featured,
      p.image_url,
      p.rating,
      p.shop_id,
      p.description,
      p.stock,
      s.name as shopName,
      SUM(CASE WHEN o.status = 'delivered' THEN oi.quantity ELSE 0 END) as sold_count
    FROM products p
    JOIN shops s ON p.shop_id = s.id
    LEFT JOIN order_items oi ON p.id = oi.product_id
    LEFT JOIN orders o ON oi.order_id = o.id
  `;
  const params: any[] = [];
  const conditions: string[] = [];

  if (searchQuery) {
    conditions.push(`(p.name LIKE ? OR p.description LIKE ?)`);
    params.push(`%${searchQuery}%`, `%${searchQuery}%`);
  }

  if (shopId) {
    conditions.push(`p.shop_id = ?`);
    params.push(shopId);
  }

  if (conditions.length > 0) {
    sql += ` WHERE ` + conditions.join(' AND ');
  }

  sql += ` GROUP BY p.id ORDER BY p.id DESC`;

  try {
    const products = await new Promise<any[]>((resolve, reject) => {
      db.all(sql, params, (err, rows) => {
        if (err) {
          return reject(err);
        }
        resolve(rows);
      });
    });
    res.json({
      message: 'success',
      data: products
    });
  } catch (error: any) {
    res.status(500).json({ message: 'Failed to get products', error: error.message });
  }
});

// GET single product by ID
router.get('/:id', async (req: Request, res: Response) => {
  const { id } = req.params;
  const sql = `
    SELECT 
      p.id,
      p.name,
      p.price,
      p.promo_price,
      p.is_featured,
      p.image_url,
      p.rating,
      p.shop_id,
      p.description,
      p.stock,
      s.name as shop_name,
      s.logo_image_url as shop_logo_image_url,
      s.location as shop_location,
      s.rating as shop_rating,
      SUM(CASE WHEN o.status = 'delivered' THEN oi.quantity ELSE 0 END) as sold_count
    FROM products p
    JOIN shops s ON p.shop_id = s.id
    LEFT JOIN order_items oi ON p.id = oi.product_id
    LEFT JOIN orders o ON oi.order_id = o.id
    WHERE p.id = ?
    GROUP BY p.id
  `;

  try {
    const product = await new Promise<any>((resolve, reject) => {
      db.get(sql, [id], (err, row) => {
        if (err) {
          return reject(err);
        }
        resolve(row);
      });
    });

    if (!product) {
      return res.status(404).json({ message: 'Product not found' });
    }
    res.json({
      message: 'success',
      data: product
    });
  } catch (error: any) {
    res.status(500).json({ message: 'Failed to get product', error: error.message });
  }
});

export default router;
