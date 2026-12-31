# Derndee: build plan

Derndee (เดินดี) lets businesses pay walking lottery ticket sellers to hand out flyers, QR cards and samples on routes they already walk. v1 exists to learn one thing: **do businesses pay, and do they reorder?**

## What changed from the brief

The brief asked for Rails, PostGIS and Render. On 31 December 2026 the owner replaced that with: *run on GitHub, no Rails, no Render, finish everything without stopping for approval.* So this is a static web app served by GitHub Pages.

### What that makes possible, and what it does not

GitHub Pages serves files. It has no server, database or secrets.

| Works on GitHub Pages | Needs a hosted backend first |
|---|---|
| All public pages in Thai and English | Sign-in (LINE, phone code, Google, magic link) |
| Map, filters, live quote | A business on one phone and an admin on another seeing the same booking |
| Every screen of the business, walker and admin flow | Scan counts from strangers' phones |
| All rules: prices, states, matching, double-booking, privacy | LINE job notifications, encrypted personal data, admin 2FA, rate limits |

So there are two builds of the same code:

- **`demo`** (what is published now). Every screen works and saves in the visitor's own browser. A permanent banner says it is a demo, search engines are told not to index it, and sample walkers are clearly labelled.
- **`live`**. No sample data, no admin or walker job screens. Area requests, bookings and walker sign-ups become a message the person sends to the team by LINE or email, and the team handles them by hand. This is launchable without a backend, once support contacts are set.

`BACKEND.md` describes what a hosted backend has to do and the single interface it plugs into.

## Stack

| Choice | Why |
|---|---|
| Astro, static output | Real HTML per language at `/th/…` and `/en/…`, tiny pages, no server |
| Preact + TypeScript | Interactive screens at a fraction of React's weight, for cheap phones |
| MapLibre GL + OpenFreeMap | No API key, commercial use allowed, Thai glyphs confirmed. Style URL is an env var |
| Browser storage behind a `Store` interface | Demo works now, backend replaces it later |
| Vitest + Playwright | Rules tested alone, then one full campaign tested in a real browser |

## Structure

- `src/domain/`: pure rules, no UI, no storage. Money, states, supply, matching, scans, payouts.
- `src/data/`: the store, plus demo data.
- `src/components/`: interactive screens. `src/pages/`: routes. `src/locales/`: every string.
- `public/data/`: Bangkok areas and landmarks, built by `scripts/`.

## Phases

Each ends with passing tests, a commit and a tag.

1. **Foundation**: pages, tokens, TH/EN, area data, map and filters, walker sign-up, assisted sign-up, area requests, basic admin
2. **Booking**: products, quote, artwork, submission, approval, manual payment, business dashboard
3. **Running campaigns**: matching, job offers, check-ins, stock, tracking codes, scans, coupons, redemption
4. **Money and reports**: payouts and CSV, reports, Run again, fraud flags, demand report
5. **Hardening**: accessibility, speed with 5,000 walkers, security review, live build check

Not in v1: native apps, automatic payouts, AI matching, live tracking, public walker profiles, chat.

## Main risks

1. **Legal**: whether sellers may carry ads and where flyers may be handed out is unanswered. See `LEGAL_CHECKLIST.md`. Resolve before paying a walker.
2. **No shared data**: until a backend exists, "live" means manual handling by message.
3. **Thin supply**: an empty map teaches nothing. Every thin area leads to "Request this area".
4. **Thai wording**: written carefully but not by a native speaker. See `THAI_REVIEW.md`.
