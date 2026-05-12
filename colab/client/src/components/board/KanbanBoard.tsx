import React, { useEffect, useState, useCallback } from 'react';
import {
  DndContext,
  DragEndEvent,
  DragOverEvent,
  PointerSensor,
  useSensor,
  useSensors,
  closestCorners,
} from '@dnd-kit/core';
import { SortableContext, verticalListSortingStrategy, arrayMove } from '@dnd-kit/sortable';
import { socket } from '../../lib/socket';
import { Task, TaskStatus } from '../../types';
import { KanbanCard } from './KanbanCard';

const COLUMNS: { id: TaskStatus; label: string; color: string }[] = [
  { id: 'backlog',     label: 'Backlog',     color: '#6B7280' },
  { id: 'in_progress', label: 'In Progress', color: '#5B6AF0' },
  { id: 'in_review',   label: 'In Review',   color: '#A855F7' },
  { id: 'done',        label: 'Done',        color: '#4CAF7D' },
];

export function KanbanBoard() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [newTitleMap, setNewTitleMap] = useState<Record<TaskStatus, string>>({
    backlog: '', in_progress: '', in_review: '', done: '',
  });
  const [addingCol, setAddingCol] = useState<TaskStatus | null>(null);

  useEffect(() => {
    fetch('/api/tasks').then((r) => r.json()).then(setTasks);
    const handleList = (list: Task[]) => setTasks(list);
    socket.on('task:list', handleList);
    return () => { socket.off('task:list', handleList); };
  }, []);

  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 5 } }));

  const columnTasks = (colId: TaskStatus) =>
    tasks.filter((t) => t.status === colId).sort((a, b) => a.position - b.position);

  const handleDragEnd = useCallback(
    (event: DragEndEvent) => {
      const { active, over } = event;
      if (!over || active.id === over.id) return;

      const activeTask = tasks.find((t) => t.id === active.id);
      const overTask = tasks.find((t) => t.id === over.id);
      if (!activeTask) return;

      const newStatus = (overTask?.status ?? over.id) as TaskStatus;
      const colTasks = columnTasks(newStatus);
      const oldIdx = colTasks.findIndex((t) => t.id === active.id);
      const newIdx = colTasks.findIndex((t) => t.id === over.id);

      let reordered: Task[];
      if (activeTask.status === newStatus) {
        reordered = arrayMove(colTasks, oldIdx === -1 ? colTasks.length : oldIdx, newIdx === -1 ? colTasks.length : newIdx);
      } else {
        const updated = { ...activeTask, status: newStatus };
        reordered = [...colTasks.filter((t) => t.id !== active.id)];
        reordered.splice(newIdx === -1 ? reordered.length : newIdx, 0, updated);
      }

      const withPositions = reordered.map((t, i) => ({ ...t, position: i * 1000 }));
      socket.emit('task:reorder', withPositions);
    },
    [tasks]
  );

  const addCard = (colId: TaskStatus) => {
    const title = newTitleMap[colId].trim();
    if (!title) return;
    socket.emit('task:create', { title, status: colId });
    setNewTitleMap((m) => ({ ...m, [colId]: '' }));
    setAddingCol(null);
  };

  return (
    <DndContext sensors={sensors} collisionDetection={closestCorners} onDragEnd={handleDragEnd}>
      <div
        style={{
          display: 'flex',
          gap: 12,
          padding: 20,
          height: '100%',
          overflowX: 'auto',
          alignItems: 'flex-start',
        }}
      >
        {COLUMNS.map((col) => {
          const colTasks = columnTasks(col.id);
          return (
            <div
              key={col.id}
              style={{
                width: 260,
                flexShrink: 0,
                background: '#16181C',
                borderRadius: 10,
                border: '1px solid #1E2028',
                display: 'flex',
                flexDirection: 'column',
                maxHeight: '100%',
              }}
            >
              {/* Column header */}
              <div
                style={{
                  padding: '10px 14px',
                  borderBottom: '1px solid #1E2028',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <span
                    style={{
                      width: 8,
                      height: 8,
                      borderRadius: '50%',
                      background: col.color,
                      display: 'inline-block',
                    }}
                  />
                  <span style={{ fontWeight: 600, fontSize: 13, color: '#E2E4E9' }}>{col.label}</span>
                  <span
                    style={{
                      fontSize: 11,
                      background: '#2E3038',
                      color: '#9DA3B4',
                      borderRadius: 10,
                      padding: '1px 7px',
                    }}
                  >
                    {colTasks.length}
                  </span>
                </div>
                <button
                  onClick={() => setAddingCol(addingCol === col.id ? null : col.id)}
                  style={{
                    background: 'none',
                    border: 'none',
                    color: '#6B7280',
                    cursor: 'pointer',
                    fontSize: 18,
                    lineHeight: 1,
                    padding: '0 2px',
                  }}
                  title="Add card"
                >
                  +
                </button>
              </div>

              {/* Cards */}
              <div style={{ flex: 1, overflowY: 'auto', padding: '8px 10px' }}>
                <SortableContext
                  items={colTasks.map((t) => t.id)}
                  strategy={verticalListSortingStrategy}
                >
                  {colTasks.map((task) => (
                    <KanbanCard
                      key={task.id}
                      task={task}
                      onUpdate={(t) => socket.emit('task:update', t)}
                      onDelete={(id) => socket.emit('task:delete', id)}
                    />
                  ))}
                </SortableContext>

                {addingCol === col.id && (
                  <div style={{ marginTop: colTasks.length ? 6 : 0 }}>
                    <input
                      autoFocus
                      placeholder="Card title…"
                      value={newTitleMap[col.id]}
                      onChange={(e) => setNewTitleMap((m) => ({ ...m, [col.id]: e.target.value }))}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') addCard(col.id);
                        if (e.key === 'Escape') setAddingCol(null);
                      }}
                      style={{
                        width: '100%',
                        background: '#0E0F11',
                        border: '1px solid #5B6AF0',
                        borderRadius: 6,
                        padding: '7px 10px',
                        color: '#E2E4E9',
                        fontSize: 13,
                        outline: 'none',
                        fontFamily: 'inherit',
                      }}
                    />
                    <div style={{ display: 'flex', gap: 6, marginTop: 6 }}>
                      <button
                        onClick={() => addCard(col.id)}
                        style={{
                          flex: 1,
                          background: '#5B6AF0',
                          border: 'none',
                          borderRadius: 6,
                          color: '#fff',
                          padding: '6px',
                          cursor: 'pointer',
                          fontSize: 12,
                          fontWeight: 600,
                        }}
                      >
                        Add card
                      </button>
                      <button
                        onClick={() => setAddingCol(null)}
                        style={{
                          background: 'transparent',
                          border: '1px solid #2E3038',
                          borderRadius: 6,
                          color: '#9DA3B4',
                          padding: '6px 10px',
                          cursor: 'pointer',
                          fontSize: 12,
                        }}
                      >
                        ✕
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </DndContext>
  );
}
