import { useState } from 'react'
import type { TodoItem, TodoItemInput } from '../api/types'
import { formatDueDate, isDueToday, isOverdue } from '../utils/dates'
import { TaskForm } from './TaskForm'

interface TaskItemProps {
  task: TodoItem
  onUpdate: (id: string, input: TodoItemInput) => Promise<void>
  onDelete: (id: string) => Promise<void>
}

export function TaskItem({ task, onUpdate, onDelete }: TaskItemProps) {
  const [editing, setEditing] = useState(false)
  const [busy, setBusy] = useState(false)

  async function handleToggle() {
    setBusy(true)
    try {
      await onUpdate(task.id, {
        title: task.title,
        description: task.description,
        dueDate: task.dueDate,
        priority: task.priority,
        isCompleted: !task.isCompleted,
      })
    } finally {
      setBusy(false)
    }
  }

  async function handleDelete() {
    if (!window.confirm(`Delete "${task.title}"? This cannot be undone.`)) {
      return
    }
    setBusy(true)
    try {
      await onDelete(task.id)
    } finally {
      setBusy(false)
    }
  }

  if (editing) {
    return (
      <li className="task-item">
        <TaskForm
          initial={task}
          submitLabel="Save changes"
          onCancel={() => setEditing(false)}
          onSubmit={async (input) => {
            await onUpdate(task.id, input)
            setEditing(false)
          }}
        />
      </li>
    )
  }

  const overdue = isOverdue(task.dueDate, task.isCompleted)
  const dueToday = isDueToday(task.dueDate, task.isCompleted)

  return (
    <li className={`task-item ${task.isCompleted ? 'completed' : ''}`}>
      <input
        type="checkbox"
        checked={task.isCompleted}
        disabled={busy}
        onChange={handleToggle}
        aria-label={`Mark "${task.title}" as ${task.isCompleted ? 'active' : 'completed'}`}
      />

      <div className="task-body">
        <span className="task-title">{task.title}</span>
        {task.description && <span className="task-description">{task.description}</span>}
        <span className="task-meta">
          <span className={`badge priority-${task.priority.toLowerCase()}`}>
            {task.priority}
          </span>
          {task.dueDate && (
            <span
              className={`badge due ${overdue ? 'overdue' : ''} ${dueToday ? 'due-today' : ''}`}
            >
              {overdue && 'Overdue · '}
              {dueToday ? 'Due today' : formatDueDate(task.dueDate)}
            </span>
          )}
        </span>
      </div>

      <div className="task-actions">
        <button onClick={() => setEditing(true)} disabled={busy}>
          Edit
        </button>
        <button className="danger" onClick={handleDelete} disabled={busy}>
          Delete
        </button>
      </div>
    </li>
  )
}
