import { useI18n } from "../i18n/index.ts"
import type { Song, SongInput } from "@shared/songs.ts"
import { useState } from "react"
import { useNavigate, useParams } from "react-router-dom"
import { ConfirmDialog } from "../components/ConfirmDialog.tsx"
import { Icon } from "../components/Icon.tsx"
import { SongForm } from "../components/SongForm.tsx"
import { api } from "../lib/api.ts"
import { library, useSnapshot } from "../lib/library.ts"
import { errorMessage } from "../lib/util.ts"
import { Button, ButtonLink, Empty, ErrorText } from "../ui/index.ts"

const toInput = ({ artist, capo, content, sourceUrl, title, tuning }: Song): SongInput => ({
  artist,
  capo,
  content,
  sourceUrl,
  title,
  tuning
})

export function EditSongPage() {
  const { id } = useParams()
  const { t } = useI18n()
  const song = useSnapshot().songs.find((candidate) => candidate.id === id)
  if (song === undefined)
    return (
      <Empty>
        <p className="m-0">{t("song.missing")}</p>
        <ButtonLink to="/">{t("song.back")}</ButtonLink>
      </Empty>
    )
  return <Editor key={song.id} song={song} />
}

function Editor({ song }: { readonly song: Song }) {
  const { t } = useI18n()
  const navigate = useNavigate()
  // What was there on arrival: a refresh in the background must not replace what is being typed.
  const [initial] = useState(() => toInput(song))
  const [asking, setAsking] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const remove = async () => {
    setAsking(false)
    try {
      await api.removeSong(song.id)
      await navigate("/", { replace: true })
      library.drop(song.id)
    } catch (cause) {
      setError(errorMessage(cause))
    }
  }

  return (
    <>
      <SongForm
        heading={t("form.edit")}
        initial={initial}
        notice={error !== null && <ErrorText role="alert">{error}</ErrorText>}
        onSave={async (input) => {
          library.upsert(await api.updateSong(song.id, input))
          await navigate(`/songs/${song.id}`, { replace: true })
        }}
        onCancel={() => void navigate(`/songs/${song.id}`)}
        actions={
          <Button variant="danger" className="ml-auto" onClick={() => setAsking(true)}>
            <Icon name="trash" />
            {t("common.delete")}
          </Button>
        }
      />
      {asking && (
        <ConfirmDialog
          title={t("form.delete", { title: song.title })}
          confirmLabel={t("common.delete")}
          cancelLabel={t("common.cancel")}
          danger
          onConfirm={() => void remove()}
          onCancel={() => setAsking(false)}
        />
      )}
    </>
  )
}
