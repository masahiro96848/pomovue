"use client";

import * as React from "react";
import { PiCalendarDotsBold } from "react-icons/pi";

import { cn } from "@shared/lib/utils";

type DateInputProps = Omit<React.ComponentProps<"input">, "type"> & {
  className?: string;
};

const DateInput = React.forwardRef<HTMLInputElement, DateInputProps>(
  ({ className, ...props }, ref) => {
    return (
      <label className={cn("relative flex w-full cursor-pointer items-center", className)}>
        <PiCalendarDotsBold className="text-muted-foreground pointer-events-none absolute left-3 z-10 size-4" />
        <input
          type="date"
          ref={ref}
          className={cn(
            "border-input bg-background placeholder:text-muted-foreground/70 focus-visible:border-primary focus-visible:ring-primary/20 aria-invalid:border-destructive h-11 w-full min-w-0 cursor-pointer rounded-lg border py-1 pl-9 pr-3 text-sm transition-colors outline-none focus-visible:ring-2 disabled:pointer-events-none disabled:opacity-50",
            "[&::-webkit-calendar-picker-indicator]:absolute [&::-webkit-calendar-picker-indicator]:inset-0 [&::-webkit-calendar-picker-indicator]:h-full [&::-webkit-calendar-picker-indicator]:w-full [&::-webkit-calendar-picker-indicator]:cursor-pointer [&::-webkit-calendar-picker-indicator]:opacity-0",
          )}
          {...props}
        />
      </label>
    );
  },
);
DateInput.displayName = "DateInput";

export { DateInput };
