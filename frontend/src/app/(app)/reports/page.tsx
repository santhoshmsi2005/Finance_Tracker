"use client";

import React, { useCallback, useEffect, useState } from "react";
import { BarChart3, Download } from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { ApiClientError } from "@/lib/api/client";
import { reportsApi, transactionsApi } from "@/lib/api/endpoints";
import { formatMonthLabel, getCurrentMonth } from "@/lib/formatters/date";
import {
  formatCompactMoney,
  formatMoney,
  isNegativeMoney,
} from "@/lib/formatters/money";
import type { MonthlyReportData } from "@/types/api";
import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { EmptyState, Skeleton } from "@/components/ui/feedback";
import { MonthSelector } from "@/components/shared/month-selector";
import { cn } from "@/lib/utils";

export default function ReportsPage() {
  const { user } = useAuth();
  const [month, setMonth] = useState<string>(() => getCurrentMonth());
  const [report, setReport] = useState<MonthlyReportData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadReport = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await reportsApi.monthly(month);
      setReport(res.data);
    } catch (err) {
      setError(
        err instanceof ApiClientError
          ? err.message
          : "Failed to load monthly report."
      );
    } finally {
      setLoading(false);
    }
  }, [month]);

  useEffect(() => {
    let active = true;
    reportsApi
      .monthly(month)
      .then((res) => {
        if (active) {
          setReport(res.data);
          setError(null);
        }
      })
      .catch((err) => {
        if (active) {
          setError(
            err instanceof ApiClientError
              ? err.message
              : "Failed to load monthly report."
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

  const currency = report?.currency || user?.currency || "INR";

  const handleExportCsv = () => {
    const url = transactionsApi.exportCsvUrl({ month });
    window.open(url, "_blank", "noopener,noreferrer");
  };

  const dailyChartData =
    report?.dailySeries.map((d) => ({
      label: d.label,
      income: Number(d.income),
      expenses: Number(d.expenses),
    })) ?? [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[var(--text-primary)]">
            Monthly Reports
          </h1>
          <p className="text-sm text-[var(--text-secondary)]">
            Reporting period: {formatMonthLabel(month)} • Currency: {currency}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <MonthSelector month={month} onChange={setMonth} />
          <Button type="button" variant="outline" onClick={handleExportCsv}>
            <Download className="h-4 w-4" />
            Export CSV
          </Button>
        </div>
      </div>

      {error ? (
        <Card className="border-red-500/30 bg-red-500/5 p-5">
          <div className="flex items-center justify-between gap-3">
            <p className="text-sm text-red-500">{error}</p>
            <Button size="sm" variant="outline" onClick={loadReport}>
              Retry
            </Button>
          </div>
        </Card>
      ) : null}

      {loading ? (
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-24" />
            ))}
          </div>
          <Skeleton className="h-72 w-full" />
        </div>
      ) : report && report.summary.transactionCount === 0 ? (
        <EmptyState
          icon={<BarChart3 className="h-6 w-6" />}
          title={`No transactions in ${formatMonthLabel(month)}`}
          description="Select another month or record income and expenses to generate a monthly financial statement."
        />
      ) : report ? (
        <>
          {/* Summary Row */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Card>
              <CardContent>
                <p className="text-xs font-medium text-[var(--text-secondary)]">
                  Total Income
                </p>
                <p className="mt-1 text-xl font-bold tabular-nums text-[var(--income)]">
                  +{formatMoney(report.summary.totalIncome, currency)}
                </p>
              </CardContent>
            </Card>
            <Card>
              <CardContent>
                <p className="text-xs font-medium text-[var(--text-secondary)]">
                  Total Expenses
                </p>
                <p className="mt-1 text-xl font-bold tabular-nums text-[var(--expense)]">
                  -{formatMoney(report.summary.totalExpenses, currency)}
                </p>
              </CardContent>
            </Card>
            <Card>
              <CardContent>
                <p className="text-xs font-medium text-[var(--text-secondary)]">
                  Net Savings
                </p>
                <p
                  className={cn(
                    "mt-1 text-xl font-bold tabular-nums",
                    isNegativeMoney(report.summary.netSavings)
                      ? "text-[var(--expense)]"
                      : "text-[var(--income)]"
                  )}
                >
                  {formatMoney(report.summary.netSavings, currency)}
                </p>
              </CardContent>
            </Card>
            <Card>
              <CardContent>
                <p className="text-xs font-medium text-[var(--text-secondary)]">
                  Savings Rate & Volume
                </p>
                <p className="mt-1 text-xl font-bold tabular-nums text-[var(--text-primary)]">
                  {report.summary.savingsRate}%{" "}
                  <span className="text-xs font-normal text-[var(--text-secondary)]">
                    ({report.summary.transactionCount} tx)
                  </span>
                </p>
              </CardContent>
            </Card>
          </div>

          {/* Daily Income vs Expense Bar Chart */}
          <Card>
            <CardContent>
              <div className="mb-4">
                <h2 className="text-base font-semibold text-[var(--text-primary)]">
                  Daily Cashflow ({formatMonthLabel(month)})
                </h2>
                <p className="text-xs text-[var(--text-secondary)]">
                  Day-by-day income vs expense activity
                </p>
              </div>
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={dailyChartData}
                    margin={{ top: 8, right: 8, left: -12, bottom: 0 }}
                  >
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
                      formatter={(val: unknown) =>
                        formatMoney(Number(val ?? 0).toFixed(2), currency)
                      }
                    />
                    <Bar
                      dataKey="income"
                      name="Income"
                      fill="#34D399"
                      radius={[4, 4, 0, 0]}
                    />
                    <Bar
                      dataKey="expenses"
                      name="Expenses"
                      fill="#F47C6A"
                      radius={[4, 4, 0, 0]}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>

          {/* Breakdown Tables */}
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
            <Card>
              <CardContent className="space-y-3">
                <h2 className="text-base font-semibold text-[var(--text-primary)]">
                  Category Expense Breakdown
                </h2>
                {report.categoryTotals.expenses.length === 0 ? (
                  <p className="text-xs text-[var(--text-secondary)]">
                    No expenses recorded this month.
                  </p>
                ) : (
                  <div className="divide-y divide-[var(--border-subtle)] text-sm">
                    {report.categoryTotals.expenses.map((cat) => (
                      <div
                        key={cat.categoryId}
                        className="flex items-center justify-between py-2.5"
                      >
                        <div className="flex items-center gap-2.5">
                          <span
                            className="h-3 w-3 rounded-full"
                            style={{ backgroundColor: cat.color || "#6366F1" }}
                          />
                          <span className="font-medium text-[var(--text-primary)]">
                            {cat.name}
                          </span>
                          <span className="text-xs text-[var(--text-secondary)]">
                            ({cat.count})
                          </span>
                        </div>
                        <div className="flex items-center gap-3 tabular-nums">
                          <span className="text-xs text-[var(--text-secondary)]">
                            {cat.percentage.toFixed(1)}%
                          </span>
                          <span className="font-semibold text-[var(--text-primary)]">
                            {formatMoney(cat.amount, currency)}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardContent className="space-y-3">
                <h2 className="text-base font-semibold text-[var(--text-primary)]">
                  Payment Method Summary
                </h2>
                <div className="divide-y divide-[var(--border-subtle)] text-sm">
                  {report.paymentMethodBreakdown.map((pm) => (
                    <div
                      key={pm.paymentMethod}
                      className="flex items-center justify-between py-2.5"
                    >
                      <div>
                        <p className="font-medium text-[var(--text-primary)]">
                          {pm.paymentMethod.replace("_", " ")}
                        </p>
                        <p className="text-xs text-[var(--text-secondary)]">
                          {pm.count} transaction(s)
                        </p>
                      </div>
                      <div className="text-right text-xs tabular-nums">
                        <p className="text-[var(--income)]">
                          In: {formatMoney(pm.income, currency)}
                        </p>
                        <p className="text-[var(--expense)]">
                          Out: {formatMoney(pm.expenses, currency)}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>
        </>
      ) : null}
    </div>
  );
}
