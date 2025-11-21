import { Router, Request, Response } from 'express';
import bcrypt from 'bcryptjs'; // Import bcryptjs
import db from '../database';
import authMiddleware from '../middleware/auth';

const router = Router();

// Helper function to get shop ID for a user (assuming 1:1 for now)
const getShopIdForUser = async (userId: number): Promise<number | null> => {
  return new Promise((resolve, reject) => {
    db.get('SELECT id FROM shops WHERE id = ?', [userId], (err, row: { id: number } | undefined) => {
      if (err) return reject(err);
      resolve(row ? row.id : null);
    });
  });
};

// GET products for the logged-in seller
router.get('/products', authMiddleware, async (req: Request, res: Response) => {
  const userId = req.user?.id;
  if (!userId) {
    return res.status(401).json({ message: 'Unauthorized' });
  }

  const shopId = await getShopIdForUser(userId);
  if (!shopId) {
    return res.status(404).json({ message: 'Seller does not have a shop' });
  }

  try {
    const products = await new Promise<any[]>((resolve, reject) => {
      const sql = `
        SELECT id, name, price, promo_price, is_featured, image_url, rating, shop_id, description, stock FROM products
        WHERE shop_id = ?
        ORDER BY id DESC
      `;
      db.all(sql, [shopId], (err, rows) => {
        if (err) {
          return reject(err);
        }
        resolve(rows);
      });
    });
    res.json({ message: 'success', data: products });
  } catch (error: any) {
    res.status(500).json({ message: 'Failed to get seller products', error: error.message });
  }
});

// GET seller statistics
router.get('/stats', authMiddleware, async (req: Request, res: Response) => {
  const userId = req.user?.id;
  if (!userId) {
    return res.status(401).json({ message: 'Unauthorized' });
  }
  const shopId = await getShopIdForUser(userId);
  if (!shopId) {
    return res.status(404).json({ message: 'Seller does not have a shop' });
  }

  try {
    const totalRevenue = await new Promise<number>((resolve, reject) => {
      const fullSql = `
        SELECT SUM(oi.price_per_unit * oi.quantity) as totalRevenue
        FROM order_items oi
        JOIN products p ON oi.product_id = p.id
        JOIN orders o ON oi.order_id = o.id
        WHERE p.shop_id = ? AND o.status = 'delivered'
      `;
      db.get(fullSql, [shopId], (err, row: { totalRevenue: number }) => {
        if (err) return reject(err);
        resolve(row.totalRevenue || 0);
      });
    });

    const newOrders = await new Promise<number>((resolve, reject) => {
      const twentyFourHoursAgo = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
      const sql = `
        SELECT COUNT(DISTINCT o.id) as newOrders
        FROM orders o
        JOIN order_items oi ON o.id = oi.order_id
        JOIN products p ON oi.product_id = p.id
        WHERE p.shop_id = ? AND o.created_at >= ?
      `;
      db.get(sql, [shopId, twentyFourHoursAgo], (err, row: { newOrders: number }) => {
        if (err) return reject(err);
        resolve(row.newOrders || 0);
      });
    });

    const activeProducts = await new Promise<number>((resolve, reject) => {
      const sql = `SELECT COUNT(id) as activeProducts FROM products WHERE shop_id = ?`;
      db.get(sql, [shopId], (err, row: { activeProducts: number }) => {
        if (err) return reject(err);
        resolve(row.activeProducts || 0);
      });
    });

    const shopRating = await new Promise<number>((resolve, reject) => {
      const sql = `SELECT AVG(rating) as shopRating FROM products WHERE shop_id = ?`;
      db.get(sql, [shopId], (err, row: { shopRating: number }) => {
        if (err) return reject(err);
        resolve(parseFloat(row.shopRating?.toFixed(1)) || 0);
      });
    });

    res.json({
      message: 'success',
      data: {
        totalRevenue,
        newOrders,
        activeProducts,
        shopRating,
      }
    });

  } catch (error: any) {
    res.status(500).json({ message: 'Failed to get seller stats', error: error.message });
  }
});

