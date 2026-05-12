import React, { useEffect, useState } from 'react';
import { User, View } from '../../types';
import { Avatar } from '../ui/Avatar';
import { socket } from '../../lib/socket';

interface TunnelState {
  url: string | null;
  status: 'idle' | 'downloading' | 'starting' | 'running' | 'error';
}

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

const STATUS_LABEL: Record<TunnelState['status'], string> = {
  idle: 'Share',
  downloading: 'Downloading…',
  starting: 'Starting tunnel…',
  running: 'Tunnel active',
  error: 'Tunnel error',
};

export function TopBar({ view, users, currentUser }: TopBarProps) {
  const [tunnel, setTunnel] = useState<TunnelState>({ url: null, status: 'idle' });
  const [showPanel, setShowPanel] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const handle = (state: TunnelState) => {
      setTunnel(state);
      if (state.status === 'running') setShowPanel(true);
    };
    socket.on('tunnel:state', handle);
    return () => { socket.off('tunnel:state', handle); };
  }, []);

  const handleShare = () => {
    if (tunnel.status === 'running') {
      setShowPanel((v) => !v);
    } else if (tunnel.status === 'idle' || tunnel.status === 'error') {
      socket.emit('tunnel:start');
    }
  };

  const handleStop = () => {
    socket.emit('tunnel:stop');
    setShowPanel(false);
  };

  const copyUrl = () => {
    if (tunnel.url) {
      navigator.clipboard.writeText(tunnel.url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const isLoading = tunnel.status === 'downloading' || tunnel.status === 'starting';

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
        position: 'relative',
        zIndex: 100,
      }}
    >
      <span style={{ fontWeight: 600, fontSize: 15, color: '#E2E4E9' }}>
        {VIEW_LABELS[view]}
      </span>

      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
        {/* Share button */}
        <button
          onClick={handleShare}
          disabled={isLoading}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 6,
            padding: '5px 12px',
            borderRadius: 6,
            border: tunnel.status === 'running' ? '1px solid #4CAF7D66' : '1px solid #5B6AF066',
            background: tunnel.status === 'running' ? '#4CAF7D18' : '#5B6AF018',
            color: tunnel.status === 'running' ? '#4CAF7D' : tunnel.status === 'error' ? '#E05C6F' : '#8B98F8',
            fontSize: 12,
            fontWeight: 600,
            cursor: isLoading ? 'default' : 'pointer',
            opacity: isLoading ? 0.7 : 1,
            transition: 'all 0.15s',
          }}
        >
          {isLoading ? (
            <span style={{ display: 'inline-block', animation: 'spin 1s linear infinite' }}>⟳</span>
          ) : tunnel.status === 'running' ? '🔗' : '🌐'}
          {STATUS_LABEL[tunnel.status]}
        </button>

        {/* Collaborators */}
        <span style={{ color: '#6B7280', fontSize: 12 }}>{users.length} online</span>
        <div style={{ display: 'flex' }}>
          {users.map((u, i) => (
            <div key={u.id} style={{ marginLeft: i === 0 ? 0 : -8, zIndex: users.length - i, border: '2px solid #16181C', borderRadius: '50%' }}>
              <Avatar name={u.name} color={u.color} size={28} />
            </div>
          ))}
        </div>
        <div style={{ borderLeft: '1px solid #2E3038', paddingLeft: 10 }}>
          <Avatar name={currentUser.name} color={currentUser.color} size={28} title="You" />
        </div>
      </div>

      {/* Share panel dropdown */}
      {showPanel && (
        <div
          style={{
            position: 'absolute',
            top: 52,
            right: 16,
            width: 380,
            background: '#16181C',
            border: '1px solid #2E3038',
            borderRadius: 10,
            padding: 20,
            boxShadow: '0 8px 32px rgba(0,0,0,0.5)',
            zIndex: 200,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
            <span style={{ fontWeight: 700, fontSize: 14, color: '#E2E4E9' }}>🔗 Share this workspace</span>
            <button onClick={() => setShowPanel(false)} style={{ background: 'none', border: 'none', color: '#6B7280', cursor: 'pointer', fontSize: 16 }}>✕</button>
          </div>

          <p style={{ color: '#9DA3B4', fontSize: 12, marginBottom: 14, lineHeight: 1.6 }}>
            Send this link to collaborators. They open it in any browser — no installation needed.
          </p>

          {tunnel.url && (
            <>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                  background: '#0E0F11',
                  border: '1px solid #2E3038',
                  borderRadius: 7,
                  padding: '8px 12px',
                  marginBottom: 12,
                }}
              >
                <span style={{ flex: 1, fontSize: 12, color: '#8B98F8', wordBreak: 'break-all', fontFamily: 'monospace' }}>
                  {tunnel.url}
                </span>
                <button
                  onClick={copyUrl}
                  style={{
                    background: copied ? '#4CAF7D22' : '#5B6AF022',
                    border: `1px solid ${copied ? '#4CAF7D44' : '#5B6AF044'}`,
                    borderRadius: 5,
                    color: copied ? '#4CAF7D' : '#8B98F8',
                    padding: '4px 10px',
                    fontSize: 12,
                    cursor: 'pointer',
                    whiteSpace: 'nowrap',
                    fontWeight: 600,
                    transition: 'all 0.2s',
                    flexShrink: 0,
                  }}
                >
                  {copied ? '✓ Copied!' : 'Copy'}
                </button>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                <span style={{ width: 8, height: 8, borderRadius: '50%', background: '#4CAF7D', display: 'inline-block', flexShrink: 0 }} />
                <span style={{ fontSize: 11, color: '#6B7280' }}>
                  Tunnel active via Cloudflare — link expires when you stop it or close the server.
                </span>
              </div>
            </>
          )}

          <button
            onClick={handleStop}
            style={{
              marginTop: 14,
              width: '100%',
              background: 'transparent',
              border: '1px solid #E05C6F44',
              borderRadius: 6,
              color: '#E05C6F',
              padding: '7px',
              fontSize: 12,
              cursor: 'pointer',
              fontWeight: 600,
            }}
          >
            Stop tunnel
          </button>
        </div>
      )}

      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </header>
  );
}
