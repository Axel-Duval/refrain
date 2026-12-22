import { useI18n } from "../i18n/index.ts"
import type { SongInput } from "@shared/songs.ts"
import { useState } from "react"
import { Link, useNavigate, useSearchParams } from "react-router-dom"
import { ImportPanel } from "../components/ImportPanel.tsx"
import { SongForm } from "../components/SongForm.tsx"
import { api } from "../lib/api.ts"
import { library, useSnapshot } from "../lib/library.ts"
import { Notice } from "../ui/index.ts"

const BLANK: SongInput = { title: "", artist: "", content: "", capo: 0, tuning: "", sourceUrl: "" }

// Phones put the shared link in any of these, often with a sentence around it (see share_target in the manifest).
const sharedUrl = (params: URLSearchParams): string =>
  /https?:\/\/\S+/.exec(["url", "text", "title"].map((name) => params.get(name) ?? "").join(" "))?.[0] ?? ""

export function NewSongPage() {
  const { songs } = useSnapshot()
  const { t } = useI18n()
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const [song, setSong] = useState<SongInput | null>(null)

  if (song === null) return <ImportPanel sharedUrl={sharedUrl(params)} onSong={setSong} onManual={() => setSong(BLANK)} />

  const existing = song.sourceUrl === "" ? undefined : songs.find((other) => other.sourceUrl === song.sourceUrl)
  return (
    <SongForm
      heading={song === BLANK ? t("form.new") : t("form.review")}
      initial={song}
      unsaved={song !== BLANK && existing === undefined}
      notice={
        existing !== undefined && (
          <Notice role="status">
            {t("form.existing")}{" "}
            <Link to={`/songs/${existing.id}`} className="text-brand">
              {t("form.existing.open", { title: existing.title })}
            </Link>
          </Notice>
        )
      }
      onSave={async (input) => {
        const saved = await api.createSong(input)
        library.upsert(saved)
        await navigate(`/songs/${saved.id}`, { replace: true })
      }}
      onCancel={() => void navigate("/")}
    />
  )
}
