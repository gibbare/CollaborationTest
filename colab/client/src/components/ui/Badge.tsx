import React from 'react';

const PRIORITY_COLORS: Record<string, string> = {
  low: '#4CAF7D',
  medium: '#E0A83B',
  high: '#E05C6F',
};

const STATUS_COLORS: Record<string, string> = {
  backlog: '#6B7280',
  in_progress: '#5B6AF0',
  in_review: '#A855F7',
  done: '#4CAF7D',
};

interface BadgeProps {
  type: 'priority' | 'status';
  value: string;
}

const LABELS: Record<string, string> = {
  low: 'Low',
  medium: 'Medium',
  high: 'High',
  backlog: 'Backlog',
  in_progress: 'In Progress',
  in_review: 'In Review',
  done: 'Done',
};

export function Badge({ type, value }: BadgeProps) {
  const color = type === 'priority' ? PRIORITY_COLORS[value] : STATUS_COLORS[value];
  return (
    <span
      style={{
        display: 'inline-block',
        padding: '2px 8px',
        borderRadius: 4,
        fontSize: 11,
        fontWeight: 600,
        background: color + '28',
        color,
        letterSpacing: '0.03em',
        whiteSpace: 'nowrap',
      }}
    >
      {LABELS[value] ?? value}
    </span>
  );
}
