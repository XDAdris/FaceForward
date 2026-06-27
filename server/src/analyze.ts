import Anthropic from '@anthropic-ai/sdk';

import { SYSTEM_PROMPT } from './prompt.js';

const MODEL = process.env.FACEFORWARD_MODEL ?? 'claude-opus-4-8';

export interface AnalyzeRequest {
  image: string; // base64 JPEG, no data: prefix
  previousImage?: string;
  previousMetrics?: Record<string, number>;
  isBaseline: boolean;
}

export interface AnalyzeResult {
  metrics: {
    acne: number;
    redness: number;
    darkSpots: number;
    oiliness: number;
    texture: number;
  };
  overallScore: number;
  summary: string;
  observations: string[];
  regions: { region: string; note: string; concern: string }[];
  comparisonNotes: string[];
}

const client = new Anthropic(); // reads ANTHROPIC_API_KEY from the environment

function imageBlock(data: string): Anthropic.ImageBlockParam {
  return {
    type: 'image',
    source: { type: 'base64', media_type: 'image/jpeg', data },
  };
}

/**
 * Run one skin analysis through Claude Vision.
 *
 * Uses adaptive thinking (skin scoring is a judgment task) and asks for a
 * strict JSON object, which we parse robustly. Sends the previous photo
 * alongside the current one when available so day-over-day notes are grounded
 * in both images.
 */
export async function analyze(req: AnalyzeRequest): Promise<AnalyzeResult> {
  const content: Anthropic.ContentBlockParam[] = [];

  if (req.previousImage) {
    content.push({ type: 'text', text: 'PREVIOUS check-in photo (for comparison only):' });
    content.push(imageBlock(req.previousImage));
    if (req.previousMetrics) {
      content.push({
        type: 'text',
        text: `Previous severity scores (0–100, higher = worse): ${JSON.stringify(req.previousMetrics)}`,
      });
    }
  }

  content.push({
    type: 'text',
    text: req.isBaseline
      ? 'Analyze this BASELINE photo and set the reference scores:'
      : 'Analyze this CURRENT check-in photo:',
  });
  content.push(imageBlock(req.image));
  content.push({
    type: 'text',
    text: req.previousImage
      ? 'Score the CURRENT photo, then fill comparisonNotes with specific day-over-day changes versus the previous photo. Reply with the JSON object only.'
      : 'Score this photo. Return comparisonNotes as an empty array (no previous photo). Reply with the JSON object only.',
  });

  // `thinking: adaptive` is part of the Opus 4.x generation. It (and any other
  // newer field) is cast through `never` so this compiles across SDK minor
  // versions; the SDK forwards the body to the API as-is.
  const params = {
    model: MODEL,
    max_tokens: 4000,
    system: SYSTEM_PROMPT,
    thinking: { type: 'adaptive' },
    messages: [{ role: 'user', content }],
  };

  const response = await client.messages.create(params as never);

  if (response.stop_reason === 'refusal') {
    throw new Error('Model declined to analyze this image.');
  }

  const text = response.content
    .filter((b): b is Anthropic.TextBlock => b.type === 'text')
    .map((b) => b.text)
    .join('\n')
    .trim();

  if (!text) {
    throw new Error('No text content returned from model.');
  }

  return parseResult(text);
}

/** Extract and parse the JSON object from the model's reply, tolerating fences/prose. */
function parseResult(text: string): AnalyzeResult {
  const candidate = extractJsonObject(text);
  try {
    return JSON.parse(candidate) as AnalyzeResult;
  } catch {
    throw new Error('Model response was not valid JSON.');
  }
}

function extractJsonObject(text: string): string {
  // Strip ```json … ``` fences if present.
  const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const body = fenced ? fenced[1] : text;
  const start = body.indexOf('{');
  const end = body.lastIndexOf('}');
  if (start === -1 || end === -1 || end <= start) return body.trim();
  return body.slice(start, end + 1);
}
