# Markdown Card Feature

A Home Assistant tile card feature (`custom:hui-markdown-card-feature`) that renders Markdown with templates through the frontend's `ha-markdown`. It's a Lit and TypeScript component in `src/card/ha-card-feature-markdown.ts`, built with rolldown into `dist/ha-card-feature-markdown.js` and distributed through HACS. It's a sibling of `ha-card-feature-state`.

## Stack

- pnpm, pinned by `packageManager` in `package.json` and by `mise.toml`, with `pnpm-lock.yaml`. Keep pnpm, not Bun.
- Lit at runtime, and `home-assistant-js-websocket` for types
- rolldown for the build, and TypeScript for types
- oxlint with `@timmo001/oxlint-rules` (`oxlint.config.ts`) and Prettier
- mise pins the tools and tasks (`mise.toml`, locked in `mise.lock`), and an hk pre-push hook (`hk.pkl`) runs the lint task and the shared lints

## Frontend internals

- `src/utils/feature-hider.ts` hides an empty feature through the frontend's `hui-card-feature` and `hui-card-features` elements, and sets the `divided` and `wide` classes on the features left as if it wasn't there. This isn't an API. If their names or nesting change, only an empty row is left.
- `src/utils/load-markdown.ts` loads `ha-markdown` by making a Markdown card with `window.loadCardHelpers()`. Never render the template's result as HTML here.

## Checks

- `mise run check` runs lint, the format check, the tests and the build. Run it before pushing.
- `mise run format` formats with Prettier. Run it before committing.
- `pnpm test` runs Vitest: hiding when empty, and the template subscription.
- `mise run build` writes `dist/`. Don't edit `dist/` by hand.
- `pnpm publish-to-local` pushes a build to a running Home Assistant over SSH. Only run it when asked.

## Rollout

- Pull requests and pushes to `main` run the Lint, Build and Marketplace Validate workflows from `timmo001/workflows`.
- Publishing a GitHub release runs the shared release workflow, which attaches the built card with provenance.
- Work on the current branch.
