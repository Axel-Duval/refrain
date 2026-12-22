import type { ComponentProps } from "react"
import { cx } from "./cx.ts"

export function Banner({ className, ...props }: ComponentProps<"div">) {
  return (
    <div className={cx("bg-yellow-soft px-4 py-2 text-center text-[0.9rem] font-bold text-[#6b4a00] print:hidden", className)} {...props} />
  )
}

// The centered column that holds a page.
export function PageContainer({ className, ...props }: ComponentProps<"main">) {
  return (
    <main
      className={cx("mx-auto max-w-[860px] px-[max(1rem,env(safe-area-inset-left))] pt-5 pb-16 print:max-w-none print:p-0", className)}
      {...props}
    />
  )
}

// A row of buttons.
export function Actions({ className, ...props }: ComponentProps<"div">) {
  return <div className={cx("mb-[0.8rem] flex flex-wrap gap-2", className)} {...props} />
}
