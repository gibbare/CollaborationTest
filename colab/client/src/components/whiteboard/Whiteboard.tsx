import React, { useEffect, useRef, useCallback, useState } from 'react';
import { socket } from '../../lib/socket';
import { User } from '../../types';

interface WhiteboardProps {
  currentUser: User;
}

// Excalidraw is loaded lazily to avoid SSR issues and keep initial bundle small
export function Whiteboard({ currentUser }: WhiteboardProps) {
  const [ExcalidrawComponent, setExcalidrawComponent] = useState<any>(null);
  const [initialData, setInitialData] = useState<any>({ elements: [], appState: { theme: 'dark' } });
  const isRemote = useRef(false);

  useEffect(() => {
    import('@excalidraw/excalidraw').then((mod) => {
      setExcalidrawComponent(() => mod.Excalidraw);
    });
    socket.emit('whiteboard:join');

    const handleUpdate = ({ elements, appState }: any) => {
      isRemote.current = true;
      setInitialData({ elements, appState: { ...appState, theme: 'dark' } });
      setTimeout(() => { isRemote.current = false; }, 50);
    };
    socket.on('whiteboard:update', handleUpdate);
    return () => { socket.off('whiteboard:update', handleUpdate); };
  }, []);

  const handleChange = useCallback(
    (elements: readonly any[], appState: any) => {
      if (isRemote.current) return;
      socket.emit('whiteboard:update', { elements, appState, user: currentUser });
    },
    [currentUser]
  );

  if (!ExcalidrawComponent) {
    return (
      <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#6B7280' }}>
        Loading whiteboard…
      </div>
    );
  }

  return (
    <div style={{ flex: 1, height: '100%', position: 'relative' }}>
      <ExcalidrawComponent
        initialData={initialData}
        onChange={handleChange}
        theme="dark"
        UIOptions={{ canvasActions: { changeViewBackgroundColor: false } }}
      />
    </div>
  );
}
