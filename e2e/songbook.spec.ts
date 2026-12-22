import { expect, test as base } from "@playwright/test"
import type { Page } from "@playwright/test"
import { readFileSync } from "node:fs"
import { SONG_URL } from "../src/server/test-pages.ts"

// Every test is its own person, with an empty songbook.
const test = base.extend<{ page: Page }>({
  page: async ({ context, page }, use, info) => {
    await context.addCookies([{ name: "person", value: info.testId, domain: "localhost", path: "/" }])
    await page.goto("/")
    await page.getByRole("link", { name: "Se connecter" }).click()
    await expect(page.getByText("Ton carnet est vide.")).toBeVisible()
    await use(page)
  }
})

const addByHand = async (page: Page, title: string, content: string) => {
  await page.goto("/songs/new")
  await page.getByRole("button", { name: "Saisir à la main" }).click()
  await page.getByLabel("Titre").fill(title)
  await page.getByLabel("Texte de la chanson").fill(content)
  await page.getByRole("button", { name: "Enregistrer" }).click()
  await expect(page.getByRole("heading", { level: 1, name: title })).toBeVisible()
}

const appStored = (page: Page) => page.evaluate(async () => void (await navigator.serviceWorker.ready))
const noSidewaysScroll = async (page: Page) =>
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0)

test("imports a song from its link and plays it", async ({ page }) => {
  await page.getByRole("link", { name: "Ajouter une chanson" }).click()
  await page.getByLabel("Lien de la chanson").fill("https://example.com/song")
  await page.getByRole("button", { name: "Importer" }).click()
  await expect(page.getByRole("alert")).toContainText("Ce site n'est pas pris en charge")

  await page.getByLabel("Lien de la chanson").fill(SONG_URL)
  await page.getByRole("button", { name: "Importer" }).click()
  await expect(page.getByLabel("Titre")).toHaveValue("Petit vent")
  await page.getByRole("button", { name: "Enregistrer" }).click()

  await expect(page.getByRole("heading", { name: "Petit vent" })).toBeVisible()
  await expect(page.getByText("Capo 2")).toBeVisible()
  const song = page.getByTestId("song")
  await expect(song).toContainText("F#m7")
  await page.getByRole("button", { name: "Monter d'un demi-ton" }).click()
  await expect(song).toContainText("Gm7")
  await expect(song).not.toContainText("F#m7")
  await noSidewaysScroll(page)

  // The choice is kept for the next time.
  await page.reload()
  await expect(song).toContainText("Gm7")
})

test("puts each chord above its syllable", async ({ page }) => {
  await addByHand(page, "Repère", "[Am]Le vent se l[G]ève enfin ce soir et nous emporte [F]loin")
  const song = page.getByTestId("song")
  const left = async (text: string) => (await song.getByText(text, { exact: true }).boundingBox())!
  for (const [chord, syllable] of [
    ["G", "ève "],
    ["F", "loin"]
  ] as const) {
    const above = await left(chord)
    const below = (await song
      .locator("span.whitespace-pre")
      .filter({ hasText: new RegExp(`^${syllable.trim()}\\s*$`) })
      .boundingBox())!
    expect(Math.abs(above.x - below.x)).toBeLessThan(1)
    expect(above.y).toBeLessThan(below.y)
  }

  // A chord wider than its syllable leaves no hole in the word, but never runs into the next chord.
  await addByHand(page, "Serré", "[F#m7b5]l[Bbmaj7]es oiseaux\n[F#m7b5]l'oiseau qui chante")
  const width = async (text: string) => (await song.locator("span.whitespace-pre").filter({ hasText: text }).boundingBox())!
  const [first, second] = [(await song.getByText("F#m7b5").first().boundingBox())!, await left("Bbmaj7")]
  expect(first.x + first.width).toBeLessThanOrEqual(second.x)
  const [start, next] = [await width("l'oiseau"), await width("qui")]
  expect(next.x - (start.x + start.width)).toBeLessThan(1)
})

test("never lets chords run into each other, even over narrow letters or spaces", async ({ page }) => {
  await addByHand(
    page,
    "Étroite",
    ["No, [Bm]II[A]III[E]III... (encore)", "[Bm]    [A]   [E]     (encore)", "[F#m7b5]i l i [A]oh", "[C]Il [Bbmaj7]y a [Bm]l'île"].join(
      "\n"
    )
  )
  const chords = await page
    .getByTestId("song")
    .locator("p")
    .evaluateAll((lines) =>
      lines.map((line) =>
        [...line.querySelectorAll("span.text-brand")]
          .filter((chord) => chord.textContent.trim() !== "")
          .map((chord) => {
            // The text itself: its box may be narrower than what it shows.
            const range = document.createRange()
            range.selectNodeContents(chord)
            const { left, right, top } = range.getBoundingClientRect()
            return { name: chord.textContent, left, right, top }
          })
      )
    )
  expect(chords.map((line) => line.length)).toEqual([3, 3, 2, 3])
  for (const line of chords)
    for (const [index, chord] of line.slice(1).entries()) {
      const previous = line[index]!
      if (previous.top === chord.top) expect(chord.left - previous.right, `${previous.name} ${chord.name}`).toBeGreaterThan(2)
    }
})

