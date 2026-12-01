import type { Option } from '../data/questions'

interface MultiSelectGroupProps {
  options: Option[]
  values: string[]
  onChange: (values: string[]) => void
}

// Multi-select list. A selected option shows a neon check box, echoing Meela's own checked state
// (their checkboxes use the neon accent).
export function MultiSelectGroup({ options, values, onChange }: MultiSelectGroupProps) {
  const toggle = (value: string) => {
    if (values.includes(value)) {
      onChange(values.filter((item) => item !== value))
    } else {
      onChange([...values, value])
    }
  }

  return (
    <div className="flex flex-col gap-3">
      {options.map((option) => {
        const isSelected = values.includes(option.value)
        return (
          <button
            key={option.value}
            type="button"
            role="checkbox"
            aria-checked={isSelected}
            onClick={() => toggle(option.value)}
            className={`flex w-full items-center justify-between border-2 px-5 py-4 text-left font-medium transition ${
              isSelected
                ? 'border-burgundy bg-burgundy text-white'
                : 'border-burgundy/20 bg-white hover:border-burgundy/50'
            }`}
          >
            <span>{option.label}</span>
            <span
              className={`ml-3 inline-flex h-5 w-5 items-center justify-center border-2 ${
                isSelected ? 'border-white bg-neon' : 'border-burgundy/30'
              }`}
              aria-hidden="true"
            >
              {isSelected ? <span className="text-xs font-bold text-burgundy">✓</span> : null}
            </span>
          </button>
        )
      })}
    </div>
  )
}
