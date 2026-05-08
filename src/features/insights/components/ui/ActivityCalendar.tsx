"use client";

import { useEffect, useMemo, useRef, useState } from "react";

import { getMonthLabel } from "@shared/lib/date";
import { cn } from "@shared/lib/utils";

import type { CalendarDay } from "../../types/insights";

type ActivityCalendarProps = {
  data: CalendarDay[];
};

const CELL_SIZE = 18;
const GAP = 3;

const DAY_LABELS = ["", "月", "", "水", "", "金", ""];

const getIntensity = (count: number, max: number): string => {
  if (count === 0) return "bg-muted/40";
  const ratio = count / max;
  if (ratio > 0.75) return "bg-primary shadow-[0_0_6px_var(--color-primary)]";
  if (ratio > 0.5) return "bg-primary/75";
  if (ratio > 0.25) return "bg-primary/45";
  return "bg-primary/20";
};

const getYear = (dateStr: string): string => {
  return `${new Date(dateStr).getFullYear()}`;
};

const buildWeeks = (data: CalendarDay[]): (CalendarDay | null)[][] => {
  if (data.length === 0) return [];

  const weeks: (CalendarDay | null)[][] = [];
  let currentWeek: (CalendarDay | null)[] = [];

  const firstDay = new Date(data[0]!.date).getDay();
  const mondayOffset = firstDay === 0 ? 6 : firstDay - 1;
  for (let i = 0; i < mondayOffset; i++) {
    currentWeek.push(null);
  }

  for (const day of data) {
    currentWeek.push(day);
    if (currentWeek.length === 7) {
      weeks.push(currentWeek);
      currentWeek = [];
    }
  }
  if (currentWeek.length > 0) {
    weeks.push(currentWeek);
  }

  return weeks;
};

const CalendarGrid = ({ weeks, max }: { weeks: (CalendarDay | null)[][]; max: number }) => {
  const scrollRef = useRef<HTMLDivElement>(null);

  // 最新を左にするため逆順
  const reversedWeeks = useMemo(() => [...weeks].reverse(), [weeks]);

  // 初期表示で最新（左端）が見えるようスクロール位置をリセット
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollLeft = 0;
    }
  }, [weeks]);

  const monthLabels: { weekIndex: number; label: string }[] = [];
  let lastMonth = "";
  for (let wi = 0; wi < reversedWeeks.length; wi++) {
    const firstNonNull = reversedWeeks[wi]!.find((d) => d !== null);
    if (firstNonNull) {
      const ml = getMonthLabel(firstNonNull.date);
      if (ml !== lastMonth) {
        monthLabels.push({ weekIndex: wi, label: ml });
        lastMonth = ml;
      }
    }
  }

  return (
    <div ref={scrollRef} className="overflow-x-auto">
      <div style={{ minWidth: reversedWeeks.length * (CELL_SIZE + GAP) + 36 }}>
        {/* 月ラベル */}
        <div className="mb-1.5 flex" style={{ paddingLeft: 36 }}>
          {reversedWeeks.map((_, wi) => {
            const ml = monthLabels.find((m) => m.weekIndex === wi);
            return (
              <div
                key={wi}
                className="text-muted-foreground text-xs font-medium"
                style={{ width: CELL_SIZE + GAP, flexShrink: 0 }}
              >
                {ml ? ml.label : ""}
              </div>
            );
          })}
        </div>

        {/* グリッド */}
        <div className="flex">
          {/* 曜日ラベル */}
          <div className="mr-1.5 flex shrink-0 flex-col" style={{ width: 28, gap: GAP }}>
            {DAY_LABELS.map((label, i) => (
              <div
                key={i}
                className="text-muted-foreground flex items-center justify-end text-xs font-medium"
                style={{ height: CELL_SIZE }}
              >
                {label}
              </div>
            ))}
          </div>

          {/* カレンダー本体 */}
          <div className="flex" style={{ gap: GAP }}>
            {reversedWeeks.map((week, wi) => (
              <div key={wi} className="flex flex-col" style={{ gap: GAP }}>
                {week.map((day, di) => (
                  <div
                    key={di}
                    className={cn(
                      "rounded-sm transition-all",
                      day ? getIntensity(day.count, max) : "bg-transparent",
                    )}
                    style={{ width: CELL_SIZE, height: CELL_SIZE }}
                    title={day ? `${day.date}: ${day.count} 回` : ""}
                  />
                ))}
                {week.length < 7 &&
                  Array.from({ length: 7 - week.length }).map((_, i) => (
                    <div key={`pad-${i}`} style={{ width: CELL_SIZE, height: CELL_SIZE }} />
                  ))}
              </div>
            ))}
          </div>
        </div>

        {/* 凡例 */}
        <div className="mt-4 flex items-center justify-end gap-1.5">
          <span className="text-muted-foreground text-xs">少</span>
          <div className="bg-muted/40 rounded-sm" style={{ width: 14, height: 14 }} />
          <div className="bg-primary/20 rounded-sm" style={{ width: 14, height: 14 }} />
          <div className="bg-primary/45 rounded-sm" style={{ width: 14, height: 14 }} />
          <div className="bg-primary/75 rounded-sm" style={{ width: 14, height: 14 }} />
          <div className="bg-primary rounded-sm" style={{ width: 14, height: 14 }} />
          <span className="text-muted-foreground text-xs">多</span>
        </div>
      </div>
    </div>
  );
};

export const ActivityCalendar = ({ data }: ActivityCalendarProps) => {
  const yearOptions = useMemo(() => {
    const years = new Set<string>();
    for (const d of data) {
      years.add(getYear(d.date));
    }
    return Array.from(years).sort((a, b) => Number(b) - Number(a));
  }, [data]);

  const [selectedYear, setSelectedYear] = useState<string>(
    () => yearOptions[0] ?? `${new Date().getFullYear()}`,
  );

  const filteredData = useMemo(
    () => data.filter((d) => getYear(d.date) === selectedYear),
    [data, selectedYear],
  );

  if (data.length === 0) {
    return <p className="text-muted-foreground py-8 text-center text-sm">データがありません</p>;
  }

  const max = Math.max(...filteredData.map((d) => d.count), 1);
  const weeks = buildWeeks(filteredData);

  return (
    <div className="flex flex-col gap-4">
      {/* 年セレクター */}
      <div className="flex items-center gap-2">
        {yearOptions.map((year) => (
          <button
            key={year}
            onClick={() => setSelectedYear(year)}
            className={cn(
              "rounded-full px-3.5 py-1.5 text-sm font-medium transition-colors",
              selectedYear === year
                ? "bg-primary text-white"
                : "bg-muted text-muted-foreground hover:bg-muted/80",
            )}
          >
            {year}年
          </button>
        ))}
      </div>

      <CalendarGrid weeks={weeks} max={max} />
    </div>
  );
};
