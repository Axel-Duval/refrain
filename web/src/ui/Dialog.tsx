import { useEffect, useRef } from "react"
import type { ComponentProps, RefObject } from "react"
import { cx } from "./cx.ts"

// For a dialog that is open while it is mounted: opens it as a modal, focuses its `data-autofocus` element (React's
// autoFocus would run before showModal, which moves the focus again), and gives focus back to the opener on unmount.
export const useModalDialog = (): RefObject<HTMLDialogElement | null> => {
  const dialog = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null
    dialog.current?.showModal()
    dialog.current?.querySelector<HTMLElement>("[data-autofocus]")?.focus()
    // Without scrolling: the page may have moved on its own behind the dialog.
    return () => opener?.focus({ preventScroll: true })
  }, [])
  return dialog
}

// A native <dialog>: open it with ref.current.showModal() and listen to onClose.
export function Dialog({ className, ...props }: ComponentProps<"dialog">) {
  return (
    <dialog
      className={cx(
        "sticker w-[min(580px,calc(100vw_-_2rem))] rounded-[28px] px-[1.4rem] pt-[1.2rem] pb-[1.4rem] text-ink shadow-[0_8px_0_var(--line)]",
        "backdrop:bg-[rgb(16_30_36/50%)] print:hidden",
        className
      )}
      {...props}
    />
  )
}