// GET seller recent orders
router.get('/recent-orders', authMiddleware, async (req: Request, res: Response) => {
  const userId = req.user?.id;
  if (!userId) {
    return res.status(401).json({ message: 'Unauthorized' });
  }
  const shopId = await getShopIdForUser(userId);
  if (!shopId) {
    return res.status(404).json({ message: 'Seller does not have a shop' });
  }

  try {
    const recentOrders = await new Promise<any[]>((resolve, reject) => {
      const sql = `
        SELECT 
          o.id as order_id,
          o.status,
          o.total_amount,
          o.created_at,
          u.name as customer_name,
          p.name as product_name,
          oi.quantity,
          oi.price_per_unit
        FROM orders o
        JOIN order_items oi ON o.id = oi.order_id
        JOIN products p ON oi.product_id = p.id
        JOIN users u ON o.user_id = u.id
        WHERE p.shop_id = ?
        ORDER BY o.created_at DESC
        LIMIT 5
      `;
      db.all(sql, [shopId], (err, rows) => {
        if (err) return reject(err);
        resolve(rows);
      });
    });
    res.json({ message: 'success', data: recentOrders });
  } catch (error: any) {
    res.status(500).json({ message: 'Failed to get seller recent orders', error: error.message });
  }
});

// GET seller featured products
router.get('/featured-products', authMiddleware, async (req: Request, res: Response) => {
  const userId = req.user?.id;
  if (!userId) {
    return res.status(401).json({ message: 'Unauthorized' });
  }
  const shopId = await getShopIdForUser(userId);
  if (!shopId) {
    return res.status(404).json({ message: 'Seller does not have a shop' });
  }

  try {
    const featuredProducts = await new Promise<any[]>((resolve, reject) => {
      const sql = `
        SELECT id, name, price, image_url, stock FROM products
        WHERE shop_id = ? AND is_featured = 1
        ORDER BY id DESC
        LIMIT 3
      `;
      db.all(sql, [shopId], (err, rows) => {
        if (err) return reject(err);
        resolve(rows);
      });
    });
    res.json({ message: 'success', data: featuredProducts });
  } catch (error: any) {
    res.status(500).json({ message: 'Failed to get seller featured products', error: error.message });
  }
});

// GET all orders for the logged-in seller's shop
router.get('/orders', authMiddleware, async (req: Request, res: Response) => {
  const userId = req.user?.id;
  if (!userId) {
    return res.status(401).json({ message: 'Unauthorized' });
  }

  const shopId = await getShopIdForUser(userId);
  if (!shopId) {
    return res.status(404).json({ message: 'Seller does not have a shop' });
  }

  try {
    // Fetch all orders that contain items from this shop
    const orders = await new Promise<any[]>((resolve, reject) => {
      const sql = `
        SELECT DISTINCT o.id as order_id, o.status, o.total_amount, o.shipping_address, o.created_at, u.name as customer_name
        FROM orders o
        JOIN order_items oi ON o.id = oi.order_id
        JOIN products p ON oi.product_id = p.id
        JOIN users u ON o.user_id = u.id
        WHERE p.shop_id = ?
        ORDER BY o.created_at DESC
      `;
      db.all(sql, [shopId], (err, rows) => {
        if (err) return reject(err);
        resolve(rows);
      });
    });

    // For each order, fetch its items that belong to this shop
    const ordersWithItems = await Promise.all(orders.map(async (order) => {
      const items = await new Promise<any[]>((resolve, reject) => {
        const itemSql = `
          SELECT 
            oi.id as order_item_id,
            oi.product_id,
            oi.quantity,
            oi.price_per_unit,
            oi.status, -- Include item status
            p.name as product_name,
            p.image_url
          FROM order_items oi
          JOIN products p ON oi.product_id = p.id
          WHERE oi.order_id = ? AND p.shop_id = ?
        `;
        db.all(itemSql, [order.order_id, shopId], (err, rows) => {
          if (err) return reject(err);
          resolve(rows);
        });
      });
      return { ...order, items };
    }));

    res.json({ message: 'success', data: ordersWithItems });
  } catch (error: any) {
    res.status(500).json({ message: 'Failed to get seller orders', error: error.message });
  }
});

