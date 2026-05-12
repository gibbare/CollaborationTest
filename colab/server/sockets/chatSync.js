const { v4: uuidv4 } = require('uuid');
const db = require('../db');

function registerChatSync(io, socket) {
  socket.on('chat:message', ({ user_name, user_color, body }) => {
    const msg = { id: uuidv4(), user_name, user_color, body };
    db.insertMessage(msg);
    const full = { ...msg, created_at: Math.floor(Date.now() / 1000) };
    io.emit('chat:message', full);
  });
}

module.exports = { registerChatSync };
