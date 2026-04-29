"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useRef, useState, useSyncExternalStore } from "react";
import { PiSidebarSimpleDuotone, PiSignOutBold } from "react-icons/pi";

import { BrandIcon, BrandWordmark } from "@shared/components/shared/BrandLogo";
import { useAuth } from "@shared/hooks/useAuth";
import { useFeatureGate } from "@shared/hooks/useFeatureGate";
import { cn } from "@shared/lib/utils";

import { sidebarNavGroups } from "@constants/navigation";

import { getUserDisplayName, getUserInitial } from "@lib/auth";

import type { FeatureKey } from "@constants/feature-gate";
import type { NavItem } from "@constants/navigation";

// ツールチップの表示位置と対象メニューを管理する型
type TooltipState = {
  href: string;
  gatedBy: FeatureKey;
  top: number;
  left: number;
  position: "right" | "bottom";
} | null;

// 段階解放メニューのツールチップ本文（機能キーごと）
const GATED_BODY_MESSAGES: Record<FeatureKey, string> = {
  goals: "ポモドーロとタスク完了を重ねると、ゴールで作業を整理できるようになります",
  reviews: "ポモドーロを重ねると、1週間の歩みを振り返れるようになります",
  insights: "ポモドーロを重ねると、あなたの集中パターンが見えてきます",
};

const STORAGE_KEY = "sidebar-collapsed";

// localStorage の値を useSyncExternalStore で購読（Hydration セーフ）
const subscribeSidebarStorage = (callback: () => void): (() => void) => {
  const handleStorage = (e: StorageEvent): void => {
    if (e.key === STORAGE_KEY) callback();
  };
  window.addEventListener("storage", handleStorage);
  return () => window.removeEventListener("storage", handleStorage);
};
const getSidebarSnapshot = (): boolean => localStorage.getItem(STORAGE_KEY) === "true";
const getSidebarServerSnapshot = (): boolean => false;

type SidebarProps = {
  isMobileOpen: boolean;
  onMobileClose: () => void;
};

