// routes/cart.js
const express = require("express");
const router = express.Router();
const { db } = require("../db");
const { authMiddleware } = require("../middleware/auth");

// Helper: get or create cart for user
function getOrCreateCart(userId, cb) {
  db.get("SELECT * FROM carts WHERE user_id = ?", [userId], (err, cart) => {
    if (err) return cb(err);
    if (cart) return cb(null, cart);
    db.run("INSERT INTO carts (user_id) VALUES (?)", [userId], function (err) {
      if (err) return cb(err);
      db.get("SELECT * FROM carts WHERE id = ?", [this.lastID], (err, newCart) => cb(err, newCart));
    });
  });
}

// GET /cart
router.get("/", authMiddleware, (req, res) => {
  const userId = req.user.id;
  getOrCreateCart(userId, (err, cart) => {
    if (err) return res.status(500).json({ error: err.message });
    db.all(
      `SELECT ci.id as cart_item_id, p.*, ci.quantity FROM cart_items ci
       JOIN products p ON p.id = ci.product_id
       WHERE ci.cart_id = ?`,
      [cart.id],
      (err, items) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json({ cart_id: cart.id, items });
      }
    );
  });
});

// POST /cart/add  { product_id, quantity }
router.post("/add", authMiddleware, (req, res) => {
  const userId = req.user.id;
  const { product_id, quantity } = req.body;
  if (!product_id) return res.status(400).json({ error: "product_id required" });
  const qty = parseInt(quantity) || 1;

  getOrCreateCart(userId, (err, cart) => {
    if (err) return res.status(500).json({ error: err.message });
    // check if item exists
    db.get("SELECT * FROM cart_items WHERE cart_id = ? AND product_id = ?", [cart.id, product_id], (err, row) => {
      if (err) return res.status(500).json({ error: err.message });
      if (row) {
        db.run("UPDATE cart_items SET quantity = quantity + ? WHERE id = ?", [qty, row.id], function (err) {
          if (err) return res.status(500).json({ error: err.message });
          res.json({ success: true });
        });
      } else {
        db.run("INSERT INTO cart_items (cart_id, product_id, quantity) VALUES (?,?,?)", [cart.id, product_id, qty], function (err) {
          if (err) return res.status(500).json({ error: err.message });
          res.json({ success: true, cart_item_id: this.lastID });
        });
      }
    });
  });
});

// POST /cart/remove { cart_item_id }
router.post("/remove", authMiddleware, (req, res) => {
  const { cart_item_id } = req.body;
  if (!cart_item_id) return res.status(400).json({ error: "cart_item_id required" });
  db.run("DELETE FROM cart_items WHERE id = ?", [cart_item_id], function (err) {
    if (err) return res.status(500).json({ error: err.message });
    res.json({ success: true });
  });
});

// POST /cart/checkout
router.post("/checkout", authMiddleware, (req, res) => {
  const userId = req.user.id;
  getOrCreateCart(userId, (err, cart) => {
    if (err) return res.status(500).json({ error: err.message });
    // gather items
    db.all(
      `SELECT p.id as product_id, p.price, ci.quantity FROM cart_items ci JOIN products p ON p.id = ci.product_id WHERE ci.cart_id = ?`,
      [cart.id],
      (err, items) => {
        if (err) return res.status(500).json({ error: err.message });
        if (!items || items.length === 0) return res.status(400).json({ error: "Cart is empty" });

        const total = items.reduce((s, it) => s + it.price * it.quantity, 0.0);
        // create order
        db.run("INSERT INTO orders (user_id, total, status) VALUES (?,?,?)", [userId, total, "placed"], function (err) {
          if (err) return res.status(500).json({ error: err.message });
          const orderId = this.lastID;
          const stmt = db.prepare("INSERT INTO order_items (order_id, product_id, quantity, price) VALUES (?,?,?,?)");
          items.forEach(it => stmt.run([orderId, it.product_id, it.quantity, it.price]));
          stmt.finalize(err => {
            if (err) return res.status(500).json({ error: err.message });
            // clear cart items
            db.run("DELETE FROM cart_items WHERE cart_id = ?", [cart.id], (err) => {
              if (err) return res.status(500).json({ error: err.message });
              res.json({ success: true, order_id: orderId, total });
            });
          });
        });
      }
    );
  });
});

module.exports = router;
