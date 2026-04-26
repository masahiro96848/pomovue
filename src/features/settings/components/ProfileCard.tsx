"use client";

import { PiCalendarDotsDuotone, PiEnvelopeDuotone } from "react-icons/pi";

import { useAuth } from "@shared/hooks/useAuth";

import { getUserDisplayName, getUserInitial } from "@lib/auth";

function formatJoinedDate(iso: string | null | undefined): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return new Intl.DateTimeFormat("ja-JP", {
    year: "numeric",
    month: "long",
    day: "numeric",
    timeZone: "Asia/Tokyo",
  }).format(d);
}

export function ProfileCard() {
  const { user } = useAuth();

  const displayName = getUserDisplayName(user);
  const initial = getUserInitial(user);
  const joinedAt = formatJoinedDate(user?.created_at);

  return (
    <section className="border-border bg-card rounded-xl border">
      <div className="flex items-center gap-4 p-5 sm:gap-5 sm:p-6">
        <div
          className="bg-secondary text-foreground flex size-16 shrink-0 items-center justify-center rounded-full text-xl font-bold sm:size-[72px] sm:text-2xl"
          aria-hidden
        >
          {initial}
        </div>

        <div className="flex min-w-0 flex-1 flex-col gap-1.5">
          <p className="text-muted-foreground text-[11px] font-semibold tracking-[0.14em] uppercase">
            Profile
          </p>
          <h2 className="text-foreground truncate text-lg font-bold sm:text-xl">
            {displayName || "—"}
          </h2>
          <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1">
            <div className="text-muted-foreground flex min-w-0 items-center gap-1.5 text-xs">
              <PiEnvelopeDuotone className="size-3.5 shrink-0" />
              <span className="truncate">{user?.email ?? "—"}</span>
            </div>
            <div className="text-muted-foreground flex items-center gap-1.5 text-xs">
              <PiCalendarDotsDuotone className="size-3.5 shrink-0" />
              <span>登録日: {joinedAt}</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
