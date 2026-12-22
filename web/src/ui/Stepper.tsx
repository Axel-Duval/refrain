import type { ReactNode } from "react"
import { Icon } from "../components/Icon.tsx"
import { Button } from "./Button.tsx"
import { cx } from "./cx.ts"

// A value with a minus and a plus button around it. `label` is what shows between them.
export function Stepper({
  className,
  decreaseLabel,
  increaseLabel,
  label,
  max,
  min,
  onChange,
  value
}: {
  readonly value: number
  readonly label: ReactNode
  readonly onChange: (value: number) => void
  readonly decreaseLabel: string
  readonly increaseLabel: string
  readonly min: number
  readonly max: number
  readonly className?: string
}) {
  const button = "size-10 min-h-10 p-0 [--rest:0px]"
  return (
    <div className={cx("flex items-center gap-1", className)}>
      <Button className={button} aria-label={decreaseLabel} disabled={value <= min} onClick={() => onChange(value - 1)}>
        <Icon name="minus" />
      </Button>
      <strong aria-live="polite" className="min-w-9 text-center text-[0.95rem] leading-tight">
        {label}
      </strong>
      <Button className={button} aria-label={increaseLabel} disabled={value >= max} onClick={() => onChange(value + 1)}>
        <Icon name="plus" />
      </Button>
    </div>
  )
}
