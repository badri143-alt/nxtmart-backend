// routes/orders.js
const express = require("express");
const router = express.Router();
const { db } = require("../db");
const { authMiddleware, adminOnly } = require("../middleware/auth");

// GET /orders (user's orders)
router.get("/", authMiddleware, (req, res) => {
  const userId = req.user.id;
  db.all("SELECT * FROM orders WHERE user_id = ? ORDER BY created_at DESC", [userId], (err, orders) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json(orders);
  });
});

// GET /orders/:id/items
router.get("/:id/items", authMiddleware, (req, res) => {
  const orderId = req.params.id;
  db.all(
    "SELECT oi.*, p.name, p.description FROM order_items oi JOIN products p ON p.id = oi.product_id WHERE oi.order_id = ?",
    [orderId],
    (err, items) => {
      if (err) return res.status(500).json({ error: err.message });
      res.json(items);
    }
  );
});

// Admin: GET /orders/all
router.get("/admin/all", authMiddleware, adminOnly, (req, res) => {
  db.all("SELECT * FROM orders ORDER BY created_at DESC", [], (err, orders) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json(orders);
  });
});

// Admin: Update order status
router.put("/:id/status", authMiddleware, adminOnly, (req, res) => {
  const id = req.params.id;
  const { status } = req.body;
  db.run("UPDATE orders SET status = ? WHERE id = ?", [status || "pending", id], function (err) {
    if (err) return res.status(500).json({ error: err.message });
    if (this.changes === 0) return res.status(404).json({ error: "Order not found" });
    res.json({ success: true });
  });
});

module.exports = router;
