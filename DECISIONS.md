# Decisions

## Made by the owner
- 31 Dec 2026: run on GitHub, no Rails, no Render. Finish without stopping for approval. Use the supplied logo

## Money, privacy and legal: please confirm
The brief says to ask about these. The owner asked not to be prompted, so each uses the cautious option and is easy to change.

| Topic | What I did |
|---|---|
| Prices | Only the coupon card's 1.50 / 0.75 / 200 comes from the brief. **Every other price, print cost and minimum order is a placeholder** (`src/data/products.ts`) |
| Printing | Charged at cost, so margin comes only from handing out |
| Survey pay | The walker is paid the full base for the planned number of responses, even if fewer come in |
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
- **Type:** Mitr for headings to match the logo. IBM Plex Sans Thai Looped for text, because looped letters are easier for older readers
- **Icon:** `derndee-icon.svg` was not supplied, so the app icon is the pin lifted unchanged from the logo
- **Search engines** are told not to index the demo