test("opens every song without a connection, even never opened before", async ({ context, page }) => {
  await addByHand(page, "Jamais ouverte ailleurs", "[C]La la la")
  await addByHand(page, "Deuxième", "[Em]Na na na")
  await appStored(page)
  await context.setOffline(true)

  const reopened = await context.newPage()
  await reopened.goto("/")
  await expect(reopened.getByText("Hors ligne")).toBeVisible()
  await expect(reopened.getByRole("listitem")).toHaveCount(2)
  await reopened.getByRole("searchbox").fill("la la")
  await reopened.getByRole("link", { name: "Jamais ouverte" }).click()
  await expect(reopened.getByTestId("song")).toContainText("La la la")
  await reopened.reload()
  await expect(reopened.getByTestId("song")).toContainText("La la la")
  await expect(reopened.getByRole("link", { name: "Modifier" })).toHaveCount(0)
})

test("keeps the songs readable when the session is over, and none after signing out", async ({ context, page }) => {
  await addByHand(page, "Toujours là", "[C]La la la")
  await context.clearCookies({ name: "refrain_session" })
  await page.goto("/")
  await expect(page.getByText("Session expirée")).toBeVisible()
  await page.getByRole("link", { name: "Toujours là" }).click()
  await expect(page.getByTestId("song")).toContainText("La la la")

  await page.goto("/")
  const popup = page.waitForEvent("popup")
  await page.getByRole("button", { name: "Se reconnecter" }).click()
  await popup
  await expect(page.getByText("Session expirée")).toHaveCount(0)

  await page.goto("/settings")
  await page.getByRole("button", { name: "Se déconnecter" }).click()
  await expect(page.getByRole("link", { name: "Se connecter" })).toBeVisible()
  await context.setOffline(true)
  await appStored(page)
  await page.reload()
  await expect(page.getByText("Aucune chanson n'est encore enregistrée")).toBeVisible()
})

test("converts pasted chords, warns before losing a change, edits and deletes", async ({ context, page }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"])
  await page.goto("/songs/new")
  await page.getByRole("button", { name: "Saisir à la main" }).click()
  await page.getByLabel("Titre").fill("Collée")
  await page.evaluate(() => navigator.clipboard.writeText("Am      G\nBonjour vous"))
  await page.getByLabel("Texte de la chanson").focus()
  await page.keyboard.press("ControlOrMeta+V")
  await expect(page.getByLabel("Texte de la chanson")).toHaveValue("[Am]Bonjour [G]vous")

  await page.getByRole("link", { name: "Réglages" }).click()
  await expect(page.getByRole("alertdialog")).toContainText("Quitter sans enregistrer")
  await page.getByRole("button", { name: "Rester" }).click()
  await page.getByRole("button", { name: "Enregistrer" }).click()

  await page.getByRole("link", { name: "Modifier" }).click()
  await page.getByLabel("Titre").fill("Corrigée")
  await page.getByRole("button", { name: "Enregistrer" }).click()
  await expect(page.getByRole("heading", { name: "Corrigée" })).toBeVisible()

  await page.getByRole("link", { name: "Modifier" }).click()
  await page.getByRole("button", { name: "Supprimer" }).click()
  await page.getByRole("alertdialog").getByRole("button", { name: "Supprimer" }).click()
  await expect(page.getByText("Ton carnet est vide.")).toBeVisible()
})

test("scrolls on its own to the end of the song", async ({ page }) => {
  await addByHand(page, "Longue", Array.from({ length: 24 }, (_, index) => `[C]Ligne ${index}`).join("\n"))
  await page.getByRole("button", { name: "Lancer le défilement" }).click()
  await expect(page.getByText("Vitesse 4")).toBeVisible()
  for (let n = 0; n < 16; n++) await page.getByRole("button", { name: "Défiler plus vite" }).click()
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(50)
  // Stops by itself, and the last line is not hidden by the toolbar.
  await expect(page.getByRole("button", { name: "Lancer le défilement" })).toBeVisible({ timeout: 20_000 })
  const last = (await page.getByText("23", { exact: false }).last().boundingBox())!
  const toolbar = (await page.getByRole("toolbar").boundingBox())!
  expect(last.y + last.height).toBeLessThan(toolbar.y)
})

test("accepts a link shared from the phone, and exports then restores the songbook", async ({ page }) => {
  await page.goto(`/songs/new?title=Petit+vent&text=${encodeURIComponent(`Regarde ça ${SONG_URL}`)}`)
  await expect(page.getByLabel("Titre")).toHaveValue("Petit vent")
  await page.getByRole("button", { name: "Enregistrer" }).click()
  await expect(page.getByRole("heading", { name: "Petit vent" })).toBeVisible()
  await page.goto(`/songs/new?url=${encodeURIComponent(SONG_URL)}`)
  await expect(page.getByText("Déjà dans ton carnet")).toBeVisible()

  await page.goto("/settings")
  const download = page.waitForEvent("download")
  await page.getByRole("button", { name: "Exporter" }).click()
  const path = await (await download).path()
  expect(JSON.parse(readFileSync(path, "utf8")).songs).toHaveLength(1)
  await page.getByLabel("Fichier de sauvegarde").setInputFiles({ name: "b.json", mimeType: "application/json", buffer: readFileSync(path) })
  await expect(page.getByRole("status")).toContainText("1 déjà dans le carnet")
})

