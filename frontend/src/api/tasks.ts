import { request } from './client'
import type { TodoItem, TodoItemInput } from './types'

export function listTasks(): Promise<TodoItem[]> {
  return request('/api/tasks')
}

export function createTask(input: TodoItemInput): Promise<TodoItem> {
  return request('/api/tasks', {
    method: 'POST',
    body: JSON.stringify(input),
  })
}

export function updateTask(id: string, input: TodoItemInput): Promise<TodoItem> {
  return request(`/api/tasks/${id}`, {
    method: 'PUT',
    body: JSON.stringify(input),
  })
}

export function deleteTask(id: string): Promise<void> {
  return request(`/api/tasks/${id}`, { method: 'DELETE' })
}
