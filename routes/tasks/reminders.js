const express = require("express");
const router = express.Router();
const db = require("../../db"); 

// ---------------- GET AND MARK UNSENT REMINDERS FOR A USER ----------------
router.get("/:userId", (req, res) => {
  const { userId } = req.params;
  const now = new Date().toISOString().slice(0,16).replace("T", " "); 


  db.serialize(() => {
    db.run("BEGIN TRANSACTION", (beginErr) => {
      if (beginErr) return res.status(500).json({ error: beginErr.message });

      const selectQuery = `
        SELECT r.reminder_id, r.task_id, t.title, t.due_date
        FROM Reminders r
        JOIN Tasks t ON r.task_id = t.task_id
        WHERE t.user_id = ? AND r.is_sent = 0 AND r.remind_at <= ?
      `;

      db.all(selectQuery, [userId, now], (err, rows) => {
        if (err) {
          db.run("ROLLBACK");
          return res.status(500).json({ error: err.message });
        }

        if (rows.length === 0) {
          db.run("COMMIT", (commitErr) => {
            if (commitErr) return res.status(500).json({ error: commitErr.message });
            return res.json([]);
          });
          return;
        }

        // تحديث التذكيرات كمرسلة
        const ids = rows.map(r => r.reminder_id);
        const placeholders = ids.map(() => "?").join(",");
        const updateQuery = `UPDATE Reminders SET is_sent = 1 WHERE reminder_id IN (${placeholders})`;

        db.run(updateQuery, ids, function (updateErr) {
          if (updateErr) {
            db.run("ROLLBACK");
            return res.status(500).json({ error: updateErr.message });
          }

          db.run("COMMIT", (commitErr) => {
            if (commitErr) return res.status(500).json({ error: commitErr.message });
            res.json(rows);
          });
        });
      });
    });
  });
});

module.exports = router;
