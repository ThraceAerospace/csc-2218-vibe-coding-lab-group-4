<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

# Project guidance

## Application structure

- This repository uses Next.js 16, React, TypeScript, and the App Router.
- The root route is `src/app/page.tsx`; nested screens use route folders with `page.tsx` (for example, `src/app/feitoria/page.tsx`).
- Shared metadata and document layout live in `src/app/layout.tsx`; common UI such as the game frame is in `src/app/game-ui.tsx`.
- Keep interactive UI in client components and use server components for screens that do not need browser state.
- Put URL-addressable static assets in the root `public/` directory and reference them with root-relative paths (for example, `/ocean.jpg`).

## Game application

- `/` is the voyage map, `/feitoria` is the Goa trading post, `/cargo` manages ship and crew, and `/lisbon` shows the voyage summary.
- Voyage state is client-side and persisted in local storage. Keep state serializable and version the save key or migration when the schema changes.
- Voyage definitions live in `src/data/voyages/` as JSON so stops, objectives, starting resources, and event settings can be configured without changing screen components.
- Keep gameplay client-side; use Next.js `Link` components for route navigation. Do not add standalone HTML pages under `src/app`.
- The map and screen illustrations are stored in `public/`. There is no cargo-specific image; retain the cargo screen's plain background.
- Keep controls usable by keyboard and touch and layouts usable on desktop, tablet, and mobile.

## Validation

- Run `npm run lint` for linting and `npm run build` to validate the production build.
- Follow the installed Next.js documentation for this project's version when changing Next.js APIs or conventions.

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
