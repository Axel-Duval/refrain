import { useI18n } from "../i18n/index.ts"
import { caposOf, searchSongs, sortSongs, SORTS } from "@shared/search.ts"
import type { Sort } from "@shared/search.ts"
import { useEffect, useMemo, useState } from "react"
import { Link, useSearchParams } from "react-router-dom"
import { Icon } from "../components/Icon.tsx"
import { useSnapshot } from "../lib/library.ts"
import { useStored } from "../lib/useStored.ts"
import { ButtonLink, ChipGroup, ChoiceChip, Empty, Input } from "../ui/index.ts"

export function SongListPage() {
  const { songs } = useSnapshot()
  const { t } = useI18n()
  const [params, setParams] = useSearchParams()
  // Kept in local state, mirrored in the address so that going back restores the search and the filter.
  const [query, setQuery] = useState(params.get("q") ?? "")
  const [chosenCapo, setChosenCapo] = useState(params.get("capo"))
  const [sort, setSort] = useStored<Sort>("sort", (stored) => SORTS.find((value) => value === stored) ?? "title")

  const capos = useMemo(() => caposOf(songs), [songs])
  // A position that no song uses any more filters nothing.
  const capo = capos.find((fret) => String(fret) === chosenCapo) ?? null

  useEffect(
    () => setParams({ ...(query !== "" && { q: query }), ...(chosenCapo !== null && { capo: chosenCapo }) }, { replace: true }),
    [query, chosenCapo, setParams]
  )

  const sorted = useMemo(() => sortSongs(songs, sort), [songs, sort])
  const results = useMemo(
    () => searchSongs(capo === null ? sorted : sorted.filter((song) => song.capo === capo), query),
    [sorted, query, capo]
  )

  if (songs.length === 0)
    return (
      <Empty>
        <Icon name="notebook" className="size-[88px] text-line" />
        <p className="m-0">{t("list.empty")}</p>
        <ButtonLink to="/songs/new" variant="primary">
          <Icon name="plus" />
          {t("list.empty.add")}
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
          placeholder={t("list.search.placeholder")}
          aria-label={t("list.search")}
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
      </div>
      <ChipGroup className="mb-3 last-of-type:mb-4" aria-label={t("list.sort")}>
        {SORTS.map((value) => (
          <ChoiceChip key={value} name="sort" checked={sort === value} onChange={() => setSort(value)}>
            {t(`list.sort.${value}`)}
          </ChoiceChip>
        ))}
      </ChipGroup>
      {capos.length > 1 && (
        <ChipGroup className="mb-4 items-center" aria-label={t("list.capo.filter")}>
          <span className="mr-1 text-[0.92rem] font-extrabold" aria-hidden="true">
            {t("list.capo")}
          </span>
          {[null, ...capos].map((fret) => (
            <ChoiceChip
              key={fret}
              name="capo"
              className="min-w-[44px] justify-center px-[0.8rem]"
              checked={capo === fret}
              onChange={() => setChosenCapo(fret === null ? null : String(fret))}
            >
              {fret === null ? t("list.capo.all") : fret === 0 ? t("list.capo.none") : fret}
            </ChoiceChip>
          ))}
        </ChipGroup>
      )}
      {results.length === 0 ? (
        <Empty as="p">{t("list.noMatch")}</Empty>
      ) : (
        <ul className="sticker m-0 list-none overflow-hidden rounded-card p-0" aria-label={t("nav.songs")}>
          {results.map((song) => (
            <li key={song.id} className="border-0 border-t-2 border-solid border-line first:border-t-0">
              <Link
                to={`/songs/${song.id}`}
                className="block px-4 py-[0.6rem] text-ink no-underline hover:bg-yellow-soft focus-visible:-outline-offset-4"
              >
                <strong className="block truncate leading-snug font-extrabold">{song.title}</strong>
                <span className="block truncate text-[0.9rem] leading-snug text-muted">{song.artist || t("common.unknownArtist")}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  )
}
