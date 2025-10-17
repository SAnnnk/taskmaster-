const express = require("express");
const router = express.Router();
const db = require("../../db");
const { promisify } = require("util");

const dbGet = promisify(db.get).bind(db);
const dbAll = promisify(db.all).bind(db);

router.get("/:user_id", async (req, res) => {
  const user_id = req.params.user_id;

  try {
    const stats = {
      tasksCompleted: 0,
      tasksOverdue: 0,
      avgCompletion: 0,
      completion30Days: 0,
      completed_prev_30: 0,
      categories: [],
      totalTasks: 0,
    };

    const [
      completed,
      overdue,
      avgTime,
      last30,
      prev30,
      categories
    ] = await Promise.all([
      dbGet(`SELECT COUNT(*) AS count FROM Tasks WHERE LOWER(status) = 'completed' AND user_id = ?`, [user_id]),
      dbGet(`SELECT COUNT(*) AS count FROM Tasks WHERE LOWER(status) != 'completed' AND user_id = ?`, [user_id]),
      dbGet(`SELECT AVG(julianday(completed_at) - julianday(created_at)) AS avgTime FROM Tasks WHERE LOWER(status) = 'completed' AND user_id = ?`, [user_id]),
      dbGet(`SELECT COUNT(*) AS count FROM Tasks WHERE LOWER(status) = 'completed' AND completed_at >= date('now', '-30 days') AND user_id = ?`, [user_id]),
      dbGet(`SELECT COUNT(*) AS count FROM Tasks WHERE LOWER(status) = 'completed' AND completed_at BETWEEN date('now', '-60 days') AND date('now', '-30 days') AND user_id = ?`, [user_id]),
      dbAll(`SELECT c.name, COUNT(t.task_id) AS total FROM Categories c LEFT JOIN Tasks t ON t.category_id = c.category_id AND t.user_id = ? GROUP BY c.name`, [user_id])
    ]);

    stats.tasksCompleted = completed.count;
    stats.tasksOverdue = overdue.count;
    stats.avgCompletion = avgTime?.avgTime ? Number(avgTime.avgTime).toFixed(1) : 0;
    stats.completion30Days = last30.count;
    stats.completed_prev_30 = prev30.count;
    stats.categories = categories;
    stats.totalTasks = categories.reduce((sum, c) => sum + c.total, 0);

    console.log("📊 Dashboard stats:", stats); // <-- Add this to verify
    res.json(stats);
  } catch (err) {
    console.error("❌ Dashboard error:", err);
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
