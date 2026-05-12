import React from 'react';
import { View } from '../../types';

interface SidebarProps {
  active: View;
  onChange: (v: View) => void;
  unreadChat: boolean;
}

const ITEMS: { view: View; icon: string; label: string }[] = [
  { view: 'documents', icon: '📄', label: 'Documents' },
  { view: 'board',     icon: '🗂',  label: 'Board' },
  { view: 'whiteboard',icon: '🎨',  label: 'Whiteboard' },
  { view: 'chat',      icon: '💬',  label: 'Chat' },
];

export function Sidebar({ active, onChange, unreadChat }: SidebarProps) {
  return (
    <nav
      style={{
        width: 56,
        background: '#16181C',
        borderRight: '1px solid #1E2028',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        paddingTop: 12,
        gap: 4,
        flexShrink: 0,
      }}
    >
      {/* Logo */}
      <div
        style={{
          width: 36,
          height: 36,
          borderRadius: 10,
          background: '#5B6AF0',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontSize: 18,
          marginBottom: 12,
          userSelect: 'none',
        }}
      >
        ⚡
      </div>

      {ITEMS.map(({ view, icon, label }) => {
        const isActive = active === view;
        const hasDot = view === 'chat' && unreadChat;
        return (
          <button
            key={view}
            title={label}
            onClick={() => onChange(view)}
            style={{
              position: 'relative',
              width: 40,
              height: 40,
              borderRadius: 8,
              border: 'none',
              background: isActive ? '#5B6AF018' : 'transparent',
              color: isActive ? '#5B6AF0' : '#6B7280',
              fontSize: 18,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              transition: 'background 0.15s, color 0.15s',
            }}
            onMouseOver={(e) => {
              if (!isActive) {
                (e.currentTarget as HTMLButtonElement).style.background = '#1E2028';
                (e.currentTarget as HTMLButtonElement).style.color = '#E2E4E9';
              }
            }}
            onMouseOut={(e) => {
              if (!isActive) {
                (e.currentTarget as HTMLButtonElement).style.background = 'transparent';
                (e.currentTarget as HTMLButtonElement).style.color = '#6B7280';
              }
            }}
          >
            {icon}
            {hasDot && (
              <span
                style={{
                  position: 'absolute',
                  top: 7,
                  right: 7,
                  width: 7,
                  height: 7,
                  borderRadius: '50%',
                  background: '#E05C6F',
                  border: '1px solid #16181C',
                }}
              />
            )}
          </button>
        );
      })}
    </nav>
  );
}
