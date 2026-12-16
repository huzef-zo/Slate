# Slate — video-locked wallet + expense tracker

A production-ready Next.js app that recreates the DailyFlutterUI wallet video language:
ink-black header block with rounded bottom corners over a warm paper-white body, white
card surfaces (radius 22), 56px white circle icon tiles that fill solid ink when selected,
a floating black pill bottom nav, and solid black pill CTAs — wired to a complete expense
tracker feature set (32 expense + 7 income categories, ETB default currency, cards engine,
accounts, budgets, scheduled transfers, analytics).

## Run

```bash
npm install
npm run dev
# open http://localhost:3000
```

## Deploy (Vercel — zero configuration)

Push this folder to a Git repo and import it at vercel.com (or run `npx vercel`).
No environment variables or config needed.

## Stack

- Next.js 15 (App Router) · React 19 · TypeScript strict
- Tailwind CSS (design tokens in `tailwind.config.ts`)
- Framer Motion (sheets, card stack, 3D flip, segmented pill, toasts)
- Zustand v5 + persist (`localStorage` key `slate-v2`, versioned migration)
- lucide-react icons · recharts analytics
- PWA: `public/manifest.json` + cache-first shell service worker + install prompt in Profile

## Notes

- Balances are derived from opening balances + the transaction log (single source of truth).
- Reset to seed (Profile → Reset) restores the exact video look, ETB default and seed records.