// PUT update status of a specific order item
router.put('/orders/:orderId/items/:orderItemId/status', authMiddleware, async (req: Request, res: Response) => {
  const userId = req.user?.id;
  const { orderId, orderItemId } = req.params;
  const { status } = req.body; // e.g., 'packed', 'shipped'

  if (!userId) {
    return res.status(401).json({ message: 'Unauthorized' });
  }
  if (!orderId || !orderItemId || !status) {
    return res.status(400).json({ message: 'Order ID, Order Item ID, and status are required.' });
  }

  const shopId = await getShopIdForUser(userId);
  if (!shopId) {
    return res.status(404).json({ message: 'Seller does not have a shop' });
  }

  // Validate status
  const validItemStatuses = ['pending', 'packed', 'shipped', 'delivered', 'cancelled'];
  if (!validItemStatuses.includes(status)) {
    return res.status(400).json({ message: 'Invalid item status provided.' });
  }

  try {
    // Verify that the order item belongs to a product from this seller's shop
    const itemVerification = await new Promise<any>((resolve, reject) => {
      const sql = `
        SELECT oi.id, p.shop_id
        FROM order_items oi
        JOIN products p ON oi.product_id = p.id
        WHERE oi.id = ? AND oi.order_id = ? AND p.shop_id = ?
      `;
      db.get(sql, [orderItemId, orderId, shopId], (err, row) => {
        if (err) return reject(err);
        resolve(row);
      });
    });

    if (!itemVerification) {
      return res.status(403).json({ message: 'Forbidden: Order item does not belong to your shop or order.' });
    }

    // Update the status of the specific order item
    await new Promise<void>((resolve, reject) => {
      db.run('UPDATE order_items SET status = ? WHERE id = ?', [status, orderItemId], function (err) {
        if (err) return reject(err);
        if (this.changes === 0) return reject(new Error('Order item not found or no changes made.'));
        resolve();
      });
    });

    // Re-evaluate overall order status
    await updateOverallOrderStatus(parseInt(orderId));

    res.status(200).json({ message: `Order item ${orderItemId} status updated to ${status}.` });

  } catch (error: any) {
    res.status(500).json({ message: 'Failed to update order item status', error: error.message });
  }
});

// PUT update overall order status
router.put('/orders/:orderId/status', authMiddleware, async (req: Request, res: Response) => {
  const userId = req.user?.id;
  const { orderId } = req.params;
  const { status } = req.body; // e.g., 'packed', 'shipped', 'delivered'

  if (!userId) {
    return res.status(401).json({ message: 'Unauthorized' });
  }
  if (!orderId || !status) {
    return res.status(400).json({ message: 'Order ID and status are required.' });
  }

  const shopId = await getShopIdForUser(userId);
  if (!shopId) {
    return res.status(404).json({ message: 'Seller does not have a shop' });
  }

  // Validate status
  const validOrderStatuses = ['pending', 'paid', 'shipped', 'delivered', 'cancelled'];
  if (!validOrderStatuses.includes(status)) {
    return res.status(400).json({ message: 'Invalid order status provided.' });
  }

  try {
    // Verify that the order contains at least one product from this seller's shop
    const orderVerification = await new Promise<any>((resolve, reject) => {
      const sql = `
        SELECT DISTINCT o.id
        FROM orders o
        JOIN order_items oi ON o.id = oi.order_id
        JOIN products p ON oi.product_id = p.id
        WHERE o.id = ? AND p.shop_id = ?
      `;
      db.get(sql, [orderId, shopId], (err, row) => {
        if (err) return reject(err);
        resolve(row);
      });
    });

    if (!orderVerification) {
      return res.status(403).json({ message: 'Forbidden: Order does not contain products from your shop.' });
    }

    // Update the overall order status
    await new Promise<void>((resolve, reject) => {
      db.run('UPDATE orders SET status = ? WHERE id = ?', [status, orderId], function (err) {
        if (err) return reject(err);
        if (this.changes === 0) return reject(new Error('Order not found or no changes made.'));
        resolve();
      });
    });

    res.status(200).json({ message: `Order ${orderId} status updated to ${status}.` });

  } catch (error: any) {
    res.status(500).json({ message: 'Failed to update order status', error: error.message });
  }
});

