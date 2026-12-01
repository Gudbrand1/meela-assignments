import { QUESTIONS } from '../data/questions'

interface ReviewStepProps {
  answers: Record<string, string[]>
}

// Resolve a stored value to its human label for choice questions; free-text values are shown as-is.
function describeAnswer(questionKey: string, values: string[]): string {
  if (values.length === 0) {
    return 'Not answered'
  }
  const question = QUESTIONS.find((item) => item.key === questionKey)
  if (!question || question.kind === 'text') {
    return values.join(' ')
  }
  return values
    .map((value) => question.options?.find((option) => option.value === value)?.label ?? value)
    .join(', ')
}

// Read-only summary before the user submits.
export function ReviewStep({ answers }: ReviewStepProps) {
  return (
    <div className="flex flex-col gap-4">
      <p className="text-base leading-relaxed">
        Here's what you've told us. You can go back to change anything before submitting.
      </p>
      <dl className="flex flex-col gap-3">
        {QUESTIONS.map((question) => (
          <div key={question.key} className="border-2 border-burgundy/15 bg-white px-5 py-4">
            <dt className="font-display text-xs font-semibold uppercase tracking-wide text-burgundy/60">
              {question.title}
            </dt>
            <dd className="mt-1 font-medium">
              {describeAnswer(question.key, answers[question.key] ?? [])}
            </dd>
          </div>
        ))}
      </dl>
    </div>
  )
}
