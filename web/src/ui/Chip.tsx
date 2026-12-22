import type { ComponentProps, ReactNode } from "react"
import { cx } from "./cx.ts"
import { PRESS } from "./press.ts"

// Clay chip: a soft tinted body with a lit top edge that behaves like a button. `active` presses it in and makes it solid.
// The colors are variables, so a chip (or its group) can be recolored: [--tint:...] [--edge:...] [--solid:...] [--deep:...].
const CHIP = [
  PRESS,
  "min-h-[40px] px-[1.1rem] py-[0.2rem] border-[color:var(--edge)] bg-[var(--tint)] text-ink",
  "[--tint:var(--surface)] [--edge:var(--line)] [--solid:var(--brand)] [--deep:var(--brand-d)] [--on-solid:#fff]",
  "[--rest:4px] [--shade:var(--edge)] [--lit:rgb(255_255_255/75%)]",
  "shadow-[inset_0_2px_0_var(--lit),0_var(--depth)_0_var(--shade)]",
  "hover:not-disabled:bg-yellow-soft hover:not-disabled:[--lit:transparent]"
].join(" ")

const ACTIVE = [
  "border-[color:var(--deep)] bg-[var(--solid)] text-[color:var(--on-solid)] [--shade:var(--deep)] [--rest:1px] [transform:translateY(3px)]",
  "shadow-[inset_0_3px_6px_rgb(0_0_0/22%),0_var(--depth)_0_var(--shade)]",
  "hover:not-disabled:[transform:translateY(3px)] hover:not-disabled:bg-[var(--solid)]"
].join(" ")

// One option of a single-choice group, drawn as a chip. It is a real radio input (keyboard arrows, form semantics) hidden
// behind its label; keep the options in a <fieldset> with a legend.
export function ChoiceChip({
  className,
  children,
  ...props
}: Omit<ComponentProps<"input">, "type" | "className"> & { readonly className?: string }) {
  return (
    <label
      className={cx(
        CHIP,
        props.checked === true && ACTIVE,
        "has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-brand",
        className
      )}
    >
      <input type="radio" className="sr-only" {...props} />
      {children}
    </label>
  )
}

// A chip that opens the device's own list of choices. The real <select> lies invisible over the chip, which is therefore only
// as wide as what it shows (`children`), and not as the longest option.
export function SelectChip({
  active = false,
  children,
  className,
  options,
  ...props
}: Omit<ComponentProps<"select">, "className" | "children"> & {
  readonly active?: boolean
  readonly children: ReactNode
  readonly className?: string
  readonly options: ReadonlyArray<{ readonly value: string; readonly label: string }>
}) {
  return (
    <span
      className={cx(
        CHIP,
        "relative",
        active && ACTIVE,
        "has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-brand",
        className
      )}
    >
      <span className="flex items-center gap-1 whitespace-nowrap" aria-hidden="true">
        {children}
      </span>
      <select className="absolute inset-0 size-full cursor-pointer appearance-none text-base opacity-0" {...props}>
        {options.map(({ label, value }) => (
          <option key={value} value={value}>
            {label}
          </option>
        ))}
      </select>
    </span>
  )
}

// The wrapping row of a set of chips.
export function ChipGroup({ className, ...props }: ComponentProps<"fieldset">) {
  return <fieldset className={cx("m-0 flex min-w-0 flex-wrap gap-[0.45rem] border-0 p-0", className)} {...props} />
}
