import { Router, Request, Response } from 'express';
import db from '../database';
import authMiddleware from '../middleware/auth';

const router = Router();

// Helper function to get or create a cart for a user
const getOrCreateCart = (userId: number): Promise<number> => {
  return new Promise((resolve, reject) => {
    db.get('SELECT id FROM carts WHERE user_id = ?', [userId], (err, row: { id: number } | undefined) => {
      if (err) {
        return reject(err);
      }
      if (row) {
        return resolve(row.id);
      }
      // No cart found, create one
      db.run('INSERT INTO carts (user_id) VALUES (?)', [userId], function (err) {
        if (err) {
          return reject(err);
        }
        resolve(this.lastID);
      });
    });
  });
};

// GET user's cart item count
router.get('/count', authMiddleware, async (req: Request, res: Response) => {
  const userId = req.user?.id;
  if (!userId) {
    return res.status(401).json({ message: 'Unauthorized' });
  }

  try {
    const cartId = await getOrCreateCart(userId);
    const itemCount = await new Promise<number>((resolve, reject) => {
      const sql = `
        SELECT SUM(quantity) as totalQuantity
        FROM cart_items
        WHERE cart_id = ?
      `;
      db.get(sql, [cartId], (err, row: { totalQuantity: number } | undefined) => {
        if (err) {
          return reject(err);
        }
        resolve(row?.totalQuantity || 0);
      });
    });
    res.json({ message: 'success', count: itemCount });
  } catch (error: any) {
    res.status(500).json({ message: 'Failed to get cart item count', error: error.message });
  }
});

// GET user's cart
router.get('/', authMiddleware, async (req: Request, res: Response) => {
  const userId = req.user?.id;
  if (!userId) {
    return res.status(401).json({ message: 'Unauthorized' });
  }

  try {
    const cartId = await getOrCreateCart(userId);
    const cartItems = await new Promise((resolve, reject) => {
      const sql = `
        SELECT ci.id, ci.product_id, ci.quantity, ci.price_at_time,
               p.name as product_name, p.image_url, p.price as current_price
        FROM cart_items ci
        JOIN products p ON ci.product_id = p.id
        WHERE ci.cart_id = ?
      `;
      db.all(sql, [cartId], (err, rows) => {
        if (err) {
          return reject(err);
        }
        resolve(rows);
      });
    });
    res.json({ message: 'success', data: cartItems });
  } catch (error: any) {
    res.status(500).json({ message: 'Failed to get cart', error: error.message });
  }
});

// POST add item to cart
router.post('/add', authMiddleware, async (req: Request, res: Response) => {
  const userId = req.user?.id;
  const { productId, quantity } = req.body;

  if (!userId) {
    return res.status(401).json({ message: 'Unauthorized' });
  }
  if (!productId || !quantity || quantity <= 0) {
    return res.status(400).json({ message: 'Invalid product ID or quantity' });
  }

  try {
    const cartId = await getOrCreateCart(userId);

    // Get product price and stock
    const product = await new Promise((resolve, reject) => {
      db.get('SELECT name, price, stock FROM products WHERE id = ?', [productId], (err, row: { name: string, price: number, stock: number } | undefined) => {
        if (err) {
          return reject(err);
        }
        if (!row) {
          return reject(new Error('Product not found'));
        }
        resolve(row);
      });
    }) as { name: string, price: number, stock: number };

    const priceAtTime = product.price;

    // Check if item already in cart
    db.get('SELECT id, quantity FROM cart_items WHERE cart_id = ? AND product_id = ?', [cartId, productId], (err, row: { id: number, quantity: number } | undefined) => {
      if (err) {
        return res.status(500).json({ message: 'Database error', error: err.message });
      }

      if (row) {
        // Check if adding more quantity exceeds stock
        if (product.stock < (row.quantity + quantity)) {
          return res.status(400).json({ message: `Insufficient stock for ${product.name}. Available: ${product.stock}` });
        }
        // Update quantity
        db.run('UPDATE cart_items SET quantity = ? WHERE id = ?', [row.quantity + quantity, row.id], (err) => {
          if (err) {
            return res.status(500).json({ message: 'Failed to update cart item', error: err.message });
          }
          res.status(200).json({ message: 'Cart item quantity updated' });
        });
      } else {
        // Check if initial quantity exceeds stock
        if (product.stock < quantity) {
          return res.status(400).json({ message: `Insufficient stock for ${product.name}. Available: ${product.stock}` });
        }
        // Add new item
        db.run('INSERT INTO cart_items (cart_id, product_id, quantity, price_at_time) VALUES (?, ?, ?, ?)', [cartId, productId, quantity, priceAtTime], function (err) {
          if (err) {
            return res.status(500).json({ message: 'Failed to add item to cart', error: err.message });
          }
          res.status(201).json({ message: 'Item added to cart', cartItemId: this.lastID });
        });
      }
    });
  } catch (error: any) {
    res.status(500).json({ message: 'Failed to add item to cart', error: error.message });
  }
});

