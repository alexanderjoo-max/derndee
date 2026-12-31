# Derndee

Street advertising carried by Bangkok's walking lottery sellers. Static app on GitHub Pages, Thai and English. Read `PLAN.md` for scope and `DECISIONS.md` for why things are as they are.

## Commands

| Task | Command |
|---|---|
| Run locally | `npm run dev` then http://localhost:4321/derndee/ |
| Types | `npm run check` |
| Rule tests | `npm test` |
| Browser tests (builds first) | `npm run test:e2e` |
| Speed test only | `npx playwright test --project=speed --no-deps` |
| Build and view as GitHub Pages serves it | `npm run build && npm run preview` |
| Live build (no demo data) | `npm run build:live` |
| Rebuild icons after changing `/brand` | `npm run icons` |
| Rebuild the still street pictures and the picture shown when a link is shared (after changing `src/scene`) | `npm run scenes` |
| Publish (pushes `dist` to `gh-pages`; pushing `main` alone does not) | `npm run deploy` |

## Where things go

- `src/domain/`: pure rules. No storage, no UI, no `Date.now()` hidden inside (pass `now`)
- `src/data/actions.ts`: every change to data. Throws `RuleError(code)`; the code is a key under `errors` in both locale files
- `src/data/store.ts`: the only code that reads or writes saved data
- `src/data/demo.ts`: sample data. Imported only behind the demo check, so the live build does not contain it
- `src/components/`: Preact screens. `src/pages/[lang]/`: routes. `src/config/brand.ts`: name, logo, domain, contacts

## Rules that must not break

1. Money is integer satang. Never floats. Campaigns keep a snapshot of the product and quote
2. Businesses never receive a walker's name, id, phone, photo or position. Public counts go through `toPublic`, which hides anything under 3
3. A shift is only created by `addShift`, which refuses overlaps
4. Campaign state only changes through `move`
5. Base pay is owed for finishing. Scans, flags and leftovers never reduce it. Declining is never recorded against a walker
6. Location is read twice per shift, at Start and Finish. No tracking
7. Full phone and PromptPay numbers are never stored in the browser, only the last four digits
8. Demo data is labelled and never in the live build
9. Never commit secrets. The repo is public. `PUBLIC_` variables are visible to everyone

## Conventions

- Every visible string lives in `src/locales/th.json` and `en.json`. Tests fail on missing keys, mismatched `{slots}` and Thai typed into screens. `{n|day|days}` picks a plural
- Screens get messages as props through `pick(lang, …)`, so a page ships one language
- Colours, type and radii come from `src/styles/tokens.css`. White on orange fails contrast at small sizes: use ink on orange, and `--rust` for small orange text
- Look: tech and real life together. A lit, detailed Bangkok street above, precise data below. Not childish, no cartoon figures, no large flat blocks of colour. White page, Bricolage Grotesque headings (Thai letters fall through to IBM Plex Sans Thai), thin lines (`--edge`), orange as the accent
- The street (`src/scene/`, shown by `Walk.astro`) is the signature. People have adult proportions. No names, no real people, no lottery ticket artwork (trays hold plain slips), no invented numbers. Cards go to adults, the school gate included. No visible disclaimer under it (owner's choice); the picture's alt text says it is an illustration
- Movement shows the product working. The walk loops, so it keeps its pause button, stops off screen and shows a still picture under reduced motion. Everything else plays once. Content is never hidden until it animates. Scenery is painted in a worker (`painter.ts`): keep it there or the walk stutters
- Icons: `Icon.tsx`, 24px grid, one round 2.4 line. Do not redraw the logo
- Links use `page()` and `asset()`, because the site may sit under `/derndee/`
- Dates are Asia/Bangkok, through `src/domain/time.ts`
- Tables sit in `<div class="scroll" role="region" tabIndex={0} aria-label=…>` so keyboards can reach them
- Anything importing `demo.ts` must test `import.meta.env.PUBLIC_MODE` right there, not `MODE`, or sample data ends up in the live build. `live.spec.ts` checks
- New UI: check 375px and 1440px in both languages
- No disclaimers in the public copy unless they do a job: the demo label, privacy and pay promises to walkers, what a price leaves out, sources, and the legal drafts stay
- Changes are additive. Do not restyle or remove working features unless asked
