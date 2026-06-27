import 'dotenv/config';
import express from 'express';
import cors from 'cors';

import { analyze, AnalyzeRequest } from './analyze.js';

const app = express();
// Selfies are base64 JPEGs; allow a generous body size (two photos per request).
app.use(express.json({ limit: '25mb' }));
app.use(cors());

const PORT = Number(process.env.PORT ?? 8787);

app.get('/health', (_req, res) => {
  res.json({ ok: true, model: process.env.FACEFORWARD_MODEL ?? 'claude-opus-4-8' });
});

app.post('/analyze', async (req, res) => {
  const body = req.body as Partial<AnalyzeRequest>;

  if (!body?.image || typeof body.image !== 'string') {
    return res.status(400).json({ error: 'Missing "image" (base64 JPEG).' });
  }

  if (!process.env.ANTHROPIC_API_KEY) {
    return res.status(500).json({ error: 'Server missing ANTHROPIC_API_KEY.' });
  }

  try {
    const result = await analyze({
      image: body.image,
      previousImage: typeof body.previousImage === 'string' ? body.previousImage : undefined,
      previousMetrics:
        body.previousMetrics && typeof body.previousMetrics === 'object'
          ? (body.previousMetrics as Record<string, number>)
          : undefined,
      isBaseline: Boolean(body.isBaseline),
    });
    return res.json(result);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Analysis failed.';
    console.error('[analyze] error:', message);
    return res.status(502).json({ error: message });
  }
});

app.listen(PORT, () => {
  const hasKey = Boolean(process.env.ANTHROPIC_API_KEY);
  console.log(`FaceForward analysis server listening on http://localhost:${PORT}`);
  console.log(`  model: ${process.env.FACEFORWARD_MODEL ?? 'claude-opus-4-8'}`);
  console.log(`  ANTHROPIC_API_KEY: ${hasKey ? 'set ✓' : 'MISSING ✗ (set it in server/.env)'}`);
});
