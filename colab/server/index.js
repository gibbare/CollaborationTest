const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');
const path = require('path');

const { registerDocumentSync } = require('./sockets/documentSync');
const { registerWhiteboardSync } = require('./sockets/whiteboardSync');
const { registerChatSync } = require('./sockets/chatSync');
const { registerTaskSync } = require('./sockets/taskSync');
const db = require('./db');
const tunnel = require('./tunnel');

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: '*', methods: ['GET', 'POST'] },
});

app.use(cors());
app.use(express.json());

// API routes
app.use('/api/documents', require('./routes/documents'));
app.use('/api/messages', require('./routes/messages'));
app.use('/api/tasks', require('./routes/tasks'));

// Serve built frontend in production
const clientDist = path.join(__dirname, '..', 'dist');
app.use(express.static(clientDist));
app.get('*', (req, res) => {
  const indexPath = path.join(clientDist, 'index.html');
  res.sendFile(indexPath, (err) => {
    if (err) res.status(404).send('Run `npm run build` first or use `npm run dev`');
  });
});

// Presence tracking
const connectedUsers = new Map(); // socketId → { name, color }

const USER_COLORS = [
  '#E05C6F', '#E0956B', '#D4C84A', '#6BE09A', '#5B9FE0',
  '#9B6BE0', '#E06BBD', '#6BCDE0', '#9BE07A', '#E07A6B',
];

io.on('connection', (socket) => {
  console.log(`[connect] ${socket.id}`);

  socket.on('presence:join', ({ name }) => {
    const color = USER_COLORS[connectedUsers.size % USER_COLORS.length];
    connectedUsers.set(socket.id, { name, color, id: socket.id });
    io.emit('presence:list', [...connectedUsers.values()]);
    // Send current tasks on join
    socket.emit('task:list', db.getTasks());
  });

  registerDocumentSync(io, socket);
  registerWhiteboardSync(io, socket);
  registerChatSync(io, socket);
  registerTaskSync(io, socket);

  // Send current tunnel state to newly connected client
  socket.emit('tunnel:state', tunnel.getState());

  socket.on('tunnel:start', () => {
    tunnel.startTunnel(
      PORT,
      (url, status) => io.emit('tunnel:state', { url, status }),
      () => io.emit('tunnel:state', { url: null, status: 'idle' })
    );
  });

  socket.on('tunnel:stop', () => {
    tunnel.stopTunnel();
    io.emit('tunnel:state', { url: null, status: 'idle' });
  });

  socket.on('disconnect', () => {
    console.log(`[disconnect] ${socket.id}`);
    connectedUsers.delete(socket.id);
    io.emit('presence:list', [...connectedUsers.values()]);
  });
});

const PORT = process.env.PORT || 3001;
server.listen(PORT, () => {
  console.log(`\n🚀 Colab server running at http://localhost:${PORT}`);
  console.log(`   Share via tunnel to collaborate with others.\n`);
});
