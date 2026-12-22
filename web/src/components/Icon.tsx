import { cx } from "../ui/cx.ts"

// Each class is written in full on purpose: the Tailwind plugin only generates the icons whose class it can read in the
// source. They come from the Memory icon set (https://pictogrammers.com/library/memory/).
const ICONS = {
  "arrow-left": "icon-[memory--arrow-left]",
  "chevron-down": "icon-[memory--chevron-down]",
  download: "icon-[memory--download]",
  login: "icon-[memory--login]",
  logout: "icon-[memory--logout]",
  minus: "icon-[memory--minus]",
  notebook: "icon-[memory--notebook]",
  pause: "icon-[memory--pause]",
  pencil: "icon-[memory--pencil]",
  play: "icon-[memory--play]",
  plus: "icon-[memory--plus]",
  search: "icon-[memory--search]",
  toolbox: "icon-[memory--toolbox]",
  trash: "icon-[memory--trash]",
  upload: "icon-[memory--upload]"
} as const

export type IconName = keyof typeof ICONS

// Memory icons are drawn on a 22px pixel grid: keep sizes at whole multiples of it to stay crisp (size-11 is 44px).
export function Icon({ className, name }: { readonly name: IconName; readonly className?: string }) {
  return <span data-icon className={cx("block size-[22px] flex-none", ICONS[name], className)} aria-hidden="true" />
}
