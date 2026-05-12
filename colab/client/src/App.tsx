import React, { useEffect, useState, useCallback, useRef } from 'react';
import { socket, connectSocket } from './lib/socket';
import { User } from './types';
import { JoinModal } from './components/layout/JoinModal';
import { TopBar } from './components/layout/TopBar';
import { Whiteboard } from './components/whiteboard/Whiteboard';
import { ChatSidebar } from './components/chat/ChatSidebar';

const COLORS = [
  '#E05C6F','#E0956B','#D4C84A','#6BE09A','#5B9FE0',
  '#9B6BE0','#E06BBD','#6BCDE0','#9BE07A','#E07A6B',
];

function pickColor(name: string) {
  let h = 0;
  for (let i = 0; i < name.length; i++) h = (h * 31 + name.charCodeAt(i)) & 0xffffffff;
  return COLORS[Math.abs(h) % COLORS.length];
}

const CHAT_MIN = 220;
const CHAT_MAX = 600;
const CHAT_DEFAULT = 300;

export default function App() {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [onlineUsers, setOnlineUsers] = useState<User[]>([]);
  const [chatOpen, setChatOpen]   = useState(true);
  const [chatWidth, setChatWidth] = useState(CHAT_DEFAULT);

  const dragState = useRef<{ startX: number; startW: number } | null>(null);

  // Restore from localStorage
  useEffect(() => {
    const saved = localStorage.getItem('colab_user');
    if (saved) {
      try {
        const u = JSON.parse(saved) as User;
        setCurrentUser(u);
        connectSocket(u.name);
      } catch {}
    }
  }, []);

  const handleJoin = useCallback((name: string) => {
    const user: User = { id: '', name, color: pickColor(name) };
    localStorage.setItem('colab_user', JSON.stringify(user));
    setCurrentUser(user);
    connectSocket(name);
  }, []);

  useEffect(() => {
    const handle = (users: User[]) => setOnlineUsers(users);
    socket.on('presence:list', handle);
    return () => { socket.off('presence:list', handle); };
  }, []);

  // Resize drag
  const handleResizeStart = useCallback((e: React.MouseEvent) => {
    e.preventDefault();
    dragState.current = { startX: e.clientX, startW: chatWidth };

    const onMove = (ev: MouseEvent) => {
      if (!dragState.current) return;
      const delta = dragState.current.startX - ev.clientX; // moving left = wider
      const next = Math.max(CHAT_MIN, Math.min(CHAT_MAX, dragState.current.startW + delta));
      setChatWidth(next);
    };
    const onUp = () => {
      dragState.current = null;
      document.removeEventListener('mousemove', onMove);
      document.removeEventListener('mouseup', onUp);
    };
    document.addEventListener('mousemove', onMove);
    document.addEventListener('mouseup', onUp);
  }, [chatWidth]);

  if (!currentUser) return <JoinModal onJoin={handleJoin} />;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100vh', width: '100vw', overflow: 'hidden', background: '#0E0F11' }}>
      <TopBar users={onlineUsers} currentUser={currentUser} />

      <div style={{ flex: 1, display: 'flex', overflow: 'hidden', position: 'relative' }}>
        <Whiteboard currentUser={currentUser} />

        <ChatSidebar
          currentUser={currentUser}
          width={chatWidth}
          open={chatOpen}
          onToggle={() => setChatOpen(v => !v)}
          onResizeStart={handleResizeStart}
        />
      </div>
    </div>
  );
}
