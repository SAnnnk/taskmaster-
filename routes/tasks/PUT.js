// routes/tasks/index.js (or wherever your tasks routes are)
const express = require("express");
const router = express.Router();
const db = require("../../db");
const { promisify } = require("util");

const dbRun = promisify(db.run).bind(db);
const dbGet = promisify(db.get).bind(db);

// Update task
router.put("/:task_id", async (req, res) => {
  const { task_id } = req.params;
  const { title, description, status, priority, category_id, due_date } = req.body;

  try {
    // Determine completed_at
    let completed_at = null;
    if (status === "Completed") {
      // If previously completed_at is null, set to now
      const task = await dbGet("SELECT completed_at FROM Tasks WHERE task_id = ?", [task_id]);
      if (!task.completed_at) completed_at = new Date().toISOString();
      else completed_at = task.completed_at; // keep existing date
    }

    // Update task
    await dbRun(`
      UPDATE Tasks
      SET title = ?, description = ?, status = ?, priority = ?, category_id = ?, due_date = ?, completed_at = ?
      WHERE task_id = ?
    `, [title, description, status, priority, category_id, due_date, completed_at, task_id]);

    res.json({ message: "Task updated successfully" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
