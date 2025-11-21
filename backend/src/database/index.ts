import sqlite3 from 'sqlite3';
import fs from 'fs';
import path from 'path';

const verboseSqlite = sqlite3.verbose();
const dbPath = path.resolve(__dirname, '../../database/db.sqlite');
const schemaPath = path.resolve(__dirname, '../../database/schema.sql');

// Buat direktori jika belum ada
const dbDir = path.dirname(dbPath);
if (!fs.existsSync(dbDir)) {
  fs.mkdirSync(dbDir, { recursive: true });
}

const db = new verboseSqlite.Database(dbPath, (err) => {
  if (err) {
    console.error('Error opening database:', err.message);
  } else {
    console.log('Connected to the SQLite database.');
    initializeDb();
  }
});

function initializeDb() {
  const schema = fs.readFileSync(schemaPath, 'utf8');
  db.exec(schema, (err) => {
    if (err) {
      console.error('Error initializing database schema:', err.message);
    } else {
      console.log('Database schema initialized successfully.');
    }
  });
}

export default db;
