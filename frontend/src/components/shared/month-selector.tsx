"use client";

import React from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { formatMonthLabel, shiftMonth } from "@/lib/formatters/date";
import { Button } from "@/components/ui/button";

interface MonthSelectorProps {
  month: string;
  onChange: (nextMonth: string) => void;
}

export function MonthSelector({ month, onChange }: MonthSelectorProps) {
  return (
    <div className="inline-flex items-center gap-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-1 shadow-xs">
      <Button
        type="button"
        variant="ghost"
        size="icon"
        className="h-8 w-8"
        onClick={() => onChange(shiftMonth(month, -1))}
        aria-label="Previous month"
      >
        <ChevronLeft className="h-4 w-4" />
      </Button>

      <label className="relative flex cursor-pointer items-center px-2 text-xs font-semibold text-[var(--text-primary)] sm:text-sm">
        <span className="pointer-events-none">{formatMonthLabel(month)}</span>
        <input
          type="month"
          value={month}
          onChange={(e) => {
            if (e.target.value) onChange(e.target.value);
          }}
          aria-label="Select month and year"
          className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
        />
      </label>

      <Button
        type="button"
        variant="ghost"
        size="icon"
        className="h-8 w-8"
        onClick={() => onChange(shiftMonth(month, 1))}
        aria-label="Next month"
      >
        <ChevronRight className="h-4 w-4" />
      </Button>
    </div>
  );
}
