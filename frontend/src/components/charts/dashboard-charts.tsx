"use client";

import React, { useState } from "react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  PolarAngleAxis,
  PolarGrid,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { formatCompactMoney, formatMoney } from "@/lib/formatters/money";
import type { CategoryBreakdownItem, MonthlySeriesItem } from "@/types/api";
import { cn } from "@/lib/utils";

const CHART_COLORS = [
  "#F47C6A",
  "#34D399",
  "#8B5CF6",
  "#F59E0B",
  "#3B82F6",
  "#EC4899",
  "#14B8A6",
  "#6366F1",
];

function CurrencyTooltip({
  active,
  payload,
  label,
  currency,
}: {
  active?: boolean;
  payload?: Array<{ name?: string; value?: number | string; color?: string }>;
  label?: string;
  currency: string;
}) {
  if (!active || !payload || payload.length === 0) return null;
  return (
    <div className="rounded-xl border border-white/15 bg-[#291527]/95 px-3 py-2 text-xs text-white shadow-xl backdrop-blur-sm">
      {label ? <p className="mb-1 font-semibold text-white/80">{label}</p> : null}
      {payload.map((entry, idx) => (
        <div key={idx} className="flex items-center justify-between gap-4 py-0.5">
          <span className="flex items-center gap-1.5 text-white/80">
            <span
              className="h-2 w-2 rounded-full"
              style={{ backgroundColor: entry.color || "#F47C6A" }}
            />
            {entry.name}
          </span>
          <span className="font-semibold tabular-nums">
            {formatMoney(Number(entry.value ?? 0).toFixed(2), currency)}
          </span>
        </div>
      ))}
    </div>
  );
}

