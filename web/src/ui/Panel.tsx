import type { ComponentProps, ElementType } from "react"
import { cx } from "./cx.ts"

type PanelProps<Tag extends ElementType> = { readonly as?: Tag } & Omit<ComponentProps<Tag>, "as">

// A boxed section of a page: <Panel>, <Panel as="form" onSubmit>, <Panel as="details">. No margin: add one (mt-4) where it is used.
export function Panel<Tag extends ElementType = "section">({ as, className, ...props }: PanelProps<Tag>) {
  const Component: ElementType = as ?? "section"
  return <Component className={cx("panel", className)} {...props} />
}
