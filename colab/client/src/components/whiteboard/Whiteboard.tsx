import React, { useEffect, useRef, useCallback, useState } from 'react';
import { socket } from '../../lib/socket';
import { User } from '../../types';

interface WhiteboardProps {
  currentUser: User;
}

const GRID_SIZE = 20;

const BG_PRESETS = [
  { label: 'Dark',       value: '#1a1b1e' },
  { label: 'Navy',       value: '#0d1b2a' },
  { label: 'Slate',      value: '#1e2a3a' },
  { label: 'Forest',     value: '#0f1f17' },
  { label: 'Off-white',  value: '#f5f5f0' },
  { label: 'White',      value: '#ffffff' },
];

export function Whiteboard({ currentUser }: WhiteboardProps) {
  const [Excalidraw, setExcalidraw] = useState<any>(null);
  const [bgColor, setBgColor] = useState('#1a1b1e');
  const [gridEnabled, setGridEnabled] = useState(false);
  const [showBgPicker, setShowBgPicker] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const api = useRef<any>(null);
  const isRemote = useRef(false);
  const isUpdating = useRef(false);  // re-entry guard for updateScene calls
  const prevToolLocked = useRef(true);

  useEffect(() => {
    import('@excalidraw/excalidraw').then((mod) => setExcalidraw(() => mod.Excalidraw));
    socket.emit('whiteboard:join');

    const handleRemote = ({ elements }: any) => {
      if (!api.current) return;
      isRemote.current = true;
      api.current.updateScene({ elements });
      setTimeout(() => { isRemote.current = false; }, 80);
    };
    socket.on('whiteboard:update', handleRemote);
    return () => { socket.off('whiteboard:update', handleRemote); };
  }, []);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2000);
  };

  // ------------------------------------------------------------------
  // onChange: intercept lock-button click + enforce always-locked tool
  // ------------------------------------------------------------------
  const handleChange = useCallback((elements: any[], appState: any) => {
    if (isUpdating.current) return;

    const toolWasLocked = prevToolLocked.current;
    const toolIsLocked  = appState.activeTool?.locked ?? true;

    // Detect lock-button click: tool just went from locked → unlocked
    if (toolWasLocked && !toolIsLocked) {
      const selectedIds = new Set(Object.keys(appState.selectedElementIds || {}));

      if (selectedIds.size > 0) {
        // Toggle locked state on every selected element
        const anyUnlocked = elements.some(el => selectedIds.has(el.id) && !el.locked);
        const nextElements = elements.map(el =>
          selectedIds.has(el.id) ? { ...el, locked: anyUnlocked } : el
        );
        isUpdating.current = true;
        api.current?.updateScene({
          elements: nextElements,
          appState: { activeTool: { ...appState.activeTool, locked: true } },
        });
        isUpdating.current = false;

        const count = selectedIds.size;
        showToast(anyUnlocked
          ? `🔒 ${count} element${count > 1 ? 's' : ''} locked`
          : `🔓 ${count} element${count > 1 ? 's' : ''} unlocked`
        );
      } else {
        // Nothing selected — just restore locked state
        isUpdating.current = true;
        api.current?.updateScene({
          appState: { activeTool: { ...appState.activeTool, locked: true } },
        });
        isUpdating.current = false;
        showToast('Select elements first to lock them');
      }
      prevToolLocked.current = true;
      return;
    }

    // Always keep the tool locked so it doesn't revert to cursor after drawing
    if (!toolIsLocked) {
      isUpdating.current = true;
      api.current?.updateScene({
        appState: { activeTool: { ...appState.activeTool, locked: true } },
      });
      isUpdating.current = false;
    }
    prevToolLocked.current = toolIsLocked;

    // Broadcast to collaborators (skip remote echoes)
    if (!isRemote.current) {
      socket.emit('whiteboard:update', { elements, appState, user: currentUser });
    }
  }, [currentUser]);

  // ------------------------------------------------------------------
  // Grid toggle
  // ------------------------------------------------------------------
  const toggleGrid = useCallback(() => {
    const next = !gridEnabled;
    setGridEnabled(next);
    api.current?.updateScene({ appState: { gridSize: next ? GRID_SIZE : null } });
  }, [gridEnabled]);

  // ------------------------------------------------------------------
  // Background color
  // ------------------------------------------------------------------
  const applyBg = useCallback((color: string) => {
    setBgColor(color);
    api.current?.updateScene({ appState: { viewBackgroundColor: color } });
    setShowBgPicker(false);
  }, []);

  // ------------------------------------------------------------------
  // Custom top-right controls rendered inside Excalidraw
  // ------------------------------------------------------------------
  const renderTopRightUI = useCallback(() => (
    <div style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '4px 8px' }}>
      {/* Grid toggle */}
      <button
        onClick={toggleGrid}
        title={gridEnabled ? 'Hide grid' : 'Show dotted grid'}
        style={{
          ...CTRL_BTN,
          background: gridEnabled ? '#5B6AF022' : 'transparent',
          color:      gridEnabled ? '#8B98F8'   : '#9DA3B4',
          border:     `1px solid ${gridEnabled ? '#5B6AF066' : '#2E3038'}`,
        }}
      >
        ⊞
      </button>

      {/* Background color */}
      <div style={{ position: 'relative' }}>
        <button
          onClick={() => setShowBgPicker(v => !v)}
          title="Canvas background color"
          style={{
            ...CTRL_BTN,
            gap: 5,
            paddingLeft: 8,
          }}
        >
          <span style={{
            width: 12, height: 12, borderRadius: 3,
            background: bgColor,
            border: '1px solid #ffffff33',
            display: 'inline-block',
            flexShrink: 0,
          }} />
          BG
        </button>

        {showBgPicker && (
          <div
            style={{
              position: 'absolute',
              top: 36,
              right: 0,
              background: '#16181C',
              border: '1px solid #2E3038',
              borderRadius: 10,
              padding: 14,
              boxShadow: '0 8px 24px rgba(0,0,0,0.6)',
              zIndex: 1000,
              minWidth: 200,
            }}
          >
            <div style={{ fontSize: 11, color: '#6B7280', marginBottom: 10, fontWeight: 600, letterSpacing: '0.06em', textTransform: 'uppercase' }}>
              Canvas background
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 6, marginBottom: 12 }}>
              {BG_PRESETS.map(({ label, value }) => (
                <button
                  key={value}
                  onClick={() => applyBg(value)}
                  title={label}
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    gap: 4,
                    background: 'transparent',
                    border: `2px solid ${bgColor === value ? '#5B6AF0' : '#2E3038'}`,
                    borderRadius: 6,
                    padding: '6px 4px',
                    cursor: 'pointer',
                  }}
                >
                  <span style={{
                    width: 28, height: 28, borderRadius: 5,
                    background: value,
                    border: '1px solid #ffffff22',
                    display: 'block',
                  }} />
                  <span style={{ fontSize: 10, color: '#9DA3B4' }}>{label}</span>
                </button>
              ))}
            </div>
            {/* Custom color picker */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <label style={{ fontSize: 11, color: '#6B7280', whiteSpace: 'nowrap' }}>Custom:</label>
              <input
                type="color"
                value={bgColor}
                onChange={e => applyBg(e.target.value)}
                style={{
                  flex: 1,
                  height: 28,
                  border: 'none',
                  borderRadius: 4,
                  cursor: 'pointer',
                  background: 'none',
                  padding: 0,
                }}
              />
            </div>
          </div>
        )}
      </div>
    </div>
  ), [gridEnabled, bgColor, showBgPicker, toggleGrid, applyBg]);

  if (!Excalidraw) {
    return (
      <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#6B7280' }}>
        Loading whiteboard…
      </div>
    );
  }

  return (
    <div style={{ flex: 1, height: '100%', position: 'relative' }} onClick={() => setShowBgPicker(false)}>
      {/* Stop click-through from closing bg picker when clicking inside it */}
      <div onClick={e => e.stopPropagation()} style={{ height: '100%' }}>
        <Excalidraw
          excalidrawAPI={(a: any) => { api.current = a; }}
          initialData={{
            elements: [],
            appState: {
              theme: 'dark',
              viewBackgroundColor: bgColor,
              gridSize: null,
              activeTool: { type: 'selection', locked: true },
            },
          }}
          onChange={handleChange}
          renderTopRightUI={renderTopRightUI}
          UIOptions={{ canvasActions: { changeViewBackgroundColor: false } }}
        />
      </div>

      {/* Toast notification for lock/unlock */}
      {toast && (
        <div
          style={{
            position: 'absolute',
            bottom: 24,
            left: '50%',
            transform: 'translateX(-50%)',
            background: '#16181C',
            border: '1px solid #2E3038',
            borderRadius: 8,
            padding: '8px 16px',
            fontSize: 13,
            color: '#E2E4E9',
            boxShadow: '0 4px 16px rgba(0,0,0,0.4)',
            pointerEvents: 'none',
            zIndex: 9999,
            animation: 'fadeIn 0.15s ease',
          }}
        >
          {toast}
        </div>
      )}

      <style>{`
        @keyframes fadeIn { from { opacity: 0; transform: translateX(-50%) translateY(6px); } to { opacity: 1; transform: translateX(-50%) translateY(0); } }
      `}</style>
    </div>
  );
}

const CTRL_BTN: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: 4,
  padding: '5px 10px',
  borderRadius: 6,
  border: '1px solid #2E3038',
  background: 'transparent',
  color: '#9DA3B4',
  fontSize: 12,
  fontWeight: 600,
  cursor: 'pointer',
  fontFamily: 'inherit',
  transition: 'all 0.12s',
};
