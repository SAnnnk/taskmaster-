const express = require("express");
const bcrypt = require("bcryptjs"); 
const router = express.Router();
const db = require("../../db"); 

// Get all users
router.get("/", (req, res) => {
  db.all("SELECT * FROM Users", [], (err, rows) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json(rows);
  });
});

// Signup
router.post("/", (req, res) => {
  const { username, email, password } = req.body;
  if (!username || !email || !password) {
    return res.status(400).json({ error: "All fields are required!" });
  }

  bcrypt.hash(password, 10, (err, hashedPassword) => {
    if (err) return res.status(500).json({ error: "Error hashing password" });

    db.run(
  "INSERT INTO Users (username, email, password_hash) VALUES (?, ?, ?)",
  [username, email, hashedPassword],
  function (err) {
    if (err) {
      console.log("Signup Error:", err.message);
      if (err.message.includes("UNIQUE constraint failed")) {
        return res.status(400).json({ error: "Username or email already exists!" });
      }
      return res.status(500).json({ error: err.message });
    }
    console.log("User created:", username, email);
    res.json({ id: this.lastID, username, email });
  }
);
  });
});

// Login فقط
router.post("/login", (req, res) => {
  const { email, password } = req.body;
  if (!email || !password)
    return res.status(400).json({ error: "Email and password required" });

  db.get("SELECT * FROM Users WHERE email = ?", [email], (err, user) => {
    if (err) return res.status(500).json({ error: err.message });
    if (!user) return res.status(401).json({ error: "Invalid credentials" });

    bcrypt.compare(password, user.password_hash, (err, match) => {
      if (err) return res.status(500).json({ error: "Error checking password" });
      if (!match) return res.status(401).json({ error: "Invalid credentials" });

      res.json({ 
        user_id: user.user_id, 
        username: user.username, 
        email: user.email 
      });
    });
  });
});


module.exports = router;
