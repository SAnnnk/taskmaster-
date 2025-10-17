const express = require("express");
const router = express.Router();
const db = require("../../db");
router.post("/", (req, res) => {
  const { title, description = "", user_id, category_id = null, priority = "Medium", status = "Pending", due_date = null } = req.body;
  if (!title) return res.status(400).json({ error: "Title is required" });
  if (!user_id) return res.status(400).json({ error: "user_id is required" });

  const query = `INSERT INTO Tasks (title, description, user_id, category_id, priority, status, due_date) VALUES (?, ?, ?, ?, ?, ?, ?)`;
  db.run(query, [title, description, user_id, category_id, priority, status, due_date], function(err) {
    if (err) return res.status(500).json({ error: err.message });
    res.json({ task_id: this.lastID, title, description, user_id, category_id, priority, status, due_date });
  });
});

module.exports = router;
