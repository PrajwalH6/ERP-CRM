import { useCallback, useRef, useState } from 'react';
import type { ApiResponse } from '@/request/request';

export default function useOnFetch() {
  const [result, setResult] = useState<unknown>(null);
  const [isSuccess, setIsSuccess] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const revision = useRef(0);

  const onFetch = useCallback(async (fetcher: () => Promise<ApiResponse>) => {
    const current = ++revision.current;
    setIsLoading(true);
    setIsSuccess(false);
    try {
      const response = await fetcher();
      if (current !== revision.current) return;
      setResult(response.result ?? null);
      setIsSuccess(response.success === true);
    } catch {
      if (current === revision.current) setResult(null);
    } finally {
      if (current === revision.current) setIsLoading(false);
    }
  }, []);

  return { result, isSuccess, isLoading, onFetch };
}
