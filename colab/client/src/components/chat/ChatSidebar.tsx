import React, { useEffect, useRef, useState } from 'react';
import { socket } from '../../lib/socket';
import { Message, User } from '../../types';
import { Avatar } from '../ui/Avatar';

interface ChatSidebarProps {
  currentUser: User;
  isPanel?: boolean; // full-page mode when active view === 'chat'
}

function formatTime(ts: number) {
  return new Date(ts * 1000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

function renderBody(body: string) {
  // Highlight @mentions in orange
  const parts = body.split(/(@\w+)/g);
  return parts.map((part, i) =>
    part.startsWith('@')
      ? <span key={i} style={{ color: '#E0956B', fontWeight: 600 }}>{part}</span>
      : part
  );
}

export function ChatSidebar({ currentUser, isPanel = false }: ChatSidebarProps) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [draft, setDraft] = useState('');
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    fetch('/api/messages')
      .then((r) => r.json())
      .then(setMessages);

    const handleMsg = (msg: Message) => {
      setMessages((prev) => [...prev, msg]);
    };
    socket.on('chat:message', handleMsg);
    return () => { socket.off('chat:message', handleMsg); };
  }, []);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const send = () => {
    const body = draft.trim();
    if (!body) return;
    socket.emit('chat:message', {
      user_name: currentUser.name,
      user_color: currentUser.color,
      body,
    });
    setDraft('');
  };

  const containerStyle: React.CSSProperties = isPanel
    ? { display: 'flex', flexDirection: 'column', height: '100%', maxWidth: 680, margin: '0 auto', width: '100%', padding: '0 24px' }
    : {
        width: 300,
        display: 'flex',
        flexDirection: 'column',
        borderLeft: '1px solid #1E2028',
        background: '#16181C',
        height: '100%',
        flexShrink: 0,
      };

  return (
    <div style={containerStyle}>
      {!isPanel && (
        <div style={{ padding: '10px 14px', borderBottom: '1px solid #1E2028', fontWeight: 600, fontSize: 13, color: '#9DA3B4' }}>
          💬 Chat
        </div>
      )}

      {/* Messages */}
      <div style={{ flex: 1, overflowY: 'auto', padding: isPanel ? '16px 0' : '8px 12px', display: 'flex', flexDirection: 'column', gap: 10 }}>
        {messages.length === 0 && (
          <div style={{ color: '#4B5260', fontSize: 13, textAlign: 'center', marginTop: 24 }}>
            No messages yet. Say hi!
          </div>
        )}
        {messages.map((msg) => {
          const isMe = msg.user_name === currentUser.name;
          return (
            <div
              key={msg.id}
              style={{
                display: 'flex',
                gap: 8,
                flexDirection: isMe ? 'row-reverse' : 'row',
                alignItems: 'flex-start',
              }}
            >
              <Avatar name={msg.user_name} color={msg.user_color} size={28} />
              <div style={{ maxWidth: '75%' }}>
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'baseline',
                    gap: 6,
                    flexDirection: isMe ? 'row-reverse' : 'row',
                    marginBottom: 3,
                  }}
                >
                  <span style={{ fontSize: 12, fontWeight: 600, color: msg.user_color }}>{msg.user_name}</span>
                  <span style={{ fontSize: 10, color: '#4B5260' }}>{formatTime(msg.created_at)}</span>
                </div>
                <div
                  style={{
                    background: isMe ? '#5B6AF022' : '#1E2028',
                    border: `1px solid ${isMe ? '#5B6AF040' : '#2E3038'}`,
                    borderRadius: isMe ? '12px 4px 12px 12px' : '4px 12px 12px 12px',
                    padding: '7px 11px',
                    fontSize: 13,
                    color: '#E2E4E9',
                    lineHeight: 1.5,
                    wordBreak: 'break-word',
                  }}
                >
                  {renderBody(msg.body)}
                </div>
              </div>
            </div>
          );
        })}
        <div ref={bottomRef} />
      </div>

      {/* Input */}
      <div
        style={{
          padding: isPanel ? '12px 0 20px' : '8px 12px',
          borderTop: '1px solid #1E2028',
          display: 'flex',
          gap: 8,
          alignItems: 'flex-end',
        }}
      >
        <textarea
          rows={1}
          placeholder="Type a message… (@mention)"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault();
              send();
            }
          }}
          style={{
            flex: 1,
            background: '#0E0F11',
            border: '1px solid #2E3038',
            borderRadius: 8,
            padding: '8px 12px',
            color: '#E2E4E9',
            fontSize: 13,
            resize: 'none',
            outline: 'none',
            lineHeight: 1.5,
            fontFamily: 'inherit',
            maxHeight: 120,
            overflowY: 'auto',
          }}
          onFocus={(e) => { e.target.style.borderColor = '#5B6AF0'; }}
          onBlur={(e) => { e.target.style.borderColor = '#2E3038'; }}
        />
        <button
          onClick={send}
          disabled={!draft.trim()}
          style={{
            background: draft.trim() ? '#5B6AF0' : '#2E3038',
            border: 'none',
            borderRadius: 8,
            padding: '8px 14px',
            color: draft.trim() ? '#fff' : '#6B7280',
            cursor: draft.trim() ? 'pointer' : 'not-allowed',
            fontSize: 16,
            transition: 'background 0.15s',
            flexShrink: 0,
          }}
          title="Send (Enter)"
        >
          ↑
        </button>
      </div>
    </div>
  );
}
