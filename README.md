<p align="center">
  <img src="web/public/logo.svg" alt="Refrain logo" width="96" height="96">
</p>

<h1 align="center">Refrain</h1>

<p align="center">
  <a href="LICENSE"><img alt="License: MIT" src="https://img.shields.io/badge/license-MIT-blue.svg"></a>
  <a href="https://github.com/Axel-Duval/refrain/actions/workflows/ci.yml"><img alt="CI" src="https://github.com/Axel-Duval/refrain/actions/workflows/ci.yml/badge.svg"></a>
  <a href="https://github.com/Axel-Duval/refrain/pkgs/container/refrain"><img alt="Docker" src="https://img.shields.io/badge/docker-ghcr.io-blue?logo=docker&logoColor=white"></a>
  <a href="https://react.dev"><img alt="React 19" src="https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=white"></a>
  <a href="https://effect.website"><img alt="Effect 4" src="https://img.shields.io/badge/Effect-4-black"></a>
  <a href="https://www.typescriptlang.org"><img alt="TypeScript" src="https://img.shields.io/badge/TypeScript-strict-3178C6?logo=typescript&logoColor=white"></a>
  <img alt="Self-hosted" src="https://img.shields.io/badge/self--hosted-%E2%9C%93-green">
</p>

**Refrain** is a self-hosted songbook for guitar players: give it the link of a song, and its lyrics and chords stay on your phone, with or without a connection.
It runs in a single Docker container with a SQLite database.
Sign-in goes through your own OpenID Connect provider (Pocket ID, Authelia, Keycloak...).

The interface is available in **French** and **English**.

![Refrain on a phone: the song list, a song, and its tablature](docs/screenshots/mobile.webp)

---

## Features

