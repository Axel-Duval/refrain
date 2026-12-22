import type { ReactNode } from "react"
import { H1 } from "../ui/index.ts"

const CARD =
  "sticker mx-auto mt-[7vh] mb-0 w-[calc(100%_-_2rem)] max-w-[420px] rounded-[30px] px-[1.6rem] pt-[1.4rem] pb-[1.8rem] shadow-[0_6px_0_var(--line)]"

// The centered card of the sign-in and failure screens.
export function AuthCard({ children }: { readonly children: ReactNode }) {
  return <div className={CARD}>{children}</div>
}

export function AuthTitle({ children }: { readonly children: ReactNode }) {
  return <H1 className="text-center font-display text-[2.3rem] font-bold text-brand narrow:text-[2.3rem]">{children}</H1>
}

// The app's logo at the top of the sign-in screens.
export function AuthLogo() {
  return <img src="/logo.svg" alt="" width={96} height={96} className="mx-auto mt-[0.4rem] mb-[0.2rem] block size-24" />
}
