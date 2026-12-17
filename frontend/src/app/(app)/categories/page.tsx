"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Edit2, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { ApiClientError } from "@/lib/api/client";
import { categoriesApi } from "@/lib/api/endpoints";
import { categoryFormSchema } from "@/lib/validators/forms";
import type { CategoryDto, TransactionType } from "@/types/api";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { CategoryIcon, Skeleton } from "@/components/ui/feedback";
import { Input, Label, Select } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";
import { z } from "zod";

type CategoryFormValues = z.infer<typeof categoryFormSchema>;

const ICON_OPTIONS = [
  "tag",
  "home",
  "utensils",
  "car",
  "zap",
  "heart-pulse",
  "shopping-bag",
  "film",
  "graduation-cap",
  "briefcase",
  "laptop",
  "trending-up",
  "gift",
  "wallet",
];

const COLOR_OPTIONS = [
  "#6366F1",
  "#F47C6A",
  "#16A34A",
  "#F59E0B",
  "#8B5CF6",
  "#3B82F6",
  "#EC4899",
  "#14B8A6",
  "#EF4444",
];

export default function CategoriesPage() {
  const [categories, setCategories] = useState<CategoryDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingCat, setEditingCat] = useState<CategoryDto | null>(null);
  const [serverError, setServerError] = useState<string | null>(null);

  // Safe deletion & reassignment state
  const [deletingCat, setDeletingCat] = useState<CategoryDto | null>(null);
  const [reassignTargetId, setReassignTargetId] = useState("");
  const [deleteLoading, setDeleteLoading] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    control,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<CategoryFormValues>({
    resolver: zodResolver(categoryFormSchema),
    defaultValues: {
      name: "",
      type: "EXPENSE",
      icon: "tag",
      color: "#6366F1",
    },
  });

  const selectedColor = useWatch({ control, name: "color" });

  const loadCategories = useCallback(async () => {
    setLoading(true);
    try {
      const res = await categoriesApi.list();
      setCategories(res.data);
    } catch (err) {
      toast.error(
        err instanceof ApiClientError
          ? err.message
          : "Failed to load categories."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    categoriesApi
      .list()
      .then((res) => {
        if (active) setCategories(res.data);
      })
      .catch((err) => {
        if (active) {
          toast.error(
            err instanceof ApiClientError
              ? err.message
              : "Failed to load categories."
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

  const incomeCategories = useMemo(
    () => categories.filter((c) => c.type === "INCOME"),
    [categories]
  );
  const expenseCategories = useMemo(
    () => categories.filter((c) => c.type === "EXPENSE"),
    [categories]
  );

  const openCreateModal = (defaultType: TransactionType = "EXPENSE") => {
    setEditingCat(null);
    setServerError(null);
    reset({
      name: "",
      type: defaultType,
      icon: "tag",
      color: defaultType === "INCOME" ? "#16A34A" : "#6366F1",
    });
    setModalOpen(true);
  };

  const openEditModal = (cat: CategoryDto) => {
    setEditingCat(cat);
    setServerError(null);
    reset({
      name: cat.name,
      type: cat.type,
      icon: cat.icon || "tag",
      color: cat.color || "#6366F1",
    });
    setModalOpen(true);
  };

  const onSubmit = async (values: CategoryFormValues) => {
    setServerError(null);
    try {
      if (editingCat) {
        await categoriesApi.update(editingCat.id, {
          name: values.name,
          icon: values.icon || "tag",
          color: values.color || "#6366F1",
        });
        toast.success("Category updated");
      } else {
        await categoriesApi.create({
          name: values.name,
          type: values.type,
          icon: values.icon || "tag",
          color: values.color || "#6366F1",
        });
        toast.success("Category created");
      }
      setModalOpen(false);
      await loadCategories();
    } catch (err) {
      setServerError(
        err instanceof ApiClientError ? err.message : "Failed to save category."
      );
    }
  };

  const openDeleteDialog = (cat: CategoryDto) => {
    setDeletingCat(cat);
    const sameTypeAlternatives = categories.filter(
      (c) => c.type === cat.type && c.id !== cat.id
    );
    setReassignTargetId(sameTypeAlternatives[0]?.id || "");
  };

  const handleConfirmDelete = async () => {
    if (!deletingCat) return;
    const needsReassign =
      deletingCat.transactionCount > 0 || deletingCat.budgetCount > 0;

    setDeleteLoading(true);
    try {
      await categoriesApi.remove(
        deletingCat.id,
        needsReassign ? reassignTargetId : undefined
      );
      toast.success(
        needsReassign
          ? "Category deleted and linked records reassigned"
          : "Category deleted"
      );
      setDeletingCat(null);
      await loadCategories();
    } catch (err) {
      toast.error(
        err instanceof ApiClientError
          ? err.message
          : "Failed to delete category."
      );
    } finally {
      setDeleteLoading(false);
    }
  };

  const renderSection = (
    title: string,
    items: CategoryDto[],
    type: TransactionType
  ) => (
    <Card>
      <CardContent className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-base font-semibold text-[var(--text-primary)]">
              {title}
            </h2>
            <p className="text-xs text-[var(--text-secondary)]">
              {items.length} categor{items.length === 1 ? "y" : "ies"}
            </p>
          </div>
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => openCreateModal(type)}
          >
            <Plus className="h-3.5 w-3.5" />
            Add {type === "INCOME" ? "Income" : "Expense"}
          </Button>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((cat) => (
            <div
              key={cat.id}
              className="flex items-center justify-between gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card-subtle)] p-3.5"
            >
              <div className="flex items-center gap-3 truncate">
                <span
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-white"
                  style={{ backgroundColor: cat.color || "#6366F1" }}
                >
                  <CategoryIcon name={cat.icon} />
                </span>
                <div className="truncate">
                  <p className="truncate text-sm font-semibold text-[var(--text-primary)]">
                    {cat.name}
                  </p>
                  <p className="text-[11px] text-[var(--text-secondary)]">
                    {cat.transactionCount} tx • {cat.budgetCount} budget(s)
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1">
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  onClick={() => openEditModal(cat)}
                  aria-label={`Edit ${cat.name}`}
                >
                  <Edit2 className="h-3.5 w-3.5" />
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="text-red-500 hover:bg-red-500/10"
                  onClick={() => openDeleteDialog(cat)}
                  aria-label={`Delete ${cat.name}`}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </Button>
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );

  const deleteAlternatives = deletingCat
    ? categories.filter(
        (c) => c.type === deletingCat.type && c.id !== deletingCat.id
      )
    : [];
  const deletingHasLinks = Boolean(
    deletingCat &&
      (deletingCat.transactionCount > 0 || deletingCat.budgetCount > 0)
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[var(--text-primary)]">
            Categories
          </h1>
          <p className="text-sm text-[var(--text-secondary)]">
            Organize income and expense categories with safe transaction reassignment.
          </p>
        </div>

        <Button
          type="button"
          variant="coral"
          onClick={() => openCreateModal("EXPENSE")}
        >
          <Plus className="h-4 w-4" />
          New Category
        </Button>
      </div>

      {loading ? (
        <div className="space-y-4">
          <Skeleton className="h-48 w-full" />
          <Skeleton className="h-48 w-full" />
        </div>
      ) : (
        <div className="space-y-6">
          {renderSection("Expense Categories", expenseCategories, "EXPENSE")}
          {renderSection("Income Categories", incomeCategories, "INCOME")}
        </div>
      )}

      {/* Create / Edit Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingCat ? "Edit Category" : "Create Category"}
      >
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
          {serverError ? (
            <div className="rounded-xl border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-500">
              {serverError}
            </div>
          ) : null}

          <div>
            <Label htmlFor="cat-name">Category Name</Label>
            <Input
              id="cat-name"
              placeholder="e.g., Subscriptions"
              {...register("name")}
            />
            {errors.name ? (
              <p className="mt-1 text-xs text-red-500">{errors.name.message}</p>
            ) : null}
          </div>

          <div>
            <Label htmlFor="cat-type">Type</Label>
            <Select
              id="cat-type"
              disabled={Boolean(editingCat)}
              {...register("type")}
            >
              <option value="EXPENSE">Expense</option>
              <option value="INCOME">Income</option>
            </Select>
          </div>

          <div>
            <Label htmlFor="cat-icon">Icon</Label>
            <Select id="cat-icon" {...register("icon")}>
              {ICON_OPTIONS.map((icon) => (
                <option key={icon} value={icon}>
                  {icon}
                </option>
              ))}
            </Select>
          </div>

          <div>
            <Label>Color</Label>
            <div className="flex flex-wrap gap-2">
              {COLOR_OPTIONS.map((hex) => (
                <button
                  key={hex}
                  type="button"
                  onClick={() => setValue("color", hex)}
                  aria-label={`Select color ${hex}`}
                  className={`h-7 w-7 rounded-full border-2 transition-transform ${
                    selectedColor === hex
                      ? "scale-110 border-white ring-2 ring-[#F47C6A]"
                      : "border-transparent"
                  }`}
                  style={{ backgroundColor: hex }}
                />
              ))}
            </div>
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
              {isSubmitting ? "Saving..." : editingCat ? "Save" : "Create"}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Safe Delete / Reassign Modal */}
      <Modal
        open={Boolean(deletingCat)}
        onClose={() => setDeletingCat(null)}
        title={`Delete "${deletingCat?.name}"`}
      >
        <div className="space-y-4">
          {deletingHasLinks ? (
            <>
              <p className="text-sm text-[var(--text-secondary)]">
                This category is linked to{" "}
                <strong>{deletingCat?.transactionCount}</strong> transaction(s) and{" "}
                <strong>{deletingCat?.budgetCount}</strong> budget(s). To prevent
                orphaned records, choose a {deletingCat?.type.toLowerCase()} category
                to reassign them to before deleting:
              </p>

              {deleteAlternatives.length === 0 ? (
                <p className="rounded-xl bg-amber-500/10 p-3 text-xs text-amber-500">
                  Create another {deletingCat?.type.toLowerCase()} category first so
                  these records can be safely reassigned.
                </p>
              ) : (
                <div>
                  <Label htmlFor="reassign-target">Reassign records to</Label>
                  <Select
                    id="reassign-target"
                    value={reassignTargetId}
                    onChange={(e) => setReassignTargetId(e.target.value)}
                  >
                    {deleteAlternatives.map((alt) => (
                      <option key={alt.id} value={alt.id}>
                        {alt.name}
                      </option>
                    ))}
                  </Select>
                </div>
              )}
            </>
          ) : (
            <p className="text-sm text-[var(--text-secondary)]">
              Are you sure you want to delete &ldquo;{deletingCat?.name}&rdquo;?
              No transactions or budgets reference this category.
            </p>
          )}

          <div className="flex justify-end gap-3 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setDeletingCat(null)}
              disabled={deleteLoading}
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="danger"
              onClick={handleConfirmDelete}
              disabled={
                deleteLoading ||
                (deletingHasLinks && deleteAlternatives.length === 0)
              }
            >
              {deleteLoading
                ? "Deleting..."
                : deletingHasLinks
                  ? "Reassign & Delete"
                  : "Delete"}
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
