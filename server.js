// server.js
const express = require("express");
const bodyParser = require("body-parser");
const { init } = require("./db");
require("dotenv").config();

const app = express();
const PORT = process.env.PORT || 4000;

app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));

// init DB (create tables + seed)
init();

// routes
app.get("/", (req, res) => res.send({ message: "Nxt Mart Backend is up. See /docs (not implemented) or use /products, /auth" }));

app.use("/auth", require("./routes/auth"));
app.use("/products", require("./routes/products"));
app.use("/cart", require("./routes/cart"));
app.use("/orders", require("./routes/orders"));

// generic 404
app.use((req, res) => res.status(404).json({ error: "Endpoint not found" }));

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
