import { useCallback, useEffect, useRef, useState, type DependencyList } from "react";

/** Loads data for a screen and keeps loading, error and retry state in one place. */
export function useLoad<T>(load: () => Promise<T>, deps: DependencyList) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<unknown>(null);
  const [loading, setLoading] = useState(true);
  const latest = useRef(0);

  const reload = useCallback(async () => {
    const request = ++latest.current;
    setLoading(true);
    try {
      const value = await load();
      if (request === latest.current) {
        setData(value);
        setError(null);
      }
    } catch (caught) {
      if (request === latest.current) setError(caught);
    } finally {
      if (request === latest.current) setLoading(false);
    }
  }, deps);

  useEffect(() => void reload(), [reload]);
  return { data, error, loading, reload, setData };
}
