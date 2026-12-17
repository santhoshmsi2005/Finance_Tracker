"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowDownLeft,
  ArrowRight,
  ArrowUpRight,
  Plus,
  TrendingDown,
  TrendingUp,
  Wallet,
} from "lucide-react";
import { dashboardApi } from "@/lib/api/endpoints";
import { ApiClientError } from "@/lib/api/client";
import { formatDisplayDate, getCurrentMonth } from "@/lib/formatters/date";
import {
  addMoneyStrings,
  formatCompactMoney,
  formatMoney,
  isNegativeMoney,
  subtractMoneyStrings,
} from "@/lib/formatters/money";
import type { DashboardData } from "@/types/api";
import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { CategoryIcon, EmptyState, Skeleton } from "@/components/ui/feedback";
import { MonthSelector } from "@/components/shared/month-selector";
import { TransactionModal } from "@/components/transactions/transaction-modal";
import {
  CashflowBarCard,
  CompareTrendChart,
  ExpenseDonutCard,
  HeroFlowSparkline,
  StructureRadarCard,
} from "@/components/charts/dashboard-charts";
import { cn } from "@/lib/utils";

export default function DashboardPage() {
  const { user } = useAuth();
  const [month, setMonth] = useState<string>(() => getCurrentMonth());
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [txModalOpen, setTxModalOpen] = useState(false);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await dashboardApi.get(month);
      setData(res.data);
    } catch (err) {
      setError(
        err instanceof ApiClientError
          ? err.message
          : "Failed to load dashboard data."
      );
    } finally {
      setLoading(false);
    }
  }, [month]);

  useEffect(() => {
    let active = true;
    dashboardApi
      .get(month)
      .then((res) => {
        if (active) {
          setData(res.data);
          setError(null);
        }
      })
      .catch((err) => {
        if (active) {
          setError(
            err instanceof ApiClientError
              ? err.message
              : "Failed to load dashboard data."
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [month]);

  const currency = data?.summary.currency || user?.currency || "INR";

  // Authoritative string-math aggregates for Budget Load and Goals summary
  const totalBudgetLimit = data
    ? addMoneyStrings(data.budgetOverview.map((b) => b.limit))
    : "0.00";
  const totalBudgetSpent = data
    ? addMoneyStrings(data.budgetOverview.map((b) => b.spent))
    : "0.00";
  const budgetLoadPct =
    Number(totalBudgetLimit) > 0
      ? Math.round((Number(totalBudgetSpent) / Number(totalBudgetLimit)) * 100)
      : 0;

  const totalGoalCurrent = data
    ? addMoneyStrings(data.savingsGoals.map((g) => g.currentAmount))
    : "0.00";
  const totalGoalTarget = data
    ? addMoneyStrings(data.savingsGoals.map((g) => g.targetAmount))
    : "0.00";
  const overallGoalPct =
    Number(totalGoalTarget) > 0
      ? Math.round((Number(totalGoalCurrent) / Number(totalGoalTarget)) * 100)
      : 0;

  const totalFlow = data
    ? addMoneyStrings([data.summary.totalIncome, data.summary.totalExpenses])
    : "0.00";

  const incomeDiff =
    data?.comparison.hasPreviousMonthData && data.comparison.previousMonthIncome
      ? subtractMoneyStrings(
          data.summary.totalIncome,
          data.comparison.previousMonthIncome
        )
      : null;

  const expenseDiff =
    data?.comparison.hasPreviousMonthData && data.comparison.previousMonthExpenses
      ? subtractMoneyStrings(
          data.summary.totalExpenses,
          data.comparison.previousMonthExpenses
        )
      : null;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[var(--text-primary)]">
            Overview
          </h1>
          <p className="text-sm text-[var(--text-secondary)]">
            Track your monthly cashflow, spending structure, budgets, and goals.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <MonthSelector month={month} onChange={setMonth} />
          <Button
            type="button"
            variant="coral"
            onClick={() => setTxModalOpen(true)}
          >
            <Plus className="h-4 w-4" />
            Add Transaction
          </Button>
        </div>
      </div>

      {error ? (
        <Card className="border-red-500/30 bg-red-500/5 p-6">
          <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <h2 className="text-sm font-semibold text-red-600 dark:text-red-300">
                Could not load dashboard
              </h2>
              <p className="text-xs text-[var(--text-secondary)]">{error}</p>
            </div>
            <Button type="button" variant="outline" size="sm" onClick={loadDashboard}>
              Retry
            </Button>
          </div>
        </Card>
      ) : null}

      {loading && !data ? (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          <Skeleton className="h-72 lg:col-span-4" />
          <Skeleton className="h-72 lg:col-span-5" />
          <Skeleton className="h-72 lg:col-span-3" />
          <Skeleton className="h-28 lg:col-span-3" />
          <Skeleton className="h-28 lg:col-span-3" />
          <Skeleton className="h-28 lg:col-span-3" />
          <Skeleton className="h-28 lg:col-span-3" />
        </div>
      ) : data ? (
        <>
          {/* Bento Row 1: Stitch Hero Balance Card + 12M Cashflow Bar + Structure Radar */}
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            {/* Hero Balance & Total Flow Plum Gradient Card */}
            <div className="hero-plum-gradient relative flex flex-col justify-between overflow-hidden rounded-2xl p-5 text-white shadow-xl lg:col-span-4">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <span className="text-xs font-medium text-white/75">
                    Net Balance ({month})
                  </span>
                  <p className="mt-1 text-3xl font-bold tracking-tight tabular-nums">
                    {formatMoney(data.summary.netSavings, currency)}
                  </p>
                </div>

                {/* Budget Load Circular Ring */}
                <div className="flex items-center gap-2.5 rounded-xl bg-white/10 px-3 py-2 backdrop-blur-xs">
                  <div className="text-right">
                    <p className="text-[10px] uppercase tracking-wider text-white/70">
                      Budget Load
                    </p>
                    <p className="text-xs font-bold tabular-nums">
                      {budgetLoadPct}%
                    </p>
                  </div>
                  <svg className="h-9 w-9 -rotate-90" viewBox="0 0 36 36">
                    <circle
                      cx="18"
                      cy="18"
                      r="14"
                      fill="none"
                      stroke="rgba(255,255,255,0.2)"
                      strokeWidth="3.5"
                    />
                    <circle
                      cx="18"
                      cy="18"
                      r="14"
                      fill="none"
                      stroke={budgetLoadPct > 100 ? "#FB7185" : "#F47C6A"}
                      strokeWidth="3.5"
                      strokeDasharray={`${Math.min(100, budgetLoadPct) * 0.88} 100`}
                      strokeLinecap="round"
                    />
                  </svg>
                </div>
              </div>

              <div className="my-4">
                <div className="flex items-baseline justify-between">
                  <div>
                    <p className="text-xl font-bold tabular-nums">
                      {formatMoney(totalFlow, currency)}
                    </p>
                    <p className="text-[11px] text-white/70">
                      Total Flow (Income + Expenses)
                    </p>
                  </div>
                  <span className="rounded-full bg-white/15 px-2.5 py-0.5 text-[11px] font-semibold">
                    Savings Rate {data.summary.savingsRate}%
                  </span>
                </div>

                <div className="mt-2">
                  <HeroFlowSparkline
                    series={data.incomeExpenseSeries}
                    currency={currency}
                  />
                </div>
              </div>

              <div className="flex items-center justify-between border-t border-white/15 pt-3 text-xs">
                <span className="text-white/75">Previous Month Comparison</span>
                {incomeDiff !== null ? (
                  <span
                    className={cn(
                      "font-semibold tabular-nums",
                      isNegativeMoney(incomeDiff)
                        ? "text-rose-300"
                        : "text-emerald-300"
                    )}
                  >
                    {formatMoney(incomeDiff, currency, { showPlusSign: true })}{" "}
                    inflow
                  </span>
                ) : (
                  <span className="text-white/60">No prior month data</span>
                )}
              </div>
            </div>

            {/* 12-Month Inflow / Costs Bar Chart */}
            <Card className="lg:col-span-5">
              <CardContent className="h-full">
                <CashflowBarCard
                  series={data.incomeExpenseSeries}
                  currency={currency}
                  totalIncome={data.summary.totalIncome}
                  totalExpenses={data.summary.totalExpenses}
                  netSavings={data.summary.netSavings}
                />
              </CardContent>
            </Card>

            {/* Structure Radar Chart */}
            <Card className="lg:col-span-3">
              <CardContent className="h-full">
                <StructureRadarCard
                  expenseBreakdown={data.expenseBreakdown}
                  incomeBreakdown={data.incomeBreakdown}
                  currency={currency}
                />
              </CardContent>
            </Card>
          </div>

          {/* 4 KPI Summary Cards (FRONTEND.MD Section 5.2) */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <Card>
              <CardContent className="flex items-start justify-between">
                <div>
                  <p className="text-xs font-medium text-[var(--text-secondary)]">
                    Total Balance (Period)
                  </p>
                  <p className="mt-1.5 text-xl font-bold tabular-nums text-[var(--text-primary)]">
                    {formatMoney(data.summary.netSavings, currency)}
                  </p>
                  <p className="mt-1 text-xs text-[var(--text-secondary)]">
                    Income minus expenses for {month}
                  </p>
                </div>
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-500/10 text-indigo-500">
                  <Wallet className="h-5 w-5" />
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="flex items-start justify-between">
                <div>
                  <p className="text-xs font-medium text-[var(--text-secondary)]">
                    Total Income
                  </p>
                  <p className="mt-1.5 text-xl font-bold tabular-nums text-[var(--income)]">
                    +{formatMoney(data.summary.totalIncome, currency)}
                  </p>
                  <p className="mt-1 text-xs text-[var(--text-secondary)]">
                    {incomeDiff !== null
                      ? `${formatMoney(incomeDiff, currency, {
                          showPlusSign: true,
                        })} vs last month`
                      : "No previous month baseline"}
                  </p>
                </div>
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-500">
                  <ArrowDownLeft className="h-5 w-5" />
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="flex items-start justify-between">
                <div>
                  <p className="text-xs font-medium text-[var(--text-secondary)]">
                    Total Expenses
                  </p>
                  <p className="mt-1.5 text-xl font-bold tabular-nums text-[var(--expense)]">
                    -{formatMoney(data.summary.totalExpenses, currency)}
                  </p>
                  <p className="mt-1 text-xs text-[var(--text-secondary)]">
                    {expenseDiff !== null
                      ? `${formatMoney(expenseDiff, currency, {
                          showPlusSign: true,
                        })} vs last month`
                      : "No previous month baseline"}
                  </p>
                </div>
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-rose-500/10 text-rose-500">
                  <ArrowUpRight className="h-5 w-5" />
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="flex items-start justify-between">
                <div>
                  <p className="text-xs font-medium text-[var(--text-secondary)]">
                    Net Savings
                  </p>
                  <p
                    className={cn(
                      "mt-1.5 text-xl font-bold tabular-nums",
                      isNegativeMoney(data.summary.netSavings)
                        ? "text-[var(--expense)]"
                        : "text-[var(--income)]"
                    )}
                  >
                    {formatMoney(data.summary.netSavings, currency)}
                  </p>
                  <p className="mt-1 text-xs text-[var(--text-secondary)]">
                    Savings rate: {data.summary.savingsRate}%
                  </p>
                </div>
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-500/10 text-amber-500">
                  {isNegativeMoney(data.summary.netSavings) ? (
                    <TrendingDown className="h-5 w-5" />
                  ) : (
                    <TrendingUp className="h-5 w-5" />
                  )}
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Bento Row 2: Goals + Budget Overview + Costs Breakdown Donut */}
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            {/* Goals Card */}
            <Card className="lg:col-span-4">
              <CardContent className="flex h-full flex-col justify-between space-y-4">
                <div>
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="text-base font-semibold text-[var(--text-primary)]">
                        Goals
                      </h3>
                      <p className="text-xs text-[var(--text-secondary)]">
                        Tracker-recorded milestones
                      </p>
                    </div>
                    <Link
                      href="/goals"
                      className="inline-flex items-center gap-1 text-xs font-medium text-[#F47C6A] hover:underline"
                    >
                      Manage
                      <ArrowRight className="h-3 w-3" />
                    </Link>
                  </div>

                  <div className="mt-3 rounded-xl bg-[var(--bg-card-subtle)] p-3">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold tabular-nums text-[var(--text-primary)]">
                        {formatCompactMoney(totalGoalCurrent, currency)} /{" "}
                        {formatCompactMoney(totalGoalTarget, currency)}
                      </span>
                      <span className="font-bold tabular-nums text-emerald-500">
                        {overallGoalPct}%
                      </span>
                    </div>
                    <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-white/10">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-[#8B5CF6] to-[#34D399]"
                        style={{ width: `${Math.min(100, overallGoalPct)}%` }}
                      />
                    </div>
                  </div>
                </div>

                {data.savingsGoals.length === 0 ? (
                  <EmptyState
                    title="No savings goals yet"
                    description="Create a goal to track milestones like an emergency fund or travel."
                    action={
                      <Link href="/goals">
                        <Button size="sm" variant="coral">
                          Create Goal
                        </Button>
                      </Link>
                    }
                  />
                ) : (
                  <div className="space-y-3">
                    {data.savingsGoals.slice(0, 4).map((goal) => (
                      <div key={goal.id} className="space-y-1.5">
                        <div className="flex items-center justify-between text-xs">
                          <div className="flex items-center gap-2.5 truncate">
                            <span
                              className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-white"
                              style={{ backgroundColor: goal.color || "#6366F1" }}
                            >
                              <CategoryIcon name={goal.icon} className="h-3.5 w-3.5" />
                            </span>
                            <span className="truncate font-medium text-[var(--text-primary)]">
                              {goal.name}
                            </span>
                          </div>
                          <div className="flex items-center gap-2 tabular-nums">
                            <span className="text-[var(--text-secondary)]">
                              {formatCompactMoney(goal.currentAmount, currency)} /{" "}
                              {formatCompactMoney(goal.targetAmount, currency)}
                            </span>
                            <span className="font-semibold text-[var(--text-primary)]">
                              {goal.percentage.toFixed(0)}%
                            </span>
                          </div>
                        </div>
                        <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-white/10">
                          <div
                            className="h-full rounded-full transition-all"
                            style={{
                              width: `${Math.min(100, goal.percentage)}%`,
                              backgroundColor: goal.color || "#6366F1",
                            }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Budget Overview Card */}
            <Card className="lg:col-span-4">
              <CardContent className="flex h-full flex-col justify-between space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-base font-semibold text-[var(--text-primary)]">
                      Budget Overview
                    </h3>
                    <p className="text-xs text-[var(--text-secondary)]">
                      {formatMoney(totalBudgetSpent, currency)} spent of{" "}
                      {formatMoney(totalBudgetLimit, currency)}
                    </p>
                  </div>
                  <Link
                    href="/budgets"
                    className="inline-flex items-center gap-1 text-xs font-medium text-[#F47C6A] hover:underline"
                  >
                    Manage
                    <ArrowRight className="h-3 w-3" />
                  </Link>
                </div>

                {/* Inflow vs Outflow comparison bars */}
                <div className="space-y-2 rounded-xl bg-[var(--bg-card-subtle)] p-3 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="text-[var(--text-secondary)]">Inflow</span>
                    <span className="font-semibold tabular-nums text-[var(--income)]">
                      {formatMoney(data.summary.totalIncome, currency)}
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-white/10">
                    <div className="h-full rounded-full bg-emerald-400" style={{ width: "100%" }} />
                  </div>
                  <div className="flex items-center justify-between pt-1">
                    <span className="text-[var(--text-secondary)]">Outflow</span>
                    <span className="font-semibold tabular-nums text-[var(--expense)]">
                      {formatMoney(data.summary.totalExpenses, currency)}
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-white/10">
                    <div
                      className="h-full rounded-full bg-[#F47C6A]"
                      style={{
                        width: `${
                          Number(data.summary.totalIncome) > 0
                            ? Math.min(
                                100,
                                Math.round(
                                  (Number(data.summary.totalExpenses) /
                                    Number(data.summary.totalIncome)) *
                                    100
                                )
                              )
                            : 100
                        }%`,
                      }}
                    />
                  </div>
                </div>

                {data.budgetOverview.length === 0 ? (
                  <EmptyState
                    title="No budgets for this month"
                    description="Set category spending limits to monitor your monthly budget."
                    action={
                      <Link href="/budgets">
                        <Button size="sm" variant="coral">
                          Set Budget
                        </Button>
                      </Link>
                    }
                  />
                ) : (
                  <div className="space-y-2.5">
                    {data.budgetOverview.slice(0, 5).map((b) => {
                      const exceeded = b.percentage > 100;
                      const nearLimit = b.percentage >= 80 && b.percentage <= 100;
                      return (
                        <div key={b.id} className="space-y-1">
                          <div className="flex items-center justify-between text-xs">
                            <span className="font-medium text-[var(--text-primary)]">
                              {b.category.name}
                            </span>
                            <span
                              className={cn(
                                "font-semibold tabular-nums",
                                exceeded
                                  ? "text-red-500"
                                  : nearLimit
                                    ? "text-amber-500"
                                    : "text-[var(--text-secondary)]"
                              )}
                            >
                              {formatCompactMoney(b.spent, currency)} /{" "}
                              {formatCompactMoney(b.limit, currency)} (
                              {b.percentage.toFixed(0)}%)
                            </span>
                          </div>
                          <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-white/10">
                            <div
                              className={cn(
                                "h-full rounded-full",
                                exceeded
                                  ? "bg-red-500"
                                  : nearLimit
                                    ? "bg-amber-500"
                                    : "bg-emerald-500"
                              )}
                              style={{ width: `${Math.min(100, b.percentage)}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Costs Breakdown Donut Card */}
            <Card className="lg:col-span-4">
              <CardContent className="h-full">
                <ExpenseDonutCard
                  breakdown={data.expenseBreakdown}
                  totalExpenses={data.summary.totalExpenses}
                  currency={currency}
                />
              </CardContent>
            </Card>
          </div>

          {/* Bento Row 3: Compare Trend Area Chart + Recent Transactions */}
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            <Card className="lg:col-span-6">
              <CardContent>
                <div className="mb-3 flex items-center justify-between">
                  <div>
                    <h3 className="text-base font-semibold text-[var(--text-primary)]">
                      Income vs Expenses Trend
                    </h3>
                    <p className="text-xs text-[var(--text-secondary)]">
                      12-month cashflow comparison
                    </p>
                  </div>
                  <Link
                    href="/reports"
                    className="inline-flex items-center gap-1 text-xs font-medium text-[#F47C6A] hover:underline"
                  >
                    Full Report
                    <ArrowRight className="h-3 w-3" />
                  </Link>
                </div>
                <CompareTrendChart
                  series={data.savingsTrend}
                  currency={currency}
                />
              </CardContent>
            </Card>

            <Card className="lg:col-span-6">
              <CardContent>
                <div className="mb-3 flex items-center justify-between">
                  <div>
                    <h3 className="text-base font-semibold text-[var(--text-primary)]">
                      Recent Transactions
                    </h3>
                    <p className="text-xs text-[var(--text-secondary)]">
                      Latest entries in {month}
                    </p>
                  </div>
                  <Link
                    href="/transactions"
                    className="inline-flex items-center gap-1 text-xs font-medium text-[#F47C6A] hover:underline"
                  >
                    View all
                    <ArrowRight className="h-3 w-3" />
                  </Link>
                </div>

                {data.recentTransactions.length === 0 ? (
                  <EmptyState
                    title="No transactions this month"
                    description="Record your first income or expense for this period."
                    action={
                      <Button
                        size="sm"
                        variant="coral"
                        onClick={() => setTxModalOpen(true)}
                      >
                        <Plus className="h-3.5 w-3.5" />
                        Add Transaction
                      </Button>
                    }
                  />
                ) : (
                  <div className="divide-y divide-[var(--border-subtle)]">
                    {data.recentTransactions.map((tx) => (
                      <div
                        key={tx.id}
                        className="flex items-center justify-between gap-3 py-3 first:pt-1 last:pb-1"
                      >
                        <div className="flex items-center gap-3 truncate">
                          <span
                            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-white"
                            style={{
                              backgroundColor: tx.category.color || "#6366F1",
                            }}
                          >
                            <CategoryIcon name={tx.category.icon} />
                          </span>
                          <div className="truncate">
                            <p className="truncate text-sm font-medium text-[var(--text-primary)]">
                              {tx.title}
                            </p>
                            <p className="text-xs text-[var(--text-secondary)]">
                              {tx.category.name} • {formatDisplayDate(tx.date)}
                            </p>
                          </div>
                        </div>

                        <div className="text-right">
                          <p
                            className={cn(
                              "text-sm font-semibold tabular-nums",
                              tx.type === "INCOME"
                                ? "text-[var(--income)]"
                                : "text-[var(--expense)]"
                            )}
                          >
                            {tx.type === "INCOME" ? "+" : "-"}
                            {formatMoney(tx.amount, currency)}
                          </p>
                          <span className="text-[10px] font-medium uppercase tracking-wider text-[var(--text-secondary)]">
                            {tx.type}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </>
      ) : null}

      <TransactionModal
        open={txModalOpen}
        onClose={() => setTxModalOpen(false)}
        onSaved={loadDashboard}
      />
    </div>
  );
}
