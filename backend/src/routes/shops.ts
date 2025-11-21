import { Router, Request, Response } from 'express';
import db from '../database';
import authMiddleware from '../middleware/auth'; // Import authMiddleware
import uploadShop from '../middleware/uploadShop'; // Import the shop upload middleware

const router = Router();

// Extend Request type to include file information from multer
interface MulterRequest extends Request {
  files: {
    [fieldname: string]: Express.Multer.File[];
  } | Express.Multer.File[];
}

router.get('/', (req: Request, res: Response) => {
  const searchQuery = req.query.query as string;
  let sql = 'SELECT * FROM shops';
  const params: any[] = [];

  if (searchQuery) {
    sql += ` WHERE name LIKE ? OR category LIKE ?`;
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

// GET single shop by ID
router.get('/:id', (req: Request, res: Response) => {
  const { id } = req.params;
  const sql = `
    SELECT 
      id,
      name,
      logo_image_url,
      banner_image_url,
      location,
      category,
      description,
      rating
    FROM shops
    WHERE id = ?
  `;

  db.get(sql, [id], (err, row) => {
    if (err) {
      res.status(500).json({ error: err.message });
      return;
    }
    if (!row) {
      res.status(404).json({ message: 'Shop not found' });
      return;
    }
    res.json({
      message: 'success',
      data: row
    });
  });
});

// PUT update shop details with image upload (or create if not exists)
router.put('/:id', authMiddleware, uploadShop.fields([{ name: 'logo', maxCount: 1 }, { name: 'banner', maxCount: 1 }]), async (req: Request, res: Response) => {
  const userId = req.user?.id;
  const shopId = parseInt(req.params.id); // This `shopId` is expected to be the `userId` for a seller's shop
  const { name, location, category, description } = req.body;
  const files = (req as MulterRequest).files;

  let logo_image_url = '';
  let banner_image_url = '';

  if (files && 'logo' in files && files['logo'].length > 0) {
    logo_image_url = `/uploads/shops/logos/${files['logo'][0].filename}`;
  }
  if (files && 'banner' in files && files['banner'].length > 0) {
    banner_image_url = `/uploads/shops/banners/${files['banner'][0].filename}`;
  }

  if (!userId) {
    return res.status(401).json({ message: 'Unauthorized' });
  }
  if (isNaN(shopId)) {
    return res.status(400).json({ message: 'Invalid shop ID' });
  }
  if (!name || !location || !category || !description) {
    return res.status(400).json({ message: 'Name, location, category, and description are required.' });
  }

  try {
    // Check if a shop already exists for this userId
    const existingShop = await new Promise<any>((resolve, reject) => {
      db.get('SELECT id, logo_image_url, banner_image_url FROM shops WHERE id = ?', [userId], (err, row) => {
        if (err) return reject(err);
        resolve(row);
      });
    });

    if (existingShop) {
      // If shop exists, update it
      // Use existing image URLs if new ones are not provided
      const final_logo_image_url = logo_image_url || existingShop.logo_image_url;
      const final_banner_image_url = banner_image_url || existingShop.banner_image_url;

      await new Promise<void>((resolve, reject) => {
        const sql = `
          UPDATE shops 
          SET name = ?, location = ?, category = ?, description = ?, logo_image_url = ?, banner_image_url = ?
          WHERE id = ?
        `;
        db.run(sql, [name, location, category, description, final_logo_image_url, final_banner_image_url, userId], function (err) {
          if (err) return reject(err);
          if (this.changes === 0) return reject(new Error('Shop not found or no changes made.'));
          resolve();
        });
      });
      res.status(200).json({ message: 'Shop updated successfully', logo_image_url: final_logo_image_url, banner_image_url: final_banner_image_url });

    } else {
      // If no shop exists, create a new one
      await new Promise<void>((resolve, reject) => {
        const sql = `
          INSERT INTO shops (id, name, location, category, description, logo_image_url, banner_image_url)
          VALUES (?, ?, ?, ?, ?, ?, ?)
        `;
        db.run(sql, [userId, name, location, category, description, logo_image_url, banner_image_url], function (err) {
          if (err) return reject(err);
          resolve();
        });
      });
      res.status(201).json({ message: 'Shop created successfully', logo_image_url, banner_image_url });
    }

  } catch (error: any) {
    res.status(500).json({ message: 'Failed to save shop', error: error.message });
  }
});

export default router;
