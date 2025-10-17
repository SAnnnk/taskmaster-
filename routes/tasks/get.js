const express = require("express");
const router = express.Router();
const db = require("../../db");

// GET /tasks?user_id=1
router.get("/", (req, res) => {
  const user_id = req.query.user_id;
  if (!user_id) return res.status(400).json({ error: "user_id is required" });

  db.all("SELECT * FROM Tasks WHERE user_id = ?", [user_id], (err, rows) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json(rows);
  });
});

module.exports = router;
