import type { ComponentProps } from "react"
import { cx } from "./cx.ts"

const CONTROL = [
  "min-h-[42px] w-full rounded-chip border-2 border-line bg-surface px-[0.85rem] py-[0.55rem] text-inherit",
  "font-[family-name:inherit] text-[length:inherit] leading-[inherit] font-medium",
  "placeholder:text-placeholder focus:border-brand focus:outline-none"
].join(" ")

export function Input({ className, ...props }: ComponentProps<"input">) {
  return <input className={cx(CONTROL, className)} {...props} />
}

export function Textarea({ className, ...props }: ComponentProps<"textarea">) {
  return <textarea className={cx(CONTROL, "resize-y", className)} {...props} />
}
