# Ghostline

Turns a raw thought into three LinkedIn posts in your voice. Free tier: 3/month
per browser. Paid tier: unlimited, via Stripe.

## What you need before deploying

1. An Anthropic API key with credit loaded — https://console.anthropic.com
2. A Stripe account with a recurring **Price** created (e.g. $29/mo) —
   https://dashboard.stripe.com/products
3. A GitHub account (free) and a Vercel account (free) — you can sign into
   Vercel directly with GitHub, no separate signup needed.

## Deploy (no local setup required)

1. Create a new GitHub repo and upload every file in this folder except
   `node_modules` (there isn't one yet — you haven't run install locally,
   and you don't need to).
2. Go to vercel.com → **Add New Project** → import that repo.
3. Before the first deploy, or right after in Project Settings →
   Environment Variables, add:
   - `ANTHROPIC_API_KEY`
   - `STRIPE_SECRET_KEY`
   - `STRIPE_PRICE_ID`
4. Deploy. Copy the `.vercel.app` URL Vercel gives you.
5. Add one more env var — `NEXT_PUBLIC_APP_URL` set to that URL — then
   redeploy (Vercel → Deployments → ⋯ → Redeploy). This makes Stripe's
   checkout redirect come back to the right place.

That's it — the app is live and can take real payments.

## How the free/paid gate works (and its honest limitation)

There's no database. Usage count and "pro" status live in the visitor's own
browser (localStorage), and a paid unlock is only granted after the server
verifies a real completed Stripe Checkout session — so someone can't just
type a URL param to get free access. What they *can* do is clear their
browser storage to reset their free count, or use a different browser.
That's a fine trade for a v1: it's honest, it's live, and it can take money
today. If this gets real traction, the natural next step is swapping
localStorage for actual accounts (e.g. a Postgres or Vercel KV database
keyed by email, checked server-side on every generate call) so the limit
can't be reset by clearing cookies.

## Local development (optional)

Only needed if you want to test changes before pushing. Requires Node.js
installed.

```
npm install
cp .env.example .env.local   # fill in your real keys
npm run dev
```

Open http://localhost:3000
