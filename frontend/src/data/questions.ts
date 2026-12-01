// The intake flow is data-driven: the step sequence below drives both the progress dots and the
// FormPage controller, so questions can be added or reordered without touching component logic.
//
// Questions are cherry-picked and lightly reworded from Meela's real onboarding (per the brief,
// which says to pick a small number of questions). This is a proof-of-concept subset, not their
// full intake.

export type QuestionKind = 'single' | 'multi' | 'text'

export interface Option {
  value: string
  label: string
}

export interface Question {
  key: string
  kind: QuestionKind
  title: string
  description?: string
  options?: Option[]
  placeholder?: string
  // When true, the user can advance without answering. Defaults to required.
  optional?: boolean
}

export type Step =
  | { type: 'emergency' }
  | { type: 'consent' }
  | { type: 'question'; question: Question }
  | { type: 'review' }

export const QUESTIONS: Question[] = [
  {
    key: 'reasons',
    kind: 'multi',
    title: 'What brings you here?',
    description: 'Choose anything that resonates - you can pick more than one.',
    options: [
      { value: 'anxiety', label: 'Anxiety or worry' },
      { value: 'depression', label: 'Low mood or depression' },
      { value: 'stress', label: 'Stress or burnout' },
      { value: 'relationships', label: 'Relationships' },
      { value: 'grief', label: 'Grief or loss' },
      { value: 'self_esteem', label: 'Self-esteem' },
      { value: 'unsure', label: 'I\'m not sure yet' },
    ],
  },
  {
    key: 'duration',
    kind: 'single',
    title: 'How long have you been feeling this way?',
    options: [
      { value: 'lt_month', label: 'Less than a month' },
      { value: '1_6_months', label: '1-6 months' },
      { value: '6_12_months', label: '6-12 months' },
      { value: 'gt_year', label: 'More than a year' },
    ],
  },
  {
    key: 'therapy_before',
    kind: 'single',
    title: 'Have you been in therapy before?',
    options: [
      { value: 'yes', label: 'Yes' },
      { value: 'no', label: 'No' },
    ],
  },
  {
    key: 'therapist_note',
    kind: 'text',
    optional: true,
    title: 'Anything you\'d like your future therapist to know?',
    description: 'Optional - write as much or as little as you like.',
    placeholder: 'It\'s completely fine to leave this blank.',
  },
]

export const STEPS: Step[] = [
  { type: 'emergency' },
  { type: 'consent' },
  ...QUESTIONS.map((question): Step => ({ type: 'question', question })),
  { type: 'review' },
]
