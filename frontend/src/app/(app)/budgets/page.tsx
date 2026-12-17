"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Edit2, PiggyBank, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { ApiClientError } from "@/lib/api/client";
import { budgetsApi, categoriesApi } from "@/lib/api/endpoints";
import { getCurrentMonth } from "@/lib/formatters/date";
import {
  addMoneyStrings,
  formatMoney,
  isNegativeMoney,
} from "@/lib/formatters/money";
import { budgetFormSchema } from "@/lib/validators/forms";
import type { BudgetDto, CategoryDto } from "@/types/api";
import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { CategoryIcon, EmptyState, Skeleton } from "@/components/ui/feedback";
import { Input, Label, Select } from "@/components/ui/input";
import { ConfirmDialog, Modal } from "@/components/ui/modal";
import { MonthSelector } from "@/components/shared/month-selector";
import { cn } from "@/lib/utils";
import { z } from "zod";

type BudgetFormValues = z.infer<typeof budgetFormSchema>;

export default function BudgetsPage() {
  const { user } = useAuth();
  const currency = user?.currency || "INR";

  const [month, setMonth] = useState<string>(() => getCurrentMonth());
  const [budgets, setBudgets] = useState<BudgetDto[]>([]);
  const [expenseCategories, setExpenseCategories] = useState<CategoryDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingBudget, setEditingBudget] = useState<BudgetDto | null>(null);
  const [deletingBudget, setDeletingBudget] = useState<BudgetDto | null>(null);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<BudgetFormValues>({
    resolver: zodResolver(budgetFormSchema),
    defaultValues: { categoryId: "", month, amount: "" },
  });

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [budgetRes, catRes] = await Promise.all([
        budgetsApi.list(month),
        categoriesApi.list("EXPENSE"),
      ]);
      setBudgets(budgetRes.data);
      setExpenseCategories(catRes.data);
    } catch (err) {
      setError(
        err instanceof ApiClientError ? err.message : "Failed to load budgets."
      );
    } finally {
      setLoading(false);
    }
  }, [month]);

  useEffect(() => {
    let active = true;
    Promise.all([budgetsApi.list(month), categoriesApi.list("EXPENSE")])
      .then(([budgetRes, catRes]) => {
        if (active) {
          setBudgets(budgetRes.data);
          setExpenseCategories(catRes.data);
          setError(null);
        }
      })
      .catch((err) => {
        if (active) {
          setError(
            err instanceof ApiClientError
              ? err.message
              : "Failed to load budgets."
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

  const availableCategories = useMemo(() => {
    const usedIds = new Set(budgets.map((b) => b.category.id));
    return expenseCategories.filter((c) => !usedIds.has(c.id));
  }, [budgets, expenseCategories]);

  const openCreateModal = () => {
    setEditingBudget(null);
    setServerError(null);
    reset({
      categoryId: availableCategories[0]?.id || "",
      month,
      amount: "",
    });
    setModalOpen(true);
  };

  const openEditModal = (budget: BudgetDto) => {
    setEditingBudget(budget);
    setServerError(null);
    reset({
      categoryId: budget.category.id,
      month: budget.month,
      amount: budget.limit,
    });
    setModalOpen(true);
  };

  const onSubmit = async (values: BudgetFormValues) => {
    setServerError(null);
    try {
      if (editingBudget) {
        await budgetsApi.update(editingBudget.id, { amount: values.amount });
        toast.success("Budget updated");
      } else {
        await budgetsApi.create(values);
        toast.success("Budget created");
      }
      setModalOpen(false);
      await loadData();
    } catch (err) {
      setServerError(
        err instanceof ApiClientError ? err.message : "Failed to save budget."
      );
    }
  };

  const handleDelete = async () => {
    if (!deletingBudget) return;
    setDeleteLoading(true);
    try {
      await budgetsApi.remove(deletingBudget.id);
      toast.success("Budget removed");
      setDeletingBudget(null);
      await loadData();
    } catch (err) {
      toast.error(
        err instanceof ApiClientError ? err.message : "Failed to delete budget."
      );
    } finally {
      setDeleteLoading(false);
    }
  };

  const totalLimit = addMoneyStrings(budgets.map((b) => b.limit));
  const totalSpent = addMoneyStrings(budgets.map((b) => b.spent));

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[var(--text-primary)]">
            Budgets
          </h1>
          <p className="text-sm text-[var(--text-secondary)]">
            Monthly category spending limits backed by real expense aggregates.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <MonthSelector month={month} onChange={setMonth} />
          <Button
            type="button"
            variant="coral"
            onClick={openCreateModal}
            disabled={availableCategories.length === 0}
          >
            <Plus className="h-4 w-4" />
            Create Budget
          </Button>
        </div>
      </div>

      {/* Summary Bar */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Card>
          <CardContent>
            <p className="text-xs font-medium text-[var(--text-secondary)]">
              Total Budgeted ({month})
            </p>
            <p className="mt-1 text-xl font-bold tabular-nums text-[var(--text-primary)]">
              {formatMoney(totalLimit, currency)}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent>
            <p className="text-xs font-medium text-[var(--text-secondary)]">
              Total Spent in Budgeted Categories
            </p>
            <p className="mt-1 text-xl font-bold tabular-nums text-[var(--expense)]">
              {formatMoney(totalSpent, currency)}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent>
            <p className="text-xs font-medium text-[var(--text-secondary)]">
              Active Budgets
            </p>
            <p className="mt-1 text-xl font-bold tabular-nums text-[var(--text-primary)]">
              {budgets.length}
            </p>
          </CardContent>
        </Card>
      </div>

      {error ? (
        <Card className="border-red-500/30 bg-red-500/5 p-5">
          <p className="text-sm text-red-500">{error}</p>
        </Card>
      ) : null}

      {loading ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-44" />
          ))}
        </div>
      ) : budgets.length === 0 ? (
        <EmptyState
          icon={<PiggyBank className="h-6 w-6" />}
          title={`No budgets set for ${month}`}
          description="Create a monthly spending limit for an expense category like Food, Housing, or Transport to track utilization automatically."
          action={
            <Button variant="coral" onClick={openCreateModal}>
              <Plus className="h-4 w-4" />
              Create First Budget
            </Button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {budgets.map((b) => {
            const exceeded = b.percentage > 100;
            const nearLimit = b.percentage >= 80 && b.percentage <= 100;
            const statusLabel = exceeded
              ? "Exceeded"
              : nearLimit
                ? "Near limit"
                : "On track";

            return (
              <Card key={b.id}>
                <CardContent className="space-y-4">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-3">
                      <span
                        className="flex h-10 w-10 items-center justify-center rounded-xl text-white"
                        style={{ backgroundColor: b.category.color || "#6366F1" }}
                      >
                        <CategoryIcon name={b.category.icon} className="h-4 w-4" />
                      </span>
                      <div>
                        <h3 className="font-semibold text-[var(--text-primary)]">
                          {b.category.name}
                        </h3>
                        <span
                          className={cn(
                            "inline-flex rounded-full px-2 py-0.5 text-[11px] font-semibold",
                            exceeded
                              ? "bg-red-500/15 text-red-500"
                              : nearLimit
                                ? "bg-amber-500/15 text-amber-500"
                                : "bg-emerald-500/15 text-emerald-500"
                          )}
                        >
                          {statusLabel}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-1">
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        onClick={() => openEditModal(b)}
                        aria-label={`Edit ${b.category.name} budget`}
                      >
                        <Edit2 className="h-3.5 w-3.5" />
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="text-red-500 hover:bg-red-500/10"
                        onClick={() => setDeletingBudget(b)}
                        aria-label={`Delete ${b.category.name} budget`}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <div className="flex justify-between text-xs">
                      <span className="text-[var(--text-secondary)]">
                        Spent: {formatMoney(b.spent, currency)}
                      </span>
                      <span className="font-semibold tabular-nums text-[var(--text-primary)]">
                        {b.percentage.toFixed(1)}%
                      </span>
                    </div>

                    <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-white/10">
                      <div
                        className={cn(
                          "h-full rounded-full transition-all",
                          exceeded
                            ? "bg-red-500"
                            : nearLimit
                              ? "bg-amber-500"
                              : "bg-emerald-500"
                        )}
                        style={{ width: `${Math.min(100, b.percentage)}%` }}
                      />
                    </div>

                    <div className="flex items-center justify-between pt-1 text-xs tabular-nums">
                      <span className="text-[var(--text-secondary)]">
                        Limit: {formatMoney(b.limit, currency)}
                      </span>
                      <span
                        className={cn(
                          "font-semibold",
                          isNegativeMoney(b.remaining)
                            ? "text-red-500"
                            : "text-emerald-500"
                        )}
                      >
                        {isNegativeMoney(b.remaining)
                          ? `Over by ${formatMoney(b.remaining.slice(1), currency)}`
                          : `${formatMoney(b.remaining, currency)} left`}
                      </span>
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingBudget ? "Edit Budget" : "Create Monthly Budget"}
        description="Set a positive spending limit for an expense category."
      >
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
          {serverError ? (
            <div className="rounded-xl border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-500">
              {serverError}
            </div>
          ) : null}

          <div>
            <Label htmlFor="budget-category">Expense Category</Label>
            <Select
              id="budget-category"
              disabled={Boolean(editingBudget)}
              {...register("categoryId")}
            >
              {(editingBudget ? expenseCategories : availableCategories).map(
                (c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                )
              )}
            </Select>
            {errors.categoryId ? (
              <p className="mt-1 text-xs text-red-500">
                {errors.categoryId.message}
              </p>
            ) : null}
          </div>

          <div>
            <Label htmlFor="budget-month">Month</Label>
            <Input
              id="budget-month"
              type="month"
              disabled={Boolean(editingBudget)}
              {...register("month")}
            />
            {errors.month ? (
              <p className="mt-1 text-xs text-red-500">{errors.month.message}</p>
            ) : null}
          </div>

          <div>
            <Label htmlFor="budget-amount">Monthly Limit ({currency})</Label>
            <Input
              id="budget-amount"
              inputMode="decimal"
              placeholder="10000.00"
              {...register("amount")}
            />
            {errors.amount ? (
              <p className="mt-1 text-xs text-red-500">
                {errors.amount.message}
              </p>
            ) : null}
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setModalOpen(false)}
            >
              Cancel
            </Button>
            <Button type="submit" variant="coral" disabled={isSubmitting}>
              {isSubmitting
                ? "Saving..."
                : editingBudget
                  ? "Save Limit"
                  : "Create Budget"}
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deletingBudget)}
        onClose={() => setDeletingBudget(null)}
        onConfirm={handleDelete}
        loading={deleteLoading}
        title="Delete Budget"
        description={`Remove the ${deletingBudget?.month} budget for "${deletingBudget?.category.name}"? Transactions will remain untouched.`}
      />
    </div>
  );
}
