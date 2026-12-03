# Spice Route Trading Game

This project is a React and TypeScript application built with Next.js 16 and the App Router. It implements a browser-only Portuguese spice-trading voyage from Lisbon to Goa and back.

## Game screens

- `/` — voyage map, route progression, seeded events, and new voyage setup.
- `/feitoria` — buy the required pepper cargo while docked in Goa.
- `/cargo` — inspect resources, repair the ship, treat disease, provision the crew, and import/export a save.
- `/lisbon` — success/failure summary and new voyage action.

Voyage state autosaves to browser local storage. Each voyage uses a numeric seed to produce repeatable weather, disease, and pirate events. Players manage gold, food, hull materials, crew health and morale, navigation equipment, cargo, and port trust. The voyage succeeds by buying 20 pepper crates in Goa and returning to Lisbon; depleted health or repair materials and returning without the cargo cause failure. Save files are JSON and can be exported or imported from the cargo screen.

Voyage configuration is in `src/data/voyages/portuguese.json`. Static screen art lives in `public/` and is referenced with root-relative URLs. The original standalone HTML prototypes have been replaced by React routes. The cargo screen uses a plain background because no cargo-specific art was supplied.

## First release scope

The first release supports one sea voyage, responsive desktop/tablet/mobile layouts, local saves and transferable save files, resource management, a seeded set of voyage events, port trading, and win/loss summaries. Land travel, multiplayer, cloud saves, additional voyage definitions, and backend services are deferred. Acceptance criteria: start or resume a voyage; move through the configured stops; trade in Goa; manage ship/crew resources; reload and retain state; export and import a save; and reach a clear success or failure result.

## Getting started

Install dependencies and start the development server:

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) to begin a voyage.

## Validation

```bash
npm run lint
npm run build
```

## Useful documentation

- [Next.js App Router documentation](https://nextjs.org/docs/app)
- [React documentation](https://react.dev/learn)
