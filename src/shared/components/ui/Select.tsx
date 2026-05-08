"use client";

import { useEffect, useRef, useState } from "react";
import { PiCaretDownBold, PiCheckBold } from "react-icons/pi";

import { cn } from "@shared/lib/utils";

type Option = {
  value: string;
  label: string;
  icon?: React.ReactNode;
};

type Props = {
  value: string;
  onChange: (value: string) => void;
  options: Option[];
  placeholder?: string;
  className?: string;
};

export const Select = ({ value, onChange, options, placeholder, className }: Props) => {
  const [open, setOpen] = useState<boolean>(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const selected = options.find((o) => o.value === value);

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
        <div className="bg-card border-border animate-in fade-in slide-in-from-top-1 absolute z-50 mt-1.5 w-full overflow-hidden rounded-xl border shadow-lg duration-150">
          <div className="flex max-h-60 flex-col overflow-y-auto py-1">
            {options.map((option) => {
              const isSelected = option.value === value;
              return (
                <button
                  key={option.value}
                  type="button"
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
