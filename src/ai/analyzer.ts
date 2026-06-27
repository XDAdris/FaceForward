import * as FileSystem from 'expo-file-system';

import { config } from '@/config';
import { AnalysisResult, ConcernLevel, METRIC_KEYS, SkinMetrics } from '@/types';
import { clamp, deriveOverallScore } from '@/analysis/metrics';
import { AnalyzeRequest, AnalyzeResponse } from './contract';
import { mockAnalyze } from './mock';

export interface AnalyzeParams {
  photoUri: string;
  previousPhotoUri?: string;
  previousMetrics?: SkinMetrics;
  isBaseline: boolean;
}

/**
 * Analyze a check-in photo. Calls the configured AI backend (Claude Vision)
 * when available; otherwise — or on any network/parse failure — falls back to
 * the deterministic mock so the app never dead-ends.
 */
export async function analyzeSkin(params: AnalyzeParams): Promise<AnalysisResult> {
  if (config.analyzeUrl) {
    try {
      return await analyzeWithBackend(config.analyzeUrl, params);
    } catch (err) {
      console.warn('[FaceForward] AI backend failed, using mock analyzer:', err);
    }
  }
  return mockAnalyze({
    imageKey: params.photoUri,
    previousMetrics: params.previousMetrics,
    isBaseline: params.isBaseline,
  });
}

async function analyzeWithBackend(
  url: string,
  params: AnalyzeParams,
): Promise<AnalysisResult> {
  const image = await readBase64(params.photoUri);
  const previousImage = params.previousPhotoUri
    ? await readBase64(params.previousPhotoUri)
    : undefined;

  const body: AnalyzeRequest = {
    image,
    previousImage,
    previousMetrics: params.previousMetrics,
    isBaseline: params.isBaseline,
  };

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), config.analyzeTimeoutMs);
  try {
    const res = await fetch(`${url.replace(/\/$/, '')}/analyze`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal: controller.signal,
    });
    if (!res.ok) {
      throw new Error(`Backend returned ${res.status}`);
    }
    const json = (await res.json()) as AnalyzeResponse;
    return normalize(json);
  } finally {
    clearTimeout(timeout);
  }
}

async function readBase64(uri: string): Promise<string> {
  return FileSystem.readAsStringAsync(uri, {
    encoding: FileSystem.EncodingType.Base64,
  });
}

const VALID_CONCERNS: ConcernLevel[] = ['clear', 'mild', 'moderate', 'significant'];

/** Defensively coerce a backend response into a well-formed AnalysisResult. */
function normalize(raw: AnalyzeResponse): AnalysisResult {
  const metrics = {} as SkinMetrics;
  for (const key of METRIC_KEYS) {
    const v = Number(raw?.metrics?.[key]);
    metrics[key] = clamp(Number.isFinite(v) ? Math.round(v) : 0, 0, 100);
  }

  const overallRaw = Number(raw?.overallScore);
  const overallScore = Number.isFinite(overallRaw)
    ? clamp(Math.round(overallRaw), 0, 100)
    : deriveOverallScore(metrics);

  const regions = Array.isArray(raw?.regions)
    ? raw.regions.slice(0, 6).map((r) => ({
        region: String(r?.region ?? 'face'),
        note: String(r?.note ?? ''),
        concern: (VALID_CONCERNS.includes(r?.concern as ConcernLevel)
          ? r.concern
          : 'mild') as ConcernLevel,
      }))
    : [];

  return {
    metrics,
    overallScore,
    summary: String(raw?.summary ?? ''),
    observations: toStringArray(raw?.observations),
    regions,
    comparisonNotes: toStringArray(raw?.comparisonNotes),
    source: 'ai',
  };
}

function toStringArray(v: unknown): string[] {
  if (!Array.isArray(v)) return [];
  return v.map((x) => String(x)).filter((s) => s.trim().length > 0).slice(0, 8);
}
