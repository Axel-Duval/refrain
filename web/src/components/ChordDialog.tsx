import { fingeringsOf } from "@shared/fingering.ts"
import type { Fingering } from "@shared/fingering.ts"
import { useId } from "react"
import { useI18n } from "../i18n/index.ts"
import { Button, Dialog, Hint, useModalDialog } from "../ui/index.ts"

const GAP = 20
const LEFT = 30
const TOP = 24
const RADIUS = 8.5

// The neck seen from the front, low E string on the left: dots are the fingers, numbered from the index (1).
function Diagram({ className, shape }: { readonly shape: Fingering; readonly className?: string }) {
  const { t } = useI18n()
  const { fingers, firstFret, frets } = shape
  const rows = Math.max(4, ...frets.map((fret) => fret ?? 0))
  const x = (string: number) => LEFT + string * GAP
  const y = (fret: number) => TOP + (fret - 0.5) * GAP
  const dots = [1, 2, 3, 4].flatMap((finger) => {
    const strings = fingers.flatMap((used, string) => (used === finger ? [string] : []))
    return strings.length === 0 ? [] : [{ finger, from: strings[0]!, to: strings.at(-1)!, fret: frets[strings[0]!]! }]
  })
  const names = frets.map((fret) => (fret === null ? "x" : fret === 0 ? 0 : fret + firstFret - 1))
  return (
    <svg
      className={className}
      viewBox={`0 0 ${LEFT * 2 + GAP * 5} ${TOP + rows * GAP + 4}`}
      role="img"
      aria-label={t("chord.frets", { frets: names.join(" ") })}
      fontWeight="800"
      textAnchor="middle"
    >
      <g className="stroke-ink" strokeWidth="1.5" strokeLinecap="square">
        {frets.map((_, string) => (
          <line key={string} x1={x(string)} x2={x(string)} y1={TOP} y2={TOP + rows * GAP} />
        ))}
        {Array.from({ length: rows + 1 }, (_, row) => (
          <line key={row} x1={x(0)} x2={x(5)} y1={TOP + row * GAP} y2={TOP + row * GAP} />
        ))}
        {firstFret === 1 && <line x1={x(0)} x2={x(5)} y1={TOP - 1} y2={TOP - 1} strokeWidth="5" />}
      </g>
      {firstFret > 1 && (
        <text x={x(0) - 13} y={y(1) + 4} fontSize="12" textAnchor="end" className="fill-ink">
          {firstFret}
        </text>
      )}
      {frets.map((fret, string) =>
        fret === null ? (
          <path key={string} d={`M${x(string) - 3.5} 8.5l7 7m0-7l-7 7`} className="stroke-muted" strokeWidth="1.8" strokeLinecap="round" />
        ) : fret === 0 ? (
          <circle key={string} cx={x(string)} cy="12" r="4" className="fill-none stroke-ink" strokeWidth="1.8" />
        ) : null
      )}
      {dots.map(({ finger, fret, from, to }) => (
        <g key={finger}>
          <rect
            x={x(from) - RADIUS}
            y={y(fret) - RADIUS}
            width={x(to) - x(from) + RADIUS * 2}
            height={RADIUS * 2}
            rx={RADIUS}
            className="fill-brand"
          />
          <text x={(x(from) + x(to)) / 2} y={y(fret) + 4.2} fontSize="12" className="fill-white">
            {finger}
          </text>
        </g>
      ))}
    </svg>
  )
}

// How to play a chord: its usual shape, and the other ones in small.
export function ChordDialog({
  capo,
  name,
  onClose,
  tuning
}: {
  readonly name: string
  readonly capo: number
  readonly tuning: string
  readonly onClose: () => void
}) {
  const { t } = useI18n()
  const dialog = useModalDialog()
  const titleId = useId()
  const { shapes, withoutBass } = fingeringsOf(name)
  const [usual, ...others] = shapes
  return (
    <Dialog
      ref={dialog}
      className="w-[min(340px,calc(100vw_-_2rem))] text-center"
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault()
        onClose()
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <h2 id={titleId} className="m-0 text-[1.6rem] leading-tight font-black">
        {name}
      </h2>
      {usual === undefined ? (
        <p className="my-4">{t("chord.unknown")}</p>
      ) : (
        <>
          <Diagram shape={usual} className="mx-auto mt-1 block w-[210px]" />
          {withoutBass && <Hint className="mt-2 mb-0">{t("chord.withoutBass", { bass: name.slice(name.lastIndexOf("/") + 1) })}</Hint>}
          {capo > 0 && <Hint className="mt-2 mb-0">{t("chord.capo", { fret: capo })}</Hint>}
          {tuning !== "" && <Hint className="mt-2 mb-0">{t("chord.tuning")}</Hint>}
          {others.length > 0 && (
            <div className="mt-3 flex justify-center gap-1" role="group" aria-label={t("chord.others")}>
              {others.map((shape, index) => (
                <Diagram key={index} shape={shape} className="block w-[92px] min-w-0" />
              ))}
            </div>
          )}
        </>
      )}
      <Button data-autofocus className="mt-4" onClick={onClose}>
        {t("chord.close")}
      </Button>
    </Dialog>
  )
}
