"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { ArrowDownLeft, ArrowUpRight } from "lucide-react";
import { ApiClientError } from "@/lib/api/client";
import { categoriesApi, transactionsApi } from "@/lib/api/endpoints";
import { getTodayDate } from "@/lib/formatters/date";
import { transactionFormSchema } from "@/lib/validators/forms";
import type { CategoryDto, TransactionDto } from "@/types/api";
import { Button } from "@/components/ui/button";
import { Input, Label, Select, Textarea } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";
import { cn } from "@/lib/utils";
import { z } from "zod";

type TransactionFormValues = z.infer<typeof transactionFormSchema>;

interface TransactionModalProps {
  open: boolean;
  onClose: () => void;
  onSaved: () => void | Promise<void>;
  initialTransaction?: TransactionDto | null;
  categories?: CategoryDto[];
}

export function TransactionModal({
  open,
  onClose,
  onSaved,
  initialTransaction,
  categories: providedCategories,
}: TransactionModalProps) {
  const [fetchedCategories, setFetchedCategories] = useState<CategoryDto[]>([]);
  const [serverError, setServerError] = useState<string | null>(null);

  const categories = useMemo(
    () =>
      providedCategories && providedCategories.length > 0
        ? providedCategories
        : fetchedCategories,
    [providedCategories, fetchedCategories]
  );

  const isEdit = Boolean(initialTransaction);

  const {
    register,
    handleSubmit,
    control,
    setValue,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<TransactionFormValues>({
    resolver: zodResolver(transactionFormSchema),
    defaultValues: {
      type: "EXPENSE",
      title: "",
      amount: "",
      categoryId: "",
      date: getTodayDate(),
      paymentMethod: "UPI",
      description: "",
      notes: "",
    },
  });

  const selectedType = useWatch({ control, name: "type" });
  const selectedCategoryId = useWatch({ control, name: "categoryId" });

  useEffect(() => {
    if ((providedCategories && providedCategories.length > 0) || !open) return;
    let active = true;
    categoriesApi
      .list()
      .then((res) => {
        if (active) setFetchedCategories(res.data);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [open, providedCategories]);

  useEffect(() => {
    if (!open) return;
    if (initialTransaction) {
      reset({
        type: initialTransaction.type,
        title: initialTransaction.title,
        amount: initialTransaction.amount,
        categoryId: initialTransaction.category.id,
        date: initialTransaction.date,
        paymentMethod: initialTransaction.paymentMethod,
        description: initialTransaction.description ?? "",
        notes: initialTransaction.notes ?? "",
      });
    } else {
      reset({
        type: "EXPENSE",
        title: "",
        amount: "",
        categoryId: "",
        date: getTodayDate(),
        paymentMethod: "UPI",
        description: "",
        notes: "",
      });
    }
  }, [open, initialTransaction, reset]);

  const filteredCategories = useMemo(
    () => categories.filter((c) => c.type === selectedType),
    [categories, selectedType]
  );

  // When transaction type changes, ensure selected category matches that type
  useEffect(() => {
    if (!open || filteredCategories.length === 0) return;
    const stillValid = filteredCategories.some(
      (c) => c.id === selectedCategoryId
    );
    if (!stillValid) {
      setValue("categoryId", filteredCategories[0].id, {
        shouldValidate: false,
      });
    }
  }, [open, filteredCategories, selectedCategoryId, setValue]);

  const onSubmit = async (values: TransactionFormValues) => {
    setServerError(null);
    try {
      const payload = {
        type: values.type,
        title: values.title,
        amount: values.amount,
        categoryId: values.categoryId,
        date: values.date,
        paymentMethod: values.paymentMethod,
        description: values.description || null,
        notes: values.notes || null,
      };

      if (initialTransaction) {
        await transactionsApi.update(initialTransaction.id, payload);
        toast.success("Transaction updated");
      } else {
        await transactionsApi.create(payload);
        toast.success("Transaction recorded");
      }
      await onSaved();
      onClose();
    } catch (err) {
      if (err instanceof ApiClientError) {
        setServerError(err.message);
        if (err.fieldErrors) {
          for (const [field, messages] of Object.entries(err.fieldErrors)) {
            if (messages[0]) {
              setError(field as keyof TransactionFormValues, {
                message: messages[0],
              });
            }
          }
        }
      } else {
        setServerError("Failed to save transaction. Please try again.");
      }
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={isEdit ? "Edit Transaction" : "Add Transaction"}
      description="Record an income or expense entry with an exact calendar date and category."
    >
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        {serverError ? (
          <div className="rounded-xl border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-600 dark:text-red-300">
            {serverError}
          </div>
        ) : null}

        <div>
          <Label>Transaction Type</Label>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setValue("type", "EXPENSE")}
              className={cn(
                "flex items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-sm font-medium transition-all",
                selectedType === "EXPENSE"
                  ? "border-red-500 bg-red-500/10 text-red-600 dark:text-red-300"
                  : "border-[var(--border-subtle)] text-[var(--text-secondary)] hover:bg-slate-50 dark:hover:bg-white/5"
              )}
            >
              <ArrowUpRight className="h-4 w-4" />
              Expense
            </button>
            <button
              type="button"
              onClick={() => setValue("type", "INCOME")}
              className={cn(
                "flex items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-sm font-medium transition-all",
                selectedType === "INCOME"
                  ? "border-emerald-500 bg-emerald-500/10 text-emerald-600 dark:text-emerald-300"
                  : "border-[var(--border-subtle)] text-[var(--text-secondary)] hover:bg-slate-50 dark:hover:bg-white/5"
              )}
            >
              <ArrowDownLeft className="h-4 w-4" />
              Income
            </button>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <Label htmlFor="tx-title">Title *</Label>
            <Input
              id="tx-title"
              placeholder={
                selectedType === "INCOME" ? "e.g., Monthly Salary" : "e.g., Groceries"
              }
              {...register("title")}
            />
            {errors.title ? (
              <p className="mt-1 text-xs text-red-500">{errors.title.message}</p>
            ) : null}
          </div>

          <div>
            <Label htmlFor="tx-amount">Amount *</Label>
            <Input
              id="tx-amount"
              inputMode="decimal"
              placeholder="0.00"
              {...register("amount")}
            />
            {errors.amount ? (
              <p className="mt-1 text-xs text-red-500">{errors.amount.message}</p>
            ) : null}
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <Label htmlFor="tx-category">Category *</Label>
            <Select id="tx-category" {...register("categoryId")}>
              <option value="">Select category</option>
              {filteredCategories.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.name}
                </option>
              ))}
            </Select>
            {errors.categoryId ? (
              <p className="mt-1 text-xs text-red-500">
                {errors.categoryId.message}
              </p>
            ) : null}
          </div>

          <div>
            <Label htmlFor="tx-date">Date *</Label>
            <Input id="tx-date" type="date" {...register("date")} />
            {errors.date ? (
              <p className="mt-1 text-xs text-red-500">{errors.date.message}</p>
            ) : null}
          </div>
        </div>

        <div>
          <Label htmlFor="tx-method">Payment Method</Label>
          <Select id="tx-method" {...register("paymentMethod")}>
            <option value="UPI">UPI</option>
            <option value="CARD">Card</option>
            <option value="BANK_TRANSFER">Bank Transfer</option>
            <option value="CASH">Cash</option>
            <option value="OTHER">Other</option>
          </Select>
        </div>

        <div>
          <Label htmlFor="tx-description">Description</Label>
          <Input
            id="tx-description"
            placeholder="Optional short summary"
            {...register("description")}
          />
          {errors.description ? (
            <p className="mt-1 text-xs text-red-500">
              {errors.description.message}
            </p>
          ) : null}
        </div>

        <div>
          <Label htmlFor="tx-notes">Notes</Label>
          <Textarea
            id="tx-notes"
            placeholder="Optional notes..."
            {...register("notes")}
          />
          {errors.notes ? (
            <p className="mt-1 text-xs text-red-500">{errors.notes.message}</p>
          ) : null}
        </div>

        <div className="flex items-center justify-end gap-3 pt-2">
          <Button
            type="button"
            variant="outline"
            onClick={onClose}
            disabled={isSubmitting}
          >
            Cancel
          </Button>
          <Button type="submit" variant="coral" disabled={isSubmitting}>
            {isSubmitting
              ? "Saving..."
              : isEdit
                ? "Save Changes"
                : "Add Transaction"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
