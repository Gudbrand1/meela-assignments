interface TextAreaFieldProps {
  value: string
  onChange: (value: string) => void
  placeholder?: string
}

// Free-text field. This is the input that most benefits from debounced autosave: a user can type a
// long note and leave mid-sentence without losing it.
export function TextAreaField({ value, onChange, placeholder }: TextAreaFieldProps) {
  return (
    <textarea
      value={value}
      placeholder={placeholder}
      onChange={(event) => onChange(event.target.value)}
      rows={6}
      className="w-full resize-y border-2 border-burgundy/20 bg-white px-4 py-3 font-sans text-burgundy focus:border-burgundy focus:outline-none"
    />
  )
}
