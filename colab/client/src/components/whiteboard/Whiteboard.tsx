import React, { useEffect, useRef, useCallback, useState } from 'react';
import { socket } from '../../lib/socket';
import { User } from '../../types';

interface WhiteboardProps {
  currentUser: User;
}

const GRID_SIZE = 60; // px per cell — "2×2" feel

const BG_PRESETS = [
  { label: 'Dark',      value: '#1a1b1e' },
  { label: 'Navy',      value: '#0d1b2a' },
  { label: 'Slate',     value: '#1e2a3a' },
  { label: 'Forest',    value: '#0f1f17' },
  { label: 'Off-white', value: '#f5f5f0' },
  { label: 'White',     value: '#ffffff' },
];

/** Returns dot color for overlay grid based on bg brightness */
function gridDotColor(hex: string): string {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  const lum = 0.299 * r + 0.587 * g + 0.114 * b;
  // Dark background → light dots; light background → dark dots
  return lum < 128
    ? 'rgba(200, 210, 255, 0.13)'
    : 'rgba(60, 60, 100, 0.12)';
}

export function Whiteboard({ currentUser }: WhiteboardProps) {
  const [Excalidraw, setExcalidraw] = useState<any>(null);
  const [bgColor, setBgColor]         = useState('#1a1b1e');
  const [gridEnabled, setGridEnabled] = useState(false);
  const [showBgPicker, setShowBgPicker] = useState(false);
  const [toast, setToast]             = useState<string | null>(null);

  const api          = useRef<any>(null);
  const isRemote     = useRef(false);
  const isUpdating   = useRef(false);
  const prevLocked   = useRef(true);

  useEffect(() => {
    import('@excalidraw/excalidraw').then(mod => setExcalidraw(() => mod.Excalidraw));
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
    setTimeout(() => setToast(null), 2200);
  };

  // ---------------------------------------------------------------
  // onChange — enforce always-locked tool + repurpose lock button
  // ---------------------------------------------------------------
  const handleChange = useCallback((elements: any[], appState: any) => {
    if (isUpdating.current) return;

    const wasLocked = prevLocked.current;
    const isLocked  = appState.activeTool?.locked ?? true;

    if (wasLocked && !isLocked) {
      // Lock button was clicked — toggle position-lock on selected elements
      const selectedIds = new Set(Object.keys(appState.selectedElementIds || {}));
      if (selectedIds.size > 0) {
        const anyUnlocked = elements.some(el => selectedIds.has(el.id) && !el.locked);
        const next = elements.map(el =>
          selectedIds.has(el.id) ? { ...el, locked: anyUnlocked } : el
        );
        isUpdating.current = true;
        api.current?.updateScene({
          elements: next,
          appState: { activeTool: { ...appState.activeTool, locked: true } },
        });
        isUpdating.current = false;
        showToast(anyUnlocked
          ? `🔒 ${selectedIds.size} element${selectedIds.size > 1 ? 's' : ''} locked`
          : `🔓 ${selectedIds.size} element${selectedIds.size > 1 ? 's' : ''} unlocked`);
      } else {
        isUpdating.current = true;
        api.current?.updateScene({ appState: { activeTool: { ...appState.activeTool, locked: true } } });
        isUpdating.current = false;
        showToast('Select elements first to lock them');
      }
      prevLocked.current = true;
      return;
    }

    // Keep tool always locked (no revert to cursor after drawing)
    if (!isLocked) {
      isUpdating.current = true;
      api.current?.updateScene({ appState: { activeTool: { ...appState.activeTool, locked: true } } });
      isUpdating.current = false;
    }
    prevLocked.current = isLocked;

    if (!isRemote.current) {
      socket.emit('whiteboard:update', { elements, appState, user: currentUser });
    }
  }, [currentUser]);

  const toggleGrid = useCallback(() => setGridEnabled(v => !v), []);

  const applyBg = useCallback((color: string) => {
    setBgColor(color);
    api.current?.updateScene({ appState: { viewBackgroundColor: color } });
    setShowBgPicker(false);
  }, []);

  // ---------------------------------------------------------------
  // Custom top-right controls inside Excalidraw
  // ---------------------------------------------------------------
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

      {/* Background picker */}
      <div style={{ position: 'relative' }}>
        <button
          onClick={() => setShowBgPicker(v => !v)}
          title="Canvas background color"
          style={{ ...CTRL_BTN, gap: 5, paddingLeft: 8 }}
        >
          <span style={{ width: 12, height: 12, borderRadius: 3, background: bgColor, border: '1px solid #ffffff33', display: 'inline-block', flexShrink: 0 }} />
          BG
        </button>

        {showBgPicker && (
          <div
            onClick={e => e.stopPropagation()}
            style={{
              position: 'absolute', top: 36, right: 0,
              background: '#16181C', border: '1px solid #2E3038', borderRadius: 10,
              padding: 14, boxShadow: '0 8px 24px rgba(0,0,0,0.6)', zIndex: 1000, minWidth: 200,
            }}
          >
            <div style={{ fontSize: 11, color: '#6B7280', marginBottom: 10, fontWeight: 600, letterSpacing: '0.06em', textTransform: 'uppercase' }}>
              Canvas background
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 6, marginBottom: 12 }}>
              {BG_PRESETS.map(({ label, value }) => (
                <button key={value} onClick={() => applyBg(value)} title={label} style={{
                  display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4,
                  background: 'transparent',
                  border: `2px solid ${bgColor === value ? '#5B6AF0' : '#2E3038'}`,
                  borderRadius: 6, padding: '6px 4px', cursor: 'pointer',
                }}>
                  <span style={{ width: 28, height: 28, borderRadius: 5, background: value, border: '1px solid #ffffff22', display: 'block' }} />
                  <span style={{ fontSize: 10, color: '#9DA3B4' }}>{label}</span>
                </button>
              ))}
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <label style={{ fontSize: 11, color: '#6B7280', whiteSpace: 'nowrap' }}>Custom:</label>
              <input type="color" value={bgColor} onChange={e => applyBg(e.target.value)}
                style={{ flex: 1, height: 28, border: 'none', borderRadius: 4, cursor: 'pointer', background: 'none', padding: 0 }} />
            </div>
          </div>
        )}
      </div>
    </div>
  ), [gridEnabled, bgColor, showBgPicker, toggleGrid, applyBg]);

  if (!Excalidraw) {
    return <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#6B7280' }}>Loading whiteboard…</div>;
  }

  return (
    <div
      style={{ flex: 1, height: '100%', position: 'relative', overflow: 'hidden' }}
      onClick={() => setShowBgPicker(false)}
    >
      <div onClick={e => e.stopPropagation()} style={{ height: '100%' }}>
        <Excalidraw
          excalidrawAPI={(a: any) => { api.current = a; }}
          initialData={{
            elements: [],
            appState: {
              theme: 'light',
              viewBackgroundColor: bgColor,
              gridSize: null,           // we use our own CSS grid overlay
              activeTool: { type: 'selection', locked: true },
            },
          }}
          onChange={handleChange}
          renderTopRightUI={renderTopRightUI}
          UIOptions={{ canvasActions: { changeViewBackgroundColor: false } }}
        />
      </div>

      {/* Custom dotted-grid overlay — CSS only, pointer-events: none */}
      {gridEnabled && (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            pointerEvents: 'none',
            backgroundImage: `radial-gradient(circle, ${gridDotColor(bgColor)} 1.2px, transparent 1.2px)`,
            backgroundSize: `${GRID_SIZE}px ${GRID_SIZE}px`,
            zIndex: 1,
          }}
        />
      )}

      {/* Toast */}
      {toast && (
        <div style={{
          position: 'absolute', bottom: 24, left: '50%', transform: 'translateX(-50%)',
          background: '#16181C', border: '1px solid #2E3038', borderRadius: 8,
          padding: '8px 16px', fontSize: 13, color: '#E2E4E9',
          boxShadow: '0 4px 16px rgba(0,0,0,0.4)', pointerEvents: 'none',
          zIndex: 9999, animation: 'fadeIn 0.15s ease',
        }}>
          {toast}
        </div>
      )}

      <style>{`
        @keyframes fadeIn {
          from { opacity: 0; transform: translateX(-50%) translateY(6px); }
          to   { opacity: 1; transform: translateX(-50%) translateY(0); }
        }
      `}</style>
    </div>
  );
}

const CTRL_BTN: React.CSSProperties = {
  display: 'flex', alignItems: 'center', gap: 4,
  padding: '5px 10px', borderRadius: 6,
  border: '1px solid #2E3038', background: 'transparent',
  color: '#9DA3B4', fontSize: 12, fontWeight: 600,
  cursor: 'pointer', fontFamily: 'inherit', transition: 'all 0.12s',
};
