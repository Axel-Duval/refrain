import { useI18n } from "../i18n/index.ts"
import { convertPastedText } from "@shared/songText.ts"
import type { SongInput } from "@shared/songs.ts"
import { useState } from "react"
import type { ClipboardEvent, ReactNode } from "react"
import { useBeforeUnload, useBlocker } from "react-router-dom"
import { errorMessage } from "../lib/util.ts"
import { Actions, Button, ChipGroup, ChoiceChip, ErrorText, Field, H1, Hint, Input, Stepper, Textarea } from "../ui/index.ts"
import { ConfirmDialog } from "./ConfirmDialog.tsx"
import { SongView } from "./SongView.tsx"

const VIEWS = { preview: "form.view.preview", text: "form.view.text" } as const

// Edits a song. `onSave` leaves the page once the song is saved; until then, leaving asks first when something would be lost.
export function SongForm({
  actions,
  heading,
  initial,
  notice,
  onCancel,
  onSave,
  unsaved = false
}: {
  readonly heading: string
  readonly initial: SongInput
  // The song given is not stored anywhere yet: leaving loses it even when nothing was typed.
  readonly unsaved?: boolean
  readonly notice?: ReactNode
  readonly actions?: ReactNode
  readonly onSave: (song: SongInput) => Promise<void>
  readonly onCancel: () => void
}) {
  const [song, setSong] = useState<SongInput>(initial)
  const { t } = useI18n()
  const [view, setView] = useState<keyof typeof VIEWS>(initial.content === "" ? "text" : "preview")
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const set = (change: Partial<SongInput>) => setSong((current) => ({ ...current, ...change }))

  const dirty = unsaved || JSON.stringify(song) !== JSON.stringify(initial)
  const blocker = useBlocker(dirty && !busy)
  useBeforeUnload((event) => {
    if (dirty) event.preventDefault()
  })

  const save = async () => {
    if (song.content.trim() === "") {
      setView("text")
      setError(t("form.text.missing"))
      return
    }
    setBusy(true)
    setError(null)
    try {
      await onSave({ ...song, title: song.title.trim(), artist: song.artist.trim(), tuning: song.tuning.trim() })
    } catch (cause) {
      setError(errorMessage(cause))
      setBusy(false)
    }
  }

  // Text copied from a site has its chords above the lyrics: they are moved into them.
  const onPaste = (event: ClipboardEvent<HTMLTextAreaElement>) => {
    const pasted = event.clipboardData.getData("text/plain")
    const converted = convertPastedText(pasted)
    if (converted === pasted) return
    event.preventDefault()
    const { selectionEnd, selectionStart, value } = event.currentTarget
    set({ content: value.slice(0, selectionStart) + converted + value.slice(selectionEnd) })
  }

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault()
        void save()
      }}
    >
      <H1>{heading}</H1>
      {notice}
      <div className="grid grid-cols-2 gap-x-4 narrow:grid-cols-1">
        <Field>
          {t("form.title")}
          <Input required maxLength={200} value={song.title} onChange={(event) => set({ title: event.target.value })} />
        </Field>
        <Field>
          {t("form.artist")}
          <Input maxLength={200} value={song.artist} onChange={(event) => set({ artist: event.target.value })} />
        </Field>
        <Field>
          {t("form.tuning")}
          <Input
            maxLength={60}
            placeholder={t("form.tuning.standard")}
            value={song.tuning}
            onChange={(event) => set({ tuning: event.target.value })}
          />
        </Field>
        <div className="mb-[0.8rem] flex flex-col gap-1 text-[0.92rem] font-extrabold" role="group" aria-label={t("form.capo")}>
          {t("form.capo")}
          <Stepper
            min={0}
            max={12}
            value={song.capo}
            onChange={(capo) => set({ capo })}
            label={song.capo === 0 ? t("form.capo.none") : song.capo}
            decreaseLabel={t("form.capo.down")}
            increaseLabel={t("form.capo.up")}
          />
        </div>
      </div>
      <ChipGroup className="mb-3" aria-label={t("form.view")}>
        {(Object.keys(VIEWS) as Array<keyof typeof VIEWS>).map((value) => (
          <ChoiceChip key={value} name="view" checked={view === value} onChange={() => setView(value)}>
            {t(VIEWS[value])}
          </ChoiceChip>
        ))}
      </ChipGroup>
      {view === "text" ? (
        <>
          <Textarea
            aria-label={t("form.text")}
            aria-describedby="format"
            className="min-h-[50vh] font-mono text-[0.9rem] leading-normal"
            maxLength={100_000}
            spellCheck={false}
            autoCapitalize="off"
            placeholder={t("form.text.placeholder")}
            value={song.content}
            onChange={(event) => set({ content: event.target.value })}
            onPaste={onPaste}
          />
          <Hint id="format">{t("form.text.hint")}</Hint>
        </>
      ) : (
        <div className="sticker mb-4 rounded-card px-4 py-3">
          <SongView content={song.content} capo={song.capo} tuning={song.tuning} size={16} />
        </div>
      )}
      {error !== null && <ErrorText role="alert">{error}</ErrorText>}
      <Actions className="mt-4">
        <Button type="submit" variant="primary" disabled={busy}>
          {busy ? t("common.saving") : t("common.save")}
        </Button>
        <Button onClick={onCancel} disabled={busy}>
          {t("common.cancel")}
        </Button>
        {actions}
      </Actions>
      {blocker.state === "blocked" && (
        <ConfirmDialog
          title={t("form.leave")}
          confirmLabel={t("form.leave.confirm")}
          cancelLabel={t("form.leave.cancel")}
          danger
          onConfirm={() => blocker.proceed()}
          onCancel={() => blocker.reset()}
        />
      )}
    </form>
  )
}
