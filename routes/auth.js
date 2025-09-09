// routes/auth.js
const express = require("express");
const router = express.Router();
const bcrypt = require("bcrypt");
const { db } = require("../db");
const { generateToken } = require("../middleware/auth");

router.post("/register", (req, res) => {
  const { name, email, password } = req.body;
  if (!email || !password) return res.status(400).json({ error: "email & password required" });

  const saltRounds = 10;
  bcrypt.hash(password, saltRounds, (err, hash) => {
    if (err) return res.status(500).json({ error: "Server error" });

    const q = "INSERT INTO users (name, email, password) VALUES (?,?,?)";
    db.run(q, [name || "User", email, hash], function (err) {
      if (err) {
        if (err.message && err.message.includes("UNIQUE constraint failed")) {
          return res.status(400).json({ error: "Email already registered" });
        }
        return res.status(500).json({ error: err.message });
      }
      const user = { id: this.lastID, email, role: "user" };
      const token = generateToken(user);
      res.json({ user: { id: user.id, email: user.email }, token });
    });
  });
});

router.post("/login", (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) return res.status(400).json({ error: "email & password required" });

  db.get("SELECT id, name, email, password, role FROM users WHERE email = ?", [email], (err, row) => {
    if (err) return res.status(500).json({ error: err.message });
    if (!row) return res.status(400).json({ error: "Invalid credentials" });

    bcrypt.compare(password, row.password, (err, result) => {
      if (err) return res.status(500).json({ error: "Server error" });
      if (!result) return res.status(400).json({ error: "Invalid credentials" });

      const user = { id: row.id, email: row.email, role: row.role };
      const token = generateToken(user);
      res.json({ user: { id: user.id, name: row.name, email: row.email, role: row.role }, token });
    });
  });
});

module.exports = router;
