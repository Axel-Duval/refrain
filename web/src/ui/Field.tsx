import type { ComponentProps } from "react"
import { cx } from "./cx.ts"

// A label wrapping its control: <Field>Title<Input /></Field>. `inline` puts the control beside the text (a checkbox).
// For a label that looks like a button, use buttonClass() instead.
export function Field({ className, inline = false, ...props }: { readonly inline?: boolean } & ComponentProps<"label">) {
  return (
    <label
      className={cx(
        "mb-[0.8rem] flex flex-col gap-1 text-[0.92rem] font-extrabold",
        inline && "m-0 flex-row items-center gap-2 font-bold whitespace-nowrap",
        className
      )}
      {...props}
    />
  )
}
