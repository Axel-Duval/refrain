import { LanguagePicker } from "../components/LanguagePicker.tsx"
import { useI18n } from "../i18n/index.ts"
import { useRef, useState } from "react"
import { Icon } from "../components/Icon.tsx"
import { api } from "../lib/api.ts"
import { library, useSnapshot } from "../lib/library.ts"
import { downloadFile, errorMessage, useOnline } from "../lib/util.ts"
import { Actions, Button, ErrorText, H1, H2, Hint, Notice, Panel } from "../ui/index.ts"

export function SettingsPage() {
  const { songs, user } = useSnapshot()
  const online = useOnline()
  const { t } = useI18n()
  const file = useRef<HTMLInputElement>(null)
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  const run = async (action: () => Promise<string | null>) => {
    setBusy(true)
    setNotice(null)
    setError(null)
    try {
      setNotice(await action())
    } catch (cause) {
      setError(errorMessage(cause))
    } finally {
      setBusy(false)
    }
  }

  const exportAll = async () => {
    const backup = await api.exportBackup()
    downloadFile(`refrain-${backup.exportedAt.slice(0, 10)}.json`, JSON.stringify(backup, null, 2), "application/json")
    return null
  }

  const restore = async (chosen: File) => {
    let backup: unknown
    try {
      backup = JSON.parse(await chosen.text())
    } catch {
      throw new Error(t("settings.backup.invalid"))
    }
    const { added, skipped } = await api.restoreBackup(backup)
    await library.reload()
    return `${t("settings.backup.added", { count: added })}${skipped > 0 ? ` ${t("settings.backup.skipped", { count: skipped })}` : ""}`
  }

  return (
    <>
      <H1>{t("settings.title")}</H1>
      <Panel>
        <H2>{t("common.language")}</H2>
        <LanguagePicker />
      </Panel>
      <Panel className="mt-4">
        <H2>{t("settings.backup")}</H2>
        <Hint className="mt-0">{t("settings.backup.hint", { count: songs.length })}</Hint>
        <Actions className="mb-0">
          <Button disabled={busy || !online} onClick={() => void run(exportAll)}>
            <Icon name="download" />
            {t("settings.backup.export")}
          </Button>
          <Button disabled={busy || !online} onClick={() => file.current?.click()}>
            <Icon name="upload" />
            {t("settings.backup.import")}
          </Button>
          <input
            ref={file}
            type="file"
            accept="application/json,.json"
            hidden
            aria-label={t("settings.backup.file")}
            onChange={(event) => {
              const chosen = event.target.files?.[0]
              event.target.value = ""
              if (chosen !== undefined) void run(() => restore(chosen))
            }}
          />
        </Actions>
      </Panel>
      <Panel className="mt-4">
        <H2>{t("settings.account")}</H2>
        <Hint className="mt-0">{t("settings.account.hint", { name: user.displayName })}</Hint>
        <Button
          disabled={busy || !online}
          onClick={() =>
            void run(async () => {
              await library.signOut()
              return null
            })
          }
        >
          <Icon name="logout" />
          {t("settings.account.signOut")}
        </Button>
      </Panel>
      {error !== null && <ErrorText role="alert">{error}</ErrorText>}
      {notice !== null && <Notice role="status">{notice}</Notice>}
    </>
  )
}
