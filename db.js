const sqlite3 = require("sqlite3").verbose();
const bcrypt = require("bcryptjs");
const path = require("path");
const notifier = require("node-notifier");

// ---------------- OPEN DATABASE ----------------
const db = new sqlite3.Database("./todo.db", (err) => {
  if (err) console.error("❌ Problem opening database:", err.message);
  else {
    console.log("✅ Database opened successfully");
    initializeDatabase();
  }
});

function initializeDatabase() {
  db.run(`PRAGMA foreign_keys = ON`);
  createUsersTable();
}

// ---------------- TABLES ----------------
function createUsersTable() {
  db.run(`
    CREATE TABLE IF NOT EXISTS Users (
      user_id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT UNIQUE NOT NULL,
      email TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      last_login DATETIME
    )
  `, (err) => {
    if (err) return console.error(err.message);
    console.log("✅ Users table ready");
    createCategoriesTable();
  });
}

function createCategoriesTable() {
  db.run(`
    CREATE TABLE IF NOT EXISTS Categories (
      category_id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      name TEXT NOT NULL,
      description TEXT,
      FOREIGN KEY (user_id) REFERENCES Users(user_id) ON DELETE CASCADE
    )
  `, (err) => {
    if (err) return console.error(err.message);
    console.log("✅ Categories table ready");
    createMessagesTable();
  });
}

function createMessagesTable() {
  db.run(`
    CREATE TABLE IF NOT EXISTS Messages (
      message_id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      title TEXT NOT NULL,
      description TEXT,
      is_read INTEGER DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES Users(user_id) ON DELETE CASCADE
    )
  `, (err) => {
    if (err) return console.error(err.message);
    console.log("✅ Messages table ready");
    createTasksTable();
  });
}

function createTasksTable() {
  db.run(`
    CREATE TABLE IF NOT EXISTS Tasks (
      task_id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      category_id INTEGER,
      title TEXT NOT NULL,
      description TEXT,
      priority TEXT CHECK(priority IN ('Low','Medium','High')) DEFAULT 'Medium',
      status TEXT CHECK(status IN ('Pending','Completed')) DEFAULT 'Pending',
      due_date DATETIME,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      completed_at TEXT,
      FOREIGN KEY (user_id) REFERENCES Users(user_id) ON DELETE CASCADE,
      FOREIGN KEY (category_id) REFERENCES Categories(category_id) ON DELETE SET NULL
    )
  `, (err) => {
    if (err) return console.error(err.message);
    console.log("✅ Tasks table ready");
    createRemindersTable();
  });
}

function createRemindersTable() {
  db.run(`
    CREATE TABLE IF NOT EXISTS Reminders (
      reminder_id INTEGER PRIMARY KEY AUTOINCREMENT,
      task_id INTEGER NOT NULL,
      remind_at DATETIME NOT NULL,
      is_sent INTEGER DEFAULT 0,
      FOREIGN KEY (task_id) REFERENCES Tasks(task_id) ON DELETE CASCADE
    )
  `, (err) => {
    if (err) return console.error(err.message);
    console.log("✅ Reminders table ready");
    createNotesTable();
  });
}

function createNotesTable() {
  db.run(`
    CREATE TABLE IF NOT EXISTS Notes (
      note_id INTEGER PRIMARY KEY AUTOINCREMENT,
      task_id INTEGER NOT NULL,
      content TEXT NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (task_id) REFERENCES Tasks(task_id) ON DELETE CASCADE
    )
  `, (err) => {
    if (err) return console.error(err.message);
    console.log("✅ Notes table ready");
    createIntegrationsTable();
  });
}

function createIntegrationsTable() {
  db.run(`
    CREATE TABLE IF NOT EXISTS Integrations (
      integration_id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      service_name TEXT NOT NULL,
      access_token TEXT NOT NULL,
      refresh_token TEXT,
      FOREIGN KEY (user_id) REFERENCES Users(user_id) ON DELETE CASCADE
    )
  `, (err) => {
    if (err) return console.error(err.message);
    console.log("✅ Integrations table ready");
    createTaskStatsTable();
  });
}

function createTaskStatsTable() {
  db.run(`
    CREATE TABLE IF NOT EXISTS TaskStats (
      stat_id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL UNIQUE,
      total_tasks INTEGER DEFAULT 0,
      completed_tasks INTEGER DEFAULT 0,
      last_updated DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES Users(user_id) ON DELETE CASCADE
    )
  `, (err) => {
    if (err) return console.error(err.message);
    console.log("✅ TaskStats table ready");
    createIndexes();
  });
}

// ---------------- REMINDER WATCHER ----------------
// ---------------- REMINDER NOTIFICATION ----------------
const player = require("play-sound")(); // لتشغيل الصوت

function showNotification(taskTitle) {
  const notifier = require("node-notifier");
  const path = require("path");

  // إشعار سطح المكتب
  notifier.notify({
    title: 'Task Reminder',
    message: `Your task "${taskTitle}" is due now!`,
    sound: false, // لن يستخدم صوت داخلي
    wait: false,
    icon: path.join(__dirname, 'reminder.png') // عدّل المسار إذا لزم
  });

  // تشغيل الصوت مرة واحدة
  const soundPath = path.join(__dirname, "reminder.mp3");
  player.play(soundPath, (err) => {
    if (err) console.error("⚠️ Could not play sound:", err.message);
  });
}

