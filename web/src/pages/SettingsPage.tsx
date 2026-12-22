import { useRef, useState } from "react"
import { Icon } from "../components/Icon.tsx"
import { api } from "../lib/api.ts"
import { library, useSnapshot } from "../lib/library.ts"
import { downloadFile, errorMessage, useOnline } from "../lib/util.ts"
import { Actions, Button, ErrorText, H1, H2, Hint, Notice, Panel } from "../ui/index.ts"

const count = (n: number) => `${n} chanson${n > 1 ? "s" : ""}`

export function SettingsPage() {
  const { songs, user } = useSnapshot()
  const online = useOnline()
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
      throw new Error("Ce fichier n'est pas une sauvegarde de Refrain")
    }
    const { added, skipped } = await api.restoreBackup(backup)
    await library.reload()
    return `${count(added)} ajoutée${added > 1 ? "s" : ""}${skipped > 0 ? `, ${skipped} déjà dans le carnet` : ""}.`
  }

  return (
    <>
      <H1>Réglages</H1>
      <Panel>
        <H2>Sauvegarde</H2>
        <Hint className="mt-0">
          {count(songs.length)} dans ton carnet. Le fichier exporté contient tout, et peut être importé à nouveau sans créer de doublons.
        </Hint>
        <Actions className="mb-0">
          <Button disabled={busy || !online} onClick={() => void run(exportAll)}>
            <Icon name="download" />
            Exporter
          </Button>
          <Button disabled={busy || !online} onClick={() => file.current?.click()}>
            <Icon name="upload" />
            Importer
          </Button>
          <input
            ref={file}
            type="file"
            accept="application/json,.json"
            hidden
            aria-label="Fichier de sauvegarde"
            onChange={(event) => {
              const chosen = event.target.files?.[0]
              event.target.value = ""
              if (chosen !== undefined) void run(() => restore(chosen))
            }}
          />
        </Actions>
      </Panel>
      <Panel className="mt-4">
        <H2>Compte</H2>
        <Hint className="mt-0">
          Connecté en tant que {user.displayName}. Se déconnecter efface les chansons de cet appareil, pas du serveur.
        </Hint>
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
          Se déconnecter
        </Button>
      </Panel>
      {error !== null && <ErrorText role="alert">{error}</ErrorText>}
      {notice !== null && <Notice role="status">{notice}</Notice>}
    </>
  )
}