- **Import from a link**: paste the address of a song from [Ultimate Guitar](https://www.ultimate-guitar.com) or [La Boîte à chansons](https://www.boiteachansons.net), or share it from the installed Android app. You review the song before it is saved.
- **Offline**: the whole songbook is copied to the device, including songs you never opened. It stays readable when the session expires.
- **Made for playing**: each chord sits above its syllable and lines wrap to the screen. Transposition, text size, automatic scrolling at your speed, and the screen stays on.
- **Chord diagrams**: tap a chord to see how to play it, with its other shapes.
- **Editing**: fix a chord or a word, or type a song in. Pasted text with the chords above the lyrics is converted.
- **Search** by title, artist or lyrics, and filter by capo position.
- **Accounts**: one private songbook per person.
- **Backup**: JSON export and import.

Adding, changing or deleting a song needs a connection. Reading never does.

![Refrain on a computer: the song editor](docs/screenshots/editor.webp)

---

## Quick start

You need [Docker](https://docs.docker.com/get-docker/) with Compose and an OpenID Connect provider.
Create the client in the provider first, see [Sign-in](#sign-in-openid-connect).

Add Refrain to your `docker-compose.yml`:

```yaml
services:
  refrain:
    image: ghcr.io/axel-duval/refrain:latest
    restart: unless-stopped
    ports:
      - "4343:4343"
    environment:
      PUBLIC_URL: https://refrain.example.com
      OIDC_ISSUER: https://id.example.com
      OIDC_CLIENT_ID: your_client_id
      OIDC_CLIENT_SECRET: your_client_secret
    volumes:
      - refrain-data:/data

volumes:
  refrain-data:
```

Then start it:

```sh
docker compose up -d
```

To update, run `docker compose pull && docker compose up -d`.

The [`docker-compose.yml`](docker-compose.yml) of this repository does the same with the values of a `.env` file, see [`.env.example`](.env.example).

> [!IMPORTANT]
> Offline mode, installation as an app and link sharing require **HTTPS** (or `localhost`): put Refrain behind a reverse proxy such as Caddy, Traefik or nginx, and set `PUBLIC_URL` to its https address.

### Try it without a provider

With Node.js 24 and pnpm, `pnpm install && pnpm run local` starts Refrain on <http://localhost:4343> with a pretend sign-in, for this computer only.

---

## Configuration

| Variable | Default | Purpose |
| --- | --- | --- |
| `PUBLIC_URL` | _(required)_ | Address Refrain is reached at, e.g. `https://refrain.example.com`. Cookies are `Secure` when it is https |
| `OIDC_ISSUER` | _(required)_ | Issuer of the OpenID Connect provider, e.g. `https://id.example.com` |
| `OIDC_CLIENT_ID` | _(required)_ | Client ID of Refrain in the provider |
| `OIDC_CLIENT_SECRET` | _(required)_ | Client secret of Refrain in the provider |
| `PORT` | `4343` | Listening port inside the container |
| `DATA_DIR` | `/data` | Database folder |

### Sign-in (OpenID Connect)

Refrain has no passwords.
In the provider, create a confidential client (not public):

- Callback (redirect) URL: `<PUBLIC_URL>/api/auth/oidc/callback`, e.g. `https://refrain.example.com/api/auth/oidc/callback`.
- PKCE: enabled (Refrain always sends it).
- Scopes: `openid profile email`.

An account is created the first time someone signs in, so **everyone the provider lets in can use Refrain**.
Restrict the client in the provider if needed (with Pocket ID, "Allowed user groups").
There is no administrator: nobody sees the songs of someone else.
Sessions last 30 days.

### Data

Everything is in the SQLite database `refrain.db`, in the `/data` volume.
To back up, copy that volume with the container stopped, or use the JSON export in the settings (your own songs only).

---

## Song format

A song is plain text, edited as is:

```text
[Verse 1]
[Am]Chords go in brackets, [G]right before their syllable

[Am]  [G]  [F]  x2

e|---0---3---|
B|-1---0-----|
```

Brackets that do not hold a chord are a section title.
Tablatures keep their columns.

---

## Local development

```sh
pnpm install
pnpm run dev:server   # API on http://localhost:4343, needs PUBLIC_URL and OIDC_* in .env
pnpm run dev:web      # interface on http://localhost:5173, proxied to the API
```

For this pair, set `PUBLIC_URL=http://localhost:5173` in `.env`.

| Command | Purpose |
| --- | --- |
| `pnpm run local` | Build and run the app with a pretend sign-in (songs in `data/local.db`) |
| `pnpm run typecheck` | Type-check everything |
| `pnpm run lint` | Lint the code (oxlint) |
| `pnpm run format` | Format the code (oxfmt); `pnpm run format:check` only checks it |
| `pnpm test` | Unit and API tests (Vitest) |
| `pnpm run test:e2e` | Browser tests, offline included (Playwright) |
| `pnpm run build` | Build the server and the interface |

### Architecture

- `src/shared`: schemas, HTTP API definition and pure logic (chords, song format, search), shared with the interface.
- `src/server`: [Effect](https://effect.website) server with SQLite. `src/server/sites` holds one reader per supported site, and the server only downloads from those sites.
- `web`: [React](https://react.dev) and [Vite](https://vite.dev) interface, styled with [Tailwind CSS](https://tailwindcss.com). The service worker keeps the app itself, and `web/src/lib/snapshot.ts` keeps the songs.

### Docker image

```text
ghcr.io/axel-duval/refrain:latest   # latest release
ghcr.io/axel-duval/refrain:1.2.3    # a specific release
ghcr.io/axel-duval/refrain:1.2      # latest patch of a minor version
ghcr.io/axel-duval/refrain:1        # latest minor of a major version
```

The image is built for `linux/amd64` and `linux/arm64` (Raspberry Pi included).
To build it yourself: `docker build -t refrain .`.

Releases are manual: in the **Actions** tab, run the [`Release`](.github/workflows/release.yml) workflow from `main` and choose `patch`, `minor` or `major` (or `current` for the version already in `package.json`).
It runs the tests, creates the tag, pushes the image and publishes a GitHub release.

---

## Contributing

Contributions are welcome: see [CONTRIBUTING.md](CONTRIBUTING.md).
To report a security vulnerability, see [SECURITY.md](SECURITY.md).

## Songs and copyright

Refrain comes with no songs, and is not affiliated with the sites it reads.
Lyrics and transcriptions belong to their authors: keep your songbook for personal use, and respect the terms of the sites you import from.

## License

[MIT](LICENSE).

- Chord shapes: [chords-db](https://github.com/tombatossals/chords-db) by David Rubert (MIT), checked and completed by `scripts/chord-shapes.ts`.
- Interface icons: [Memory Icons](https://pictogrammers.com/library/memory/) by Pictogrammers.
- Fonts (SIL Open Font License): [Nunito](https://fonts.google.com/specimen/Nunito) and [Pixelify Sans](https://fonts.google.com/specimen/Pixelify+Sans).
