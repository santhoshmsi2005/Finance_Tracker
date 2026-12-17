import { prisma } from "@/lib/prisma";
import {
  ConflictError,
  NotFoundError,
  ValidationError,
} from "@/lib/http/errors";
import type { TransactionType } from "@/types/api";

export function normalizeCategoryName(name: string): string {
  return name.trim().toLowerCase().replace(/\s+/g, " ");
}

export async function listCategories(userId: string, type?: TransactionType) {
  const categories = await prisma.category.findMany({
    where: {
      userId,
      ...(type ? { type } : {}),
    },
    orderBy: [{ type: "asc" }, { isDefault: "desc" }, { name: "asc" }],
    include: {
      _count: {
        select: {
          transactions: true,
          budgets: true,
        },
      },
    },
  });

  return categories.map((c) => ({
    id: c.id,
    name: c.name,
    type: c.type,
    icon: c.icon,
    color: c.color,
    isDefault: c.isDefault,
    transactionCount: c._count.transactions,
    budgetCount: c._count.budgets,
    createdAt: c.createdAt.toISOString(),
    updatedAt: c.updatedAt.toISOString(),
  }));
}

export async function getCategoryById(userId: string, id: string) {
  const category = await prisma.category.findFirst({
    where: { id, userId },
    include: {
      _count: {
        select: {
          transactions: true,
          budgets: true,
        },
      },
    },
  });

  if (!category) {
    throw new NotFoundError("Category not found.");
  }

  return {
    id: category.id,
    name: category.name,
    type: category.type,
    icon: category.icon,
    color: category.color,
    isDefault: category.isDefault,
    transactionCount: category._count.transactions,
    budgetCount: category._count.budgets,
    createdAt: category.createdAt.toISOString(),
    updatedAt: category.updatedAt.toISOString(),
  };
}

export async function createCategory(
  userId: string,
  input: {
    name: string;
    type: TransactionType;
    icon?: string | null;
    color?: string | null;
  }
) {
  const trimmedName = input.name.trim();
  const normalizedName = normalizeCategoryName(trimmedName);

  const existing = await prisma.category.findUnique({
    where: {
      userId_type_normalizedName: {
        userId,
        type: input.type,
        normalizedName,
      },
    },
    select: { id: true },
  });

  if (existing) {
    throw new ConflictError(
      `A ${input.type.toLowerCase()} category named "${trimmedName}" already exists.`
    );
  }

  const created = await prisma.category.create({
    data: {
      userId,
      name: trimmedName,
      normalizedName,
      type: input.type,
      icon: input.icon ?? "tag",
      color: input.color ?? (input.type === "INCOME" ? "#16A34A" : "#6366F1"),
      isDefault: false,
    },
  });

  return {
    id: created.id,
    name: created.name,
    type: created.type,
    icon: created.icon,
    color: created.color,
    isDefault: created.isDefault,
    transactionCount: 0,
    budgetCount: 0,
    createdAt: created.createdAt.toISOString(),
    updatedAt: created.updatedAt.toISOString(),
  };
}

export async function updateCategory(
  userId: string,
  id: string,
  input: {
    name?: string;
    icon?: string | null;
    color?: string | null;
  }
) {
  const existing = await prisma.category.findFirst({
    where: { id, userId },
  });

  if (!existing) {
    throw new NotFoundError("Category not found.");
  }

  let nextName = existing.name;
  let nextNormalized = existing.normalizedName;

  if (input.name !== undefined) {
    nextName = input.name.trim();
    nextNormalized = normalizeCategoryName(nextName);

    if (nextNormalized !== existing.normalizedName) {
      const duplicate = await prisma.category.findUnique({
        where: {
          userId_type_normalizedName: {
            userId,
            type: existing.type,
            normalizedName: nextNormalized,
          },
        },
        select: { id: true },
      });

      if (duplicate && duplicate.id !== id) {
        throw new ConflictError(
          `A ${existing.type.toLowerCase()} category named "${nextName}" already exists.`
        );
      }
    }
  }

  const updated = await prisma.category.update({
    where: { id },
    data: {
      name: nextName,
      normalizedName: nextNormalized,
      ...(input.icon !== undefined ? { icon: input.icon } : {}),
      ...(input.color !== undefined ? { color: input.color } : {}),
    },
    include: {
      _count: {
        select: {
          transactions: true,
          budgets: true,
        },
      },
    },
  });

  return {
    id: updated.id,
    name: updated.name,
    type: updated.type,
    icon: updated.icon,
    color: updated.color,
    isDefault: updated.isDefault,
    transactionCount: updated._count.transactions,
    budgetCount: updated._count.budgets,
    createdAt: updated.createdAt.toISOString(),
    updatedAt: updated.updatedAt.toISOString(),
  };
}

export async function deleteCategory(
  userId: string,
  id: string,
  reassignToCategoryId?: string
) {
  const category = await prisma.category.findFirst({
    where: { id, userId },
    include: {
      _count: {
        select: {
          transactions: true,
          budgets: true,
        },
      },
    },
  });

  if (!category) {
    throw new NotFoundError("Category not found.");
  }

  const hasRefs =
    category._count.transactions > 0 || category._count.budgets > 0;

  if (hasRefs && !reassignToCategoryId) {
    throw new ConflictError(
      `Cannot delete "${category.name}" because it has ${category._count.transactions} transaction(s) and ${category._count.budgets} budget(s). Reassign them to another category first.`,
      {
        transactionCount: category._count.transactions,
        budgetCount: category._count.budgets,
      }
    );
  }

  if (reassignToCategoryId) {
    if (reassignToCategoryId === id) {
      throw new ValidationError(
        "Cannot reassign category records to the same category being deleted."
      );
    }

    const target = await prisma.category.findFirst({
      where: { id: reassignToCategoryId, userId },
    });

    if (!target) {
      throw new NotFoundError("Target reassignment category not found.");
    }

    if (target.type !== category.type) {
      throw new ValidationError(
        "Reassignment category must have the same type (INCOME or EXPENSE)."
      );
    }

    await prisma.$transaction(async (tx) => {
      await tx.transaction.updateMany({
        where: { userId, categoryId: id },
        data: { categoryId: target.id },
      });

      const budgetsToMove = await tx.budget.findMany({
        where: { userId, categoryId: id },
      });

      for (const b of budgetsToMove) {
        const targetBudget = await tx.budget.findUnique({
          where: {
            userId_categoryId_month: {
              userId,
              categoryId: target.id,
              month: b.month,
            },
          },
        });

        if (targetBudget) {
          await tx.budget.update({
            where: { id: targetBudget.id },
            data: { amount: targetBudget.amount.plus(b.amount) },
          });
          await tx.budget.delete({ where: { id: b.id } });
        } else {
          await tx.budget.update({
            where: { id: b.id },
            data: { categoryId: target.id },
          });
        }
      }

      await tx.category.delete({ where: { id } });
    });

    return { deleted: true, reassignedTo: target.id };
  }

  await prisma.category.delete({ where: { id } });
  return { deleted: true, reassignedTo: null };
}
