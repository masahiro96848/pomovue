import * as React from "react";
import * as RechartsPrimitive from "recharts";

import { cn } from "@shared/lib/utils";

// shadcn/ui Charts 相当の薄いラッパー（Recharts 3 系）。
// config の color を CSS 変数 --color-{key} として注入し、全チャートでテーマ連動させる。

export type ChartConfig = {
  [key: string]: {
    label?: React.ReactNode;
    color?: string;
  };
};

type ChartContextProps = {
  config: ChartConfig;
};

const ChartContext = React.createContext<ChartContextProps | null>(null);

export const useChart = (): ChartContextProps => {
  const context = React.useContext(ChartContext);
  if (!context) throw new Error("useChart は <ChartContainer /> の内側で使用してください");
  return context;
};

type ChartContainerProps = React.ComponentProps<"div"> & {
  config: ChartConfig;
  children: React.ComponentProps<typeof RechartsPrimitive.ResponsiveContainer>["children"];
};

export const ChartContainer = ({ config, className, children, ...props }: ChartContainerProps) => {
  const colorVars = Object.fromEntries(
    Object.entries(config)
      .filter(([, item]) => item.color)
      .map(([key, item]) => [`--color-${key}`, item.color]),
  ) as React.CSSProperties;

  return (
    <ChartContext.Provider value={{ config }}>
      <div
        data-slot="chart"
        className={cn(
          "[&_.recharts-curve.recharts-tooltip-cursor]:stroke-border [&_.recharts-cartesian-axis-tick_text]:fill-muted-foreground [&_.recharts-cartesian-grid_line[stroke='#ccc']]:stroke-border/50 [&_.recharts-polar-angle-axis-tick_text]:fill-muted-foreground [&_.recharts-polar-grid_[stroke='#ccc']]:stroke-border [&_.recharts-radial-bar-background-sector]:fill-muted flex aspect-video justify-center text-xs [&_.recharts-sector[stroke='#fff']]:stroke-transparent [&_.recharts-surface]:outline-hidden",
          className,
        )}
        style={colorVars}
        {...props}
      >
        <RechartsPrimitive.ResponsiveContainer>{children}</RechartsPrimitive.ResponsiveContainer>
      </div>
    </ChartContext.Provider>
  );
};

export const ChartTooltip = RechartsPrimitive.Tooltip;

type TooltipPayloadItem = {
  name?: string | number;
  value?: number | string;
  dataKey?: string | number;
  color?: string;
  payload?: Record<string, unknown>;
};

type ChartTooltipContentProps = {
  active?: boolean;
  payload?: TooltipPayloadItem[];
  label?: React.ReactNode;
  className?: string;
  // 値の表示を差し替えたいとき（例: "8 / 100"）
  formatter?: (value: number | string, name: string) => React.ReactNode;
};

export const ChartTooltipContent = ({
  active,
  payload,
  label,
  className,
  formatter,
}: ChartTooltipContentProps) => {
  const { config } = useChart();

  if (!active || !payload || payload.length === 0) return null;

  return (
    <div
      className={cn(
        "border-border/50 bg-popover text-popover-foreground grid min-w-[8rem] gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs shadow-xl",
        className,
      )}
    >
      {label != null && <div className="font-semibold">{label}</div>}
      <div className="grid gap-1">
        {payload.map((item, index) => {
          const key = String(item.dataKey ?? item.name ?? index);
          const itemConfig = config[key];
          const indicatorColor = itemConfig?.color ?? item.color;
          const itemLabel = itemConfig?.label ?? item.name;
          return (
            <div key={key} className="flex items-center gap-1.5">
              <span
                className="size-2 shrink-0 rounded-[2px]"
                style={{ backgroundColor: indicatorColor }}
              />
              <span className="text-muted-foreground">{itemLabel}</span>
              <span className="text-foreground ml-auto font-mono font-medium tabular-nums">
                {formatter && item.value != null
                  ? formatter(item.value, String(itemLabel ?? key))
                  : item.value}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
};
