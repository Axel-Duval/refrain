// A song page as Ultimate Guitar serves it: the data is JSON, escaped into an attribute. The song is made up.
const CONTENT = [
  "[Intro]",
  "[ch]Bm[/ch]  [ch]A[/ch]    x4",
  "",
  "[Verse 1]",
  "[tab][ch]Bm[/ch]            [ch]A[/ch]",
  "Un petit vent d'été[/tab]",
  "[tab]     [ch]F#m7[/ch]",
  'Souffle "doucement" & vite[/tab]',
  "",
  "[tab]  [ch]Bm[/ch]",
  "e|--2--3--|",
  "B|--3-----|[/tab]"
].join("\r\n")

const escape = (text: string) => text.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;")

export const ultimateGuitarPage = (overrides: { readonly content?: string; readonly meta?: unknown } = {}) => {
  const data = {
    store: {
      page: {
        data: {
          tab: { song_name: "Petit vent", artist_name: "Les Éoliennes" },
          tab_view: {
            wiki_tab: { content: overrides.content ?? CONTENT },
            meta: overrides.meta ?? { capo: 2, tuning: { name: "Drop D", value: "D A D G B E" } }
          }
        }
      }
    }
  }
  return `<!doctype html><html><body><div class="js-store" data-content="${escape(JSON.stringify(data))}"></div></body></html>`
}

export const SONG_URL = "https://tabs.ultimate-guitar.com/tab/les-eoliennes/petit-vent-chords-1"
