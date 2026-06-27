import { SkinMetrics } from '@/types';

/**
 * Request/response contract shared between the app and the analysis backend.
 * (The backend re-declares the response shape; this file is the app's view.)
 */

export interface AnalyzeRequest {
  /** base64-encoded JPEG of the current check-in photo (no data: prefix). */
  image: string;
  /** Optional base64 of the previous check-in, to enable comparative notes. */
  previousImage?: string;
  /** The previous check-in's metrics, for grounding the comparison. */
  previousMetrics?: SkinMetrics;
  /** True for the very first photo (no comparison expected). */
  isBaseline: boolean;
}

export interface AnalyzeResponse {
  metrics: SkinMetrics;
  overallScore: number;
  summary: string;
  observations: string[];
  regions: { region: string; note: string; concern: string }[];
  comparisonNotes: string[];
}
