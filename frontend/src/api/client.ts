import type { CreatedResponse, SubmissionResponse, UpdateSubmissionRequest } from '../types'

const API_BASE_URL = '/api'

/** Error thrown for any non-2xx API response, carrying the backend's error code and message. */
export class ApiError extends Error {
  readonly status: number
  readonly code: string

  constructor(status: number, code: string, message: string) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.code = code
  }
}

async function request<ResponseBody>(path: string, options?: RequestInit): Promise<ResponseBody> {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  })

  if (!response.ok) {
    let code = 'error'
    let message = `Request failed with status ${response.status}`
    try {
      const body = await response.json()
      if (body?.error) {
        code = body.error.code ?? code
        message = body.error.message ?? message
      }
    } catch {
      // Non-JSON error body: keep the generic message.
    }
    throw new ApiError(response.status, code, message)
  }

  if (response.status === 204) {
    return undefined as ResponseBody
  }
  return (await response.json()) as ResponseBody
}

export function createSubmission(): Promise<CreatedResponse> {
  return request<CreatedResponse>('/submissions', { method: 'POST' })
}

export function getSubmission(id: string): Promise<SubmissionResponse> {
  return request<SubmissionResponse>(`/submissions/${id}`)
}

export function updateSubmission(
  id: string,
  body: UpdateSubmissionRequest,
): Promise<SubmissionResponse> {
  return request<SubmissionResponse>(`/submissions/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(body),
  })
}

export function completeSubmission(id: string): Promise<SubmissionResponse> {
  return request<SubmissionResponse>(`/submissions/${id}/complete`, {
    method: 'POST',
  })
}

export function deleteSubmission(id: string): Promise<void> {
  return request<void>(`/submissions/${id}`, { method: 'DELETE' })
}
