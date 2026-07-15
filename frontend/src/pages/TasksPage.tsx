import { useEffect, useMemo, useState } from 'react'
import { createTask, deleteTask, listTasks, updateTask } from '../api/tasks'
import type { TodoItem, TodoItemInput } from '../api/types'
import { useAuth } from '../auth/useAuth'
import { TaskForm } from '../components/TaskForm'
import { TaskItem } from '../components/TaskItem'

type Filter = 'all' | 'active' | 'completed'

const FILTERS: { value: Filter; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'active', label: 'Active' },
  { value: 'completed', label: 'Completed' },
]

export function TasksPage() {
  const { email, signOut } = useAuth()

  const [tasks, setTasks] = useState<TodoItem[]>([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)
  const [filter, setFilter] = useState<Filter>('all')

  useEffect(() => {
    let cancelled = false

    async function load() {
      try {
        const items = await listTasks()
        if (!cancelled) {
          setTasks(items)
        }
      } catch (err) {
        if (!cancelled) {
          setLoadError(err instanceof Error ? err.message : 'Failed to load tasks.')
        }
      } finally {
        if (!cancelled) {
          setLoading(false)
        }
      }
    }

    load()
    return () => {
      cancelled = true
    }
  }, [])

  const visibleTasks = useMemo(() => {
    switch (filter) {
      case 'active':
        return tasks.filter((task) => !task.isCompleted)
      case 'completed':
        return tasks.filter((task) => task.isCompleted)
      default:
        return tasks
    }
  }, [tasks, filter])

  const activeCount = tasks.filter((task) => !task.isCompleted).length

  async function handleCreate(input: TodoItemInput) {
    const created = await createTask(input)
    setTasks((current) => [created, ...current])
  }

  async function handleUpdate(id: string, input: TodoItemInput) {
    setActionError(null)
    try {
      const updated = await updateTask(id, input)
      setTasks((current) => current.map((task) => (task.id === id ? updated : task)))
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Failed to update the task.')
      throw err
    }
  }

  async function handleDelete(id: string) {
    setActionError(null)
    try {
      await deleteTask(id)
      setTasks((current) => current.filter((task) => task.id !== id))
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Failed to delete the task.')
    }
  }

  return (
    <main className="tasks-layout">
      <header className="tasks-header">
        <div>
          <h1>My tasks</h1>
          <p className="subtitle">
            {activeCount === 0
              ? 'All caught up!'
              : `${activeCount} task${activeCount === 1 ? '' : 's'} to go`}
          </p>
        </div>
        <div className="user-menu">
          <span className="user-email">{email}</span>
          <button onClick={signOut}>Log out</button>
        </div>
      </header>

      <section className="card">
        <h2>Add a task</h2>
        <TaskForm submitLabel="Add task" onSubmit={handleCreate} />
      </section>

      <section className="card">
        <div className="list-header">
          <h2>Tasks</h2>
          <div className="filters" role="tablist">
            {FILTERS.map(({ value, label }) => (
              <button
                key={value}
                role="tab"
                aria-selected={filter === value}
                className={filter === value ? 'filter active' : 'filter'}
                onClick={() => setFilter(value)}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {actionError && (
          <p className="error-banner" role="alert">
            {actionError}
          </p>
        )}

        {loading ? (
          <p className="empty-state">Loading your tasks…</p>
        ) : loadError ? (
          <p className="error-banner" role="alert">
            {loadError}
          </p>
        ) : visibleTasks.length === 0 ? (
          <p className="empty-state">
            {filter === 'all'
              ? 'No tasks yet. Add your first one above.'
              : filter === 'active'
                ? 'No active tasks. Enjoy the break!'
                : 'Nothing completed yet.'}
          </p>
        ) : (
          <ul className="task-list">
            {visibleTasks.map((task) => (
              <TaskItem
                key={task.id}
                task={task}
                onUpdate={handleUpdate}
                onDelete={handleDelete}
              />
            ))}
          </ul>
        )}
      </section>
    </main>
  )
}
