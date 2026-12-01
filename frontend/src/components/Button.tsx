import type { ButtonHTMLAttributes, ReactNode } from 'react'

type ButtonVariant = 'primary' | 'secondary' | 'ghost'

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant
  fullWidth?: boolean
  children: ReactNode
}

// Uppercase Space Grotesk labels like Meela's own button styling. The primary CTA uses Meela's neon
// yellow with burgundy text, matching their onboarding "Continue" button.
const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary: 'bg-neon text-burgundy hover:opacity-90',
  secondary: 'bg-white text-burgundy border-2 border-burgundy hover:bg-light-pink',
  ghost: 'bg-transparent text-burgundy hover:underline',
}

export function Button({
  variant = 'primary',
  fullWidth = false,
  className = '',
  children,
  ...rest
}: ButtonProps) {
  return (
    <button
      className={`inline-flex items-center justify-center gap-2 px-6 py-3 font-display text-sm font-semibold tracking-wide uppercase transition disabled:cursor-not-allowed disabled:opacity-40 ${VARIANT_CLASSES[variant]} ${fullWidth ? 'w-full' : ''} ${className}`}
      {...rest}
    >
      {children}
    </button>
  )
}
