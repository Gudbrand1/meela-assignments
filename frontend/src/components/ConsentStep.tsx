interface ConsentStepProps {
  checked: boolean
  onChange: (checked: boolean) => void
}

// Explicit, specific consent shown BEFORE any health question. Health answers are a special-category
// data under GDPR, so we ask for a clear opt-in and explain what we do with the data. The FormPage
// keeps the user from advancing until this is ticked.
export function ConsentStep({ checked, onChange }: ConsentStepProps) {
  return (
    <div className="flex flex-col gap-4">
      <p className="text-base leading-relaxed">
        The next questions ask about your mental health. Those answers are sensitive personal data,
        so we only store them to prepare your therapist match, keep them no longer than needed, and
        let you delete them at any time. We never share them without your say-so.
      </p>
      <label className="flex cursor-pointer items-start gap-3 border-2 border-burgundy/20 bg-white px-5 py-4">
        <input
          type="checkbox"
          checked={checked}
          onChange={(event) => onChange(event.target.checked)}
          className="mt-1 h-5 w-5 accent-burgundy"
        />
        <span className="font-medium">
          I consent to Meela storing my answers so I can be matched with a therapist.
        </span>
      </label>
    </div>
  )
}
