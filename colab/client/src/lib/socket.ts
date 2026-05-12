import { io, Socket } from 'socket.io-client';

// Connect to same host (works both in dev via proxy and in production)
const URL = typeof window !== 'undefined'
  ? window.location.origin
  : 'http://localhost:3001';

export const socket: Socket = io(URL, {
  autoConnect: false,
  transports: ['websocket', 'polling'],
});

export function connectSocket(name: string) {
  if (!socket.connected) {
    socket.connect();
    socket.once('connect', () => {
      socket.emit('presence:join', { name });
    });
  }
}
