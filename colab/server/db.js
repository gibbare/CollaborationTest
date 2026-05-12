const { DatabaseSync } = require('node:sqlite');
const path = require('path');

const db = new DatabaseSync(path.join(__dirname, '..', 'colab.db'));

db.exec(`
  CREATE TABLE IF NOT EXISTS documents (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL DEFAULT 'Untitled',
    content_json TEXT NOT NULL DEFAULT '{}',
    updated_at INTEGER NOT NULL DEFAULT (unixepoch())
  );

  CREATE TABLE IF NOT EXISTS messages (
    id TEXT PRIMARY KEY,
    user_name TEXT NOT NULL,
    user_color TEXT NOT NULL,
    body TEXT NOT NULL,
    created_at INTEGER NOT NULL DEFAULT (unixepoch())
  );

  CREATE TABLE IF NOT EXISTS tasks (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'backlog',
    priority TEXT NOT NULL DEFAULT 'medium',
    assignee TEXT,
    due_date TEXT,
    position REAL NOT NULL DEFAULT 0
  );
`);

const stmts = {
  getDocs: db.prepare('SELECT id, title, updated_at FROM documents ORDER BY updated_at DESC'),
  getDoc: db.prepare('SELECT * FROM documents WHERE id = ?'),
  createDoc: db.prepare('INSERT INTO documents (id, title, content_json) VALUES (?, ?, ?)'),
  updateDoc: db.prepare('UPDATE documents SET content_json = ?, updated_at = unixepoch() WHERE id = ?'),
  renameDoc: db.prepare('UPDATE documents SET title = ?, updated_at = unixepoch() WHERE id = ?'),
  deleteDoc: db.prepare('DELETE FROM documents WHERE id = ?'),

  getMsgs: db.prepare('SELECT * FROM messages ORDER BY created_at ASC LIMIT 200'),
  insertMsg: db.prepare('INSERT INTO messages (id, user_name, user_color, body) VALUES (?, ?, ?, ?)'),

  getTasks: db.prepare('SELECT * FROM tasks ORDER BY status, position ASC'),
  upsertTask: db.prepare(`
    INSERT INTO tasks (id, title, status, priority, assignee, due_date, position)
    VALUES (?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(id) DO UPDATE SET
      title = excluded.title,
      status = excluded.status,
      priority = excluded.priority,
      assignee = excluded.assignee,
      due_date = excluded.due_date,
      position = excluded.position
  `),
  deleteTask: db.prepare('DELETE FROM tasks WHERE id = ?'),
};

module.exports = {
  getDocuments: () => stmts.getDocs.all(),
  getDocument: (id) => stmts.getDoc.get(id),
  createDocument: (id, title, content) => stmts.createDoc.run(id, title, content),
  updateDocument: (id, content) => stmts.updateDoc.run(content, id),
  renameDocument: (id, title) => stmts.renameDoc.run(title, id),
  deleteDocument: (id) => stmts.deleteDoc.run(id),

  getMessages: () => stmts.getMsgs.all(),
  insertMessage: (msg) => stmts.insertMsg.run(msg.id, msg.user_name, msg.user_color, msg.body),

  getTasks: () => stmts.getTasks.all(),
  upsertTask: (task) => stmts.upsertTask.run(task.id, task.title, task.status, task.priority, task.assignee ?? null, task.due_date ?? null, task.position),
  deleteTask: (id) => stmts.deleteTask.run(id),
};