// PUT /api/seller/orders/:orderId/cancel - Cancel order items from a specific seller within an order
router.put('/orders/:orderId/cancel', authMiddleware, async (req: Request, res: Response) => {
  const userId = req.user?.id;
  const { orderId } = req.params;

  if (!userId) {
    return res.status(401).json({ message: 'Unauthorized' });
  }
  if (!orderId) {
    return res.status(400).json({ message: 'Order ID is required.' });
  }

  const shopId = await getShopIdForUser(userId);
  if (!shopId) {
    return res.status(404).json({ message: 'Seller does not have a shop' });
  }

  try {
    // Get all order items for this order that belong to this seller's shop
    const sellerOrderItems = await new Promise<any[]>((resolve, reject) => {
      const sql = `
        SELECT oi.id
        FROM order_items oi
        JOIN products p ON oi.product_id = p.id
        WHERE oi.order_id = ? AND p.shop_id = ?
      `;
      db.all(sql, [orderId, shopId], (err, rows) => {
        if (err) return reject(err);
        resolve(rows);
      });
    });

    if (sellerOrderItems.length === 0) {
      return res.status(403).json({ message: 'Forbidden: No items from your shop found in this order.' });
    }

    // Update status of these specific order items to 'cancelled'
    await new Promise<void>((resolve, reject) => {
      const itemIds = sellerOrderItems.map(item => item.id);
      const placeholders = itemIds.map(() => '?').join(',');
      const sql = `UPDATE order_items SET status = 'cancelled' WHERE id IN (${placeholders})`;
      db.run(sql, itemIds, function (err) {
        if (err) return reject(err);
        resolve();
      });
    });

    // Re-evaluate overall order status
    await updateOverallOrderStatus(parseInt(orderId));

    res.status(200).json({ message: `Order items from your shop in order ${orderId} have been cancelled.` });

  } catch (error: any) {
    res.status(500).json({ message: 'Failed to cancel order items', error: error.message });
  }
});

// DELETE seller's shop
router.delete('/shop', authMiddleware, async (req: Request, res: Response) => {
  const userId = req.user?.id;
  const { currentPassword } = req.body;

  if (!userId) {
    return res.status(401).json({ message: 'Unauthorized' });
  }
  if (!currentPassword) {
    return res.status(400).json({ message: 'Current password is required for shop deletion.' });
  }

  try {
    // Get user's current hashed password to verify
    const user = await new Promise<any>((resolve, reject) => {
      db.get('SELECT password FROM users WHERE id = ?', [userId], (err, row) => {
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

    // Get shop ID for the user
    const shopId = await getShopIdForUser(userId);
    if (!shopId) {
      return res.status(404).json({ message: 'Seller does not have a shop to delete.' });
    }

    // Start a transaction for cascading deletes
    await new Promise<void>((resolve, reject) => {
      db.serialize(() => {
        db.run('BEGIN TRANSACTION;');

        // Delete products associated with the shop
        db.run('DELETE FROM products WHERE shop_id = ?', [shopId]);

        // Delete the shop itself
        db.run('DELETE FROM shops WHERE id = ?', [shopId], function (err) {
          if (err) {
            db.run('ROLLBACK;');
            return reject(err);
          }
          db.run('COMMIT;');
          resolve();
        });
      });
    });

    res.status(200).json({ message: 'Shop and associated products deleted successfully.' });

  } catch (error: any) {
    res.status(500).json({ message: 'Failed to delete shop', error: error.message });
  }
});

// Helper function to update overall order status based on item statuses
async function updateOverallOrderStatus(orderId: number) {
  const orderItems = await new Promise<any[]>((resolve, reject) => {
    db.all('SELECT status FROM order_items WHERE order_id = ?', [orderId], (err, rows) => {
      if (err) return reject(err);
      resolve(rows);
    });
  });

  if (orderItems.length === 0) {
    // No items left, perhaps cancel the order or handle as appropriate
    await new Promise<void>((resolve, reject) => {
      db.run('UPDATE orders SET status = "cancelled" WHERE id = ?', [orderId], function (err) {
        if (err) return reject(err);
        resolve();
      });
    });
    return;
  }

  const allCancelled = orderItems.every(item => item.status === 'cancelled');
  const allDelivered = orderItems.every(item => item.status === 'delivered');
  const allShipped = orderItems.every(item => item.status === 'shipped' || item.status === 'delivered');
  const allPaid = orderItems.every(item => item.status === 'paid' || item.status === 'shipped' || item.status === 'delivered');

  let newOrderStatus = 'pending';
  if (allCancelled) {
    newOrderStatus = 'cancelled';
  } else if (allDelivered) {
    newOrderStatus = 'delivered';
  } else if (allShipped) {
    newOrderStatus = 'shipped';
  } else if (allPaid) {
    newOrderStatus = 'paid';
  }

  await new Promise<void>((resolve, reject) => {
    db.run('UPDATE orders SET status = ? WHERE id = ?', [newOrderStatus, orderId], function (err) {
      if (err) return reject(err);
      resolve();
    });
  });
}

export default router;
