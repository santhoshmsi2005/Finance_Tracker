"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  ArrowUpDown,
  Download,
  Edit2,
  Plus,
  RotateCcw,
  Search,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { ApiClientError } from "@/lib/api/client";
import { categoriesApi, transactionsApi } from "@/lib/api/endpoints";
import { formatDisplayDate, getCurrentMonth } from "@/lib/formatters/date";
import { formatMoney } from "@/lib/formatters/money";
import type {
  CategoryDto,
  PaginationMeta,
  PaymentMethod,
  TransactionDto,
  TransactionType,
} from "@/types/api";
import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { CategoryIcon, EmptyState, Skeleton } from "@/components/ui/feedback";
import { Input, Select } from "@/components/ui/input";
import { ConfirmDialog } from "@/components/ui/modal";
import { TransactionModal } from "@/components/transactions/transaction-modal";
import { cn } from "@/lib/utils";

export default function TransactionsPage() {
  const { user } = useAuth();
  const currency = user?.currency || "INR";

  const [transactions, setTransactions] = useState<TransactionDto[]>([]);
  const [meta, setMeta] = useState<PaginationMeta>({
    page: 1,
    pageSize: 15,
    total: 0,
    totalPages: 0,
  });
  const [categories, setCategories] = useState<CategoryDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Filters
  const [month, setMonth] = useState<string>(() => getCurrentMonth());
  const [search, setSearch] = useState("");
  const [type, setType] = useState<"" | TransactionType>("");
  const [categoryId, setCategoryId] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<"" | PaymentMethod>("");
  const [sortBy, setSortBy] = useState<"date" | "amount">("date");
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("desc");
  const [page, setPage] = useState(1);

  // Modals
  const [modalOpen, setModalOpen] = useState(false);
  const [editingTx, setEditingTx] = useState<TransactionDto | null>(null);
  const [deletingTx, setDeletingTx] = useState<TransactionDto | null>(null);
  const [deleteLoading, setDeleteLoading] = useState(false);

  const loadTransactions = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await transactionsApi.list({
        page,
        pageSize: 15,
        month: month || undefined,
        type: type || undefined,
        categoryId: categoryId || undefined,
        paymentMethod: paymentMethod || undefined,
        search: search.trim() || undefined,
        sortBy,
        sortOrder,
      });
      setTransactions(res.data);
      if (res.meta) setMeta(res.meta);
    } catch (err) {
      setError(
        err instanceof ApiClientError
          ? err.message
          : "Failed to load transactions."
      );
    } finally {
      setLoading(false);
    }
  }, [
    page,
    month,
    type,
    categoryId,
    paymentMethod,
    search,
    sortBy,
    sortOrder,
  ]);

  useEffect(() => {
    let active = true;
    categoriesApi
      .list()
      .then((res) => {
        if (active) setCategories(res.data);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;
    transactionsApi
      .list({
        page,
        pageSize: 15,
        month: month || undefined,
        type: type || undefined,
        categoryId: categoryId || undefined,
        paymentMethod: paymentMethod || undefined,
        search: search.trim() || undefined,
        sortBy,
        sortOrder,
      })
      .then((res) => {
        if (active) {
          setTransactions(res.data);
          if (res.meta) setMeta(res.meta);
          setError(null);
        }
      })
      .catch((err) => {
        if (active) {
          setError(
            err instanceof ApiClientError
              ? err.message
              : "Failed to load transactions."
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [
    page,
    month,
    type,
    categoryId,
    paymentMethod,
    search,
    sortBy,
    sortOrder,
  ]);

  const resetFilters = () => {
    setMonth(getCurrentMonth());
    setSearch("");
    setType("");
    setCategoryId("");
    setPaymentMethod("");
    setSortBy("date");
    setSortOrder("desc");
    setPage(1);
  };

  const handleConfirmDelete = async () => {
    if (!deletingTx) return;
    setDeleteLoading(true);
    try {
      await transactionsApi.remove(deletingTx.id);
      toast.success("Transaction deleted");
      setDeletingTx(null);
      await loadTransactions();
    } catch (err) {
      toast.error(
        err instanceof ApiClientError
          ? err.message
          : "Failed to delete transaction."
      );
    } finally {
      setDeleteLoading(false);
    }
  };

  const handleExportCsv = () => {
    const url = transactionsApi.exportCsvUrl({
      month: month || undefined,
      type: type || undefined,
      categoryId: categoryId || undefined,
      paymentMethod: paymentMethod || undefined,
      search: search.trim() || undefined,
      sortBy,
      sortOrder,
    });
    window.open(url, "_blank", "noopener,noreferrer");
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[var(--text-primary)]">
            Transactions
          </h1>
          <p className="text-sm text-[var(--text-secondary)]">
            Search, filter, record, edit, and export your income and expenses.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Button type="button" variant="outline" onClick={handleExportCsv}>
            <Download className="h-4 w-4" />
            Export CSV
          </Button>
          <Button
            type="button"
            variant="coral"
            onClick={() => {
              setEditingTx(null);
              setModalOpen(true);
            }}
          >
            <Plus className="h-4 w-4" />
            Add Transaction
          </Button>
        </div>
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-6">
          <div className="relative lg:col-span-2">
            <Search className="pointer-events-none absolute top-3 left-3 h-4 w-4 text-[var(--text-secondary)]" />
            <Input
              aria-label="Search transactions"
              placeholder="Search title, description, category..."
              className="pl-9"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
            />
          </div>

          <Input
            type="month"
            aria-label="Filter by month"
            value={month}
            onChange={(e) => {
              setMonth(e.target.value);
              setPage(1);
            }}
          />

          <Select
            aria-label="Filter by type"
            value={type}
            onChange={(e) => {
              setType(e.target.value as "" | TransactionType);
              setCategoryId("");
              setPage(1);
            }}
          >
            <option value="">All Types</option>
            <option value="INCOME">Income</option>
            <option value="EXPENSE">Expense</option>
          </Select>

          <Select
            aria-label="Filter by category"
            value={categoryId}
            onChange={(e) => {
              setCategoryId(e.target.value);
              setPage(1);
            }}
          >
            <option value="">All Categories</option>
            {categories
              .filter((c) => !type || c.type === type)
              .map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.name} ({cat.type.toLowerCase()})
                </option>
              ))}
          </Select>

          <div className="flex items-center gap-2">
            <Select
              aria-label="Filter by payment method"
              value={paymentMethod}
              onChange={(e) => {
                setPaymentMethod(e.target.value as "" | PaymentMethod);
                setPage(1);
              }}
            >
              <option value="">All Methods</option>
              <option value="UPI">UPI</option>
              <option value="CARD">Card</option>
              <option value="BANK_TRANSFER">Bank Transfer</option>
              <option value="CASH">Cash</option>
              <option value="OTHER">Other</option>
            </Select>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={resetFilters}
              aria-label="Reset filters"
              title="Reset filters"
            >
              <RotateCcw className="h-4 w-4" />
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Error State */}
      {error ? (
        <Card className="border-red-500/30 bg-red-500/5 p-5">
          <div className="flex items-center justify-between">
            <p className="text-sm text-red-500">{error}</p>
            <Button size="sm" variant="outline" onClick={loadTransactions}>
              Retry
            </Button>
          </div>
        </Card>
      ) : null}

      {/* Table / List */}
      <Card>
        <CardContent className="p-0">
          {loading ? (
            <div className="space-y-3 p-5">
              {Array.from({ length: 6 }).map((_, i) => (
                <Skeleton key={i} className="h-12 w-full" />
              ))}
            </div>
          ) : transactions.length === 0 ? (
            <div className="p-5">
              <EmptyState
                title="No matching transactions"
                description="Try clearing your filters or add a new transaction to get started."
                action={
                  <Button
                    variant="coral"
                    onClick={() => {
                      setEditingTx(null);
                      setModalOpen(true);
                    }}
                  >
                    <Plus className="h-4 w-4" />
                    Add Transaction
                  </Button>
                }
              />
            </div>
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[740px] text-left text-sm">
                  <thead className="border-b border-[var(--border-subtle)] bg-[var(--bg-card-subtle)] text-xs uppercase tracking-wider text-[var(--text-secondary)]">
                    <tr>
                      <th className="px-5 py-3.5">
                        <button
                          type="button"
                          onClick={() => {
                            if (sortBy === "date") {
                              setSortOrder((o) => (o === "desc" ? "asc" : "desc"));
                            } else {
                              setSortBy("date");
                              setSortOrder("desc");
                            }
                          }}
                          className="inline-flex items-center gap-1 font-semibold hover:text-[var(--text-primary)]"
                        >
                          Date
                          <ArrowUpDown className="h-3 w-3" />
                        </button>
                      </th>
                      <th className="px-5 py-3.5">Title / Description</th>
                      <th className="px-5 py-3.5">Category</th>
                      <th className="px-5 py-3.5">Method</th>
                      <th className="px-5 py-3.5">Type</th>
                      <th className="px-5 py-3.5 text-right">
                        <button
                          type="button"
                          onClick={() => {
                            if (sortBy === "amount") {
                              setSortOrder((o) => (o === "desc" ? "asc" : "desc"));
                            } else {
                              setSortBy("amount");
                              setSortOrder("desc");
                            }
                          }}
                          className="inline-flex items-center gap-1 font-semibold hover:text-[var(--text-primary)]"
                        >
                          Amount
                          <ArrowUpDown className="h-3 w-3" />
                        </button>
                      </th>
                      <th className="px-5 py-3.5 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border-subtle)]">
                    {transactions.map((tx) => (
                      <tr
                        key={tx.id}
                        className="transition-colors hover:bg-slate-50/70 dark:hover:bg-white/5"
                      >
                        <td className="whitespace-nowrap px-5 py-3.5 text-xs text-[var(--text-secondary)] tabular-nums">
                          {formatDisplayDate(tx.date)}
                        </td>
                        <td className="px-5 py-3.5">
                          <p className="font-medium text-[var(--text-primary)]">
                            {tx.title}
                          </p>
                          {tx.description ? (
                            <p className="max-w-xs truncate text-xs text-[var(--text-secondary)]">
                              {tx.description}
                            </p>
                          ) : null}
                        </td>
                        <td className="whitespace-nowrap px-5 py-3.5">
                          <span className="inline-flex items-center gap-2 text-xs font-medium">
                            <span
                              className="flex h-6 w-6 items-center justify-center rounded-lg text-white"
                              style={{
                                backgroundColor: tx.category.color || "#6366F1",
                              }}
                            >
                              <CategoryIcon
                                name={tx.category.icon}
                                className="h-3 w-3"
                              />
                            </span>
                            {tx.category.name}
                          </span>
                        </td>
                        <td className="whitespace-nowrap px-5 py-3.5 text-xs text-[var(--text-secondary)]">
                          {tx.paymentMethod.replace("_", " ")}
                        </td>
                        <td className="whitespace-nowrap px-5 py-3.5">
                          <span
                            className={cn(
                              "inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-semibold",
                              tx.type === "INCOME"
                                ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-300"
                                : "bg-rose-500/15 text-rose-600 dark:text-rose-300"
                            )}
                          >
                            {tx.type}
                          </span>
                        </td>
                        <td
                          className={cn(
                            "whitespace-nowrap px-5 py-3.5 text-right font-semibold tabular-nums",
                            tx.type === "INCOME"
                              ? "text-[var(--income)]"
                              : "text-[var(--expense)]"
                          )}
                        >
                          {tx.type === "INCOME" ? "+" : "-"}
                          {formatMoney(tx.amount, currency)}
                        </td>
                        <td className="whitespace-nowrap px-5 py-3.5 text-right">
                          <div className="inline-flex items-center gap-1">
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              aria-label={`Edit ${tx.title}`}
                              onClick={() => {
                                setEditingTx(tx);
                                setModalOpen(true);
                              }}
                            >
                              <Edit2 className="h-3.5 w-3.5" />
                            </Button>
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              aria-label={`Delete ${tx.title}`}
                              className="text-red-500 hover:bg-red-500/10 hover:text-red-500"
                              onClick={() => setDeletingTx(tx)}
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </Button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Pagination */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border-subtle)] px-5 py-3.5 text-xs text-[var(--text-secondary)]">
                <span>
                  Showing page {meta.page} of {Math.max(1, meta.totalPages)} (
                  {meta.total} total)
                </span>
                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={page <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                  >
                    Previous
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={page >= meta.totalPages}
                    onClick={() => setPage((p) => p + 1)}
                  >
                    Next
                  </Button>
                </div>
              </div>
            </>
          )}
        </CardContent>
      </Card>

      <TransactionModal
        open={modalOpen}
        onClose={() => {
          setModalOpen(false);
          setEditingTx(null);
        }}
        initialTransaction={editingTx}
        categories={categories}
        onSaved={loadTransactions}
      />

      <ConfirmDialog
        open={Boolean(deletingTx)}
        onClose={() => setDeletingTx(null)}
        onConfirm={handleConfirmDelete}
        loading={deleteLoading}
        title="Delete Transaction"
        description={`Are you sure you want to delete "${deletingTx?.title}"? This will immediately recalculate your dashboard and budget totals.`}
      />
    </div>
  );
}
