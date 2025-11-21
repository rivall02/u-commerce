// backend/src/database/seed.ts
import db from './index';
import fs from 'fs';
import path from 'path';
import bcrypt from 'bcryptjs'; // Import bcryptjs

// const shops = [
//   { id: 2, name: 'ByRhys', logo_image_url: '/assets/shops/byrhys-logo.jpg', banner_image_url: '/assets/shops/byrhys-banner.jpg', location: 'Kantin Gedung C', category: 'Aksesoris Fashion', description: 'Toko aksesoris fashion kekinian dengan harga terjangkau.', rating: 4.9 }
// ];

// No products or services seeded by default, they will be added by seller
const products: any[] = [];
const services: any[] = [];

async function seed() {
  db.serialize(async () => { // Use async here
    console.log('Seeding database...');

    // Drop tables to ensure fresh schema
    db.run(`DROP TABLE IF EXISTS order_items`);
    db.run(`DROP TABLE IF EXISTS orders`);
    db.run(`DROP TABLE IF EXISTS products`);
    db.run(`DROP TABLE IF EXISTS services`);
    db.run(`DROP TABLE IF EXISTS shops`);
    db.run(`DROP TABLE IF EXISTS users`);
    db.run(`DROP TABLE IF EXISTS carts`);
    db.run(`DROP TABLE IF EXISTS cart_items`);
    db.run(`DROP TABLE IF EXISTS addresses`);
    db.run(`DROP TABLE IF EXISTS reviews`);

    // Re-initialize schema
    const schema = fs.readFileSync(path.resolve(__dirname, '../../database/schema.sql'), 'utf8');
    db.exec(schema, async (err) => { // Use async here
      if (err) {
        console.error('Error re-initializing database schema during seed:', err.message);
        return;
      }
      console.log('Database schema re-initialized successfully during seed.');

      // Reset autoincrement counters
      db.run(`UPDATE sqlite_sequence SET seq = 0 WHERE name = 'shops'`);
      db.run(`UPDATE sqlite_sequence SET seq = 0 WHERE name = 'products'`);
      db.run(`UPDATE sqlite_sequence SET seq = 0 WHERE name = 'services'`);
      db.run(`UPDATE sqlite_sequence SET seq = 0 WHERE name = 'users'`);
      db.run(`UPDATE sqlite_sequence SET seq = 0 WHERE name = 'orders'`);
      db.run(`UPDATE sqlite_sequence SET seq = 0 WHERE name = 'order_items'`);
      db.run(`UPDATE sqlite_sequence SET seq = 0 WHERE name = 'carts'`);
      db.run(`UPDATE sqlite_sequence SET seq = 0 WHERE name = 'cart_items'`);
      db.run(`UPDATE sqlite_sequence SET seq = 0 WHERE name = 'addresses'`); // Add addresses to reset sequence
      db.run(`UPDATE sqlite_sequence SET seq = 0 WHERE name = 'reviews'`); // Add reviews to reset sequence

      // Seed Shops
      // const shopStmt = db.prepare("INSERT INTO shops (id, name, logo_image_url, banner_image_url, location, category, description, rating) VALUES (?, ?, ?, ?, ?, ?, ?, ?)");
      // shops.forEach(shop => {
      //   shopStmt.run(shop.id, shop.name, shop.logo_image_url, shop.banner_image_url, shop.location, shop.category, shop.description, shop.rating);
      // });
      // shopStmt.finalize();

      // Seed Users
      // const hashedPasswordBuyer = await bcrypt.hash('12345678', 10);
      // const hashedPasswordSeller = await bcrypt.hash('12345678', 10);

      const userStmt = db.prepare("INSERT INTO users (id, name, email, password, role) VALUES (?, ?, ?, ?, ?)"); // Added role
      // userStmt.run(1, 'Rivaldo', '12410056@student.unklab.ac.id', hashedPasswordBuyer, 'buyer'); // Assign buyer role
      // userStmt.run(2, 'By Rhys', 'byrhys@store.unklab.ac.id', hashedPasswordSeller, 'seller'); // Assign seller role
      userStmt.finalize();

      // Seed Products (empty for now)
      // const productStmt = db.prepare("INSERT INTO products (name, price, image_url, rating, shop_id, description, stock) VALUES (?, ?, ?, ?, ?, ?, ?)");
      // products.forEach(product => {
      //   productStmt.run(product.name, product.price, product.image_url, product.rating, product.shop_id, product.description, product.stock);
      // });
      // productStmt.finalize();

      // Seed Services (empty for now)
      // const serviceStmt = db.prepare("INSERT INTO services (name, category, image_url, rating, review_count, description, price, duration) VALUES (?, ?, ?, ?, ?, ?, ?, ?)");
      //     services.forEach(service => {
      //         serviceStmt.run(service.name, service.category, service.image_url, service.rating, service.review_count, service.description, service.price, service.duration);
      //     });      serviceStmt.finalize();

      console.log('Database seeded successfully!');
      // Close the database connection here, after all async operations are done
      db.close((err) => {
        if (err) {
          return console.error(err.message);
        }
        console.log('Closed the database connection.');
      });
    });
  });
}

// Run the seed function
seed();
