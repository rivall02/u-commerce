import { Router, Request, Response } from 'express';
import db from '../database';
import authMiddleware from '../middleware/auth';

const router = Router();

// GET all addresses for the logged-in user
router.get('/', authMiddleware, async (req: Request, res: Response) => {
  const userId = req.user?.id;
  if (!userId) {
    return res.status(401).json({ message: 'Unauthorized' });
  }

  try {
    const addresses = await new Promise((resolve, reject) => {
      db.all('SELECT * FROM addresses WHERE user_id = ? ORDER BY is_default DESC, id DESC', [userId], (err, rows) => {
        if (err) return reject(err);
        resolve(rows);
      });
    });
    res.json({ message: 'success', data: addresses });
  } catch (error: any) {
    res.status(500).json({ message: 'Failed to get addresses', error: error.message });
  }
});

// POST add a new address for the logged-in user
router.post('/', authMiddleware, async (req: Request, res: Response) => {
  const userId = req.user?.id;
  const { label, recipient_name, phone_number, street_address, city, postal_code, is_default } = req.body;

  if (!userId) {
    return res.status(401).json({ message: 'Unauthorized' });
  }
  if (!label || !recipient_name || !phone_number || !street_address || !city || !postal_code) {
    return res.status(400).json({ message: 'All address fields are required.' });
  }

  try {
    // If new address is set as default, unset other defaults for this user
    if (is_default) {
      await new Promise<void>((resolve, reject) => {
        db.run('UPDATE addresses SET is_default = 0 WHERE user_id = ?', [userId], (err) => {
          if (err) return reject(err);
          resolve();
        });
      });
    }

    const addressId = await new Promise((resolve, reject) => {
      const sql = `INSERT INTO addresses (user_id, label, recipient_name, phone_number, street_address, city, postal_code, is_default) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`;
      db.run(sql, [userId, label, recipient_name, phone_number, street_address, city, postal_code, is_default ? 1 : 0], function (err) {
        if (err) return reject(err);
        resolve(this.lastID);
      });
    });
    res.status(201).json({ message: 'Address added successfully', addressId });
  } catch (error: any) {
    res.status(500).json({ message: 'Failed to add address', error: error.message });
  }
});

// PUT update an existing address
router.put('/:id', authMiddleware, async (req: Request, res: Response) => {
  const userId = req.user?.id;
  const addressId = parseInt(req.params.id);
  const { label, recipient_name, phone_number, street_address, city, postal_code, is_default } = req.body;

  if (!userId) {
    return res.status(401).json({ message: 'Unauthorized' });
  }
  if (isNaN(addressId)) {
    return res.status(400).json({ message: 'Invalid address ID' });
  }
  if (!label || !recipient_name || !phone_number || !street_address || !city || !postal_code) {
    return res.status(400).json({ message: 'All address fields are required.' });
  }

  try {
    // Verify address belongs to user
    const existingAddress = await new Promise<{ user_id: number } | undefined>((resolve, reject) => {
      db.get('SELECT user_id FROM addresses WHERE id = ?', [addressId], (err, row: { user_id: number } | undefined) => {
        if (err) return reject(err);
        resolve(row);
      });
    });

    if (!existingAddress || existingAddress.user_id !== userId) {
      return res.status(403).json({ message: 'Forbidden: Address does not belong to user' });
    }

    // If new address is set as default, unset other defaults for this user
    if (is_default) {
      await new Promise<void>((resolve, reject) => {
        db.run('UPDATE addresses SET is_default = 0 WHERE user_id = ? AND id != ?', [userId, addressId], (err) => {
          if (err) return reject(err);
          resolve();
        });
      });
    }

    await new Promise<void>((resolve, reject) => {
      const sql = `UPDATE addresses SET label = ?, recipient_name = ?, phone_number = ?, street_address = ?, city = ?, postal_code = ?, is_default = ? WHERE id = ?`;
      db.run(sql, [label, recipient_name, phone_number, street_address, city, postal_code, is_default ? 1 : 0, addressId], function (err) {
        if (err) return reject(err);
        if (this.changes === 0) return reject(new Error('Address not found or no changes made'));
        resolve();
      });
    });
    res.status(200).json({ message: 'Address updated successfully' });
  } catch (error: any) {
    res.status(500).json({ message: 'Failed to update address', error: error.message });
  }
});

// DELETE an address
router.delete('/:id', authMiddleware, async (req: Request, res: Response) => {
  const userId = req.user?.id;
  const addressId = parseInt(req.params.id);

  if (!userId) {
    return res.status(401).json({ message: 'Unauthorized' });
  }
  if (isNaN(addressId)) {
    return res.status(400).json({ message: 'Invalid address ID' });
  }

  try {
    // Verify address belongs to user
    const existingAddress = await new Promise<{ user_id: number } | undefined>((resolve, reject) => {
      db.get('SELECT user_id FROM addresses WHERE id = ?', [addressId], (err, row: { user_id: number } | undefined) => {
        if (err) return reject(err);
        resolve(row);
      });
    });

    if (!existingAddress || existingAddress.user_id !== userId) {
      return res.status(403).json({ message: 'Forbidden: Address does not belong to user' });
    }

    await new Promise<void>((resolve, reject) => {
      db.run('DELETE FROM addresses WHERE id = ?', [addressId], function (err) {
        if (err) return reject(err);
        if (this.changes === 0) return reject(new Error('Address not found'));
        resolve();
      });
    });
    res.status(200).json({ message: 'Address deleted successfully' });
  } catch (error: any) {
    res.status(500).json({ message: 'Failed to delete address', error: error.message });
  }
});

export default router;
