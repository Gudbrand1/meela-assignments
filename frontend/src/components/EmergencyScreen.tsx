import { EMERGENCY_RESOURCES } from '../data/emergencyResources'
import { Button } from './Button'

interface EmergencyScreenProps {
  country: string
  onCountryChange: (country: string) => void
  onNotEmergency: () => void
}

// Shown to user says they are in crisis. We make clear Meela is not an emergency service and
// point to real help for the country they choose, before offering a way back into the form.
export function EmergencyScreen({
  country,
  onCountryChange,
  onNotEmergency,
}: EmergencyScreenProps) {
  const resource =
    EMERGENCY_RESOURCES.find((item) => item.code === country) ?? EMERGENCY_RESOURCES[0]

  return (
    <div className="flex flex-col gap-6 border-2 border-burgundy bg-white p-6">
      <div className="flex flex-col gap-2">
        <h1 className="font-display text-2xl font-bold">If you need help now</h1>
        <p className="text-base leading-relaxed">
          Meela matches you with a therapist over time - it is not an emergency or crisis service.
          If you are in danger or thinking about harming yourself, please reach out to one of these
          right away.
        </p>
      </div>

      <div className="flex flex-col gap-2">
        <label htmlFor="country" className="font-display text-sm font-semibold uppercase">
          Where are you?
        </label>
        <select
          id="country"
          value={country}
          onChange={(event) => onCountryChange(event.target.value)}
          className="w-full border-2 border-burgundy/30 bg-white px-4 py-3 font-medium focus:border-burgundy focus:outline-none"
        >
          {EMERGENCY_RESOURCES.map((item) => (
            <option key={item.code} value={item.code}>
              {item.label}
            </option>
          ))}
        </select>
      </div>

      <ul className="flex flex-col gap-3">
        {resource.lines.map((line) => (
          <li
            key={line.name}
            className="flex items-center justify-between border-2 border-burgundy/15 bg-light-pink px-4 py-3"
          >
            <span className="font-medium">{line.name}</span>
            <span className="font-display text-lg font-bold">{line.number}</span>
          </li>
        ))}
      </ul>

      <div className="flex flex-col gap-2">
        <Button variant="secondary" fullWidth onClick={onNotEmergency}>
          This isn't an emergency - continue
        </Button>
        <p className="text-center text-xs text-burgundy/60">
          Choosing this records that you confirmed it is not an emergency.
        </p>
      </div>
    </div>
  )
}
