const db = require('../db');

// Buffer pending saves per document to avoid DB thrash
const saveTimers = {};

function registerDocumentSync(io, socket) {
  socket.on('document:join', (docId) => {
    socket.join(`doc:${docId}`);
    const doc = db.getDocument(docId);
    if (doc) socket.emit('document:init', doc);
  });

  socket.on('document:leave', (docId) => {
    socket.leave(`doc:${docId}`);
  });

  socket.on('document:update', ({ docId, content, user }) => {
    // Relay to all others in the doc room
    socket.to(`doc:${docId}`).emit('document:update', { content, user });

    // Debounced save every 2 seconds
    clearTimeout(saveTimers[docId]);
    saveTimers[docId] = setTimeout(() => {
      db.updateDocument(docId, JSON.stringify(content));
    }, 2000);
  });

  socket.on('document:cursor', ({ docId, cursor, user }) => {
    socket.to(`doc:${docId}`).emit('document:cursor', { cursor, user });
  });
}

module.exports = { registerDocumentSync };
