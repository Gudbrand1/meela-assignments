// Mirror the Rust backend models (see backend/src/models.rs). Field names are snake_case to
// match the JSON the API sends and accepts.

export type SubmissionStatus = 'in_progress' | 'completed'

export interface CreatedResponse {
  id: string
  current_step: number
  status: SubmissionStatus
}

export interface SubmissionResponse {
  id: string
  status: SubmissionStatus
  current_step: number
  is_emergency: boolean | null
  country: string | null
  consent_given: boolean
  created_at: string
  updated_at: string
  answers: Record<string, string[]>
}

export interface UpdateSubmissionRequest {
  current_step?: number
  is_emergency?: boolean
  country?: string
  consent_given?: boolean
  answers?: Record<string, string[]>
}
