import { useState } from 'react'
import type { FormEvent } from 'react'
import { ApiError } from '../api/client'
import type { Priority, TodoItem, TodoItemInput } from '../api/types'

const PRIORITIES: Priority[] = ['Low', 'Medium', 'High']

interface TaskFormProps {
  /** When set, the form edits an existing task; otherwise it creates one. */
  initial?: TodoItem
  submitLabel: string
  onSubmit: (input: TodoItemInput) => Promise<void>
  onCancel?: () => void
}

export function TaskForm({ initial, submitLabel, onSubmit, onCancel }: TaskFormProps) {
  const [title, setTitle] = useState(initial?.title ?? '')
  const [description, setDescription] = useState(initial?.description ?? '')
  const [dueDate, setDueDate] = useState(initial?.dueDate ?? '')
  const [priority, setPriority] = useState<Priority>(initial?.priority ?? 'Medium')
  const [error, setError] = useState<string | null>(null)
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({})
  const [submitting, setSubmitting] = useState(false)

  const isEdit = initial !== undefined

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setError(null)
    setFieldErrors({})

    if (title.trim() === '') {
      setFieldErrors({ Title: ['Title is required.'] })
      return
    }
    if (title.trim().length > 200) {
      setFieldErrors({ Title: ['Title must be 200 characters or fewer.'] })
      return
    }

    setSubmitting(true)
    try {
      await onSubmit({
        title: title.trim(),
        description: description.trim() === '' ? null : description.trim(),
        dueDate: dueDate === '' ? null : dueDate,
        priority,
        isCompleted: initial?.isCompleted ?? false,
      })
      if (!isEdit) {
        setTitle('')
        setDescription('')
        setDueDate('')
        setPriority('Medium')
      }
    } catch (err) {
      // Keep the user's input; just surface what went wrong.
      if (err instanceof ApiError && Object.keys(err.fieldErrors).length > 0) {
        setFieldErrors(err.fieldErrors)
      } else {
        setError(err instanceof Error ? err.message : 'Something went wrong.')
      }
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <form className={`task-form ${isEdit ? 'task-form-edit' : ''}`} onSubmit={handleSubmit}>
      {error && (
        <p className="error-banner" role="alert">
          {error}
        </p>
      )}

      <div className="task-form-row">
        <div className="task-form-field grow">
          <label htmlFor={`title-${initial?.id ?? 'new'}`}>Title</label>
          <input
            id={`title-${initial?.id ?? 'new'}`}
            type="text"
            value={title}
            placeholder="What needs to be done?"
            maxLength={200}
            onChange={(event) => setTitle(event.target.value)}
          />
          {fieldErrors.Title?.map((message) => (
            <p key={message} className="field-error" role="alert">
              {message}
            </p>
          ))}
        </div>

        <div className="task-form-field">
          <label htmlFor={`due-${initial?.id ?? 'new'}`}>Due date</label>
          <input
            id={`due-${initial?.id ?? 'new'}`}
            type="date"
            value={dueDate}
            onChange={(event) => setDueDate(event.target.value)}
          />
          {fieldErrors.DueDate?.map((message) => (
            <p key={message} className="field-error" role="alert">
              {message}
            </p>
          ))}
        </div>

        <div className="task-form-field">
          <label htmlFor={`priority-${initial?.id ?? 'new'}`}>Priority</label>
          <select
            id={`priority-${initial?.id ?? 'new'}`}
            value={priority}
            onChange={(event) => setPriority(event.target.value as Priority)}
          >
            {PRIORITIES.map((value) => (
              <option key={value} value={value}>
                {value}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="task-form-field">
        <label htmlFor={`description-${initial?.id ?? 'new'}`}>
          Description <span className="hint-inline">(optional)</span>
        </label>
        <textarea
          id={`description-${initial?.id ?? 'new'}`}
          value={description}
          rows={2}
          maxLength={2000}
          placeholder="Any details worth remembering"
          onChange={(event) => setDescription(event.target.value)}
        />
        {fieldErrors.Description?.map((message) => (
          <p key={message} className="field-error" role="alert">
            {message}
          </p>
        ))}
      </div>

      <div className="task-form-actions">
        <button type="submit" className="primary" disabled={submitting}>
          {submitting ? 'Saving…' : submitLabel}
        </button>
        {onCancel && (
          <button type="button" onClick={onCancel} disabled={submitting}>
            Cancel
          </button>
        )}
      </div>
    </form>
  )
}
