import { useCallback, useState } from "react"

const PREFIX = "refrain:"

// A small preference of this device, such as the text size. `parse` turns what was stored into a value that is still valid.
export const useStored = <T extends string | number>(
  key: string,
  parse: (stored: string | null) => T
): readonly [T, (value: T) => void] => {
  const [value, setValue] = useState(() => parse(localStorage.getItem(PREFIX + key)))
  const store = useCallback(
    (next: T) => {
      setValue(next)
      localStorage.setItem(PREFIX + key, String(next))
    },
    [key]
  )
  return [value, store]
}

// An integer within bounds, or the fallback.
export const integer =
  ({ fallback, max, min }: { readonly fallback: number; readonly min: number; readonly max: number }) =>
  (stored: string | null): number => {
    const value = stored === null ? NaN : Number(stored)
    return Number.isInteger(value) && value >= min && value <= max ? value : fallback
  }
