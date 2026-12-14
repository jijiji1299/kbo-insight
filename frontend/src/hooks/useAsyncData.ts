import { useEffect, useState } from "react";
import { ApiError } from "@/api/client";
import type { PlayerAmbiguousDetail } from "@/types/player";

interface AsyncState<T> {
  data: T | null;
  loading: boolean;
  error: string | null;
  ambiguous: PlayerAmbiguousDetail | null;
}

export function useAsyncData<T>(
  factory: () => Promise<T>,
  deps: unknown[],
): AsyncState<T> {
  const [state, setState] = useState<AsyncState<T>>({
    data: null,
    loading: true,
    error: null,
    ambiguous: null,
  });

  useEffect(() => {
    let cancelled = false;
    setState((s) => ({ ...s, loading: true, error: null, ambiguous: null }));
    factory()
      .then((data) => {
        if (!cancelled) setState({ data, loading: false, error: null, ambiguous: null });
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          if (err instanceof ApiError && err.ambiguous) {
            setState({ data: null, loading: false, error: null, ambiguous: err.ambiguous });
            return;
          }
          const message = err instanceof Error ? err.message : "오류 발생";
          setState({ data: null, loading: false, error: message, ambiguous: null });
        }
      });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);

  return state;
}