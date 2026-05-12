import React from 'react';
import { User, View } from '../../types';
import { Avatar } from '../ui/Avatar';

interface TopBarProps {
  view: View;
  users: User[];
  currentUser: User;
}

const VIEW_LABELS: Record<View, string> = {
  documents: 'Documents',
  board: 'Board',
  whiteboard: 'Whiteboard',
  chat: 'Chat',
};

export function TopBar({ view, users, currentUser }: TopBarProps) {
  return (
    <header
      style={{
        height: 48,
        background: '#16181C',
        borderBottom: '1px solid #1E2028',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '0 16px',
        flexShrink: 0,
      }}
    >
      <span style={{ fontWeight: 600, fontSize: 15, color: '#E2E4E9' }}>
        {VIEW_LABELS[view]}
      </span>

      {/* Connected collaborators */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
        <span style={{ color: '#6B7280', fontSize: 12, marginRight: 4 }}>
          {users.length} online
        </span>
        <div style={{ display: 'flex', gap: -4 }}>
          {users.map((u, i) => (
            <div
              key={u.id}
              style={{
                marginLeft: i === 0 ? 0 : -8,
                zIndex: users.length - i,
                borderRadius: '50%',
                border: `2px solid #16181C`,
              }}
            >
              <Avatar name={u.name} color={u.color} size={28} />
            </div>
          ))}
        </div>
        <div style={{ marginLeft: 8, borderLeft: '1px solid #2E3038', paddingLeft: 10 }}>
          <Avatar name={currentUser.name} color={currentUser.color} size={28} title="You" />
        </div>
      </div>
    </header>
  );
}
