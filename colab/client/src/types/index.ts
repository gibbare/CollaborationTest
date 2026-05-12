export interface User {
  id: string;
  name: string;
  color: string;
}

export interface Document {
  id: string;
  title: string;
  content_json: string;
  updated_at: number;
}

export interface Message {
  id: string;
  user_name: string;
  user_color: string;
  body: string;
  created_at: number;
}

export type TaskStatus = 'backlog' | 'in_progress' | 'in_review' | 'done';
export type TaskPriority = 'low' | 'medium' | 'high';

export interface Task {
  id: string;
  title: string;
  status: TaskStatus;
  priority: TaskPriority;
  assignee: string | null;
  due_date: string | null;
  position: number;
}

export type View = 'documents' | 'board' | 'whiteboard' | 'chat';
