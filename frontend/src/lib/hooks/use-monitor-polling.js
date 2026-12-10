import { useCallback, useEffect, useRef } from 'react';

const INTERVAL = 15_000;

// One request at a time; manual refresh obeys the same cooldown as polling.
export function useMonitorPolling(load) {
  const loadRef = useRef(load);
  loadRef.current = load;
  const pending = useRef(false);
  const nextAt = useRef(0);
  const delay = useRef(INTERVAL);
  const refresh = useCallback(async () => {
    if (document.hidden || pending.current || Date.now() < nextAt.current) return;
    pending.current = true;
    try {
      await loadRef.current();
      delay.current = INTERVAL;
    } catch (error) {
      const retryAfter = Number(error?.retryAfterSeconds) || Number(error?.response?.headers?.['retry-after']) || 0;
      delay.current = Math.max(Math.min(delay.current * 2, 300_000), retryAfter * 1000);
    } finally {
      nextAt.current = Date.now() + delay.current;
      pending.current = false;
    }
  }, []);
  useEffect(() => {
    refresh();
    const timer = setInterval(refresh, 1000);
    document.addEventListener('visibilitychange', refresh);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', refresh);
    };
  }, [refresh]);
  return refresh;
}
