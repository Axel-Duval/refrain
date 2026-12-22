import { searchSongs, sortSongs, SORTS } from "@shared/search.ts"
import type { Sort } from "@shared/search.ts"
import { useEffect, useMemo, useState } from "react"
import { Link, useSearchParams } from "react-router-dom"
import { Icon } from "../components/Icon.tsx"
import { useSnapshot } from "../lib/library.ts"
import { useStored } from "../lib/useStored.ts"
import { ButtonLink, ChipGroup, ChoiceChip, Empty, Input } from "../ui/index.ts"

const SORT_LABELS: Record<Sort, string> = { title: "Titre", artist: "Artiste", recent: "Récentes" }

export function SongListPage() {
  const { songs } = useSnapshot()
  const [params, setParams] = useSearchParams()
  // Typed in local state, mirrored in the address so that going back restores the search.
  const [query, setQuery] = useState(params.get("q") ?? "")
  const [sort, setSort] = useStored<Sort>("sort", (stored) => SORTS.find((value) => value === stored) ?? "title")

  useEffect(() => setParams(query === "" ? {} : { q: query }, { replace: true }), [query, setParams])

  const sorted = useMemo(() => sortSongs(songs, sort), [songs, sort])
  const results = useMemo(() => searchSongs(sorted, query), [sorted, query])

  if (songs.length === 0)
    return (
      <Empty>
        <Icon name="notebook" className="size-[88px] text-line" />
        <p className="m-0">Ton carnet est vide.</p>
        <ButtonLink to="/songs/new" variant="primary">
          <Icon name="plus" />
          Ajouter une chanson
        </ButtonLink>
      </Empty>
    )

  return (
    <>
      <div className="relative mb-3">
        <Icon name="search" className="pointer-events-none absolute top-1/2 left-[0.9rem] -translate-y-1/2 text-muted" />
        <Input
          type="search"
          className="rounded-full pl-[2.9rem]"
          placeholder="Titre, artiste, paroles"
          aria-label="Rechercher une chanson"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
      </div>
      <ChipGroup className="mb-4" aria-label="Trier par">
        {SORTS.map((value) => (
          <ChoiceChip key={value} name="sort" checked={sort === value} onChange={() => setSort(value)}>
            {SORT_LABELS[value]}
          </ChoiceChip>
        ))}
      </ChipGroup>
      {results.length === 0 ? (
        <Empty as="p">Aucune chanson trouvée.</Empty>
      ) : (
        <ul className="sticker m-0 list-none overflow-hidden rounded-card p-0" aria-label="Chansons">
          {results.map((song) => (
            <li key={song.id} className="border-0 border-t-2 border-solid border-line first:border-t-0">
              <Link
                to={`/songs/${song.id}`}
                className="block px-4 py-[0.6rem] text-ink no-underline hover:bg-yellow-soft focus-visible:-outline-offset-4"
              >
                <strong className="block truncate leading-snug font-extrabold">{song.title}</strong>
                <span className="block truncate text-[0.9rem] leading-snug text-muted">{song.artist || "Artiste inconnu"}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  )
}
