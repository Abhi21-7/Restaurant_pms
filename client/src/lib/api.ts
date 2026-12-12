interface ApiErrorResponse {
  error?: {
    message?: string
    code?: string
  }
}

export async function apiFetch<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers)
  if (init.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json')
  }

  const response = await fetch(path, {
    credentials: 'include',
    ...init,
    headers,
  })

  const text = await response.text()
  let payload: unknown = null

  if (text) {
    try {
      payload = JSON.parse(text)
    } catch {
      payload = null
    }
  }

  if (!response.ok) {
    const error = (payload as ApiErrorResponse | null)?.error
    throw new Error(error?.message ?? `Request failed (${response.status})`)
  }

  return (payload as { data: T } | null)?.data as T
}
