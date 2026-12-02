# Gift Detective

More than a gift. A little experience.

A React + TypeScript + Tailwind web app for a papercraft gifting brand: a shop of boxes (each holds a **main gift** plus **papercraft pieces** to assemble), a conversational **Gift Detective AI**, a free **Secret Message** revealed by QR code, a **Gift Calendar** with reminders, customer accounts, checkout and an admin dashboard.

It runs in two modes:

| | Demo mode (default) | Production mode |
|---|---|---|
| Data & auth | Browser storage, sample data | Supabase Auth + Postgres with row-level security |
| Gift assistant | Transparent rule-based matching, labelled "Demo matching" in the UI | Real AI model through a server-side Edge Function |
| Checkout | Labelled demo order, nothing charged | Order saved as "awaiting payment" until a payment provider is connected |
| Secret Message links | Open only in the browser that placed the order | Open anywhere, via an unguessable token |

A banner shows whenever any part of the app is in demo mode.

## Quick start

```bash
npm install
npm run dev          # http://localhost:5173 — demo mode, no setup needed
npm run build        # type-check + production build
```

Demo accounts (demo mode only):

- Customer: `ani@giftdetective.demo` / `giftdemo`
- Admin: `admin@giftdetective.demo` / `admindemo`

## Going to production

### 1. Supabase

```bash
supabase link --project-ref <your-ref>
supabase db push                      # runs supabase/migrations/0001_init.sql
psql "$DATABASE_URL" -f supabase/seed.sql   # sample catalogue (or paste into the SQL editor)
```

Then in `.env` (copy from `.env.example`):

```
VITE_SUPABASE_URL=https://<ref>.supabase.co
VITE_SUPABASE_ANON_KEY=<anon key>
```

Make yourself an admin after signing up:

```sql
update public.profiles set role = 'admin' where email = 'you@example.com';
```

### 2. Gift Detective AI

The API key lives only in Edge Function secrets — never in the frontend.

```bash
supabase secrets set AI_PROVIDER=anthropic ANTHROPIC_API_KEY=sk-...   # optional: AI_MODEL=...
supabase functions deploy gift-assistant
```

Set `VITE_AI_MODE=live` and rebuild. To use another provider, set `AI_PROVIDER=openai`, `OPENAI_API_KEY` and `AI_MODEL`, or add one in `supabase/functions/gift-assistant/providers/index.ts` (implement `AiProvider.complete`).

If the live assistant fails, the UI shows an error and keeps the user's message. It never silently falls back to demo answers.

### 3. Payments (not yet integrated)

`isPaymentConfigured` in `src/config/env.ts` is `false`, so checkout is clearly labelled and no payment is taken. To add Stripe: create a Checkout Session in an Edge Function after `place_order`, store its id in `orders.payment_reference`, and flip the order to `paid` from a webhook.

## Architecture

```
src/
  config/env.ts              public env flags (no secrets)
  data/products.ts           sample catalogue (also generates supabase/seed.sql)
  types/                     domain types mirroring the database
  services/
    backend.ts               Backend interface — the only data API components use
    demoBackend.ts           browser-storage implementation (demo)
    supabaseBackend.ts       Supabase implementation (production; supabase-js is lazy-loaded)
    ai/assistant.ts          picks live Edge Function or demo engine; labels the source
    ai/demoEngine.ts         rule-based brief extraction + product scoring (not AI)
  context/                   auth, cart, catalogue, toasts
  components/
    art/papercraft.tsx       illustration system: box, main gift, low-poly figure, fold sheet
    secret/                  QR card, message sheet
    ui/                      buttons, fields, modal, states
  pages/                     routes (lazy-loaded), admin under pages/admin
supabase/
  migrations/0001_init.sql   schema, RLS policies, SECURITY DEFINER functions
  seed.sql                   sample products
  functions/gift-assistant/  AI Edge Function + provider adapters
```

### Security notes

- **Row-level security on every table.** Customers see only their own people, dates, gifts, favourites and orders. Admin access is checked with `is_admin()`. Customers cannot change their own role.
- **Orders are priced server-side.** `place_order()` reads prices from `products`; client cart prices are ignored.
- **Secret Messages are unguessable and unlisted.** Tokens are 192 random bits generated in Postgres. Only a SHA-256 hash is stored. There is no select policy for customers or anonymous users: the only read path is `reveal_secret_message(token)`, which returns a single exact match and records the view. Reveal pages send `noindex`, and `/m/` is disallowed in `robots.txt`. Admins can withdraw a message; they cannot recover its link.
- **AI key stays server-side**, the catalogue is loaded in the function so the model can only recommend real products, inputs are length-limited, and there's a basic per-instance rate limit.

The SQL migration was verified against PostgreSQL 16 with a stubbed `auth` schema: server-side pricing, token generation, anonymous reveal, wrong-token rejection, blocked role escalation, and admin stats.

### Ready for later

- **Secret Message media:** `secret_messages.kind` accepts `audio | video | photo` and has `media_url`; the composer shows these as "Coming soon".
- **Google Calendar:** shown as "Coming soon". `important_dates.external_source/external_id` are reserved for sync. Users can already download an `.ics` file.
- **Email reminders:** reminders show in the Gift Calendar today. `reminder_log` is ready for a scheduled function that emails users when a date enters its reminder window.
- **Product photography:** `products.images` is ready; swap `ProductArt` for `<img>` when photos exist.

### SEO

Per-route titles, descriptions, Open Graph tags and Product JSON-LD are set by `useSeo`. `public/robots.txt` and `public/sitemap.xml` are included (replace the domain). Because this is a single-page app, pre-render the public routes for best crawler coverage, e.g. with `vite-plugin-ssr`/Vike or by migrating pages to a framework with SSR. Private pages (`/m/*`, `/account`, `/admin`, `/checkout`) are `noindex`.

### Static preview build

`npm run build:preview` builds with hash routing and relative paths so the app can be hosted from any static URL.
