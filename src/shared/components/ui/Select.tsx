"use client";

import { useEffect, useRef, useState } from "react";
import { PiCaretDownBold, PiCheckBold } from "react-icons/pi";

import { cn } from "@shared/lib/utils";

type Option = {
  value: string;
  label: string;
  icon?: React.ReactNode;
};

type DropDirection = "down" | "up";

type Props = {
  value: string;
  onChange: (value: string) => void;
  options: Option[];
  placeholder?: string;
  className?: string;
};

export const Select = ({ value, onChange, options, placeholder, className }: Props) => {
  const [open, setOpen] = useState<boolean>(false);
  const [direction, setDirection] = useState<DropDirection>("down");
  const containerRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  const selected = options.find((o) => o.value === value);

  // 開いた時、選択中の項目を中央に表示する
  useEffect(() => {
    if (!open || !listRef.current) return;
    const list = listRef.current;
    const selectedEl = list.querySelector<HTMLButtonElement>("[data-selected='true']");
    if (!selectedEl) return;
    list.scrollTop = selectedEl.offsetTop - list.clientHeight / 2 + selectedEl.offsetHeight / 2;
  }, [open]);

  useEffect(() => {
    if (!open || !containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const spaceBelow = window.innerHeight - rect.bottom;
    const dropdownHeight = Math.min(options.length * 44 + 8, 248);
    setDirection(spaceBelow < dropdownHeight ? "up" : "down");
  }, [open, options.length]);

  useEffect(() => {
    if (!open) return;
    function handleClickOutside(e: MouseEvent): void {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    function handleEsc(e: KeyboardEvent): void {
      if (e.key === "Escape") setOpen(false);
    }
    document.addEventListener("keydown", handleEsc);
    return () => document.removeEventListener("keydown", handleEsc);
  }, [open]);

  return (
    <div ref={containerRef} className={cn("relative", className)}>
      {/* Trigger */}
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className={cn(
          "border-input bg-card flex min-h-[44px] w-full items-center justify-between gap-2 rounded-xl border px-4 py-2.5 text-left text-sm font-medium transition-colors",
          "hover:bg-muted/50 focus-visible:border-ring focus-visible:ring-ring/50 outline-none focus-visible:ring-2",
          open && "border-ring ring-ring/50 ring-2",
        )}
      >
        <span className={cn("flex items-center gap-2", !selected && "text-muted-foreground")}>
          {selected?.icon}
          {selected?.label ?? placeholder ?? "選択してください"}
        </span>
        <PiCaretDownBold
          className={cn(
            "text-muted-foreground size-3.5 shrink-0 transition-transform duration-200",
            open && "rotate-180",
          )}
        />
      </button>

      {/* Dropdown */}
      {open && (
        <div
          className={cn(
            "bg-card border-border animate-in fade-in absolute z-50 w-full overflow-hidden rounded-xl border shadow-lg duration-150",
            direction === "down"
              ? "slide-in-from-top-1 mt-1.5"
              : "slide-in-from-bottom-1 bottom-full mb-1.5",
          )}
        >
          <div ref={listRef} className="flex max-h-60 flex-col overflow-y-auto py-1">
            {options.map((option) => {
              const isSelected = option.value === value;
              return (
                <button
                  key={option.value}
                  type="button"
                  data-selected={isSelected}
                  onClick={() => {
                    onChange(option.value);
                    setOpen(false);
                  }}
                  className={cn(
                    "flex min-h-[44px] items-center gap-3 px-4 py-2.5 text-left text-sm font-medium transition-colors",
                    isSelected ? "bg-primary/10 text-primary" : "text-foreground hover:bg-muted/60",
                  )}
                >
                  {option.icon && <span className="shrink-0">{option.icon}</span>}
                  <span className="flex-1">{option.label}</span>
                  {isSelected && <PiCheckBold className="text-primary size-4 shrink-0" />}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
