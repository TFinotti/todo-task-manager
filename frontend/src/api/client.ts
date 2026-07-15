const BASE_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:5064'

const TOKEN_KEY = 'todo.token'

export function getToken(): string | null {
  return localStorage.getItem(TOKEN_KEY)
}

export function setToken(token: string | null) {
  if (token === null) {
    localStorage.removeItem(TOKEN_KEY)
  } else {
    localStorage.setItem(TOKEN_KEY, token)
  }
}

/** Error carrying the status code and any field-level validation messages
 *  from the API's problem details response. */
export class ApiError extends Error {
  readonly status: number
  readonly fieldErrors: Record<string, string[]>

  constructor(status: number, message: string, fieldErrors: Record<string, string[]> = {}) {
    super(message)
    this.status = status
    this.fieldErrors = fieldErrors
  }
}

interface ProblemDetails {
  title?: string
  detail?: string
  errors?: Record<string, string[]>
}

export async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getToken()

  let response: Response
  try {
    response = await fetch(`${BASE_URL}${path}`, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...options.headers,
      },
    })
  } catch {
    throw new ApiError(0, 'Could not reach the server. Is the API running?')
  }

  if (response.status === 401 && token) {
    // Token is missing, invalid, or expired: force a fresh login.
    setToken(null)
    window.dispatchEvent(new Event('auth:expired'))
  }

  if (!response.ok) {
    const problem: ProblemDetails = await response.json().catch(() => ({}))
    throw new ApiError(
      response.status,
      problem.detail ?? problem.title ?? 'Something went wrong. Please try again.',
      problem.errors ?? {},
    )
  }

  if (response.status === 204) {
    return undefined as T
  }

  return response.json()
}