export function HeroFlowSparkline({
  series,
  currency,
}: {
  series: MonthlySeriesItem[];
  currency: string;
}) {
  const data = series.slice(-6).map((item) => ({
    label: item.label,
    value: Number(item.income) + Number(item.expenses),
  }));

  return (
    <div className="h-20 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 6, right: 4, left: 4, bottom: 0 }}>
          <defs>
            <linearGradient id="heroSparkGradient" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#F47C6A" stopOpacity={0.45} />
              <stop offset="95%" stopColor="#F47C6A" stopOpacity={0.0} />
            </linearGradient>
          </defs>
          <Tooltip
            content={<CurrencyTooltip currency={currency} />}
            cursor={{ stroke: "rgba(255,255,255,0.2)" }}
          />
          <Area
            type="monotone"
            dataKey="value"
            name="Total Flow"
            stroke="#F47C6A"
            strokeWidth={2.5}
            fill="url(#heroSparkGradient)"
            dot={{ r: 2.5, fill: "#F9A8D4", strokeWidth: 0 }}
            activeDot={{ r: 4, fill: "#FFFFFF" }}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

export function CashflowBarCard({
  series,
  currency,
  totalIncome,
  totalExpenses,
  netSavings,
}: {
  series: MonthlySeriesItem[];
  currency: string;
  totalIncome: string;
  totalExpenses: string;
  netSavings: string;
}) {
  const [mode, setMode] = useState<"income" | "expenses" | "netSavings">("income");

  const chartData = series.map((item, idx) => ({
    label: item.label,
    month: item.month,
    value:
      mode === "income"
        ? Number(item.income)
        : mode === "expenses"
          ? Number(item.expenses)
          : Math.max(0, Number(item.netSavings)),
    isHighlighted: idx >= Math.max(0, series.length - 3),
  }));

  const headerTotal =
    mode === "income"
      ? totalIncome
      : mode === "expenses"
        ? totalExpenses
        : netSavings;

  const modeTitle =
    mode === "income"
      ? "Inflow"
      : mode === "expenses"
        ? "Costs"
        : "Net Savings";

  return (
    <div className="flex h-full flex-col justify-between">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-base font-semibold text-[var(--text-primary)]">
            {modeTitle}
          </h3>
          <p className="text-xs text-[var(--text-secondary)]">
            12-month monthly trajectory
          </p>
        </div>

        <div className="flex items-center gap-1 rounded-full bg-slate-100 p-1 dark:bg-white/10">
          {(
            [
              { key: "expenses", label: "Costs" },
              { key: "netSavings", label: "Savings" },
              { key: "income", label: "Inflow" },
            ] as const
          ).map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setMode(tab.key)}
              className={cn(
                "rounded-full px-3 py-1 text-xs font-medium transition-all",
                mode === tab.key
                  ? "bg-[#F47C6A] text-white shadow-xs"
                  : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              )}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <p className="text-base font-bold tabular-nums text-[var(--text-primary)]">
          {formatMoney(headerTotal, currency)}
        </p>
      </div>

      <div className="h-56 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={chartData} margin={{ top: 10, right: 4, left: -16, bottom: 0 }}>
            <CartesianGrid
              strokeDasharray="3 3"
              vertical={false}
              stroke="rgba(148,163,184,0.18)"
            />
            <XAxis
              dataKey="label"
              axisLine={false}
              tickLine={false}
              tick={{ fill: "var(--text-secondary)", fontSize: 10 }}
            />
            <YAxis
              axisLine={false}
              tickLine={false}
              tick={{ fill: "var(--text-secondary)", fontSize: 10 }}
              tickFormatter={(v) => formatCompactMoney(String(v), currency)}
            />
            <Tooltip
              content={<CurrencyTooltip currency={currency} />}
              cursor={{ fill: "rgba(148,163,184,0.08)" }}
            />
            <Bar dataKey="value" name={modeTitle} radius={[8, 8, 8, 8]} maxBarSize={24}>
              {chartData.map((entry, index) => (
                <Cell
                  key={`cell-${index}`}
                  fill={entry.isHighlighted ? "#34D399" : "#9D68B8"}
                />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

export function StructureRadarCard({
  expenseBreakdown,
  incomeBreakdown,
  currency,
}: {
  expenseBreakdown: CategoryBreakdownItem[];
  incomeBreakdown: CategoryBreakdownItem[];
  currency: string;
}) {
  const [source, setSource] = useState<"EXPENSE" | "INCOME">("EXPENSE");
  const list = source === "EXPENSE" ? expenseBreakdown : incomeBreakdown;
  const topFive = list.slice(0, 5);

  const radarData = topFive.map((item) => ({
    subject: item.name.length > 10 ? `${item.name.slice(0, 9)}…` : item.name,
    fullName: item.name,
    amount: Number(item.amount),
  }));

  return (
    <div className="flex h-full flex-col justify-between">
      <div className="mb-2 flex items-center justify-between gap-2">
        <div>
          <h3 className="text-base font-semibold text-[var(--text-primary)]">
            Structure
          </h3>
          <p className="text-xs text-[var(--text-secondary)]">
            {source === "EXPENSE" ? "Top outflow mix" : "Top inflow mix"}
          </p>
        </div>

        <div className="flex items-center gap-1 rounded-full bg-slate-100 p-1 dark:bg-white/10">
          <button
            type="button"
            onClick={() => setSource("EXPENSE")}
            className={cn(
              "rounded-full px-2.5 py-0.5 text-[11px] font-medium transition-colors",
              source === "EXPENSE"
                ? "bg-[#F47C6A] text-white"
                : "text-[var(--text-secondary)]"
            )}
          >
            Costs
          </button>
          <button
            type="button"
            onClick={() => setSource("INCOME")}
            className={cn(
              "rounded-full px-2.5 py-0.5 text-[11px] font-medium transition-colors",
              source === "INCOME"
                ? "bg-[#34D399] text-slate-950"
                : "text-[var(--text-secondary)]"
            )}
          >
            Inflow
          </button>
        </div>
      </div>

      {radarData.length < 3 ? (
        <div className="flex h-52 items-center justify-center text-center text-xs text-[var(--text-secondary)]">
          Add transactions across at least 3 categories to render the structure radar.
        </div>
      ) : (
        <div className="h-52 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <RadarChart data={radarData} outerRadius="68%">
              <PolarGrid stroke="rgba(148,163,184,0.28)" />
              <PolarAngleAxis
                dataKey="subject"
                tick={{ fill: "var(--text-secondary)", fontSize: 10 }}
              />
              <Tooltip content={<CurrencyTooltip currency={currency} />} />
              <Radar
                name={source === "EXPENSE" ? "Expense" : "Income"}
                dataKey="amount"
                stroke={source === "EXPENSE" ? "#F47C6A" : "#34D399"}
                fill={source === "EXPENSE" ? "#F47C6A" : "#34D399"}
                fillOpacity={0.32}
                strokeWidth={2}
              />
            </RadarChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
}

export function ExpenseDonutCard({
  breakdown,
  totalExpenses,
  currency,
}: {
  breakdown: CategoryBreakdownItem[];
  totalExpenses: string;
  currency: string;
}) {
  const pieData = breakdown.map((item, idx) => ({
    name: item.name,
    value: Number(item.amount),
    amount: item.amount,
    percentage: item.percentage,
    color: item.color || CHART_COLORS[idx % CHART_COLORS.length],
  }));

  return (
    <div className="flex h-full flex-col justify-between">
      <div className="mb-3 flex items-center justify-between">
        <div>
          <h3 className="text-base font-semibold text-[var(--text-primary)]">
            Costs Breakdown
          </h3>
          <p className="text-xs text-[var(--text-secondary)]">
            Expenses grouped by category
          </p>
        </div>
      </div>

      {pieData.length === 0 ? (
        <div className="flex h-56 items-center justify-center text-center text-xs text-[var(--text-secondary)]">
          No expense transactions recorded for this month.
        </div>
      ) : (
        <div className="space-y-4">
          <div className="relative h-44 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Tooltip content={<CurrencyTooltip currency={currency} />} />
                <Pie
                  data={pieData}
                  dataKey="value"
                  nameKey="name"
                  innerRadius={54}
                  outerRadius={76}
                  paddingAngle={3}
                  stroke="none"
                >
                  {pieData.map((entry, idx) => (
                    <Cell key={`pie-${idx}`} fill={entry.color} />
                  ))}
                </Pie>
              </PieChart>
            </ResponsiveContainer>
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
              <span className="text-[11px] font-medium text-[var(--text-secondary)]">
                Total
              </span>
              <span className="text-sm font-bold tabular-nums text-[var(--text-primary)]">
                {formatCompactMoney(totalExpenses, currency)}
              </span>
            </div>
          </div>

          <div className="space-y-2">
            {pieData.slice(0, 6).map((item) => (
              <div
                key={item.name}
                className="flex items-center justify-between text-xs"
              >
                <div className="flex items-center gap-2 truncate">
                  <span
                    className="h-2.5 w-2.5 shrink-0 rounded-full"
                    style={{ backgroundColor: item.color }}
                  />
                  <span className="truncate font-medium text-[var(--text-primary)]">
                    {item.name}
                  </span>
                </div>
                <div className="flex items-center gap-3 tabular-nums">
                  <span className="text-[var(--text-secondary)]">
                    {item.percentage.toFixed(0)}%
                  </span>
                  <span className="font-semibold text-[var(--text-primary)]">
                    {formatMoney(item.amount, currency)}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export function CompareTrendChart({
  series,
  currency,
}: {
  series: MonthlySeriesItem[];
  currency: string;
}) {
  const data = series.map((item) => ({
    label: item.label,
    income: Number(item.income),
    expenses: Number(item.expenses),
    netSavings: Number(item.netSavings),
  }));

  return (
    <div className="h-60 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 10, right: 8, left: -12, bottom: 0 }}>
          <defs>
            <linearGradient id="incomeGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#34D399" stopOpacity={0.35} />
              <stop offset="95%" stopColor="#34D399" stopOpacity={0.0} />
            </linearGradient>
            <linearGradient id="expenseGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#F47C6A" stopOpacity={0.35} />
              <stop offset="95%" stopColor="#F47C6A" stopOpacity={0.0} />
            </linearGradient>
          </defs>
          <CartesianGrid
            strokeDasharray="3 3"
            vertical={false}
            stroke="rgba(148,163,184,0.18)"
          />
          <XAxis
            dataKey="label"
            axisLine={false}
            tickLine={false}
            tick={{ fill: "var(--text-secondary)", fontSize: 10 }}
          />
          <YAxis
            axisLine={false}
            tickLine={false}
            tick={{ fill: "var(--text-secondary)", fontSize: 10 }}
            tickFormatter={(v) => formatCompactMoney(String(v), currency)}
          />
          <Tooltip content={<CurrencyTooltip currency={currency} />} />
          <Area
            type="monotone"
            dataKey="income"
            name="Income"
            stroke="#34D399"
            strokeWidth={2.5}
            fill="url(#incomeGrad)"
          />
          <Area
            type="monotone"
            dataKey="expenses"
            name="Expenses"
            stroke="#F47C6A"
            strokeWidth={2.5}
            fill="url(#expenseGrad)"
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
