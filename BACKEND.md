# When you need a backend

The published site is a demo: each visitor has their own private copy of the data. To run real campaigns with real accounts, one shared, secured database has to sit behind it. The site itself can stay on GitHub Pages.

## What has to be on a server
- Sign-in: LINE Login for walkers, Google or magic link for businesses, and a separate admin login with 2FA
- Encrypted phone and PromptPay numbers, readable only by admin, with every view logged
- Counts under 3 hidden **by the server**. In the demo the hiding happens in the browser, which is only safe because the walkers are invented
- The rules in `src/data/actions.ts`, run on the server. Checks in a browser can be bypassed
- Double-booking refused by the database itself, not only by code
- QR scans from any phone, with rate limits and bot filtering
- LINE messages for job offers. LINE's free plan in Thailand was reported as 300 messages a month in December 2026; check current prices before relying on it
- Deleting old location points and photos every day
- Daily backups, and a restore that has been tried

## How it plugs in
`src/data/store.ts` is the only file that touches saved data. It offers `ready`, `read`, `change` and `useStore`. A backend version keeps `src/domain/` as it is, runs `actions.ts` on the server, and gives each role only what it may see.

A hosted service such as Supabase (Postgres with PostGIS, logins, file storage) would fit without running a server. **It is a paid service beyond its free tier, so it needs your approval first.**

## Until then: the live build
`npm run build:live` makes a version with no sample data and no admin page. Area requests, bookings and walker sign-ups become a ready-written message the person sends to you by LINE or email, and you run the campaign by hand. Set `support` in `src/config/brand.ts` first; the build stops if it is blank.
