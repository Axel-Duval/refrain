import { useI18n } from "../i18n/index.ts"
import type { SongInput } from "@shared/songs.ts"
import { useCallback, useEffect, useRef, useState } from "react"
import type { FormEvent } from "react"
import { api } from "../lib/api.ts"
import { errorMessage } from "../lib/util.ts"
import { Button, ErrorText, Field, H1, Hint, Input, Panel } from "../ui/index.ts"

// Asks for the address of a song and reads it. `sharedUrl` comes from the share menu of the phone: it is read right away.
export function ImportPanel({
  onManual,
  onSong,
  sharedUrl
}: {
  readonly sharedUrl: string
  readonly onSong: (song: SongInput) => void
  readonly onManual: () => void
}) {
  const [url, setUrl] = useState(sharedUrl)
  const { t } = useI18n()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(
    async (address: string) => {
      setBusy(true)
      setError(null)
      try {
        onSong(await api.importUrl(address))
      } catch (cause) {
        setError(errorMessage(cause))
        setBusy(false)
      }
    },
    [onSong]
  )

  const started = useRef(false)
  useEffect(() => {
    if (sharedUrl === "" || started.current) return
    started.current = true
    void load(sharedUrl)
  }, [sharedUrl, load])

  return (
    <>
      <H1>{t("import.title")}</H1>
      <Panel
        as="form"
        onSubmit={(event: FormEvent) => {
          event.preventDefault()
          void load(url)
        }}
      >
        <Field>
          {t("import.link")}
          <Input
            type="url"
            inputMode="url"
            required
            placeholder="https://tabs.ultimate-guitar.com/tab/..."
            value={url}
            onChange={(event) => setUrl(event.target.value)}
          />
        </Field>
        <Hint className="mt-0">{t("import.sites")}</Hint>
        {error !== null && <ErrorText role="alert">{error}</ErrorText>}
        <div className="flex flex-wrap gap-2">
          <Button type="submit" variant="primary" disabled={busy}>
            {busy ? t("import.busy") : t("import.submit")}
          </Button>
          <Button onClick={onManual} disabled={busy}>
            {t("import.manual")}
          </Button>
        </div>
      </Panel>
    </>
  )
}
