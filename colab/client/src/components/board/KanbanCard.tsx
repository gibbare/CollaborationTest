import React, { useState } from 'react';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { Task } from '../../types';
import { Badge } from '../ui/Badge';
import { Avatar } from '../ui/Avatar';

interface KanbanCardProps {
  task: Task;
  onUpdate: (task: Task) => void;
  onDelete: (id: string) => void;
}

const PRIORITY_OPTIONS = ['low', 'medium', 'high'] as const;

export function KanbanCard({ task, onUpdate, onDelete }: KanbanCardProps) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(task.title);
  const [assignee, setAssignee] = useState(task.assignee ?? '');
  const [dueDate, setDueDate] = useState(task.due_date ?? '');
  const [priority, setPriority] = useState(task.priority);

  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: task.id });
  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.4 : 1,
  };

  const save = () => {
    onUpdate({ ...task, title: draft.trim() || task.title, assignee: assignee || null, due_date: dueDate || null, priority });
    setEditing(false);
  };

  return (
    <div
      ref={setNodeRef}
      style={{
        ...style,
        background: '#16181C',
        border: '1px solid #2E3038',
        borderRadius: 8,
        padding: '10px 12px',
        marginBottom: 6,
        cursor: isDragging ? 'grabbing' : 'grab',
        userSelect: 'none',
        transition: 'box-shadow 0.15s',
      }}
      {...attributes}
      {...listeners}
    >
      {editing ? (
        <div
          style={{ display: 'flex', flexDirection: 'column', gap: 8 }}
          onClick={(e) => e.stopPropagation()}
          onPointerDown={(e) => e.stopPropagation()}
        >
          <input
            autoFocus
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            style={INPUT_STYLE}
            placeholder="Card title"
          />
          <input
            value={assignee}
            onChange={(e) => setAssignee(e.target.value)}
            style={INPUT_STYLE}
            placeholder="Assignee name"
          />
          <input
            type="date"
            value={dueDate}
            onChange={(e) => setDueDate(e.target.value)}
            style={INPUT_STYLE}
          />
          <select value={priority} onChange={(e) => setPriority(e.target.value as any)} style={INPUT_STYLE}>
            {PRIORITY_OPTIONS.map((p) => <option key={p} value={p}>{p[0].toUpperCase() + p.slice(1)}</option>)}
          </select>
          <div style={{ display: 'flex', gap: 6, justifyContent: 'flex-end' }}>
            <button onClick={() => setEditing(false)} style={GHOST_BTN}>Cancel</button>
            <button onClick={save} style={PRIMARY_BTN}>Save</button>
          </div>
        </div>
      ) : (
        <div>
          <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 6, marginBottom: 8 }}>
            <span style={{ fontSize: 13, color: '#E2E4E9', lineHeight: 1.4, flex: 1 }}>{task.title}</span>
            <div style={{ display: 'flex', gap: 4, flexShrink: 0 }}>
              <button
                onClick={(e) => { e.stopPropagation(); setEditing(true); }}
                onPointerDown={(e) => e.stopPropagation()}
                style={{ ...GHOST_BTN, padding: '2px 5px', fontSize: 11 }}
              >
                ✎
              </button>
              <button
                onClick={(e) => { e.stopPropagation(); onDelete(task.id); }}
                onPointerDown={(e) => e.stopPropagation()}
                style={{ ...GHOST_BTN, padding: '2px 5px', fontSize: 11, color: '#E05C6F' }}
              >
                ✕
              </button>
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 4 }}>
            <Badge type="priority" value={task.priority} />
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              {task.due_date && (
                <span style={{ fontSize: 11, color: '#6B7280' }}>📅 {task.due_date}</span>
              )}
              {task.assignee && (
                <Avatar name={task.assignee} color="#5B6AF0" size={20} title={task.assignee} />
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

const INPUT_STYLE: React.CSSProperties = {
  background: '#0E0F11',
  border: '1px solid #2E3038',
  borderRadius: 6,
  padding: '6px 10px',
  color: '#E2E4E9',
  fontSize: 12,
  outline: 'none',
  width: '100%',
  fontFamily: 'inherit',
};

const GHOST_BTN: React.CSSProperties = {
  background: 'transparent',
  border: '1px solid #2E3038',
  borderRadius: 5,
  color: '#9DA3B4',
  cursor: 'pointer',
  fontSize: 12,
  padding: '4px 8px',
};

const PRIMARY_BTN: React.CSSProperties = {
  background: '#5B6AF0',
  border: 'none',
  borderRadius: 5,
  color: '#fff',
  cursor: 'pointer',
  fontSize: 12,
  padding: '4px 10px',
  fontWeight: 600,
};
