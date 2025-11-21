import { Router, Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import db from '../database';
import authMiddleware from '../middleware/auth'; // Import authMiddleware

console.log(`Auth router file loaded at: ${new Date().toISOString()}`);

// Define the User type
interface User {
  id: number;
  name: string;
  email: string;
  password: string;
  avatar: string | null;
  role: string; // Added role
  created_at: string;
}

const router = Router();

// Should be in environment variables
const JWT_SECRET = 'your-super-secret-key-that-should-be-long-and-random';

// User Registration
router.post('/register', async (req: Request, res: Response) => {
  const { name, email, password, role } = req.body; // Get role from body

  if (!name || !email || !password) {
    return res.status(400).json({ message: 'Please provide name, email, and password.' });
  }

  // Validate role
  let userRole = 'buyer'; // Default role
  if (role && (role === 'buyer' || role === 'seller')) {
    userRole = role;
  } else if (role) {
    return res.status(400).json({ message: 'Invalid role provided. Role must be "buyer" or "seller".' });
  }

  // Check if user already exists
  db.get('SELECT email FROM users WHERE email = ?', [email], async (err, row) => {
    if (err) {
      return res.status(500).json({ message: 'Database error', error: err.message });
    }
    if (row) {
      return res.status(409).json({ message: 'User with this email already exists.' });
    }

    // Hash password
    try {
      const salt = await bcrypt.genSalt(10);
      const hashedPassword = await bcrypt.hash(password, salt);

      // Insert user into database with the determined role
      const sql = 'INSERT INTO users (name, email, password, role) VALUES (?, ?, ?, ?)';
      db.run(sql, [name, email, hashedPassword, userRole], function (err) {
        if (err) {
          return res.status(500).json({ message: 'Failed to register user', error: err.message });
        }
        res.status(201).json({ message: 'User registered successfully', userId: this.lastID });
      });
    } catch (error) {
      res.status(500).json({ message: 'Server error during password hashing.' });
    }
  });
});

// User Login
router.post('/login', (req: Request, res: Response) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ message: 'Please provide email and password.' });
  }

  const sql = 'SELECT * FROM users WHERE email = ?';
  db.get(sql, [email], async (err, user: User | undefined) => {
    if (err) {
      return res.status(500).json({ message: 'Database error', error: err.message });
    }
    if (!user) {
      return res.status(404).json({ message: 'User not found.' });
    }

    try {
      const isMatch = await bcrypt.compare(password, user.password);
      if (!isMatch) {
        return res.status(401).json({ message: 'Invalid credentials.' });
      }

      const payload = {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role, // Added role to payload
      };

      jwt.sign(
        payload,
        JWT_SECRET,
        { expiresIn: '1h' },
        (err, token) => {
          if (err) throw err;
          res.json({
            message: 'Login successful',
            token: `Bearer ${token}`,
          });
        }
      );
    } catch (error) {
      res.status(500).json({ message: 'Server error during login.' });
    }
  });
});

// PUT update user profile
router.put('/profile', authMiddleware, async (req: Request, res: Response) => {
  const userId = req.user?.id;
  const { name, email } = req.body;

  if (!userId) {
    return res.status(401).json({ message: 'Unauthorized' });
  }

  if (!name || !email) {
    return res.status(400).json({ message: 'Name and email are required.' });
  }

  try {
    // Check if new email already exists for another user
    const existingUser = await new Promise<User | undefined>((resolve, reject) => {
      db.get('SELECT id FROM users WHERE email = ? AND id != ?', [email, userId], (err, row: User | undefined) => {
        if (err) return reject(err);
        resolve(row);
      });
    });

    if (existingUser) {
      return res.status(409).json({ message: 'Email already in use by another account.' });
    }

    // Update user in database
    await new Promise<void>((resolve, reject) => {
      db.run('UPDATE users SET name = ?, email = ? WHERE id = ?', [name, email, userId], function (err) {
        if (err) return reject(err);
        resolve();
      });
    });

    // Fetch updated user details to return
    const updatedUser = await new Promise<User | undefined>((resolve, reject) => {
      db.get('SELECT id, name, email, avatar, role FROM users WHERE id = ?', [userId], (err, row: User | undefined) => {
        if (err) return reject(err);
        resolve(row);
      });
    });

    res.status(200).json({ message: 'Profile updated successfully', user: updatedUser });

  } catch (error: any) {
    res.status(500).json({ message: 'Failed to update profile', error: error.message });
  }
});

