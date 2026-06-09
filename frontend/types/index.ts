export interface User {
  id: string;
  email: string;
  name: string;
  avatar_url?: string;
}

export type TaskStatus = "todo" | "in_progress" | "done";
export type TaskPriority = "low" | "medium" | "high";

export interface Task {
  id: string;
  title: string;
  description?: string;
  status: TaskStatus;
  priority: TaskPriority;
  creator_id: string;
  assignee_id: string;
  creator?: User;
  assignee?: User;
  due_date?: string;
  created_at: string;
  updated_at?: string;
}

export interface AuthContextType {
  user: User | null;
  token: string | null;
  login: (token: string, user: User) => void;
  logout: () => void;
  loading: boolean;
}
