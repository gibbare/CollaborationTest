import React, { useEffect, useState, useCallback } from 'react';
import { socket, connectSocket } from './lib/socket';
import { User, View, Document } from './types';
import { JoinModal } from './components/layout/JoinModal';
import { Sidebar } from './components/layout/Sidebar';
import { TopBar } from './components/layout/TopBar';
import { DocumentList } from './components/editor/DocumentList';
import { RichTextEditor } from './components/editor/RichTextEditor';
import { Whiteboard } from './components/whiteboard/Whiteboard';
import { ChatSidebar } from './components/chat/ChatSidebar';
import { KanbanBoard } from './components/board/KanbanBoard';

const COLORS = [
  '#E05C6F','#E0956B','#D4C84A','#6BE09A','#5B9FE0',
  '#9B6BE0','#E06BBD','#6BCDE0','#9BE07A','#E07A6B',
];

function pickColor(name: string) {
  let h = 0;
  for (let i = 0; i < name.length; i++) h = (h * 31 + name.charCodeAt(i)) & 0xffffffff;
  return COLORS[Math.abs(h) % COLORS.length];
}

export default function App() {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [onlineUsers, setOnlineUsers] = useState<User[]>([]);
  const [view, setView] = useState<View>('documents');
  const [documents, setDocuments] = useState<Document[]>([]);
  const [activeDocId, setActiveDocId] = useState<string | null>(null);
  const [unreadChat, setUnreadChat] = useState(false);

  // Restore user from localStorage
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
    const color = pickColor(name);
    const user: User = { id: '', name, color };
    localStorage.setItem('colab_user', JSON.stringify(user));
    setCurrentUser(user);
    connectSocket(name);
  }, []);

  // Socket presence
  useEffect(() => {
    const handleList = (users: User[]) => setOnlineUsers(users);
    socket.on('presence:list', handleList);
    return () => { socket.off('presence:list', handleList); };
  }, []);

  // Track unread chat
  useEffect(() => {
    if (view === 'chat') { setUnreadChat(false); return; }
    const handleMsg = () => setUnreadChat(true);
    socket.on('chat:message', handleMsg);
    return () => { socket.off('chat:message', handleMsg); };
  }, [view]);

  // Load documents
  const loadDocuments = useCallback(() => {
    fetch('/api/documents')
      .then((r) => r.json())
      .then((docs: Document[]) => {
        setDocuments(docs);
        if (!activeDocId && docs.length > 0) setActiveDocId(docs[0].id);
      });
  }, [activeDocId]);

  useEffect(() => {
    if (currentUser) loadDocuments();
  }, [currentUser]);

  const createDocument = () => {
    fetch('/api/documents', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ title: 'Untitled' }) })
      .then((r) => r.json())
      .then((doc: Document) => {
        setDocuments((prev) => [doc, ...prev]);
        setActiveDocId(doc.id);
        setView('documents');
      });
  };

  const renameDocument = (id: string, title: string) => {
    fetch(`/api/documents/${id}/title`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title }),
    }).then(() => setDocuments((prev) => prev.map((d) => d.id === id ? { ...d, title } : d)));
  };

  const deleteDocument = (id: string) => {
    fetch(`/api/documents/${id}`, { method: 'DELETE' }).then(() => {
      setDocuments((prev) => {
        const next = prev.filter((d) => d.id !== id);
        if (activeDocId === id) setActiveDocId(next[0]?.id ?? null);
        return next;
      });
    });
  };

  if (!currentUser) return <JoinModal onJoin={handleJoin} />;

  const showChatPanel = view === 'chat';

  return (
    <div style={{ display: 'flex', height: '100vh', width: '100vw', overflow: 'hidden', background: '#0E0F11' }}>
      <Sidebar active={view} onChange={(v) => { setView(v); if (v === 'chat') setUnreadChat(false); }} unreadChat={unreadChat} />

      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
        <TopBar view={view} users={onlineUsers} currentUser={currentUser} />

        <div style={{ flex: 1, display: 'flex', overflow: 'hidden', position: 'relative' }}>
          {/* Documents view */}
          {view === 'documents' && (
            <>
              <DocumentList
                documents={documents}
                activeId={activeDocId}
                onSelect={setActiveDocId}
                onCreate={createDocument}
                onRename={renameDocument}
                onDelete={deleteDocument}
              />
              <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
                {activeDocId ? (
                  <RichTextEditor key={activeDocId} docId={activeDocId} currentUser={currentUser} />
                ) : (
                  <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#4B5260', flexDirection: 'column', gap: 12 }}>
                    <span style={{ fontSize: 40 }}>📄</span>
                    <span style={{ fontSize: 15 }}>Create or select a document</span>
                  </div>
                )}
              </div>
              {/* Persistent chat panel for docs view */}
              <ChatSidebar currentUser={currentUser} />
            </>
          )}

          {/* Board view */}
          {view === 'board' && (
            <>
              <div style={{ flex: 1, overflow: 'hidden' }}>
                <KanbanBoard />
              </div>
              <ChatSidebar currentUser={currentUser} />
            </>
          )}

          {/* Whiteboard view */}
          {view === 'whiteboard' && (
            <>
              <Whiteboard currentUser={currentUser} />
              <ChatSidebar currentUser={currentUser} />
            </>
          )}

          {/* Chat full view */}
          {showChatPanel && (
            <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
              <ChatSidebar currentUser={currentUser} isPanel />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
