// routes/products.js
const express = require("express");
const router = express.Router();
const { db } = require("../db");
const { authMiddleware, adminOnly } = require("../middleware/auth");

// GET /products  (supports optional ?q=search & ?category=)
router.get("/", (req, res) => {
  const q = req.query.q;
  const category = req.query.category;
  let sql = "SELECT * FROM products";
  const params = [];
  if (q || category) {
    sql += " WHERE ";
    const clauses = [];
    if (q) {
      clauses.push("(name LIKE ? OR description LIKE ?)");
      params.push(`%${q}%`, `%${q}%`);
    }
    if (category) {
      clauses.push("category = ?");
      params.push(category);
    }
    sql += clauses.join(" AND ");
  }
  db.all(sql, params, (err, rows) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json(rows);
  });
});

// GET /products/:id
router.get("/:id", (req, res) => {
  db.get("SELECT * FROM products WHERE id = ?", [req.params.id], (err, row) => {
    if (err) return res.status(500).json({ error: err.message });
    if (!row) return res.status(404).json({ error: "Product not found" });
    res.json(row);
  });
});

// POST /products  (admin only)
router.post("/", authMiddleware, adminOnly, (req, res) => {
  const { name, description, price, category, image } = req.body;
  db.run(
    "INSERT INTO products (name, description, price, category, image) VALUES (?,?,?,?,?)",
    [name, description || "", price || 0, category || "", image || ""],
    function (err) {
      if (err) return res.status(500).json({ error: err.message });
      db.get("SELECT * FROM products WHERE id = ?", [this.lastID], (err, row) => {
        if (err) return res.status(500).json({ error: err.message });
        res.status(201).json(row);
      });
    }
  );
});

// PUT /products/:id  (admin only)
router.put("/:id", authMiddleware, adminOnly, (req, res) => {
  const { name, description, price, category, image } = req.body;
  const id = req.params.id;
  db.run(
    "UPDATE products SET name=?, description=?, price=?, category=?, image=? WHERE id=?",
    [name, description || "", price || 0, category || "", image || "", id],
    function (err) {
      if (err) return res.status(500).json({ error: err.message });
      if (this.changes === 0) return res.status(404).json({ error: "Product not found" });
      db.get("SELECT * FROM products WHERE id = ?", [id], (err, row) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json(row);
      });
    }
  );
});

// DELETE /products/:id  (admin only)
router.delete("/:id", authMiddleware, adminOnly, (req, res) => {
  db.run("DELETE FROM products WHERE id = ?", [req.params.id], function (err) {
    if (err) return res.status(500).json({ error: err.message });
    if (this.changes === 0) return res.status(404).json({ error: "Product not found" });
    res.json({ success: true });
  });
});

module.exports = router;
