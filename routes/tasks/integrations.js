const express = require("express");
const router = express.Router();
const db = require("../../db");

// Get all integrations
router.get("/", (req, res) => {
  db.all("SELECT * FROM Integrations", [], (err, rows) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json(rows);
  });
});

// Create integration
router.post("/", (req, res) => {
  const { user_id, service_name, access_token, refresh_token } = req.body;
  if (!user_id || !service_name || !access_token) return res.status(400).json({ error: "Missing fields" });

  db.run(
    "INSERT INTO Integrations (user_id, service_name, access_token, refresh_token) VALUES (?, ?, ?, ?)",
    [user_id, service_name, access_token, refresh_token],
    function (err) {
      if (err) return res.status(500).json({ error: err.message });
      res.json({ id: this.lastID, user_id, service_name });
    }
  );
});

// Update integration
router.put("/:id", (req, res) => {
  const { service_name, access_token, refresh_token } = req.body;
  db.run(
    "UPDATE Integrations SET service_name=?, access_token=?, refresh_token=? WHERE integration_id=?",
    [service_name, access_token, refresh_token, req.params.id],
    function (err) {
      if (err) return res.status(500).json({ error: err.message });
      res.json({ updated: this.changes });
    }
  );
});

// Delete integration
router.delete("/:id", (req, res) => {
  db.run("DELETE FROM Integrations WHERE integration_id=?", req.params.id, function (err) {
    if (err) return res.status(500).json({ error: err.message });
    res.json({ deleted: this.changes });
  });
});

module.exports = router;
