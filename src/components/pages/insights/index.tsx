import { useMemo, useState } from "react";

import { useAuth } from "@shared/hooks/useAuth";

import { useGetInsights } from "./components/summary/hooks/useGetInsights";
import { useGetWeeklyReport } from "./components/summary/hooks/useGetWeeklyReport";
import { getPeriodRange } from "./shared/period";
import { InsightsTemplate } from "./template";

import type { ReportPeriod } from "./shared/period";

export const InsightsPage = () => {
  const [period, setPeriod] = useState<ReportPeriod>("4w");

  const { user } = useAuth();
  const range = useMemo(() => getPeriodRange(period, new Date()), [period]);
  const { data, isPending, isError } = useGetInsights();
  const reportQuery = useGetWeeklyReport(range);

  return (
    <InsightsTemplate
      data={data}
      report={reportQuery.data}
      weeklyPomodoroGoal={user?.weeklyPomodoroGoal ?? null}
      period={period}
      onChangePeriod={setPeriod}
      isPending={isPending}
      isError={isError}
    />
  );
};
