# FaceForward — Analysis Server

A small Express service that turns a face photo into structured skin metrics
using **Claude Vision** (`claude-opus-4-8`). It's the "AI" behind FaceForward:
the app sends photos here, this server calls Anthropic and returns scores.

## Setup

```bash
cp .env.example .env     # add your ANTHROPIC_API_KEY
npm install
npm run dev              # http://localhost:8787  (tsx watch)
```

For production:

```bash
npm run build && npm start
```

## Endpoints

### `GET /health`
Returns `{ ok: true, model }`.

### `POST /analyze`
Request body:

```jsonc
{
  "image": "<base64 JPEG, no data: prefix>",   // required
  "previousImage": "<base64 JPEG>",            // optional — enables comparison notes
  "previousMetrics": {                          // optional — grounds the comparison
    "acne": 52, "redness": 40, "darkSpots": 33, "oiliness": 58, "texture": 44
  },
  "isBaseline": false
}
```

Response:

```jsonc
{
  "metrics": { "acne": 41, "redness": 35, "darkSpots": 31, "oiliness": 50, "texture": 39 },
  "overallScore": 62,
  "summary": "Overall skin health is improving; acne on the chin is calming down.",
  "observations": ["Active concern: acne.", "Clearest area: texture."],
  "regions": [
    { "region": "chin", "note": "A few inflamed spots clearing.", "concern": "moderate" }
  ],
  "comparisonNotes": ["Acne on the chin is clearing", "Left cheek redness calming down"]
}
```

Every value in `metrics` is a 0–100 **severity** (higher = worse).
`overallScore` is 0–100 **skin health** (higher = better).

## How it calls Claude

See `src/analyze.ts`. Key points (per the Anthropic API):

- Model **`claude-opus-4-8`** with **adaptive thinking** (`thinking: {type: "adaptive"}`)
  — skin scoring is a judgment task.
- Vision input as **base64 image blocks**; the previous photo is sent alongside
  the current one so comparison notes are grounded in both images.
- The system prompt (`src/prompt.ts`) defines a strict JSON contract and the
  server parses it robustly (tolerating code fences / stray prose). This keeps
  the integration working across SDK and API versions without depending on the
  newest structured-output surface.
- `stop_reason === "refusal"` is handled (the app falls back to its mock).

## Security

This server holds your Anthropic API key — keep it server-side, never ship it in
the app. CORS is open for local development; lock it down before deploying.
