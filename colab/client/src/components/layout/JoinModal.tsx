import React, { useState } from 'react';

interface JoinModalProps {
  onJoin: (name: string) => void;
}

export function JoinModal({ onJoin }: JoinModalProps) {
  const [name, setName] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (trimmed) onJoin(trimmed);
  };

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(14,15,17,0.85)',
        backdropFilter: 'blur(6px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 9999,
      }}
    >
      <form
        onSubmit={handleSubmit}
        style={{
          background: '#16181C',
          border: '1px solid #2E3038',
          borderRadius: 12,
          padding: 32,
          width: 380,
          display: 'flex',
          flexDirection: 'column',
          gap: 20,
        }}
      >
        <div>
          <div style={{ fontSize: 22, fontWeight: 700, marginBottom: 6 }}>
            ⚡ Welcome to Colab
          </div>
          <div style={{ color: '#6B7280', fontSize: 13 }}>
            Enter your name to join the workspace
          </div>
        </div>

        <input
          autoFocus
          placeholder="Your name…"
          value={name}
          onChange={(e) => setName(e.target.value)}
          style={{
            background: '#0E0F11',
            border: '1px solid #2E3038',
            borderRadius: 8,
            padding: '10px 14px',
            color: '#E2E4E9',
            fontSize: 15,
            outline: 'none',
            transition: 'border-color 0.15s',
          }}
          onFocus={(e) => { e.target.style.borderColor = '#5B6AF0'; }}
          onBlur={(e) => { e.target.style.borderColor = '#2E3038'; }}
        />

        <button
          type="submit"
          disabled={!name.trim()}
          style={{
            background: name.trim() ? '#5B6AF0' : '#2E3038',
            color: name.trim() ? '#fff' : '#6B7280',
            border: 'none',
            borderRadius: 8,
            padding: '11px',
            fontSize: 15,
            fontWeight: 600,
            cursor: name.trim() ? 'pointer' : 'not-allowed',
            transition: 'background 0.2s, color 0.2s',
          }}
        >
          Join Workspace →
        </button>
      </form>
    </div>
  );
}
