import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { NotFoundError, ValidationError } from "@/lib/http/errors";
import {
  formatCalendarDate,
  getMonthBounds,
  parseCalendarDate,
} from "@/lib/utils/date";
import { toDecimal, toMoneyString } from "@/lib/utils/money";
import {
  buildPaginationMeta,
  normalizePagination,
} from "@/lib/utils/pagination";
import { serializeCsv } from "@/lib/utils/csv";
import type {
  PaymentMethod,
  TransactionDto,
  TransactionType,
} from "@/types/api";

const EXPORT_MAX_ROWS = 5000;

type TransactionWithCategory = Prisma.TransactionGetPayload<{
  include: {
    category: {
      select: { id: true; name: true; type: true; icon: true; color: true };
    };
  };
}>;

export function mapTransactionDto(
  tx: TransactionWithCategory
): TransactionDto {
  return {
    id: tx.id,
    type: tx.type,
    title: tx.title,
    amount: toMoneyString(tx.amount),
    date: formatCalendarDate(tx.date),
    paymentMethod: tx.paymentMethod,
    description: tx.description,
    notes: tx.notes,
    category: {
      id: tx.category.id,
      name: tx.category.name,
      type: tx.category.type,
      icon: tx.category.icon,
      color: tx.category.color,
    },
    createdAt: tx.createdAt.toISOString(),
    updatedAt: tx.updatedAt.toISOString(),
  };
}

export interface TransactionFilters {
  page?: number;
  pageSize?: number;
  month?: string;
  startDate?: string;
  endDate?: string;
  type?: TransactionType;
  categoryId?: string;
  paymentMethod?: PaymentMethod;
  search?: string;
  sortBy?: "date" | "amount" | "createdAt";
  sortOrder?: "asc" | "desc";
}

function buildTransactionWhere(
  userId: string,
  filters: TransactionFilters
): Prisma.TransactionWhereInput {
  const where: Prisma.TransactionWhereInput = { userId };

  if (filters.type) {
    where.type = filters.type;
  }

  if (filters.categoryId) {
    where.categoryId = filters.categoryId;
  }

  if (filters.paymentMethod) {
    where.paymentMethod = filters.paymentMethod;
  }

  if (filters.month) {
    const bounds = getMonthBounds(filters.month);
    where.date = {
      gte: bounds.start,
      lt: bounds.endExclusive,
    };
  } else if (filters.startDate || filters.endDate) {
    const dateFilter: Prisma.DateTimeFilter = {};
    if (filters.startDate) {
      dateFilter.gte = parseCalendarDate(filters.startDate);
    }
    if (filters.endDate) {
      dateFilter.lte = parseCalendarDate(filters.endDate);
    }
    where.date = dateFilter;
  }

  if (filters.search && filters.search.trim().length > 0) {
    const term = filters.search.trim();
    where.OR = [
      { title: { contains: term, mode: "insensitive" } },
      { description: { contains: term, mode: "insensitive" } },
      { category: { name: { contains: term, mode: "insensitive" } } },
    ];
  }

  return where;
}

function buildTransactionOrderBy(
  sortBy: "date" | "amount" | "createdAt" = "date",
  sortOrder: "asc" | "desc" = "desc"
): Prisma.TransactionOrderByWithRelationInput[] {
  if (sortBy === "amount") {
    return [{ amount: sortOrder }, { date: "desc" }, { createdAt: "desc" }];
  }
  if (sortBy === "createdAt") {
    return [{ createdAt: sortOrder }];
  }
  return [{ date: sortOrder }, { createdAt: sortOrder }];
}

export async function listTransactions(
  userId: string,
  filters: TransactionFilters
) {
  const { page, pageSize, skip, take } = normalizePagination(
    filters.page,
    filters.pageSize
  );
  const where = buildTransactionWhere(userId, filters);
  const orderBy = buildTransactionOrderBy(filters.sortBy, filters.sortOrder);

  const [total, items] = await Promise.all([
    prisma.transaction.count({ where }),
    prisma.transaction.findMany({
      where,
      orderBy,
      skip,
      take,
      include: {
        category: {
          select: { id: true, name: true, type: true, icon: true, color: true },
        },
      },
    }),
  ]);

  return {
    items: items.map(mapTransactionDto),
    meta: buildPaginationMeta(page, pageSize, total),
  };
}