// PUT update item quantity in cart
router.put('/update/:productId', authMiddleware, async (req: Request, res: Response) => {
  const userId = req.user?.id;
  const productId = parseInt(req.params.productId);
  const { quantity } = req.body;

  if (!userId) {
    return res.status(401).json({ message: 'Unauthorized' });
  }
  if (isNaN(productId) || !quantity || quantity <= 0) {
    return res.status(400).json({ message: 'Invalid product ID or quantity' });
  }

  try {
    const cartId = await getOrCreateCart(userId);

    // Get product stock to check against
    const product = await new Promise((resolve, reject) => {
      db.get('SELECT name, stock FROM products WHERE id = ?', [productId], (err, row: { name: string, stock: number } | undefined) => {
        if (err) return reject(err);
        if (!row) return reject(new Error('Product not found'));
        resolve(row);
      });
    }) as { name: string, stock: number };

    if (product.stock < quantity) {
      return res.status(400).json({ message: `Insufficient stock for ${product.name}. Available: ${product.stock}` });
    }

    db.run('UPDATE cart_items SET quantity = ? WHERE cart_id = ? AND product_id = ?', [quantity, cartId, productId], function (err) {
      if (err) {
        return res.status(500).json({ message: 'Failed to update cart item', error: err.message });
      }
      if (this.changes === 0) {
        return res.status(404).json({ message: 'Cart item not found' });
      }
      res.status(200).json({ message: 'Cart item quantity updated' });
    });
  } catch (error: any) {
    res.status(500).json({ message: 'Failed to update cart item', error: error.message });
  }
});

// DELETE remove item from cart
router.delete('/remove/:productId', authMiddleware, async (req: Request, res: Response) => {
  const userId = req.user?.id;
  const productId = parseInt(req.params.productId);

  if (!userId) {
    return res.status(401).json({ message: 'Unauthorized' });
  }
  if (isNaN(productId)) {
    return res.status(400).json({ message: 'Invalid product ID' });
  }

  try {
    const cartId = await getOrCreateCart(userId);

    db.run('DELETE FROM cart_items WHERE cart_id = ? AND product_id = ?', [cartId, productId], function (err) {
      if (err) {
        return res.status(500).json({ message: 'Failed to remove cart item', error: err.message });
      }
      if (this.changes === 0) {
        return res.status(404).json({ message: 'Cart item not found' });
      }
      res.status(200).json({ message: 'Cart item removed' });
    });
  } catch (error: any) {
    res.status(500).json({ message: 'Failed to remove cart item', error: error.message });
  }
});

// POST checkout
router.post('/checkout', authMiddleware, async (req: Request, res: Response) => {
  const userId = req.user?.id;
  const { shippingAddress, paymentMethod } = req.body;

  if (!userId) {
    return res.status(401).json({ message: 'Unauthorized' });
  }
  if (!shippingAddress) {
    return res.status(400).json({ message: 'Shipping address is required.' });
  }

  let cartId: number;
  let cartItems: any[];

  // Start a database transaction
  db.serialize(() => {
    db.run('BEGIN TRANSACTION;');
  });

  try {
    cartId = await getOrCreateCart(userId);
    cartItems = await new Promise((resolve, reject) => {
      const sql = `
        SELECT ci.product_id, ci.quantity, ci.price_at_time, p.stock, p.name as product_name
        FROM cart_items ci
        JOIN products p ON ci.product_id = p.id
        WHERE ci.cart_id = ?
      `;
      db.all(sql, [cartId], (err, rows) => {
        if (err) {
          return reject(err);
        }
        resolve(rows);
      });
    });

    if (cartItems.length === 0) {
      db.run('ROLLBACK;');
      return res.status(400).json({ message: 'Cart is empty.' });
    }

    const totalAmount = cartItems.reduce((sum, item) => sum + (item.quantity * item.price_at_time), 0);

    // Create new order
    const orderId = await new Promise((resolve, reject) => {
      const orderSql = 'INSERT INTO orders (user_id, status, total_amount, shipping_address) VALUES (?, ?, ?, ?)';
      db.run(orderSql, [userId, 'pending', totalAmount, shippingAddress], function (err) {
        if (err) {
          return reject(err);
        }
        resolve(this.lastID);
      });
    });

    // Move cart items to order_items and decrement product stock
    const orderItemPromises = cartItems.map(item => {
      return new Promise((resolve, reject) => {
        // Check stock availability
        if (item.stock < item.quantity) {
          return reject(new Error(`Insufficient stock for product: ${item.product_name}. Available: ${item.stock}`));
        }

        const orderItemSql = 'INSERT INTO order_items (order_id, product_id, quantity, price_per_unit) VALUES (?, ?, ?, ?)';
        db.run(orderItemSql, [orderId, item.product_id, item.quantity, item.price_at_time], (err) => {
          if (err) {
            return reject(err);
          }
          // Decrement product stock
          db.run('UPDATE products SET stock = stock - ? WHERE id = ?', [item.quantity, item.product_id], (err) => {
            if (err) {
              return reject(err);
            }
            resolve(true);
          });
        });
      });
    });
    await Promise.all(orderItemPromises);

    // Clear user's cart
    await new Promise((resolve, reject) => {
      db.run('DELETE FROM cart_items WHERE cart_id = ?', [cartId], (err) => {
        if (err) {
          return reject(err);
        }
        resolve(true);
      });
    });

    db.run('COMMIT;'); // Commit the transaction
    res.status(201).json({ message: 'Order created successfully', orderId: orderId });

  } catch (error: any) {
    db.run('ROLLBACK;'); // Rollback on error
    res.status(500).json({ message: 'Failed to checkout', error: error.message });
  }
});

export default router;
