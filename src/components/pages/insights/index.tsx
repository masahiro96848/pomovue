import { useGetInsights } from "./components/summary/hooks/useGetInsights";
import { InsightsTemplate } from "./template";

export const InsightsPage = () => {
  const { data, isPending, isError } = useGetInsights();

  return <InsightsTemplate data={data} isPending={isPending} isError={isError} />;
};