function startReminderWatcher() {
  console.log("⏰ Reminder watcher started...");

  setInterval(() => {
    const query = `
      SELECT r.reminder_id, r.task_id, t.user_id, t.title
      FROM Reminders r
      JOIN Tasks t ON r.task_id = t.task_id
      WHERE r.is_sent = 0 AND r.remind_at <= DATETIME('now','localtime')
    `;

    db.all(query, [], (err, rows) => {
      if (err) return console.error("⚠️ Reminder check error:", err.message);

      rows.forEach((reminder) => {
        console.log(`🔔 Reminder triggered for task: ${reminder.title}`);

  
        db.run(`UPDATE Reminders SET is_sent = 1 WHERE reminder_id = ?`, [reminder.reminder_id]);


        db.run(
          `INSERT INTO Messages (user_id, title, description, is_read)
           VALUES (?, ?, ?, 0)`,
          [reminder.user_id, "Task Reminder", `Your task "${reminder.title}" is due now!`]
        );

  
        showNotification(reminder.title);
      });
    });
  }, 10 * 1000);
}


// ---------------- INDEXES ----------------
function createIndexes() {
  const indexes = [
    `CREATE INDEX IF NOT EXISTS idx_tasks_user_id ON Tasks(user_id)`,
    `CREATE INDEX IF NOT EXISTS idx_tasks_category_id ON Tasks(category_id)`,
    `CREATE INDEX IF NOT EXISTS idx_tasks_due_date ON Tasks(due_date)`,
    `CREATE INDEX IF NOT EXISTS idx_tasks_status ON Tasks(status)`,
    `CREATE INDEX IF NOT EXISTS idx_reminders_remind_at ON Reminders(remind_at)`,
    `CREATE INDEX IF NOT EXISTS idx_reminders_is_sent ON Reminders(is_sent)`,
    `CREATE INDEX IF NOT EXISTS idx_categories_user_id ON Categories(user_id)`,
    `CREATE INDEX IF NOT EXISTS idx_users_email ON Users(email)`,
    `CREATE INDEX IF NOT EXISTS idx_users_username ON Users(username)`
  ];

  let done = 0;
  indexes.forEach((sql) => {
    db.run(sql, (err) => {
      if (err) console.error(err.message);
      done++;
      if (done === indexes.length) createDefaultData();
    });
  });
}

// ---------------- DEFAULT DATA ----------------
function createDefaultData() {
  const hash = bcrypt.hashSync("changeme123", 10);

  db.run(
    `INSERT OR IGNORE INTO Users (user_id, username, email, password_hash) VALUES (1, 'admin', 'admin@example.com', ?)`,
    [hash],
    function (err) {
      if (err) return console.error(err.message);

      db.get(`SELECT user_id FROM Users WHERE username = 'admin'`, (err, row) => {
        if (err || !row) return console.error("❌ Admin user not found after insert");
        const adminId = row.user_id;

        db.run(`INSERT OR IGNORE INTO Categories (user_id, name, description) VALUES
          (?, 'Personal', 'Personal tasks'),
          (?, 'Work', 'Work-related tasks'),
          (?, 'Shopping', 'Shopping list items')`, [adminId, adminId, adminId]);

        db.run(`INSERT OR IGNORE INTO TaskStats (user_id) VALUES (?)`, [adminId]);

        db.run(`UPDATE Reminders SET remind_at = replace(remind_at, 'T', ' ') WHERE remind_at LIKE '%T%'`);

        console.log("🎉 Default data inserted successfully!");
        createTriggers();
      });
    }
  );
}

// ---------------- TRIGGERS ----------------
function createTriggers() {
  db.run(`CREATE TRIGGER IF NOT EXISTS update_task_timestamp
          AFTER UPDATE ON Tasks
          FOR EACH ROW
          BEGIN
            UPDATE Tasks SET updated_at = CURRENT_TIMESTAMP WHERE task_id = NEW.task_id;
          END;`);

  db.run(`CREATE TRIGGER IF NOT EXISTS create_message_after_task
          AFTER INSERT ON Tasks
          FOR EACH ROW
          BEGIN
            INSERT INTO Messages (user_id, title, description, is_read)
            VALUES (NEW.user_id, 'New Task Created', 'You created a new task. Don’t forget to complete it!', 0);
          END;`);

  db.run(`CREATE TRIGGER IF NOT EXISTS create_reminder_after_task
          AFTER INSERT ON Tasks
          FOR EACH ROW
          WHEN NEW.due_date IS NOT NULL
          BEGIN
            INSERT INTO Reminders (task_id, remind_at)
            VALUES (NEW.task_id, replace(NEW.due_date, 'T', ' '));
          END;`);

  db.run(`CREATE TRIGGER IF NOT EXISTS create_reminder_after_task_update
          AFTER UPDATE OF due_date ON Tasks
          FOR EACH ROW
          WHEN NEW.due_date IS NOT NULL
          BEGIN
            INSERT INTO Reminders (task_id, remind_at)
            SELECT NEW.task_id, replace(NEW.due_date, 'T', ' ')
            WHERE NOT EXISTS (
              SELECT 1 FROM Reminders
              WHERE task_id = NEW.task_id
                AND remind_at = replace(NEW.due_date, 'T', ' ')
            );
          END;`);

  startReminderWatcher();
  console.log("✅ All triggers created successfully!");
}

// ---------------- SHUTDOWN ----------------
process.on('SIGINT', () => {
  console.log('\n🔄 Closing DB...');
  db.close((err) => {
    if (err) console.error(err.message);
    else console.log('✅ DB closed.');
    process.exit(0);
  });
});

process.on('SIGTERM', () => db.close());

module.exports = db;
