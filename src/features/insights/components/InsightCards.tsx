import { cn } from "@lib/utils";

import type { InsightCard } from "../types";

type InsightCardsProps = {
  cards: InsightCard[];
};

const DEFAULT_STYLE = { bg: "bg-purple-50", border: "border-purple-200", icon: "🧠" };

const CARD_STYLES: Record<string, { bg: string; border: string; icon: string }> = {
  golden_time: { bg: "bg-amber-50", border: "border-amber-200", icon: "⚡" },
  growth: { bg: "bg-emerald-50", border: "border-emerald-200", icon: "📈" },
  goal_shift: { bg: "bg-blue-50", border: "border-blue-200", icon: "🎯" },
  focus_pattern: DEFAULT_STYLE,
  weak_day: { bg: "bg-slate-50", border: "border-slate-200", icon: "📅" },
};

export function InsightCards({ cards }: InsightCardsProps) {
  if (cards.length === 0) return null;

  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {cards.map((card, i) => {
        const style = CARD_STYLES[card.type] ?? DEFAULT_STYLE;
        return (
          <div key={i} className={cn("rounded-xl border px-4 py-3", style.bg, style.border)}>
            <div className="mb-1 flex items-center gap-2">
              <span className="text-base">{style.icon}</span>
              <span className="text-foreground text-sm font-semibold">{card.message}</span>
            </div>
            {card.detail && <p className="text-muted-foreground text-xs">{card.detail}</p>}
          </div>
        );
      })}
    </div>
  );
}
