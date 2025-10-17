const express = require("express");
const router = express.Router();
const db = require("../../db");

// Get all stats
router.get("/", (req, res) => {
  db.all("SELECT * FROM TaskStats", [], (err, rows) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json(rows);
  });
});

// Create stat (normally generated automatically, but we allow manual insert)
router.post("/", (req, res) => {
  const { user_id, total_tasks, completed_tasks, overdue_tasks } = req.body;
  if (!user_id) return res.status(400).json({ error: "Missing user_id" });

  db.run(
    "INSERT INTO TaskStats (user_id, total_tasks, completed_tasks, overdue_tasks) VALUES (?, ?, ?, ?)",
    [user_id, total_tasks || 0, completed_tasks || 0, overdue_tasks || 0],
    function (err) {
      if (err) return res.status(500).json({ error: err.message });
      res.json({ id: this.lastID, user_id, total_tasks, completed_tasks, overdue_tasks });
    }
  );
});

// Update stats
router.put("/:id", (req, res) => {
  const { total_tasks, completed_tasks, overdue_tasks } = req.body;
  db.run(
    "UPDATE TaskStats SET total_tasks=?, completed_tasks=?, overdue_tasks=?, last_updated=CURRENT_TIMESTAMP WHERE stat_id=?",
    [total_tasks, completed_tasks, overdue_tasks, req.params.id],
    function (err) {
      if (err) return res.status(500).json({ error: err.message });
      res.json({ updated: this.changes });
    }
  );
});

// Delete stats
router.delete("/:id", (req, res) => {
  db.run("DELETE FROM TaskStats WHERE stat_id=?", req.params.id, function (err) {
    if (err) return res.status(500).json({ error: err.message });
    res.json({ deleted: this.changes });
  });
});

module.exports = router;
