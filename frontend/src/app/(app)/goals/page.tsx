"use client";

import React, { useCallback, useEffect, useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  Calendar,
  Coins,
  Edit2,
  Plus,
  Target,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { ApiClientError } from "@/lib/api/client";
import { goalsApi } from "@/lib/api/endpoints";
import { formatDisplayDate, getTodayDate } from "@/lib/formatters/date";
import { formatMoney } from "@/lib/formatters/money";
import {
  goalContributionFormSchema,
  goalFormSchema,
} from "@/lib/validators/forms";
import type { GoalContributionDto, GoalDto } from "@/types/api";
import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { CategoryIcon, EmptyState, Skeleton } from "@/components/ui/feedback";
import { Input, Label, Select } from "@/components/ui/input";
import { ConfirmDialog, Modal } from "@/components/ui/modal";
import { cn } from "@/lib/utils";
import { z } from "zod";

type GoalFormValues = z.infer<typeof goalFormSchema>;
type ContributionFormValues = z.infer<typeof goalContributionFormSchema>;

const GOAL_ICONS = ["target", "shield-check", "home", "plane", "graduation-cap", "car", "gift"];
const GOAL_COLORS = ["#6366F1", "#22C55E", "#F59E0B", "#8B5CF6", "#F47C6A", "#06B6D4"];

export default function GoalsPage() {
  const { user } = useAuth();
  const currency = user?.currency || "INR";

  const [goals, setGoals] = useState<GoalDto[]>([]);
  const [loading, setLoading] = useState(true);

  const [goalModalOpen, setGoalModalOpen] = useState(false);
  const [editingGoal, setEditingGoal] = useState<GoalDto | null>(null);
  const [deletingGoal, setDeletingGoal] = useState<GoalDto | null>(null);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);

  // Contributions drawer/modal
  const [activeGoal, setActiveGoal] = useState<GoalDto | null>(null);
  const [contributions, setContributions] = useState<GoalContributionDto[]>([]);
  const [contribLoading, setContribLoading] = useState(false);
  const [contribError, setContribError] = useState<string | null>(null);

  const goalForm = useForm<GoalFormValues>({
    resolver: zodResolver(goalFormSchema),
    defaultValues: {
      name: "",
      icon: "target",
      color: "#6366F1",
      targetAmount: "",
      currentAmount: "0.00",
      targetDate: "",
    },
  });

  const selectedGoalColor = useWatch({
    control: goalForm.control,
    name: "color",
  });

  const contribForm = useForm<ContributionFormValues>({
    resolver: zodResolver(goalContributionFormSchema),
    defaultValues: {
      amount: "",
      date: getTodayDate(),
      note: "",
    },
  });

  const loadGoals = useCallback(async () => {
    setLoading(true);
    try {
      const res = await goalsApi.list();
      setGoals(res.data);
    } catch (err) {
      toast.error(
        err instanceof ApiClientError ? err.message : "Failed to load goals."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    goalsApi
      .list()
      .then((res) => {
        if (active) setGoals(res.data);
      })
      .catch((err) => {
        if (active) {
          toast.error(
            err instanceof ApiClientError ? err.message : "Failed to load goals."
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const openCreateModal = () => {
    setEditingGoal(null);
    setServerError(null);
    goalForm.reset({
      name: "",
      icon: "target",
      color: "#6366F1",
      targetAmount: "",
      currentAmount: "0.00",
      targetDate: "",
    });
    setGoalModalOpen(true);
  };

  const openEditModal = (goal: GoalDto) => {
    setEditingGoal(goal);
    setServerError(null);
    goalForm.reset({
      name: goal.name,
      icon: goal.icon || "target",
      color: goal.color || "#6366F1",
      targetAmount: goal.targetAmount,
      currentAmount: goal.currentAmount,
      targetDate: goal.targetDate || "",
    });
    setGoalModalOpen(true);
  };

  const onSaveGoal = async (values: GoalFormValues) => {
    setServerError(null);
    try {
      const payload = {
        name: values.name,
        icon: values.icon || "target",
        color: values.color || "#6366F1",
        targetAmount: values.targetAmount,
        currentAmount: values.currentAmount,
        targetDate: values.targetDate || null,
      };
      if (editingGoal) {
        await goalsApi.update(editingGoal.id, payload);
        toast.success("Savings goal updated");
      } else {
        await goalsApi.create(payload);
        toast.success("Savings goal created");
      }
      setGoalModalOpen(false);
      await loadGoals();
    } catch (err) {
      setServerError(
        err instanceof ApiClientError ? err.message : "Failed to save goal."
      );
    }
  };

  const handleDeleteGoal = async () => {
    if (!deletingGoal) return;
    setDeleteLoading(true);
    try {
      await goalsApi.remove(deletingGoal.id);
      toast.success("Savings goal deleted");
      setDeletingGoal(null);
      await loadGoals();
    } catch (err) {
      toast.error(
        err instanceof ApiClientError ? err.message : "Failed to delete goal."
      );
    } finally {
      setDeleteLoading(false);
    }
  };

  const openContributions = async (goal: GoalDto) => {
    setActiveGoal(goal);
    setContribError(null);
    contribForm.reset({ amount: "", date: getTodayDate(), note: "" });
    setContribLoading(true);
    try {
      const res = await goalsApi.listContributions(goal.id);
      setContributions(res.data);
    } catch (err) {
      toast.error(
        err instanceof ApiClientError
          ? err.message
          : "Failed to load contributions."
      );
    } finally {
      setContribLoading(false);
    }
  };

  const onAddContribution = async (values: ContributionFormValues) => {
    if (!activeGoal) return;
    setContribError(null);
    try {
      const res = await goalsApi.addContribution(activeGoal.id, {
        amount: values.amount,
        date: values.date,
        note: values.note || null,
      });
      toast.success("Contribution recorded");
      setActiveGoal(res.data.goal);
      setContributions((prev) => [res.data.contribution, ...prev]);
      contribForm.reset({ amount: "", date: getTodayDate(), note: "" });
      await loadGoals();
    } catch (err) {
      setContribError(
        err instanceof ApiClientError
          ? err.message
          : "Failed to record contribution."
      );
    }
  };

  const onDeleteContribution = async (contributionId: string) => {
    if (!activeGoal) return;
    try {
      const res = await goalsApi.removeContribution(
        activeGoal.id,
        contributionId
      );
      toast.success("Contribution removed");
      setActiveGoal(res.data.goal);
      setContributions((prev) => prev.filter((c) => c.id !== contributionId));
      await loadGoals();
    } catch (err) {
      toast.error(
        err instanceof ApiClientError
          ? err.message
          : "Failed to remove contribution."
      );
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[var(--text-primary)]">
            Savings Goals
          </h1>
          <p className="text-sm text-[var(--text-secondary)]">
            Track savings milestones and log manual contributions (recorded in tracker, not actual bank transfers).
          </p>
        </div>

        <Button type="button" variant="coral" onClick={openCreateModal}>
          <Plus className="h-4 w-4" />
          New Goal
        </Button>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-52" />
          ))}
        </div>
      ) : goals.length === 0 ? (
        <EmptyState
          icon={<Target className="h-6 w-6" />}
          title="No savings goals yet"
          description="Set your first savings target such as an Emergency Fund, Travel Fund, or Home Downpayment."
          action={
            <Button variant="coral" onClick={openCreateModal}>
              <Plus className="h-4 w-4" />
              Create First Goal
            </Button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {goals.map((goal) => {
            const completed = goal.percentage >= 100;
            return (
              <Card key={goal.id}>
                <CardContent className="space-y-4">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-3">
                      <span
                        className="flex h-10 w-10 items-center justify-center rounded-xl text-white"
                        style={{ backgroundColor: goal.color || "#6366F1" }}
                      >
                        <CategoryIcon name={goal.icon} className="h-4 w-4" />
                      </span>
                      <div>
                        <h3 className="font-semibold text-[var(--text-primary)]">
                          {goal.name}
                        </h3>
                        <span
                          className={cn(
                            "inline-flex rounded-full px-2 py-0.5 text-[11px] font-semibold",
                            completed
                              ? "bg-emerald-500/15 text-emerald-500"
                              : "bg-indigo-500/15 text-indigo-500 dark:text-indigo-300"
                          )}
                        >
                          {completed ? "Completed" : "In progress"}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-1">
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        onClick={() => openEditModal(goal)}
                        aria-label={`Edit ${goal.name}`}
                      >
                        <Edit2 className="h-3.5 w-3.5" />
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="text-red-500 hover:bg-red-500/10"
                        onClick={() => setDeletingGoal(goal)}
                        aria-label={`Delete ${goal.name}`}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <div className="flex items-baseline justify-between text-xs tabular-nums">
                      <span className="font-semibold text-[var(--text-primary)]">
                        {formatMoney(goal.currentAmount, currency)}
                      </span>
                      <span className="text-[var(--text-secondary)]">
                        of {formatMoney(goal.targetAmount, currency)}
                      </span>
                    </div>

                    <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-white/10">
                      <div
                        className="h-full rounded-full transition-all"
                        style={{
                          width: `${Math.min(100, goal.percentage)}%`,
                          backgroundColor: goal.color || "#6366F1",
                        }}
                      />
                    </div>

                    <div className="flex items-center justify-between text-xs">
                      <span className="text-[var(--text-secondary)] tabular-nums">
                        Remaining: {formatMoney(goal.remainingAmount, currency)}
                      </span>
                      <span className="font-bold tabular-nums text-[var(--text-primary)]">
                        {goal.percentage.toFixed(1)}%
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between border-t border-[var(--border-subtle)] pt-3">
                    <span className="inline-flex items-center gap-1.5 text-xs text-[var(--text-secondary)]">
                      <Calendar className="h-3.5 w-3.5" />
                      {goal.targetDate
                        ? `Target ${formatDisplayDate(goal.targetDate)}`
                        : "No target date"}
                    </span>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => openContributions(goal)}
                    >
                      <Coins className="h-3.5 w-3.5" />
                      Contributions
                    </Button>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {/* Goal Create/Edit Modal */}
      <Modal
        open={goalModalOpen}
        onClose={() => setGoalModalOpen(false)}
        title={editingGoal ? "Edit Savings Goal" : "Create Savings Goal"}
        description="Recorded amounts are personal tracking figures, not live bank balances."
      >
        <form
          onSubmit={goalForm.handleSubmit(onSaveGoal)}
          className="space-y-4"
          noValidate
        >
          {serverError ? (
            <div className="rounded-xl border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-500">
              {serverError}
            </div>
          ) : null}

          <div>
            <Label htmlFor="goal-name">Goal Name</Label>
            <Input
              id="goal-name"
              placeholder="e.g., Emergency Fund"
              {...goalForm.register("name")}
            />
            {goalForm.formState.errors.name ? (
              <p className="mt-1 text-xs text-red-500">
                {goalForm.formState.errors.name.message}
              </p>
            ) : null}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <Label htmlFor="goal-target">Target Amount ({currency})</Label>
              <Input
                id="goal-target"
                inputMode="decimal"
                placeholder="100000.00"
                {...goalForm.register("targetAmount")}
              />
              {goalForm.formState.errors.targetAmount ? (
                <p className="mt-1 text-xs text-red-500">
                  {goalForm.formState.errors.targetAmount.message}
                </p>
              ) : null}
            </div>

            <div>
              <Label htmlFor="goal-current">
                Current Saved ({currency})
              </Label>
              <Input
                id="goal-current"
                inputMode="decimal"
                placeholder="0.00"
                {...goalForm.register("currentAmount")}
              />
              {goalForm.formState.errors.currentAmount ? (
                <p className="mt-1 text-xs text-red-500">
                  {goalForm.formState.errors.currentAmount.message}
                </p>
              ) : null}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <Label htmlFor="goal-date">Target Date (optional)</Label>
              <Input
                id="goal-date"
                type="date"
                {...goalForm.register("targetDate")}
              />
            </div>

            <div>
              <Label htmlFor="goal-icon">Icon</Label>
              <Select id="goal-icon" {...goalForm.register("icon")}>
                {GOAL_ICONS.map((icon) => (
                  <option key={icon} value={icon}>
                    {icon}
                  </option>
                ))}
              </Select>
            </div>
          </div>

          <div>
            <Label>Accent Color</Label>
            <div className="flex gap-2">
              {GOAL_COLORS.map((hex) => (
                <button
                  key={hex}
                  type="button"
                  onClick={() => goalForm.setValue("color", hex)}
                  aria-label={`Color ${hex}`}
                  className={cn(
                    "h-7 w-7 rounded-full border-2",
                    selectedGoalColor === hex
                      ? "scale-110 border-white ring-2 ring-[#F47C6A]"
                      : "border-transparent"
                  )}
                  style={{ backgroundColor: hex }}
                />
              ))}
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setGoalModalOpen(false)}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="coral"
              disabled={goalForm.formState.isSubmitting}
            >
              {goalForm.formState.isSubmitting
                ? "Saving..."
                : editingGoal
                  ? "Save Changes"
                  : "Create Goal"}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Contributions Modal */}
      <Modal
        open={Boolean(activeGoal)}
        onClose={() => setActiveGoal(null)}
        title={`Contributions — ${activeGoal?.name ?? ""}`}
        description="Log manual tracker contributions (not real bank transfers). Adding or removing updates the goal total atomically."
      >
        {activeGoal ? (
          <div className="space-y-5">
            <div className="rounded-xl bg-[var(--bg-card-subtle)] p-3 text-xs">
              <div className="flex justify-between font-semibold tabular-nums">
                <span>
                  Saved: {formatMoney(activeGoal.currentAmount, currency)}
                </span>
                <span>
                  Target: {formatMoney(activeGoal.targetAmount, currency)} (
                  {activeGoal.percentage.toFixed(1)}%)
                </span>
              </div>
            </div>

            <form
              onSubmit={contribForm.handleSubmit(onAddContribution)}
              className="space-y-3 rounded-xl border border-[var(--border-subtle)] p-3.5"
              noValidate
            >
              <p className="text-xs font-semibold text-[var(--text-primary)]">
                Record New Contribution
              </p>
              {contribError ? (
                <p className="text-xs text-red-500">{contribError}</p>
              ) : null}

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <Label htmlFor="contrib-amount">Amount ({currency})</Label>
                  <Input
                    id="contrib-amount"
                    inputMode="decimal"
                    placeholder="5000.00"
                    {...contribForm.register("amount")}
                  />
                  {contribForm.formState.errors.amount ? (
                    <p className="mt-1 text-xs text-red-500">
                      {contribForm.formState.errors.amount.message}
                    </p>
                  ) : null}
                </div>
                <div>
                  <Label htmlFor="contrib-date">Date</Label>
                  <Input
                    id="contrib-date"
                    type="date"
                    {...contribForm.register("date")}
                  />
                </div>
              </div>

              <div>
                <Label htmlFor="contrib-note">Note (optional)</Label>
                <Input
                  id="contrib-note"
                  placeholder="e.g., December savings allocation"
                  {...contribForm.register("note")}
                />
              </div>

              <Button
                type="submit"
                size="sm"
                variant="coral"
                disabled={contribForm.formState.isSubmitting}
              >
                {contribForm.formState.isSubmitting
                  ? "Recording..."
                  : "Add Contribution"}
              </Button>
            </form>

            <div className="space-y-2">
              <p className="text-xs font-semibold text-[var(--text-secondary)]">
                Contribution History
              </p>
              {contribLoading ? (
                <Skeleton className="h-20 w-full" />
              ) : contributions.length === 0 ? (
                <p className="text-xs text-[var(--text-secondary)]">
                  No contributions logged yet.
                </p>
              ) : (
                <div className="max-h-56 divide-y divide-[var(--border-subtle)] overflow-y-auto rounded-xl border border-[var(--border-subtle)]">
                  {contributions.map((c) => (
                    <div
                      key={c.id}
                      className="flex items-center justify-between gap-3 px-3 py-2.5 text-xs"
                    >
                      <div>
                        <p className="font-semibold tabular-nums text-[var(--income)]">
                          +{formatMoney(c.amount, currency)}
                        </p>
                        <p className="text-[11px] text-[var(--text-secondary)]">
                          {formatDisplayDate(c.date)}
                          {c.note ? ` • ${c.note}` : ""}
                        </p>
                      </div>
                      <Button
                        type="button"
                        size="icon"
                        variant="ghost"
                        className="h-7 w-7 text-red-500 hover:bg-red-500/10"
                        onClick={() => onDeleteContribution(c.id)}
                        aria-label="Remove contribution"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        ) : null}
      </Modal>

      <ConfirmDialog
        open={Boolean(deletingGoal)}
        onClose={() => setDeletingGoal(null)}
        onConfirm={handleDeleteGoal}
        loading={deleteLoading}
        title="Delete Savings Goal"
        description={`Delete "${deletingGoal?.name}" and its recorded contribution history?`}
      />
    </div>
  );
}