export const Sidebar = ({ isMobileOpen, onMobileClose }: SidebarProps) => {
  const { user, signOut } = useAuth();
  const { isUnlocked, remainingFor } = useFeatureGate();
  const pathname = usePathname();
  const storedCollapsed = useSyncExternalStore(
    subscribeSidebarStorage,
    getSidebarSnapshot,
    getSidebarServerSnapshot,
  );
  const [isCollapsed, setIsCollapsed] = useState<boolean>(storedCollapsed);
  const [tooltip, setTooltip] = useState<TooltipState>(null);
  // ツールチップを閉じる際の遅延タイマー（マウス移動中のちらつき防止）
  const hideTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // gatedBy が設定されたメニューかつ未解放なら非活性
  const isItemLocked = (item: NavItem): boolean =>
    item.gatedBy !== undefined && !isUnlocked(item.gatedBy);

  // ツールチップを表示する（デスクトップ: 右側、スマホ: 下側に配置）
  const showTooltip = useCallback((href: string, gatedBy: FeatureKey, el: HTMLElement): void => {
    if (hideTimerRef.current) clearTimeout(hideTimerRef.current);
    const rect = el.getBoundingClientRect();
    const isMobile = window.innerWidth < 768;
    if (isMobile) {
      setTooltip({ href, gatedBy, top: rect.bottom + 8, left: rect.left, position: "bottom" });
    } else {
      setTooltip({
        href,
        gatedBy,
        top: rect.top + rect.height / 2,
        left: rect.right + 8,
        position: "right",
      });
    }
  }, []);

  // ツールチップを非表示にする（100ms 遅延でちらつき防止）
  const hideTooltip = useCallback((): void => {
    hideTimerRef.current = setTimeout(() => setTooltip(null), 100);
  }, []);

  const toggleCollapsed = () => {
    setIsCollapsed((prev) => {
      const next = !prev;
      localStorage.setItem(STORAGE_KEY, String(next));
      return next;
    });
  };

  const displayName = getUserDisplayName(user);
  const avatarFallback = getUserInitial(user);

  return (
    <aside
      className={cn(
        "border-border/50 flex flex-col border-l bg-white transition-all duration-200",
        // モバイル: 右端からスライドイン
        "fixed inset-y-0 right-0 z-50 h-full w-60",
        isMobileOpen ? "translate-x-0" : "translate-x-full",
        // デスクトップ: 左サイドバーとして配置（折りたたみ対応）
        "md:relative md:order-first md:h-dvh md:translate-x-0 md:border-r md:border-l-0",
        isCollapsed ? "md:w-16" : "md:w-60",
      )}
    >
      {/* ロゴ（折りたたみ時はアイコンのみ・モバイルでは常にフル表示） */}
      <div className="flex h-14 items-center px-3">
        <Link
          href="/tasks"
          className={cn(
            "flex items-center",
            isCollapsed ? "md:w-full md:justify-center" : "",
            "gap-2 px-1",
            isCollapsed && "md:gap-0 md:px-0",
          )}
          onClick={onMobileClose}
        >
          <BrandIcon size="sm" />
          <BrandWordmark size="sm" className={isCollapsed ? "md:hidden" : ""} />
        </Link>
      </div>

      {/* ナビゲーションメニュー */}
      <nav className="flex flex-1 flex-col gap-4 overflow-y-auto px-3 py-3">
        {sidebarNavGroups.map((group) => (
          <div key={group.label} className="flex flex-col gap-0.5">
            {/* グループラベル（折りたたみ時は区切り線に置換・モバイルでは常にラベル表示） */}
            <p
              className={cn(
                "text-muted-foreground/70 mb-1.5 px-3 text-xs font-semibold tracking-widest uppercase",
                isCollapsed && "md:hidden",
              )}
            >
              {group.label}
            </p>
            {isCollapsed && <div className="bg-border mb-1 hidden h-px md:block" />}

            {group.items.map((item) => {
              const { href, label, icon: Icon } = item;
              const locked = isItemLocked(item);
              // ロック中のメニューはアクティブ状態にしない
              const isActive = !locked && (pathname === href || pathname.startsWith(href + "/"));

              {
                /* 段階解放: 未解放メニューは非活性 + ツールチップで案内 */
              }
              if (locked) {
                return (
                  <span
                    key={href}
                    aria-disabled="true"
                    className={cn(
                      "flex cursor-not-allowed items-center gap-3 rounded-xl px-3 py-2.5 text-sm opacity-40",
                      isCollapsed && "md:justify-center md:gap-0",
                    )}
                    // デスクトップ: ホバーでツールチップ表示
                    onMouseEnter={(e) => showTooltip(href, item.gatedBy!, e.currentTarget)}
                    onMouseLeave={hideTooltip}
                    // スマホ: タップでツールチップをトグル表示
                    onClick={(e) => {
                      if (tooltip?.href === href) {
                        setTooltip(null);
                      } else {
                        showTooltip(href, item.gatedBy!, e.currentTarget);
                      }
                    }}
                  >
                    <Icon className="size-[18px] shrink-0" />
                    <span className={cn("flex-1", isCollapsed && "md:hidden")}>{label}</span>
                  </span>
                );
              }

              {
                /* 通常メニュー: アクティブ時はグラデーション背景 + 左端インジケーター */
              }
              return (
                <Link
                  key={href}
                  href={href}
                  title={isCollapsed ? label : undefined}
                  onClick={onMobileClose}
                  className={cn(
                    "relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition-all duration-150",
                    isCollapsed && "md:justify-center md:gap-0",
                    isActive
                      ? "from-primary/15 to-primary/5 text-primary bg-gradient-to-r font-semibold shadow-sm"
                      : "text-muted-foreground hover:bg-muted/80 hover:text-foreground font-normal",
                  )}
                >
                  {/* アクティブページの左端インジケーター */}
                  {isActive && (
                    <span className="bg-primary shadow-primary/50 absolute top-1/2 left-0 h-5 w-[3px] -translate-y-1/2 rounded-r-full shadow-sm" />
                  )}
                  <Icon className={cn("size-[18px] shrink-0", isActive && "text-primary")} />
                  <span className={cn("flex-1", isCollapsed && "md:hidden")}>{label}</span>
                </Link>
              );
            })}
          </div>
        ))}
      </nav>

      {/* ユーザー情報エリア */}
      <div className="border-border/50 border-t px-3 py-3">
        {/* 折りたたみ時（デスクトップのみ）: アバターとログアウトボタンのみ */}
        {isCollapsed && (
          <div className="hidden flex-col items-center gap-2 md:flex">
            <div className="flex size-8 items-center justify-center rounded-full bg-gradient-to-br from-orange-400 to-amber-500 text-xs font-bold text-white shadow-md shadow-orange-300/30">
              {avatarFallback}
            </div>
            <button
              onClick={signOut}
              className="text-muted-foreground hover:text-destructive transition-colors"
              title="ログアウト"
              aria-label="ログアウト"
            >
              <PiSignOutBold className="size-4" />
            </button>
          </div>
        )}
        {/* 展開時（＋モバイル常時）: アバター + 名前 + メール + ログアウトボタン */}
        <div
          className={cn(
            "bg-muted/40 flex items-center gap-3 rounded-xl px-3 py-2.5",
            isCollapsed && "md:hidden",
          )}
        >
          <div className="flex size-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-orange-400 to-amber-500 text-xs font-bold text-white shadow-md ring-2 shadow-orange-300/30 ring-white/80">
            {avatarFallback}
          </div>
          <div className="flex min-w-0 flex-1 flex-col">
            <span className="truncate text-sm font-semibold">{displayName}</span>
            <span className="text-muted-foreground truncate text-xs">{user?.email ?? ""}</span>
          </div>
          <button
            onClick={signOut}
            className="text-muted-foreground hover:text-destructive hover:bg-destructive/10 shrink-0 rounded-lg p-1.5 transition-colors"
            title="ログアウト"
            aria-label="ログアウト"
          >
            <PiSignOutBold className="size-4" />
          </button>
        </div>
      </div>

      {/* サイドバー折りたたみトグル（デスクトップのみ表示） */}
      <div className="border-border/50 hidden border-t px-3 py-2 md:block">
        <button
          onClick={toggleCollapsed}
          aria-label={isCollapsed ? "サイドバーを展開する" : "サイドバーを折りたたむ"}
          aria-pressed={isCollapsed}
          title={isCollapsed ? "サイドバーを展開する" : "サイドバーを折りたたむ"}
          className={cn(
            "text-muted-foreground hover:bg-muted hover:text-foreground flex w-full items-center rounded-xl py-2 text-xs font-medium transition-colors",
            isCollapsed ? "justify-center" : "gap-2 px-3",
          )}
        >
          <PiSidebarSimpleDuotone className="size-4 shrink-0" />
          {!isCollapsed && <span>サイドバーを折りたたむ</span>}
        </button>
      </div>

      {/* 段階解放メニューのツールチップ（fixed 配置でサイドバーの overflow を回避） */}
      {tooltip && (
        <div
          className={cn(
            "fixed z-[100] w-56 rounded-xl bg-white px-3.5 py-2.5 text-xs leading-relaxed text-gray-500 shadow-lg ring-1 ring-gray-200",
            // デスクトップ: メニューの右横に中央揃え
            tooltip.position === "right" && "-translate-y-1/2",
          )}
          style={{ top: tooltip.top, left: tooltip.left }}
          onMouseEnter={() => {
            if (hideTimerRef.current) clearTimeout(hideTimerRef.current);
          }}
          onMouseLeave={hideTooltip}
        >
          {/* 吹き出しの矢印: デスクトップ（左向き） */}
          {tooltip.position === "right" && (
            <>
              <div className="absolute top-1/2 right-full -translate-y-1/2 border-4 border-transparent border-r-gray-200" />
              <div className="absolute top-1/2 right-full mr-[-1px] -translate-y-1/2 border-4 border-transparent border-r-white" />
            </>
          )}
          {/* 吹き出しの矢印: スマホ（上向き） */}
          {tooltip.position === "bottom" && (
            <>
              <div className="absolute bottom-full left-4 border-4 border-transparent border-b-gray-200" />
              <div className="absolute bottom-full left-4 mt-[-1px] border-4 border-transparent border-b-white" />
            </>
          )}
          {/* メッセージ: 残り条件をオレンジ太字で強調 */}
          <p>
            <span className="font-bold text-orange-500">
              {remainingFor(tooltip.gatedBy).join("と")}
            </span>
            {GATED_BODY_MESSAGES[tooltip.gatedBy]}
          </p>
        </div>
      )}
    </aside>
  );
};
