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

// A song page as La Boîte à chansons serves it, with the same markup. The song is made up.
const chord = (name: string) => `<span class="sI"><span class="a" data-a="${name}" data-aff="${name}" data-i="0"></span></span>`

export const boiteAChansonsPage = (
  overrides: { readonly capo?: string; readonly tuning?: string; readonly subtitle?: string } = {}
) => `<!doctype html><html><head>
<meta property="og:title" content="L&#039;orage (d&#039;été) (Les Éoliennes) - ${overrides.subtitle ?? "Paroles et accords"} - La Boîte à chansons &#9835;"></head><body>
<h1><div id="dTitreChanson">L'ORAGE (D'ÉTÉ)</div></h1>
<div style="display:none;" class="dCapo" id="dAccordage">${overrides.tuning ?? "Accordage : E–A–D–G–B–E (Standard)"}</div>
<div class="dCapo" id="dCapo">${overrides.capo ?? "Capo IV"}</div>
<div id="dPartitionText"><div class="dTonalite">Tonalité :<ul><li>B</li></ul></div>
<div style="display:none;" id="divPartitionPerso" class="divPartition"></div>
<div id="divPartition" class="divPartition"><div class="pLI">  Intro&nbsp;:${chord("Em")} ${chord("B♭")}\r
</div><div class="pLVV"></div><div class="pL"> ${chord("Em")}Le ciel gron${chord("G")}de</div><div class="pL"> sans accord &amp; sans bruit</div><div class="pLVV"></div><div class="pL"> Refrain :</div><div class="pL"> ${chord("D")}Encore</div></div></div>
<div class="dCadre"><h4>Contributions</h4></div></body></html>`

export const BOITE_URL = "https://www.boiteachansons.net/partitions/les-eoliennes/l-orage"
