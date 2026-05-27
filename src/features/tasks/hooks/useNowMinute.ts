"use client";

import { useEffect, useState } from "react";

/** 現在時刻を分単位で更新する hook。NOW ラインの位置計算に使う */
export const useNowMinute = (): Date => {
  const [now, setNow] = useState<Date>(() => new Date());

  useEffect(() => {
    const computeDelayUntilNextMinute = (): number => {
      const date = new Date();
      return (60 - date.getSeconds()) * 1000 - date.getMilliseconds();
    };

    let intervalId: ReturnType<typeof setInterval> | null = null;

    const timeoutId = setTimeout(() => {
      setNow(new Date());
      intervalId = setInterval(() => setNow(new Date()), 60_000);
    }, computeDelayUntilNextMinute());

    return () => {
      clearTimeout(timeoutId);
      if (intervalId !== null) clearInterval(intervalId);
    };
  }, []);

  return now;
};
