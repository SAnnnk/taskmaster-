const express = require("express");
const cors = require("cors");
const tasksRoutes = require("./routes/tasks");
const usersRoutes = require("./routes/tasks/users");
const dashboardRoutes = require("./routes/tasks/Dashboard");
const categoriesRouter = require("./routes/tasks/categories");
const messagesRouter = require("./routes/tasks/messages");
const remindersRouter = require("./routes/tasks/reminders");

const app = express();
const PORT = 5000;

app.use(cors());
app.use(express.json());

app.use("/categories", categoriesRouter);
app.use("/tasks", tasksRoutes);
app.use("/users", usersRoutes);
app.use("/dashboard", dashboardRoutes);
app.use("/messages", messagesRouter);
app.use("/reminders", remindersRouter);

app.listen(PORT, () => {
  console.log(`🚀 Server running at http://localhost:${PORT}`);
});
