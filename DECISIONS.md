# Decisions

## Made by the owner
- 31 Dec 2026: run on GitHub, no Rails, no Render. Finish without stopping for approval. Use the supplied logo

- 31 Dec 2026, latest: **tech and real life, not childish, fewer flat colours, with an animation of a walker giving out coupons around Bangkok.** This replaces the two earlier looks (handmade and retro, then serious with cartoon hints). White space, a serious typeface and mostly women still stand

## Money, privacy and legal: please confirm
The brief says to ask about these. The owner asked not to be prompted, so each uses the cautious option and is easy to change.

| Topic | What I did |
|---|---|
| Walker's share | **85% of the hand-out fee on every product**, set by the owner on 31 Dec 2026 (the brief had 50%). Printing and making are left out. Worked out per shift, because 85% of 1.50 baht is not a whole satang. Campaigns already booked keep the pay they agreed. On 300 baht, 45 is left for bonuses, payment fees and tax |
| Prices | Only the coupon card's 1.50 and 200 a day come from the brief. **Every other price, print cost and minimum order is a placeholder** (`src/data/products.ts`) |
| Printing | Charged at cost, so margin comes only from handing out |
| Survey pay | The walker is paid the full base for the planned number of responses, even if fewer come in |
| Length of a shift | A walker earns the same 255 THB whether the overlap with the campaign is 3 hours or 9, because pay is per 200 cards. Decide whether to cap the hours |
| Redemption bonus | Off (0) unless admin sets one when approving. It comes out of Derndee's margin |
| Refunds | No rule written. Cancelling after payment is possible and the refund is handled by hand |
| Phone and PromptPay | A static site has no safe place for them. The demo keeps the last 4 digits only. The live build does not ask for PromptPay at all |
| National ID as PromptPay | Refused. Only mobile numbers are accepted |
| Fewer than 3 walkers | Shown as "Limited", including zero. Thin areas are left out of totals so they cannot be worked out by comparing |
| Retention | Location points and job photos are removed after 90 days |
| Payment details | Blank. The demo says not to send real money |
| Support contacts | Blank, and hidden until filled in. I did not publish the owner's personal email |

## Small choices
- **Matching time:** a walker counts when they are there at least 1 hour of the chosen window, or all of a shorter one
- **Lead time:** campaigns start at least 3 days ahead, for checking and printing
- **Walkers available:** the slider stops at the quietest date, so every day can be filled
- **One area per walker per campaign:** keeps stock and scans easy to follow
- **Offers hold time:** an unanswered offer blocks that slot, so nobody is double-booked
- **Ranking:** 50% days free, 25% reliability, 25% time since last job. New walkers start at 0.8 reliability and count as rested
- **Coupons:** one per phone per campaign, credited to the first walker scanned. No coupon if the campaign has its own web link
- **Fraud flags:** 20 scans in 10 minutes on one code, 5 from one phone, or any scan over 5 km away. For a person to look at, never automatic
- **"Listen" buttons** use the phone's own Thai voice, which reads the real text, instead of silent placeholder files. Recordings can replace it
- **Dates** use the Western year in Thai too, to avoid mix-ups with payment slips
- **The street:** drawn from scratch in code: Yaowarat, the river, a school gate, Silom and a night market. The stock picture the owner sent is watermarked and unlicensed, so it is not used or traced. Trays hold plain slips, because the brief rules out lottery ticket artwork
- **School gate:** cards go to adults only in the picture. Whether walkers may hand out near schools is a question for `LEGAL_CHECKLIST.md`
- **No numbers in the animation:** squares mark cards given and scanned. The owner had the "illustration, not live results" line removed on 31 Dec 2026. The price beside the map comes from the real price list
- **"Same walk. More income." section:** every figure links to its source and shows its year. The income columns start at zero and are true to scale. "Over 75% more" is 255 on top of 330, rounded down; it is not "double". They are an example: tickets use the ceiling of a 2014 survey (10,000 baht a month or less, so 330 a day at most), cards use the real price list. The survey is old and small, so replace it when there is better data
- **Disclaimers removed at the owner's request:** the lines under the street and the income chart, and "prices may change before launch" on Home and Pricing. The chart keeps a source link. Prices other than the coupon card are still placeholders, so confirm them before the live launch
- **Not on the site:** how many people a walker passes each day. The figure of about 1,000 is our own estimate until walkers count it
- **Wording:** says many sellers have "few other ways to earn", not that they cannot get other jobs. The first is what the sources show, and it is more respectful
- **Movement:** the walk loops and has a pause button, stops off screen, and becomes a still picture when the phone asks for less movement
- **Type:** Bricolage Grotesque for headings, buttons and big numbers, chosen by the owner to match oriahomes.com. Headings and big numbers are extra bold (800), buttons bold (700). It has no Thai letters, so Thai falls through to Noto Sans Thai, at 900 where the English is 800 so both look equally heavy. Kanit was compared and is too cramped at that weight. IBM Plex Sans Thai Looped for text, because looped letters are easier for older readers
- **Icon:** `derndee-icon.svg` was not supplied, so the app icon is the pin lifted unchanged from the logo
- **Search engines** are told not to index the demo
- **Publishing:** `npm run deploy` builds, checks and pushes to the `gh-pages` branch. A plain push to `main` does not change the live site, because the GitHub login on this computer may not add automatic workflows
- **Security policy:** every page allows only its own scripts, plus the map host. GitHub Pages cannot send headers, so nothing stops another site framing the pages. Add that when there is a server
- **npm audit:** 9 findings on 31 Dec 2026 (2 high), all in Astro's build-time HTML and SVG parsers, which only read this project's own files. None reach visitors. The offered fix downgrades Astro by two major versions, so it was not applied. Check again when Astro updates
- **Payout file:** carries the last 4 PromptPay digits only, to match against the team's own list
- **Bonus after payday:** gets its own payout line
