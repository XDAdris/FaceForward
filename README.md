# FaceForward 🪞

An iOS app that tracks how your skin changes over time using AI.

Take one face photo a day. FaceForward's AI reads your skin — **acne, redness,
dark spots, oiliness, and texture** — sets a baseline, and then on every
following day tells you exactly what changed:

> _Acne down 19% · Redness improving · New breakout on the chin · Left cheek healing faster_

Weekly it rolls those daily reads into simple trend lines and side-by-side
photo comparisons (Week 1 vs Week 4, Month 1 vs Month 3) so progress is
obvious at a glance.

---

## What's in the box

```
FaceForward/
├── App.tsx, index.ts        Expo entry
├── src/                     The iOS app (Expo / React Native + TypeScript)
│   ├── ai/                  Analyzer client + deterministic mock fallback
│   ├── analysis/            Metric metadata, delta engine, trends, comparisons
│   ├── components/          ScoreRing, MetricBar, TrendChart, ComparisonView…
│   ├── context/             CheckIn state (capture → analyze → store)
│   ├── screens/             Today, Capture, Result, History, Trends, Compare
│   ├── storage/             Photo files + check-in persistence
│   └── navigation/          Tabs + stack
└── server/                  AI backend — proxies photos to Claude Vision
```

The app talks to a small backend (`server/`) that holds your Anthropic API key
and runs the actual vision analysis with **Claude Opus 4.8**. If no backend is
configured, the app transparently falls back to a built-in **deterministic mock
analyzer**, so the entire experience — baseline, daily updates, weekly trends,
comparisons — works end-to-end with zero setup.

---

## How the AI works

1. You take a daily selfie in the app.
2. The photo (and yesterday's photo, when available) is sent to the backend.
3. The backend calls **Claude Vision** with a calibrated, dermatology-aware
   prompt and a strict JSON contract, returning:
   - 0–100 severity per condition (higher = worse),
   - a 0–100 overall skin-health score (higher = better),
   - region-level notes ("chin: moderate"),
   - and **specific day-over-day comparison notes** ("new breakout on the left
     cheek", "forehead texture smoother than last time").
4. The app stores the result and computes deterministic numeric deltas
   (`Acne down 19%`) on-device, combining them with the AI's qualitative notes.

> FaceForward is a **cosmetic tracking tool, not a medical device.** It does not
> diagnose conditions or give treatment advice.

---

## Running it

### 1. The app

```bash
npm install
npm run ios        # or: npx expo start  →  press i / scan QR in Expo Go
```

This runs with the **mock analyzer** out of the box (look for the "DEMO AI"
badge on the Today screen). To make the numbers feel realistic, take several
check-ins — the mock gently trends your skin toward improvement so the trends
and comparisons populate.

### 2. The AI backend (optional, for real analysis)

```bash
cd server
cp .env.example .env        # then put your ANTHROPIC_API_KEY in .env
npm install
npm run dev                 # http://localhost:8787
```

Point the app at it by setting `EXPO_PUBLIC_ANALYZE_URL` before starting Expo —
use your machine's LAN IP so a physical phone can reach it:

```bash
EXPO_PUBLIC_ANALYZE_URL=http://192.168.1.50:8787 npx expo start
```

(or copy the repo root `.env.example` to `.env` and set it there.)

Now check-ins are analyzed by Claude Vision. If the backend is unreachable for
any request, the app silently falls back to the mock so it never dead-ends.

### Type-checking

```bash
npm run typecheck            # app
cd server && npm run typecheck
```

---

## Notes & decisions

- **Severity convention:** every metric is 0–100 where **higher = worse**;
  `overallScore` is the inverse (higher = better). Kept explicit throughout to
  avoid sign bugs (`src/types/index.ts`).
- **Numbers are deterministic, words come from AI.** Percentage deltas are
  computed on-device from stored scores; the qualitative "what changed" notes
  come from the vision model. This keeps the headline stats stable and
  reproducible.
- **Privacy:** photos are stored only in the app's local document directory and
  sent to the backend solely for analysis. Nothing is uploaded anywhere else.
- **Consistency matters:** same spot, same light each day yields the most
  meaningful trends — the capture screen reminds you.
