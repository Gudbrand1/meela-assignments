import type { Option } from '../data/questions'

interface ChoiceGroupProps {
  options: Option[]
  value: string | null
  onChange: (value: string) => void
}

// Single-select list of large tap targets, with radio semantics for accessibility.
export function ChoiceGroup({ options, value, onChange }: ChoiceGroupProps) {
  return (
    <div role="radiogroup" className="flex flex-col gap-3">
      {options.map((option) => {
        const isSelected = value === option.value
        return (
          <button
            key={option.value}
            type="button"
            role="radio"
            aria-checked={isSelected}
            onClick={() => onChange(option.value)}
            className={`w-full border-2 px-5 py-4 text-left font-medium transition ${
              isSelected
                ? 'border-burgundy bg-burgundy text-white'
                : 'border-burgundy/20 bg-white hover:border-burgundy/50'
            }`}
          >
            {option.label}
          </button>
        )
      })}
    </div>
  )
}
