interface StepDotsProps {
  total: number
  currentIndex: number
}

// In place of completly re-using your frontend I added a feature to show the progress to the user
export function StepDots({ total, currentIndex }: StepDotsProps) {
  return (
    <div
      className="flex items-center justify-center gap-2"
      role="progressbar"
      aria-valuemin={1}
      aria-valuemax={total}
      aria-valuenow={currentIndex + 1}
      aria-label={`Step ${currentIndex + 1} of ${total}`}
    >
      {Array.from({ length: total }).map((_, index) => {
        const isActive = index === currentIndex
        const isComplete = index < currentIndex
        return (
          <span
            key={index}
            className={`h-2.5 rounded-full transition-all ${
              isActive
                ? 'w-6 bg-burgundy'
                : isComplete
                  ? 'w-2.5 bg-burgundy'
                  : 'w-2.5 bg-burgundy/25'
            }`}
          />
        )
      })}
    </div>
  )
}
