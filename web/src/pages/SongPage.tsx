import type { Song } from "@shared/songs.ts"
import { useEffect } from "react"
import { useParams } from "react-router-dom"
import { Icon } from "../components/Icon.tsx"
import { SongView } from "../components/SongView.tsx"
import { useSnapshot } from "../lib/library.ts"
import { useAutoScroll } from "../lib/useAutoScroll.ts"
import { integer, useStored } from "../lib/useStored.ts"
import { useOnline, useWakeLock } from "../lib/util.ts"
import { Button, ButtonLink, Empty, H1, Hint, Stepper } from "../ui/index.ts"

const SIZE = { min: 11, max: 30, fallback: 17 }
const SEMITONES = { min: -11, max: 11, fallback: 0 }
const SPEED = { min: 1, max: 20, fallback: 4 }

export function SongPage() {
  const { id } = useParams()
  const song = useSnapshot().songs.find((candidate) => candidate.id === id)
  if (song === undefined)
    return (
      <Empty>
        <p className="m-0">Cette chanson n'est pas dans ton carnet.</p>
        <ButtonLink to="/">Retour aux chansons</ButtonLink>
      </Empty>
    )
  return <Player key={song.id} song={song} />
}

function Player({ song }: { readonly song: Song }) {
  const online = useOnline()
  const [size, setSize] = useStored("size", integer(SIZE))
  const [semitones, setSemitones] = useStored(`semitones:${song.id}`, integer(SEMITONES))
  const [speed, setSpeed] = useStored(`speed:${song.id}`, integer(SPEED))
  const { playing, toggle } = useAutoScroll(speed)
  useWakeLock()

  useEffect(() => {
    document.title = `${song.title} - Refrain`
    return () => {
      document.title = "Refrain"
    }
  }, [song.title])

  const facts = [song.capo > 0 ? `Capo ${song.capo}` : "", song.tuning === "" ? "" : `Accordage ${song.tuning}`].filter(Boolean)

  return (
    <article className="pb-24">
      <header className="mb-4 flex items-start gap-3">
        <ButtonLink to="/" size="icon" aria-label="Retour aux chansons" className="flex-none">
          <Icon name="arrow-left" />
        </ButtonLink>
        <div className="min-w-0 flex-1">
          <H1 className="m-0 text-[1.5rem] [overflow-wrap:anywhere] narrow:text-[1.3rem]">{song.title}</H1>
          <Hint className="m-0 text-[0.95rem]">{song.artist || "Artiste inconnu"}</Hint>
          {facts.length > 0 && <p className="m-0 mt-1 text-[0.95rem] font-extrabold">{facts.join(", ")}</p>}
        </div>
        {online && (
          <ButtonLink to={`/songs/${song.id}/edit`} size="icon" aria-label="Modifier" className="flex-none">
            <Icon name="pencil" />
          </ButtonLink>
        )}
      </header>
      <SongView content={song.content} semitones={semitones} size={size} />
      <div
        role="toolbar"
        aria-label="Lecture"
        className="fixed inset-x-0 bottom-0 z-10 flex items-center justify-center gap-3 border-0 border-t-[3px] border-solid border-line bg-bg px-3 pt-2 pb-[max(0.6rem,env(safe-area-inset-bottom))] narrow:justify-between"
      >
        {playing ? (
          <Stepper
            min={SPEED.min}
            max={SPEED.max}
            value={speed}
            onChange={setSpeed}
            label={`Vitesse ${speed}`}
            decreaseLabel="Défiler moins vite"
            increaseLabel="Défiler plus vite"
          />
        ) : (
          <>
            <Stepper
              min={SEMITONES.min}
              max={SEMITONES.max}
              value={semitones}
              onChange={setSemitones}
              label={
                <>
                  <span className="block text-[0.7rem] text-muted">Ton</span>
                  {semitones > 0 ? `+${semitones}` : semitones}
                </>
              }
              decreaseLabel="Baisser d'un demi-ton"
              increaseLabel="Monter d'un demi-ton"
            />
            <Stepper
              min={SIZE.min}
              max={SIZE.max}
              value={size}
              onChange={setSize}
              label={
                <>
                  <span className="block text-[0.7rem] text-muted">Taille</span>
                  {size}
                </>
              }
              decreaseLabel="Réduire le texte"
              increaseLabel="Agrandir le texte"
            />
          </>
        )}
        <Button
          variant="primary"
          size="icon"
          className="w-14"
          aria-label={playing ? "Arrêter le défilement" : "Lancer le défilement"}
          onClick={toggle}
        >
          <Icon name={playing ? "pause" : "play"} />
        </Button>
      </div>
    </article>
  )
}
