# LEND
Peer-to-peer rental marketplace for Azerbaijan

## Run locally

```bash
npm install
npm run dev      # dev server at http://localhost:5173
npm run build    # single self-contained file at dist/index.html
```

The whole app lives in `src/App.tsx` and runs on sample data (no backend yet).

Builds: `npm run build` makes the website (`dist/`, used by Vercel). `npm run build:single`
makes one self-contained HTML file (`dist-single/index.html`) for sharing a preview.

## Features

- Azerbaijani, Russian and English (`src/i18n/`), light and dark mode
- Listings with real photos, date calendar, rent-vs-buy, delivery option
- Ready kits for occasions (incl. seasonal: New Year, Baku F1, Iftar)
- Baku Metro map and metro filter, "Ask Baku" request board
- Chat with owners (demo auto-replies), owner profiles, saved items
- QR code handover at pickup and return, rental timeline, points and levels
- Split the cost with friends, pickup photo/video check
- Discover: full-screen swipe feed
- Installable on phones (web app manifest + service worker in `public/`)
- Help center (FAQ) and support chat with the LEND team; admin page for support and reports
- Forgot password, edit listings, block unavailable days, report listings
- Notification bell, shareable item links (`#item-<id>`), recently viewed
- Privacy Policy and Terms of Use (`#privacy`, `#terms`)
- Delete my account (Settings), 18+ confirmation at sign-up
- Admin "Stats & launch" tab: cookie-free visit counts and a switch to hide the example items
- Link previews for WhatsApp/Telegram/Instagram (`public/og.jpg`, Open Graph tags in `index.html`)
- Phone notifications (Web Push) for new bookings, messages and support replies: `supabase/functions/push/`
  (Edge Function, own Web Push code with Web Crypto) and `supabase/migrations/009_push_notifications.sql`
- Real ratings on items and owners, photo shrinking before upload, spam limits, admin "Block user"
- `.github/workflows/keep-database-awake.yml` keeps the free Supabase project from pausing
- Security rules for the browser (Content Security Policy in the built page, headers in `vercel.json`), crash screen, offline notice
- "Notify me when it's listed": saved search alerts that push to your phone when a matching item is listed
- Ask Baku: helpers offer one of their own listings; the asker sees who and which item, and gets a push
- Rental reminders at 09:00 Baku time (pickup day, day before return) via `pg_cron`: `supabase/migrations/011_alerts_offers_reminders.sql`
- Pickup condition photos are saved on the booking and shown to the owner (`010_pickup_photos.sql`)
- Fonts are served from the site itself (`public/fonts/`, made by `python3 scripts/build-fonts.py`)

## Backend (Supabase)

On the website (`*.vercel.app`, `localhost`) LEND uses a real Supabase backend:
accounts (email + password), listings with photo/video upload, bookings with
server-side prices and no double booking, pickup/return codes the owner enters,
live chat, Ask Baku requests and points. The database schema and security rules
are in `supabase/migrations/`; connection details in `src/supabase-config.ts`
(the publishable key is public by design). Inside Claude's preview the app runs
in demo mode with the example items.

Fees: while renters pay owners in cash, LEND charges no service or protection fee.
To start charging later, set `SERVICE_FEE_RATE` and `PROTECTION_FEE` in `src/App.tsx`
and change `before_booking()` (see the comment in `supabase/migrations/004_no_fees_while_testing.sql`),
and update the Terms first.

Own domain: set the `SITE_URL` environment variable in Vercel (for example `https://lend.az`)
so link previews use it; otherwise the Vercel production address is used.

Not built yet: card payments and deposits, real ID verification, SMS.

## Photos

Product photos in `src/photos/` come from [Unsplash](https://unsplash.com) and are used under the
[Unsplash License](https://unsplash.com/license) (free for commercial use, no attribution required).
