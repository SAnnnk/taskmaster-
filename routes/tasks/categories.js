const express = require("express");
const router = express.Router();
const db = require("../../db");

// Get all categories
router.get("/", (req, res) => {
  const user_id = req.query.user_id;
  if (!user_id) return res.status(400).json({ error: "user_id is required" });

  const sql = `SELECT category_id, name FROM Categories WHERE user_id = ?`;
  db.all(sql, [user_id], (err, rows) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json(rows);
  });
});

// Create category
router.post("/", (req, res) => {
  const { user_id, name, description } = req.body;
  db.run(
    "INSERT INTO Categories (user_id, name, description) VALUES (?, ?, ?)",
    [user_id, name, description],
    function (err) {
      if (err) return res.status(500).json({ error: err.message });
      res.json({ id: this.lastID, name, description });
    }
  );
});

// Update category
router.put("/:id", (req, res) => {
  const { name, description } = req.body;
  db.run(
    "UPDATE Categories SET name=?, description=? WHERE category_id=?",
    [name, description, req.params.id],
    function (err) {
      if (err) return res.status(500).json({ error: err.message });
      res.json({ updated: this.changes });
    }
  );
});

// Delete category
router.delete("/:id", (req, res) => {
  db.run("DELETE FROM Categories WHERE category_id=?", req.params.id, function (err) {
    if (err) return res.status(500).json({ error: err.message });
    res.json({ deleted: this.changes });
  });
});

module.exports = router;