export async function exportTransactionsCsv(
  userId: string,
  filters: TransactionFilters
): Promise<{ csv: string; filename: string; rowCount: number }> {
  const where = buildTransactionWhere(userId, filters);
  const orderBy = buildTransactionOrderBy(filters.sortBy, filters.sortOrder);

  const items = await prisma.transaction.findMany({
    where,
    orderBy,
    take: EXPORT_MAX_ROWS,
    include: {
      category: {
        select: { name: true },
      },
    },
  });

  const headers = [
    "Date",
    "Title",
    "Type",
    "Category",
    "Amount",
    "Payment Method",
    "Description",
    "Notes",
  ];

  const rows = items.map((tx) => [
    formatCalendarDate(tx.date),
    tx.title,
    tx.type,
    tx.category.name,
    toMoneyString(tx.amount),
    tx.paymentMethod,
    tx.description ?? "",
    tx.notes ?? "",
  ]);

  const suffix = filters.month
    ? filters.month
    : new Date().toISOString().slice(0, 10);

  return {
    csv: serializeCsv(headers, rows),
    filename: `transactions-${suffix}.csv`,
    rowCount: items.length,
  };
}

export async function getTransactionById(userId: string, id: string) {
  const tx = await prisma.transaction.findFirst({
    where: { id, userId },
    include: {
      category: {
        select: { id: true, name: true, type: true, icon: true, color: true },
      },
    },
  });

  if (!tx) {
    throw new NotFoundError("Transaction not found.");
  }

  return mapTransactionDto(tx);
}

export async function createTransaction(
  userId: string,
  input: {
    type: TransactionType;
    title: string;
    amount: string;
    categoryId: string;
    date: string;
    paymentMethod: PaymentMethod;
    description?: string | null;
    notes?: string | null;
  }
) {
  const category = await prisma.category.findFirst({
    where: { id: input.categoryId, userId },
  });

  if (!category) {
    throw new ValidationError("Selected category was not found.", {
      fields: { categoryId: ["Invalid category for your account."] },
    });
  }

  if (category.type !== input.type) {
    throw new ValidationError(
      `Selected category "${category.name}" is for ${category.type.toLowerCase()} transactions.`,
      {
        fields: {
          categoryId: [
            `Category type (${category.type}) must match transaction type (${input.type}).`,
          ],
        },
      }
    );
  }

  const created = await prisma.transaction.create({
    data: {
      userId,
      categoryId: category.id,
      type: input.type,
      title: input.title.trim(),
      amount: toDecimal(input.amount),
      date: parseCalendarDate(input.date),
      paymentMethod: input.paymentMethod,
      description: input.description?.trim() || null,
      notes: input.notes?.trim() || null,
    },
    include: {
      category: {
        select: { id: true, name: true, type: true, icon: true, color: true },
      },
    },
  });

  return mapTransactionDto(created);
}

export async function updateTransaction(
  userId: string,
  id: string,
  input: {
    type?: TransactionType;
    title?: string;
    amount?: string;
    categoryId?: string;
    date?: string;
    paymentMethod?: PaymentMethod;
    description?: string | null;
    notes?: string | null;
  }
) {
  const existing = await prisma.transaction.findFirst({
    where: { id, userId },
  });

  if (!existing) {
    throw new NotFoundError("Transaction not found.");
  }

  const effectiveType = input.type ?? existing.type;
  const effectiveCategoryId = input.categoryId ?? existing.categoryId;

  const category = await prisma.category.findFirst({
    where: { id: effectiveCategoryId, userId },
  });

  if (!category) {
    throw new ValidationError("Selected category was not found.", {
      fields: { categoryId: ["Invalid category for your account."] },
    });
  }

  if (category.type !== effectiveType) {
    throw new ValidationError(
      `Category "${category.name}" (${category.type}) does not match transaction type (${effectiveType}).`,
      {
        fields: {
          categoryId: [
            `Category type (${category.type}) must match transaction type (${effectiveType}).`,
          ],
        },
      }
    );
  }

  const updated = await prisma.transaction.update({
    where: { id },
    data: {
      ...(input.type !== undefined ? { type: input.type } : {}),
      ...(input.title !== undefined ? { title: input.title.trim() } : {}),
      ...(input.amount !== undefined
        ? { amount: toDecimal(input.amount) }
        : {}),
      ...(input.categoryId !== undefined
        ? { categoryId: input.categoryId }
        : {}),
      ...(input.date !== undefined
        ? { date: parseCalendarDate(input.date) }
        : {}),
      ...(input.paymentMethod !== undefined
        ? { paymentMethod: input.paymentMethod }
        : {}),
      ...(input.description !== undefined
        ? { description: input.description?.trim() || null }
        : {}),
      ...(input.notes !== undefined
        ? { notes: input.notes?.trim() || null }
        : {}),
    },
    include: {
      category: {
        select: { id: true, name: true, type: true, icon: true, color: true },
      },
    },
  });

  return mapTransactionDto(updated);
}

export async function deleteTransaction(userId: string, id: string) {
  const existing = await prisma.transaction.findFirst({
    where: { id, userId },
    select: { id: true },
  });

  if (!existing) {
    throw new NotFoundError("Transaction not found.");
  }

  await prisma.transaction.delete({ where: { id } });
  return { deleted: true, id };
}
