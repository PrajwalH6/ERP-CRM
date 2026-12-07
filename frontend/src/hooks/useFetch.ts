import { useEffect, useRef } from 'react';
import type { ApiResponse } from '@/request/request';
import useOnFetch from './useOnFetch';

export default function useFetch(fetcher: () => Promise<ApiResponse>) {
  const initialFetch = useRef(fetcher);
  const { result, isLoading, isSuccess, onFetch } = useOnFetch();
  useEffect(() => {
    void onFetch(initialFetch.current);
  }, [onFetch]);
  return { result, isLoading, isSuccess };
}
