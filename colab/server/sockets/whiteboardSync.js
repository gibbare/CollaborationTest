function registerWhiteboardSync(io, socket) {
  socket.on('whiteboard:join', () => {
    socket.join('whiteboard');
  });

  socket.on('whiteboard:update', ({ elements, appState, user }) => {
    socket.to('whiteboard').emit('whiteboard:update', { elements, appState, user });
  });

  socket.on('whiteboard:pointer', ({ pointer, user }) => {
    socket.to('whiteboard').emit('whiteboard:pointer', { pointer, user });
  });
}

module.exports = { registerWhiteboardSync };
