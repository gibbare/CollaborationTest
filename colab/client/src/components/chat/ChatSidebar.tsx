import React, { useEffect, useRef, useState, useCallback } from 'react';
import { socket } from '../../lib/socket';
import { Message, User } from '../../types';
import { Avatar } from '../ui/Avatar';

interface ChatSidebarProps {
  currentUser: User;
  width: number;
  open: boolean;
  onToggle: () => void;
  onResizeStart: (e: React.MouseEvent) => void;
}

function formatTime(ts: number) {
  return new Date(ts * 1000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

function renderBody(body: string) {
  return body.split(/(@\w+)/g).map((part, i) =>
    part.startsWith('@')
      ? <span key={i} style={{ color: '#E0956B', fontWeight: 600 }}>{part}</span>
      : part
  );
}

export function ChatSidebar({ currentUser, width, open, onToggle, onResizeStart }: ChatSidebarProps) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [draft, setDraft] = useState('');
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    fetch('/api/messages').then(r => r.json()).then(setMessages);
    const handle = (msg: Message) => setMessages(prev => [...prev, msg]);
    socket.on('chat:message', handle);
    return () => { socket.off('chat:message', handle); };
  }, []);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const send = useCallback(() => {
    const body = draft.trim();
    if (!body) return;
    socket.emit('chat:message', { user_name: currentUser.name, user_color: currentUser.color, body });
    setDraft('');
  }, [draft, currentUser]);

  return (
    <div style={{
      display: 'flex',
      flexDirection: 'row',
      height: '100%',
      flexShrink: 0,
      position: 'relative',
    }}>
      {/* Drag-to-resize handle — left edge of the panel */}
      <div
        onMouseDown={onResizeStart}
        style={{
          width: 4,
          cursor: 'col-resize',
          background: 'transparent',
          flexShrink: 0,
          transition: 'background 0.15s',
          zIndex: 10,
        }}
        onMouseOver={e => { (e.currentTarget as HTMLDivElement).style.background = '#5B6AF088'; }}
        onMouseOut={e => { (e.currentTarget as HTMLDivElement).style.background = 'transparent'; }}
        title="Drag to resize"
      />

      {/* Toggle tab — always visible even when closed */}
      <button
        onClick={onToggle}
        title={open ? 'Close chat' : 'Open chat'}
        style={{
          position: 'absolute',
          left: -28,
          top: '50%',
          transform: 'translateY(-50%)',
          width: 24,
          height: 56,
          borderRadius: '6px 0 0 6px',
          background: '#16181C',
          border: '1px solid #1E2028',
          borderRight: 'none',
          color: '#6B7280',
          cursor: 'pointer',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontSize: 13,
          zIndex: 20,
        }}
      >
        {open ? '›' : '‹'}
      </button>

      {/* Panel body */}
      <div style={{
        width: open ? width : 0,
        overflow: 'hidden',
        display: 'flex',
        flexDirection: 'column',
        background: '#16181C',
        borderLeft: '1px solid #1E2028',
        transition: 'width 0.2s ease',
        flexShrink: 0,
      }}>
        <div style={{ width, display: 'flex', flexDirection: 'column', height: '100%', overflow: 'hidden' }}>
          {/* Header */}
          <div style={{
            padding: '10px 14px',
            borderBottom: '1px solid #1E2028',
            fontWeight: 600, fontSize: 13, color: '#9DA3B4',
            display: 'flex', alignItems: 'center', justifyContent: 'space-between',
            flexShrink: 0,
          }}>
            <span>💬 Chat</span>
            <span style={{ fontSize: 11, color: '#4B5260', fontWeight: 400 }}>
              {messages.length} message{messages.length !== 1 ? 's' : ''}
            </span>
          </div>

          {/* Messages */}
          <div style={{ flex: 1, overflowY: 'auto', padding: '10px 12px', display: 'flex', flexDirection: 'column', gap: 10 }}>
            {messages.length === 0 && (
              <div style={{ color: '#4B5260', fontSize: 12, textAlign: 'center', marginTop: 20 }}>
                No messages yet. Say hi!
              </div>
            )}
            {messages.map(msg => {
              const isMe = msg.user_name === currentUser.name;
              return (
                <div key={msg.id} style={{ display: 'flex', gap: 8, flexDirection: isMe ? 'row-reverse' : 'row', alignItems: 'flex-start' }}>
                  <Avatar name={msg.user_name} color={msg.user_color} size={26} />
                  <div style={{ maxWidth: '78%' }}>
                    <div style={{ display: 'flex', alignItems: 'baseline', gap: 6, flexDirection: isMe ? 'row-reverse' : 'row', marginBottom: 3 }}>
                      <span style={{ fontSize: 11, fontWeight: 600, color: msg.user_color }}>{msg.user_name}</span>
                      <span style={{ fontSize: 10, color: '#4B5260' }}>{formatTime(msg.created_at)}</span>
                    </div>
                    <div style={{
                      background: isMe ? '#5B6AF022' : '#1E2028',
                      border: `1px solid ${isMe ? '#5B6AF040' : '#2E3038'}`,
                      borderRadius: isMe ? '12px 4px 12px 12px' : '4px 12px 12px 12px',
                      padding: '7px 10px', fontSize: 13, color: '#E2E4E9', lineHeight: 1.5, wordBreak: 'break-word',
                    }}>
                      {renderBody(msg.body)}
                    </div>
                  </div>
                </div>
              );
            })}
            <div ref={bottomRef} />
          </div>

          {/* Input */}
          <div style={{ padding: '8px 10px', borderTop: '1px solid #1E2028', display: 'flex', gap: 7, alignItems: 'flex-end', flexShrink: 0 }}>
            <textarea
              rows={1}
              placeholder="Message… (@mention)"
              value={draft}
              onChange={e => setDraft(e.target.value)}
              onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(); } }}
              style={{
                flex: 1, background: '#0E0F11', border: '1px solid #2E3038',
                borderRadius: 8, padding: '7px 10px', color: '#E2E4E9',
                fontSize: 13, resize: 'none', outline: 'none', lineHeight: 1.5,
                fontFamily: 'inherit', maxHeight: 100, overflowY: 'auto',
              }}
              onFocus={e => { e.target.style.borderColor = '#5B6AF0'; }}
              onBlur={e => { e.target.style.borderColor = '#2E3038'; }}
            />
            <button
              onClick={send}
              disabled={!draft.trim()}
              style={{
                background: draft.trim() ? '#5B6AF0' : '#2E3038',
                border: 'none', borderRadius: 8, padding: '7px 12px',
                color: draft.trim() ? '#fff' : '#6B7280',
                cursor: draft.trim() ? 'pointer' : 'not-allowed',
                fontSize: 15, transition: 'background 0.15s', flexShrink: 0,
              }}
            >↑</button>
          </div>
        </div>
      </div>
    </div>
  );
}
