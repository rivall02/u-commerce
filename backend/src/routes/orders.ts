import { Router, Request, Response } from 'express';
import db from '../database';
import authMiddleware from '../middleware/auth';

const router = Router();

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

// GET user's orders with detailed items
router.get('/', authMiddleware, async (req: Request, res: Response) => {
  const userId = req.user?.id;
  if (!userId) {
    return res.status(401).json({ message: 'Unauthorized' });
  }

  try {
    const orders = await new Promise<any[]>((resolve, reject) => {
      const sql = `
        SELECT 
          o.id as order_id,
          o.status,
          o.total_amount,
          o.shipping_address,
          o.created_at
        FROM orders o
        WHERE o.user_id = ?
        ORDER BY o.created_at DESC
      `;
      db.all(sql, [userId], (err, rows) => {
        if (err) {
          return reject(err);
        }
        resolve(rows);
      });
    });

    // For each order, fetch its items
    const ordersWithItems = await Promise.all(orders.map(async (order) => {
      const items = await new Promise<any[]>((resolve, reject) => {
        const itemSql = `
          SELECT 
            oi.id as order_item_id,
            oi.product_id,
            oi.quantity,
            oi.price_per_unit,
            p.name as product_name,
            p.image_url,
            s.name as shop_name
          FROM order_items oi
          JOIN products p ON oi.product_id = p.id
          JOIN shops s ON p.shop_id = s.id
          WHERE oi.order_id = ?
        `;
        db.all(itemSql, [order.order_id], (err, rows) => {
          if (err) return reject(err);
          resolve(rows);
        });
      });
      // Derive overall order status from item statuses
      const allCancelled = items.every(item => item.status === 'cancelled');
      const allDelivered = items.every(item => item.status === 'delivered');
      const allShipped = items.every(item => item.status === 'shipped' || item.status === 'delivered');
      const allPaid = items.every(item => item.status === 'paid' || item.status === 'shipped' || item.status === 'delivered');

      let derivedOrderStatus = 'pending';
      if (allCancelled) {
        derivedOrderStatus = 'cancelled';
      } else if (allDelivered) {
        derivedOrderStatus = 'delivered';
      } else if (allShipped) {
        derivedOrderStatus = 'shipped';
      } else if (allPaid) {
        derivedOrderStatus = 'paid';
      }
      return { ...order, status: derivedOrderStatus, items };
    }));

    res.json({ message: 'success', data: ordersWithItems });
  } catch (error: any) {
    res.status(500).json({ message: 'Failed to get orders', error: error.message });
  }
});

// PUT cancel an order
router.put('/:id/cancel', authMiddleware, async (req: Request, res: Response) => {
  const userId = req.user?.id;
  const orderId = parseInt(req.params.id);

  if (!userId) {
    return res.status(401).json({ message: 'Unauthorized' });
  }
  if (isNaN(orderId)) {
    return res.status(400).json({ message: 'Invalid order ID' });
  }

  try {
    // Verify order exists and belongs to user and is pending
    const order = await new Promise<any>((resolve, reject) => {
      db.get('SELECT id, user_id, status FROM orders WHERE id = ?', [orderId], (err, row) => {
        if (err) return reject(err);
        resolve(row);
      });
    });

    if (!order) {
      return res.status(404).json({ message: 'Order not found' });
    }
    if (order.user_id !== userId) {
      return res.status(403).json({ message: 'Forbidden: Order does not belong to user' });
    }
    if (order.status !== 'pending') {
      return res.status(400).json({ message: `Order cannot be cancelled. Current status: ${order.status}` });
    }

    // Update all order items status to cancelled
    await new Promise<void>((resolve, reject) => {
      db.run('UPDATE order_items SET status = ? WHERE order_id = ?', ['cancelled', orderId], function (err) {
        if (err) return reject(err);
        resolve();
      });
    });

    // Re-evaluate overall order status
    await updateOverallOrderStatus(orderId);

    res.status(200).json({ message: 'Order cancelled successfully' });

  } catch (error: any) {
    res.status(500).json({ message: 'Failed to cancel order', error: error.message });
  }
});

export default router;
