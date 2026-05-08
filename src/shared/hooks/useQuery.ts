"use client";

import { useCallback, useEffect, useState } from "react";

import type { Dispatch, SetStateAction } from "react";

type UseQueryOptions<T> = {
  fetcher: () => Promise<T>;
  initialData: T;
  deps?: unknown[];
};

type UseQueryReturn<T> = {
  data: T;
  setData: Dispatch<SetStateAction<T>>;
  isLoading: boolean;
  refetch: () => void;
  silentRefetch: () => void;
};

export const useQuery = <T>({
  fetcher,
  initialData,
  deps = [],
}: UseQueryOptions<T>): UseQueryReturn<T> => {
  const [data, setData] = useState<T>(initialData);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [version, setVersion] = useState<number>(0);

  const refetch = useCallback((): void => {
    setIsLoading(true);
    setVersion((v) => v + 1);
  }, []);

  const silentRefetch = useCallback((): void => {
    setVersion((v) => v + 1);
  }, []);

  useEffect(() => {
    let cancelled = false;

    const load = async (): Promise<void> => {
      try {
        const result = await fetcher();
        if (!cancelled) setData(result);
      } catch {
        if (!cancelled) setData(initialData);
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    };

    void load();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [version, ...deps]);

  return { data, setData, isLoading, refetch, silentRefetch };
};
