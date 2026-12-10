import { useCallback, useEffect, useRef, useState } from 'react';
import { loadStartupData, subscribeToStartupData } from '@/lib/utils/startup-cache';

export function useStartupData(name, fetchData, initialData) {
  const [data, setData] = useState(initialData);
  const [isLoading, setIsLoading] = useState(true);
  const revision = useRef(0);

  const refresh = useCallback(async (useCache = false) => {
    const current = ++revision.current;
    setIsLoading(true);
    try {
      const next = await loadStartupData(name, fetchData, { refresh: !useCache });
      if (current === revision.current && next != null) setData(next);
      return true;
    } catch (error) {
      if (error.name !== 'AbortError') console.error(`加载启动数据失败 (${name}):`, error);
      return false;
    } finally {
      if (current === revision.current) setIsLoading(false);
    }
  }, [name, fetchData]);

  useEffect(() => {
    refresh(true);
    const unsubscribe = subscribeToStartupData(name, () => refresh());
    return () => {
      revision.current++;
      unsubscribe();
    };
  }, [name, refresh]);

  return { data, isLoading, refresh };
}
