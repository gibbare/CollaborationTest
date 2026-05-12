import React, { useState } from 'react';
import { Document } from '../../types';
import { Button } from '../ui/Button';

interface DocumentListProps {
  documents: Document[];
  activeId: string | null;
  onSelect: (id: string) => void;
  onCreate: () => void;
  onRename: (id: string, title: string) => void;
  onDelete: (id: string) => void;
}

export function DocumentList({ documents, activeId, onSelect, onCreate, onRename, onDelete }: DocumentListProps) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState('');

  const startEdit = (doc: Document, e: React.MouseEvent) => {
    e.stopPropagation();
    setEditingId(doc.id);
    setEditTitle(doc.title);
  };

  const commitEdit = (id: string) => {
    if (editTitle.trim()) onRename(id, editTitle.trim());
    setEditingId(null);
  };

  return (
    <div
      style={{
        width: 220,
        borderRight: '1px solid #1E2028',
        background: '#16181C',
        display: 'flex',
        flexDirection: 'column',
        flexShrink: 0,
        overflow: 'hidden',
      }}
    >
      <div
        style={{
          padding: '12px 12px 8px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        <span style={{ fontSize: 11, fontWeight: 700, color: '#6B7280', letterSpacing: '0.08em', textTransform: 'uppercase' }}>
          Documents
        </span>
        <Button size="sm" variant="primary" onClick={onCreate} style={{ padding: '3px 8px', fontSize: 16, lineHeight: 1 }}>
          +
        </Button>
      </div>

      <div style={{ flex: 1, overflowY: 'auto', padding: '0 6px 8px' }}>
        {documents.length === 0 && (
          <div style={{ color: '#4B5260', fontSize: 12, padding: '12px 8px' }}>
            No documents yet. Create one!
          </div>
        )}
        {documents.map((doc) => (
          <div
            key={doc.id}
            onClick={() => onSelect(doc.id)}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 6,
              padding: '7px 8px',
              borderRadius: 6,
              cursor: 'pointer',
              background: activeId === doc.id ? '#5B6AF018' : 'transparent',
              color: activeId === doc.id ? '#8B98F8' : '#9DA3B4',
              marginBottom: 1,
              transition: 'background 0.12s',
            }}
            onMouseOver={(e) => { if (activeId !== doc.id) (e.currentTarget as HTMLDivElement).style.background = '#1E2028'; }}
            onMouseOut={(e) => { if (activeId !== doc.id) (e.currentTarget as HTMLDivElement).style.background = 'transparent'; }}
          >
            <span style={{ fontSize: 13 }}>📝</span>
            {editingId === doc.id ? (
              <input
                autoFocus
                value={editTitle}
                onChange={(e) => setEditTitle(e.target.value)}
                onBlur={() => commitEdit(doc.id)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') commitEdit(doc.id);
                  if (e.key === 'Escape') setEditingId(null);
                }}
                onClick={(e) => e.stopPropagation()}
                style={{
                  flex: 1,
                  background: '#0E0F11',
                  border: '1px solid #5B6AF0',
                  borderRadius: 4,
                  color: '#E2E4E9',
                  fontSize: 12,
                  padding: '2px 6px',
                  outline: 'none',
                }}
              />
            ) : (
              <span
                style={{ flex: 1, fontSize: 13, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}
                onDoubleClick={(e) => startEdit(doc, e)}
              >
                {doc.title}
              </span>
            )}
            <button
              onClick={(e) => { e.stopPropagation(); onDelete(doc.id); }}
              style={{
                background: 'none',
                border: 'none',
                color: '#4B5260',
                cursor: 'pointer',
                fontSize: 12,
                padding: '0 2px',
                opacity: 0,
                transition: 'opacity 0.15s',
              }}
              className="delete-btn"
              title="Delete"
            >
              ✕
            </button>
          </div>
        ))}
      </div>
      <style>{`.delete-btn { opacity: 0 !important; } div:hover > .delete-btn { opacity: 1 !important; }`}</style>
    </div>
  );
}
