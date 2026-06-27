import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';

import { analyzeSkin } from '@/ai/analyzer';
import { chronological } from '@/analysis/trends';
import { clearCheckIns, loadCheckIns, saveCheckIns } from '@/storage/checkins';
import { deletePhoto, persistPhoto } from '@/storage/photos';
import { CheckIn } from '@/types';
import { createId } from '@/utils/id';

interface CheckInContextValue {
  /** Check-ins sorted newest → oldest. */
  checkIns: CheckIn[];
  /** Check-ins sorted oldest → newest (for charts). */
  ordered: CheckIn[];
  baseline: CheckIn | null;
  latest: CheckIn | null;
  loading: boolean;
  hasCheckedInToday: boolean;
  /** Capture flow: persist photo, run analysis, store the check-in. */
  addCheckIn: (tempPhotoUri: string) => Promise<CheckIn>;
  removeCheckIn: (id: string) => Promise<void>;
  reset: () => Promise<void>;
}

const CheckInContext = createContext<CheckInContextValue | null>(null);

function isSameDay(a: number, b: number): boolean {
  const da = new Date(a);
  const db = new Date(b);
  return (
    da.getFullYear() === db.getFullYear() &&
    da.getMonth() === db.getMonth() &&
    da.getDate() === db.getDate()
  );
}

export function CheckInProvider({ children }: { children: React.ReactNode }) {
  const [checkIns, setCheckIns] = useState<CheckIn[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      const loaded = await loadCheckIns();
      loaded.sort((a, b) => b.timestamp - a.timestamp);
      setCheckIns(loaded);
      setLoading(false);
    })();
  }, []);

  const persist = useCallback(async (next: CheckIn[]) => {
    const sorted = [...next].sort((a, b) => b.timestamp - a.timestamp);
    setCheckIns(sorted);
    await saveCheckIns(sorted);
  }, []);

  const addCheckIn = useCallback(
    async (tempPhotoUri: string): Promise<CheckIn> => {
      // Newest first, so [0] is the most recent prior check-in.
      const previous = checkIns[0] ?? null;
      const isBaseline = checkIns.length === 0;

      const photoUri = await persistPhoto(tempPhotoUri);

      const analysis = await analyzeSkin({
        photoUri,
        previousPhotoUri: previous?.photoUri,
        previousMetrics: previous?.metrics,
        isBaseline,
      });

      const checkIn: CheckIn = {
        id: createId(),
        timestamp: Date.now(),
        photoUri,
        metrics: analysis.metrics,
        overallScore: analysis.overallScore,
        summary: analysis.summary,
        observations: analysis.observations,
        regions: analysis.regions,
        comparisonNotes: analysis.comparisonNotes,
        source: analysis.source,
        isBaseline,
      };

      await persist([checkIn, ...checkIns]);
      return checkIn;
    },
    [checkIns, persist],
  );

  const removeCheckIn = useCallback(
    async (id: string) => {
      const target = checkIns.find((c) => c.id === id);
      if (target) await deletePhoto(target.photoUri);
      await persist(checkIns.filter((c) => c.id !== id));
    },
    [checkIns, persist],
  );

  const reset = useCallback(async () => {
    await Promise.all(checkIns.map((c) => deletePhoto(c.photoUri)));
    await clearCheckIns();
    setCheckIns([]);
  }, [checkIns]);

  const value = useMemo<CheckInContextValue>(() => {
    const ordered = chronological(checkIns);
    const latest = checkIns[0] ?? null;
    const baseline = ordered[0] ?? null;
    const hasCheckedInToday = latest ? isSameDay(latest.timestamp, Date.now()) : false;
    return {
      checkIns,
      ordered,
      baseline,
      latest,
      loading,
      hasCheckedInToday,
      addCheckIn,
      removeCheckIn,
      reset,
    };
  }, [checkIns, loading, addCheckIn, removeCheckIn, reset]);

  return <CheckInContext.Provider value={value}>{children}</CheckInContext.Provider>;
}

export function useCheckIns(): CheckInContextValue {
  const ctx = useContext(CheckInContext);
  if (!ctx) throw new Error('useCheckIns must be used within a CheckInProvider');
  return ctx;
}
