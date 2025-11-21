import express, { Express, Request, Response } from 'express';
import cors from 'cors';
import path from 'path';
import db from './database';

import productsRouter from './routes/products';
import servicesRouter from './routes/services';
import shopsRouter from './routes/shops';
import authRouter from './routes/auth';
import cartRouter from './routes/cart';
import ordersRouter from './routes/orders';
import sellerRouter from './routes/seller';
import notificationsRouter from './routes/notifications';
import addressesRouter from './routes/addresses'; // Use addresses router
import reviewsRouter from './routes/reviews'; // Import reviews router

const app: Express = express();
const port = process.env.PORT || 3001;

app.use(cors());
app.use(express.json());

// Serve uploaded files statically
app.use('/uploads', express.static('uploads'));

// Statically serve assets
const assetsPath = process.env.NODE_ENV === 'production'
  ? path.join(__dirname, '../../frontend/dist/assets')
  : path.join(__dirname, '../../frontend/src/assets');
app.use('/assets', express.static(assetsPath));


// API Routes
app.use('/api/products', productsRouter);
app.use('/api/services', servicesRouter);
app.use('/api/shops', shopsRouter);
app.use('/api/auth', authRouter);
app.use('/api/cart', cartRouter);
app.use('/api/orders', ordersRouter);
app.use('/api/seller', sellerRouter);
app.use('/api/notifications', notificationsRouter);
app.use('/api/addresses', addressesRouter); // Use addresses router
app.use('/api/reviews', reviewsRouter); // Use reviews router

app.get('/', (req: Request, res: Response) => {
  res.send('U-Commerce Backend is running!');
});

app.listen(port, () => {
  console.log(`[server]: Server is running at http://localhost:${port}`);
});
