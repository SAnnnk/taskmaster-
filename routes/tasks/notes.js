const express = require("express");
const router = express.Router();
const db = require("../../db");

// Get all notes
router.get("/", (req, res) => {
  db.all("SELECT * FROM Notes", [], (err, rows) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json(rows);
  });
});

// Create note
router.post("/", (req, res) => {
  const { task_id, content } = req.body;
  if (!task_id || !content) return res.status(400).json({ error: "Missing fields" });

  db.run(
    "INSERT INTO Notes (task_id, content) VALUES (?, ?)",
    [task_id, content],
    function (err) {
      if (err) return res.status(500).json({ error: err.message });
      res.json({ id: this.lastID, task_id, content });
    }
  );
});

// Update note
router.put("/:id", (req, res) => {
  const { content } = req.body;
  db.run(
    "UPDATE Notes SET content=? WHERE note_id=?",
    [content, req.params.id],
    function (err) {
      if (err) return res.status(500).json({ error: err.message });
      res.json({ updated: this.changes });
    }
  );
});

// Delete note
router.delete("/:id", (req, res) => {
  db.run("DELETE FROM Notes WHERE note_id=?", req.params.id, function (err) {
    if (err) return res.status(500).json({ error: err.message });
    res.json({ deleted: this.changes });
  });
});

module.exports = router;
