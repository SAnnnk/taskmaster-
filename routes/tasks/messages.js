const express = require("express");
const router = express.Router();
const db = require("../../db");

// ---------------- GET MESSAGES FOR A USER ----------------
router.get("/", (req, res) => {
  const userId = req.query.user_id;
  if (!userId) return res.status(400).json({ error: "user_id is required" });

  db.all(
    "SELECT message_id, user_id, title, description, is_read, created_at FROM Messages WHERE user_id=? ORDER BY created_at DESC",
    [userId],
    (err, rows) => {
      if (err) return res.status(500).json({ error: err.message });
      res.json(rows);
    }
  );
});

// ---------------- CREATE A NEW MESSAGE ----------------
router.post("/", (req, res) => {
  const { user_id, title, description, is_read } = req.body;
  if (!user_id || !title) return res.status(400).json({ error: "Missing required fields" });

  db.run(
    "INSERT INTO Messages (user_id, title, description, is_read) VALUES (?, ?, ?, ?)",
    [user_id, title, description || "", is_read || 0],
    function (err) {
      if (err) return res.status(500).json({ error: err.message });
      res.json({ message_id: this.lastID, user_id, title });
    }
  );
});

// ---------------- UPDATE A MESSAGE ----------------
router.put("/:id", (req, res) => {
  const { title, description, is_read } = req.body;
  db.run(
    "UPDATE Messages SET title=?, description=?, is_read=? WHERE message_id=?",
    [title, description, is_read, req.params.id],
    function (err) {
      if (err) return res.status(500).json({ error: err.message });
      res.json({ updated: this.changes });
    }
  );
});

// ---------------- DELETE A MESSAGE ----------------
router.delete("/:id", (req, res) => {
  db.run(
    "DELETE FROM Messages WHERE message_id=?",
    [req.params.id],
    function (err) {
      if (err) return res.status(500).json({ error: err.message });
      res.json({ deleted: this.changes });
    }
  );
});

module.exports = router;