test("switches language, and remembers it", async ({ page }) => {
  await page.goto("/settings")
  await page.getByText("English", { exact: true }).click()
  await expect(page.getByRole("heading", { level: 1, name: "Settings" })).toBeVisible()
  await expect(page.locator("html")).toHaveAttribute("lang", "en")
  await page.goto("/songs/new")
  await page.getByLabel("Link to the song").fill("https://tabs.ultimate-guitar.com/tab/missing")
  await page.getByRole("button", { name: "Import" }).click()
  await expect(page.getByRole("alert")).toHaveText("The site responded with an error (404)")
  await page.goto("/settings")
  await page.getByRole("button", { name: "Sign out" }).click()
  await expect(page.getByRole("link", { name: "Sign in" })).toBeVisible()
  await page.getByText("Français", { exact: true }).click()
  await expect(page.getByRole("link", { name: "Se connecter" })).toBeVisible()
})

test("filters the songs by capo, along with the search", async ({ page }) => {
  const add = (title: string, capo: number) =>
    page.evaluate(
      (song) => fetch("/api/songs", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(song) }),
      { title, capo, artist: "", content: "[C]La", tuning: "", sourceUrl: "" }
    )
  const filter = page.getByRole("combobox", { name: "Filtrer par capo" })
  const songs = page.getByRole("list", { name: "Chansons" }).getByRole("listitem")

  await add("Libre", 0)
  await page.reload()
  await expect(songs).toHaveCount(1)
  await expect(filter).toHaveCount(0)

  await add("Haute", 10)
  await add("Vent", 2)
  await add("Vague", 2)
  await page.reload()
  await expect(filter.getByRole("option")).toHaveText(["Tous", "Sans", "2", "10"])
  await filter.selectOption("Sans")
  await expect(songs).toHaveText([/Libre/])
  await filter.selectOption("2")
  await expect(songs).toHaveText([/Vague/, /Vent/])
  await page.getByRole("searchbox").fill("vent")
  await expect(songs).toHaveText([/Vent/])

  // Back from a song, the filter is still there.
  await songs.getByRole("link").click()
  await expect(page.getByText("Capo 2")).toBeVisible()
  await page.goBack()
  await expect(filter).toHaveValue("2")
  await expect(songs).toHaveText([/Vent/])
  await page.getByRole("searchbox").fill("")
  await filter.selectOption("Tous")
  await expect(songs).toHaveCount(4)

  await page.getByRole("combobox", { name: "Trier par" }).selectOption("Récentes")
  await expect(songs).toHaveText([/Vague/, /Vent/, /Haute/, /Libre/])
  await noSidewaysScroll(page)
})

test("shows how to play a chord, transposed or not, without a connection", async ({ context, page }) => {
  // The G hangs over the next word, which must not swallow the tap.
  await addByHand(
    page,
    "Doigtés",
    "[Am]Le vent se l[F#m7b5]ève en[G]fin\nN.C. [C7add4no5]la\n  [Am]       [D/F#]\ne|--0--|--2--|\nB|--1--|--3--|"
  )
  await appStored(page)
  await context.setOffline(true)
  const song = page.getByTestId("song")
  const dialog = page.getByRole("dialog")
  const usual = dialog.getByRole("img").first()

  await song.getByRole("button", { name: "Am", exact: true }).first().click()
  await expect(dialog.getByRole("heading")).toHaveText("Am")
  await expect(usual).toHaveAccessibleName(/x 0 2 2 1 0$/)
  await dialog.getByRole("button", { name: "Fermer" }).click()
  await expect(dialog).toHaveCount(0)

  await song.getByRole("button", { name: "F#m7b5" }).click()
  await expect(dialog.getByRole("heading")).toHaveText("F#m7b5")
  await page.keyboard.press("Escape")
  await expect(dialog).toHaveCount(0)

  // Above a tablature.
  await song.getByRole("button", { name: "D/F#" }).click()
  await expect(usual).toHaveAccessibleName(/2 0 0 2 3 2$/)
  await page.mouse.click(5, 5)
  await expect(dialog).toHaveCount(0)

  await song.getByRole("button", { name: "C7add4no5" }).click()
  await expect(dialog).toContainText("Pas de position connue")
  await dialog.getByRole("button", { name: "Fermer" }).click()

  for (const step of [1, 2]) {
    await page.getByRole("button", { name: "Monter d'un demi-ton" }).click()
    await expect(page.getByText(`+${step}`)).toBeVisible()
  }
  await song.getByRole("button", { name: "Bm", exact: true }).first().click()
  await expect(usual).toHaveAccessibleName(/x 2 4 4 3 2$/)
})
