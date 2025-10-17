const express = require("express");
const router = express.Router();
const db = require("../../db");

router.delete("/:id", (req, res) => {
  const { id } = req.params;
  db.run(`DELETE FROM Tasks WHERE task_id=?`, [id], function(err) {
    if (err) return res.status(500).json({ error: err.message });
    res.json({ message: "Task deleted" });
  });
});
module.exports = router;
