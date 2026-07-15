export type Priority = 'Low' | 'Medium' | 'High'

export interface TodoItem {
  id: string
  title: string
  description: string | null
  /** Date-only string (yyyy-MM-dd), no time or timezone component. */
  dueDate: string | null
  priority: Priority
  isCompleted: boolean
  createdAt: string
  updatedAt: string
}

export interface TodoItemInput {
  title: string
  description: string | null
  dueDate: string | null
  priority: Priority
  isCompleted: boolean
}

export interface AuthResponse {
  token: string
  email: string
}
