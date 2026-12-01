import { useCallback, useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'

import {
  ApiError,
  completeSubmission,
  deleteSubmission,
  getSubmission,
  updateSubmission,
} from '../api/client'
import { Button } from '../components/Button'
import { ChoiceGroup } from '../components/ChoiceGroup'
import { ConsentStep } from '../components/ConsentStep'
import { EmergencyScreen } from '../components/EmergencyScreen'
import { MultiSelectGroup } from '../components/MultiSelectGroup'
import { PageShell } from '../components/PageShell'
import { ReviewStep } from '../components/ReviewStep'
import { SaveStatus } from '../components/SaveStatus'
import { StepDots } from '../components/StepDots'
import { TextAreaField } from '../components/TextAreaField'
import { DEFAULT_COUNTRY } from '../data/emergencyResources'
import { STEPS } from '../data/questions'
import { useAutosave } from '../hooks/useAutosave'
import type { UpdateSubmissionRequest } from '../types'

type LoadState = 'loading' | 'ready' | 'not_found' | 'error'

export function FormPage() {
  const { id = '' } = useParams()
  const navigate = useNavigate()

  const [loadState, setLoadState] = useState<LoadState>('loading')
  const [isCompleted, setIsCompleted] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)

  const [stepIndex, setStepIndex] = useState(0)
  const [answers, setAnswers] = useState<Record<string, string[]>>({})
  const [isEmergency, setIsEmergency] = useState<boolean | null>(null)
  const [country, setCountry] = useState<string>(DEFAULT_COUNTRY)
  const [consent, setConsent] = useState(false)

  // Build the PATCH body from current field values. `stepOverride` lets navigation persist the step
  // it is moving to without waiting for React state to settle.
  const buildPayload = useCallback(
    (stepOverride?: number): UpdateSubmissionRequest => ({
      current_step: stepOverride ?? stepIndex,
      is_emergency: isEmergency ?? undefined,
      country,
      consent_given: consent,
      answers,
    }),
    [stepIndex, isEmergency, country, consent, answers],
  )

  const { status, scheduleSave, flush } = useAutosave(async () => {
    if (!id) {
      return
    }
    await updateSubmission(id, buildPayload())
  })

  // Load existing state on mount - this is the resume path.
  useEffect(() => {
    let active = true
    getSubmission(id)
      .then((submission) => {
        if (!active) {
          return
        }
        if (submission.status === 'completed') {
          setIsCompleted(true)
        }
        setStepIndex(Math.min(Math.max(submission.current_step, 0), STEPS.length - 1))
        setAnswers(submission.answers)
        setIsEmergency(submission.is_emergency)
        setCountry(submission.country ?? DEFAULT_COUNTRY)
        setConsent(submission.consent_given)
        setLoadState('ready')
      })
      .catch((caught) => {
        if (!active) {
          return
        }
        if (caught instanceof ApiError && caught.status === 404) {
          setLoadState('not_found')
        } else {
          setLoadState('error')
        }
      })
    return () => {
      active = false
    }
  }, [id])

  // Persist a step change right away so a resume always lands exactly where the user is.
  const persistStep = (nextIndex: number) => {
    setStepIndex(nextIndex)
    void updateSubmission(id, buildPayload(nextIndex)).catch(() => {})
  }

  const goNext = () => {
    if (stepIndex < STEPS.length - 1) {
      persistStep(stepIndex + 1)
    }
  }

  const goBack = () => {
    if (stepIndex > 0) {
      persistStep(stepIndex - 1)
    }
  }

  const setAnswer = (key: string, values: string[]) => {
    setAnswers((previous) => ({ ...previous, [key]: values }))
    scheduleSave()
  }

  // Record the emergency answer. "Yes" keeps the user on step 0 and shows the resources screen;
  // "No" records that it is not an emergency and advances.
  const answerEmergency = (emergency: boolean) => {
    setIsEmergency(emergency)
    if (emergency) {
      void updateSubmission(id, { ...buildPayload(0), is_emergency: true }).catch(() => {})
    } else {
      setStepIndex(1)
      void updateSubmission(id, { ...buildPayload(1), is_emergency: false }).catch(() => {})
    }
  }

  const submit = async () => {
    setIsSubmitting(true)
    try {
      await flush()
      await completeSubmission(id)
      setIsCompleted(true)
    } catch {
      setIsSubmitting(false)
    }
  }

  const eraseAndRestart = async () => {
    await deleteSubmission(id).catch(() => {})
    navigate('/', { replace: true })
  }

  if (loadState === 'loading') {
    return (
      <PageShell>
        <p className="text-center text-base text-burgundy/70">Loading your form...</p>
      </PageShell>
    )
  }

  if (loadState === 'not_found') {
    return (
      <PageShell>
        <div className="flex flex-col items-center gap-4 border-2 border-burgundy bg-white p-6 text-center">
          <h1 className="font-display text-2xl font-bold">Form not found</h1>
          <p className="text-base">
            This resume link doesn't match a saved form - it may have been deleted.
          </p>
          <Button onClick={() => navigate('/')}>Start a new form</Button>
        </div>
      </PageShell>
    )
  }

  if (loadState === 'error') {
    return (
      <PageShell>
        <div className="flex flex-col items-center gap-4 text-center">
          <p className="text-base">Something went wrong loading your form.</p>
          <Button onClick={() => window.location.reload()}>Try again</Button>
        </div>
      </PageShell>
    )
  }

  if (isCompleted) {
    return (
      <PageShell>
        <div className="flex flex-col gap-6 border-2 border-burgundy bg-white p-6 text-center">
          <h1 className="font-display text-2xl font-bold">Thank you</h1>
          <p className="text-base leading-relaxed">
            Your intake form is submitted. We'll use your answers to prepare your therapist match.
          </p>
          <div className="flex flex-col gap-2">
            <Button variant="secondary" onClick={eraseAndRestart}>
              Delete my data
            </Button>
            <p className="text-xs text-burgundy/60">
              Removes everything you entered from our database (GDPR erasure).
            </p>
          </div>
        </div>
      </PageShell>
    )
  }

  const step = STEPS[stepIndex]
  const showFooter = step.type !== 'emergency'

  const canContinue =
    step.type === 'consent'
      ? consent
      : step.type === 'question' && !step.question.optional
        ? (answers[step.question.key] ?? []).length > 0
        : true

  const renderStepBody = () => {
    switch (step.type) {
      case 'emergency':
        if (isEmergency === true) {
          return (
            <EmergencyScreen
              country={country}
              onCountryChange={(value) => {
                setCountry(value)
                scheduleSave()
              }}
              onNotEmergency={() => answerEmergency(false)}
            />
          )
        }
        return (
          <div className="flex flex-col gap-6">
            <div className="flex flex-col gap-2">
              <h1 className="font-display text-2xl font-bold">Before we start</h1>
              <p className="text-base leading-relaxed text-burgundy/80">
                Are you in crisis or is this an emergency right now?
              </p>
            </div>
            <div className="flex flex-col gap-3">
              <Button variant="secondary" fullWidth onClick={() => answerEmergency(true)}>
                Yes, I need help now
              </Button>
              <Button fullWidth onClick={() => answerEmergency(false)}>
                No, let's continue
              </Button>
            </div>
          </div>
        )

      case 'consent':
        return (
          <div className="flex flex-col gap-6">
            <h1 className="font-display text-2xl font-bold">Your privacy</h1>
            <ConsentStep
              checked={consent}
              onChange={(value) => {
                setConsent(value)
                scheduleSave()
              }}
            />
          </div>
        )

      case 'question': {
        const question = step.question
        const values = answers[question.key] ?? []
        const options = question.options ?? []
        return (
          <div className="flex flex-col gap-6">
            <div className="flex flex-col gap-2">
              <h1 className="font-display text-2xl font-bold">{question.title}</h1>
              {question.description ? (
                <p className="text-base leading-relaxed text-burgundy/80">{question.description}</p>
              ) : null}
            </div>
            {question.kind === 'single' ? (
              <ChoiceGroup
                options={options}
                value={values[0] ?? null}
                onChange={(value) => setAnswer(question.key, [value])}
              />
            ) : null}
            {question.kind === 'multi' ? (
              <MultiSelectGroup
                options={options}
                values={values}
                onChange={(next) => setAnswer(question.key, next)}
              />
            ) : null}
            {question.kind === 'text' ? (
              <TextAreaField
                value={values[0] ?? ''}
                placeholder={question.placeholder}
                onChange={(value) => setAnswer(question.key, value ? [value] : [])}
              />
            ) : null}
          </div>
        )
      }

      case 'review':
        return (
          <div className="flex flex-col gap-6">
            <h1 className="font-display text-2xl font-bold">Review your answers</h1>
            <ReviewStep answers={answers} />
          </div>
        )
    }
  }

  return (
    <PageShell>
      <div className="flex flex-col gap-8">
        <StepDots total={STEPS.length} currentIndex={stepIndex} />
        {renderStepBody()}
        {showFooter ? (
          <div className="flex flex-col gap-4">
            <div className="flex gap-3">
              {stepIndex > 0 ? (
                <Button variant="secondary" onClick={goBack}>
                  Back
                </Button>
              ) : null}
              {step.type === 'review' ? (
                <Button className="flex-1" onClick={submit} disabled={isSubmitting}>
                  {isSubmitting ? 'Submitting...' : 'Submit'}
                </Button>
              ) : (
                <Button className="flex-1" onClick={goNext} disabled={!canContinue}>
                  Continue
                </Button>
              )}
            </div>
            <div className="flex items-center justify-between">
              <SaveStatus status={status} />
            </div>
          </div>
        ) : null}
      </div>
    </PageShell>
  )
}
