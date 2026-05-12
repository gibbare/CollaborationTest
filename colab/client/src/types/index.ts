export interface User {
  id: string;
  name: string;
  color: string;
}

export interface Message {
  id: string;
  user_name: string;
  user_color: string;
  body: string;
  created_at: number;
}
