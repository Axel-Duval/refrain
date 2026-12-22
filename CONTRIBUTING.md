# Contributing to Refrain

Thanks for your interest in Refrain!
This document explains how to propose a fix or an improvement.

## Before you start

- Search the [issues](https://github.com/Axel-Duval/refrain/issues) first: the topic may already exist.
- For a significant change (new feature, rework), open an issue to discuss it before coding.
- The project aims at simple, self-hosted use, and at songs that open without a connection. Proposals that go against these principles will probably be declined.
- By participating, you agree to the [code of conduct](CODE_OF_CONDUCT.md). Your contributions are published under the [MIT license](LICENSE).

## Set up the environment

Node.js 24 or newer and [pnpm](https://pnpm.io) (the version is pinned in `package.json`).

```sh
pnpm install
pnpm run local   # the whole app on http://localhost:4343, no sign-in provider needed
```

To work with live reload, see [Local development](README.md#local-development).

Before opening a pull request, check that everything passes:

```sh
pnpm run typecheck
pnpm run lint
pnpm run format:check   # `pnpm run format` fixes it
pnpm test
pnpm exec playwright install chromium   # once
pnpm run test:e2e
```

## Conventions

- **Language**: everything in the repository is written in English: identifiers, comments, logs, server error messages, tests and documentation. French only appears as an interface translation and in sample songs.
- **Interface**: every visible text is translated into French **and** English in `web/src/i18n` (one key per text, never a hard-coded string in a component). The type checker verifies that both languages have the same keys.
- **Server errors**: an error shown to users has a stable code. Add it to `ERROR_MESSAGES` in `src/shared/errors.ts` and add an `errors.server.<code>` entry to both dictionaries; the type checker fails until you do. The client translates the code, never the message.
- **Styling**: Tailwind utilities, written in the components. `web/src/styles.css` only holds the design tokens and what cannot be a utility. Shared pieces are in `web/src/ui`. Use `narrow:` for small screens.
- **Icons**: add the icon to the `ICONS` map in `web/src/components/Icon.tsx`, with its class written in full. After changing `web/public/logo.svg`, run `node scripts/icons.mjs`.
- **Style**: oxfmt formats the code (`pnpm run format`) and oxlint checks it. Disable a rule on a line only with a reason next to it.
- **Tests**: add a few focused tests for the behavior you introduce or fix. Never reach the real network.
- **Songs**: tests, documentation and screenshots only use made-up or public domain songs, never copyrighted lyrics.
- **Commits**: a [gitmoji](https://gitmoji.dev) code, then a short message describing the change, e.g. `:bug: chords no longer overlap`. One pull request, one topic.

## Support a new site

1. Add a reader in `src/server/sites`: a function that takes the HTML of a page and returns the song, or `null` when there is none.
2. Register its domain in `src/server/sites/index.ts`. The server only downloads from the domains listed there.
3. Add a page with the same markup and a made-up song to `src/server/test-pages.ts`, and test it in `src/server/api.test.ts`.
4. Name the site in the `import.sites` texts and in the README.

Check first that the site does not forbid this kind of use.

## Report a bug or suggest an idea

Use the issue templates.
Never post secrets, personal data or whole lyrics.

For a security vulnerability, **do not open a public issue**: follow [SECURITY.md](SECURITY.md).
