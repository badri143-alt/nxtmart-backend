// db.js
const sqlite3 = require("sqlite3").verbose();
const path = require("path");
const fs = require("fs");
require("dotenv").config();

const DB_FILE = process.env.DB_FILE || path.join(__dirname, "data", "nxtmart.sqlite3");

// ensure data folder exists
const dataDir = path.dirname(DB_FILE);
if (!fs.existsSync(dataDir)) fs.mkdirSync(dataDir, { recursive: true });

const db = new sqlite3.Database(DB_FILE, (err) => {
  if (err) {
    console.error("Failed to connect to DB:", err.message);
    process.exit(1);
  }
  console.log("Connected to SQLite DB:", DB_FILE);
});

// initialize tables
const init = () => {
  db.serialize(() => {
    // users
    db.run(`CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT,
      email TEXT UNIQUE,
      password TEXT,
      role TEXT DEFAULT 'user',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )`);

    // products
    db.run(`CREATE TABLE IF NOT EXISTS products (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT,
      description TEXT,
      price REAL,
      category TEXT,
      image TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )`);

    // carts (each user has one cart, items stored in cart_items)
    db.run(`CREATE TABLE IF NOT EXISTS carts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY(user_id) REFERENCES users(id)
    )`);

    db.run(`CREATE TABLE IF NOT EXISTS cart_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      cart_id INTEGER,
      product_id INTEGER,
      quantity INTEGER DEFAULT 1,
      FOREIGN KEY(cart_id) REFERENCES carts(id),
      FOREIGN KEY(product_id) REFERENCES products(id)
    )`);

    // orders
    db.run(`CREATE TABLE IF NOT EXISTS orders (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER,
      total REAL,
      status TEXT DEFAULT 'pending',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY(user_id) REFERENCES users(id)
    )`);

    db.run(`CREATE TABLE IF NOT EXISTS order_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      order_id INTEGER,
      product_id INTEGER,
      quantity INTEGER,
      price REAL,
      FOREIGN KEY(order_id) REFERENCES orders(id),
      FOREIGN KEY(product_id) REFERENCES products(id)
    )`);

    // seed admin + sample data if not exists (reads credentials from .env)
    db.get("SELECT COUNT(*) as count FROM users", (err, row) => {
      if (err) return console.error(err);
      if (row.count === 0) {
        const bcrypt = require("bcrypt");
        const saltRounds = 10;

        const adminEmail = process.env.ADMIN_EMAIL || "admin@nxtmart.com";
        const adminPassword = process.env.ADMIN_PASSWORD || "admin@123";

        const userEmail = process.env.USER_EMAIL || "badri@nxtmart.com";
        const userPassword = process.env.USER_PASSWORD || "badri@2021";

        bcrypt.hash(adminPassword, saltRounds, (err, adminHash) => {
          if (err) throw err;
          db.run(
            "INSERT INTO users (name, email, password, role) VALUES (?,?,?,?)",
            ["Admin", adminEmail, adminHash, "admin"]
          );
        });

        bcrypt.hash(userPassword, saltRounds, (err, userHash) => {
          if (err) throw err;
          db.run(
            "INSERT INTO users (name, email, password, role) VALUES (?,?,?,?)",
            ["Badri", userEmail, userHash, "user"]
          );
        });
      }
    });


    db.get("SELECT COUNT(*) as count FROM products", (err, row) => {
      if (err) return console.error(err);
      if (row.count === 0) {
        const stmt = db.prepare("INSERT INTO products (name, description, price, category, image) VALUES (?,?,?,?,?)");
        const sampleProducts = [
          ["Wireless Headphones", "High-quality wireless headphones", 59.99, "electronics", ""],
          ["Running Shoes", "Comfortable running shoes", 79.99, "fashion", ""],
          ["Coffee Maker", "12-cup coffee maker", 39.99, "home", ""],
          ["Smart Watch", "Fitness tracking smart watch", 129.99, "electronics", ""]
        ];
        sampleProducts.forEach(p => stmt.run(p));
        stmt.finalize();
      }
    });

    console.log("DB initialization complete (tables + seed).");
  });
};

module.exports = { db, init };
