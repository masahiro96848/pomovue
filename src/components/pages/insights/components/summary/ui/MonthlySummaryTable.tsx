import { formatMinutes } from "@shared/lib/date";

import type { components } from "@external/api-client/generated/types";

type InsightsMonthlySummary = components["schemas"]["InsightsMonthlySummary"];

const formatMonth = (month: string): string => {
  const [year, m] = month.split("-");
  return `${year}年${Number(m)}月`;
};

type Props = {
  data: InsightsMonthlySummary[];
};

export const MonthlySummaryTable = ({ data }: Props) => {
  if (data.length === 0) {
    return <p className="text-muted-foreground py-4 text-center text-sm">データがありません。</p>;
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-border border-b">
            <th className="text-muted-foreground px-3 py-2.5 text-left text-xs font-semibold">
              月
            </th>
            <th className="text-muted-foreground px-3 py-2.5 text-right text-xs font-semibold">
              ポモドーロ
            </th>
            <th className="text-muted-foreground px-3 py-2.5 text-right text-xs font-semibold">
              作業時間
            </th>
            <th className="text-muted-foreground px-3 py-2.5 text-right text-xs font-semibold">
              稼働日数
            </th>
            <th className="text-muted-foreground px-3 py-2.5 text-right text-xs font-semibold">
              日平均
            </th>
          </tr>
        </thead>
        <tbody>
          {data.map((row) => (
            <tr key={row.month} className="border-border border-b last:border-0">
              <td className="text-foreground px-3 py-2.5 font-medium">{formatMonth(row.month)}</td>
              <td className="text-foreground px-3 py-2.5 text-right tabular-nums">
                {row.pomodoroCount}
                <span className="text-muted-foreground ml-0.5 text-xs">回</span>
              </td>
              <td className="text-foreground px-3 py-2.5 text-right tabular-nums">
                {formatMinutes(row.totalMinutes)}
              </td>
              <td className="text-foreground px-3 py-2.5 text-right tabular-nums">
                {row.activeDays}
                <span className="text-muted-foreground ml-0.5 text-xs">日</span>
              </td>
              <td className="text-foreground px-3 py-2.5 text-right tabular-nums">
                {row.avgPerDay}
                <span className="text-muted-foreground ml-0.5 text-xs">回</span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};
