const { v4: uuidv4 } = require('uuid');
const db = require('../db');

function registerTaskSync(io, socket) {
  socket.on('task:create', ({ title, status = 'backlog', priority = 'medium', assignee = null, due_date = null }) => {
    const task = { id: uuidv4(), title, status, priority, assignee, due_date, position: Date.now() };
    db.upsertTask(task);
    io.emit('task:list', db.getTasks());
  });

  socket.on('task:update', (task) => {
    db.upsertTask(task);
    io.emit('task:list', db.getTasks());
  });

  socket.on('task:delete', (id) => {
    db.deleteTask(id);
    io.emit('task:list', db.getTasks());
  });

  socket.on('task:reorder', (tasks) => {
    for (const t of tasks) db.upsertTask(t);
    io.emit('task:list', db.getTasks());
  });
}

module.exports = { registerTaskSync };