// PUT change user password
router.put('/password', authMiddleware, async (req: Request, res: Response) => {
  const userId = req.user?.id;
  const { currentPassword, newPassword } = req.body;

  if (!userId) {
    return res.status(401).json({ message: 'Unauthorized' });
  }
  if (!currentPassword || !newPassword) {
    return res.status(400).json({ message: 'Current password and new password are required.' });
  }
  if (newPassword.length < 8) {
    return res.status(400).json({ message: 'New password must be at least 8 characters long.' });
  }

  try {
    // Get user's current hashed password
    const user = await new Promise<User | undefined>((resolve, reject) => {
      db.get('SELECT password FROM users WHERE id = ?', [userId], (err, row: User | undefined) => {
        if (err) return reject(err);
        resolve(row);
      });
    });

    if (!user) {
      return res.status(404).json({ message: 'User not found.' });
    }

    // Verify current password
    const isMatch = await bcrypt.compare(currentPassword, user.password);
    if (!isMatch) {
      return res.status(401).json({ message: 'Invalid current password.' });
    }

    // Hash new password
    const salt = await bcrypt.genSalt(10);
    const hashedNewPassword = await bcrypt.hash(newPassword, salt);

    // Update password in database
    await new Promise<void>((resolve, reject) => {
      db.run('UPDATE users SET password = ? WHERE id = ?', [hashedNewPassword, userId], function (err) {
        if (err) return reject(err);
        resolve();
      });
    });

    res.status(200).json({ message: 'Password updated successfully.' });

  } catch (error: any) {
    res.status(500).json({ message: 'Failed to update password', error: error.message });
  }
});

// DELETE user account
router.delete('/user', authMiddleware, async (req: Request, res: Response) => {
  const userId = req.user?.id;
  const { currentPassword } = req.body;

  if (!userId) {
    return res.status(401).json({ message: 'Unauthorized' });
  }
  if (!currentPassword) {
    return res.status(400).json({ message: 'Current password is required for account deletion.' });
  }

  try {
    // Get user's current hashed password
    const user = await new Promise<User | undefined>((resolve, reject) => {
      db.get('SELECT password FROM users WHERE id = ?', [userId], (err, row: User | undefined) => {
        if (err) return reject(err);
        resolve(row);
      });
    });

    if (!user) {
      return res.status(404).json({ message: 'User not found.' });
    }

    // Verify current password
    const isMatch = await bcrypt.compare(currentPassword, user.password);
    if (!isMatch) {
      return res.status(401).json({ message: 'Invalid password.' });
    }

    // Start a transaction for cascading deletes
    await new Promise<void>((resolve, reject) => {
      db.serialize(() => {
        db.run('BEGIN TRANSACTION;');

        // Delete user's shop and associated products
        db.run('DELETE FROM products WHERE shop_id IN (SELECT id FROM shops WHERE id = ?)', [userId]);
        db.run('DELETE FROM shops WHERE id = ?', [userId]);

        // Delete user's orders and order items
        db.run('DELETE FROM order_items WHERE order_id IN (SELECT id FROM orders WHERE user_id = ?)', [userId]);
        db.run('DELETE FROM orders WHERE user_id = ?', [userId]);

        // Delete user's cart and cart items
        db.run('DELETE FROM cart_items WHERE cart_id IN (SELECT id FROM carts WHERE user_id = ?)', [userId]);
        db.run('DELETE FROM carts WHERE user_id = ?', [userId]);

        // Delete user's addresses
        db.run('DELETE FROM addresses WHERE user_id = ?', [userId]);

        // Delete user's reviews
        db.run('DELETE FROM reviews WHERE user_id = ?', [userId]);

        // Finally, delete the user
        db.run('DELETE FROM users WHERE id = ?', [userId], function (err) {
          if (err) {
            db.run('ROLLBACK;');
            return reject(err);
          }
          db.run('COMMIT;');
          resolve();
        });
      });
    });

    res.status(200).json({ message: 'Account deleted successfully.' });

  } catch (error: any) {
    res.status(500).json({ message: 'Failed to delete account', error: error.message });
  }
});

export default router;
