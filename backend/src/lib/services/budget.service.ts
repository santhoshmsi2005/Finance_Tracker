import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import {
  ConflictError,
  NotFoundError,
  ValidationError,
} from "@/lib/http/errors";
import { getMonthBounds } from "@/lib/utils/date";
import {
  calculateBudgetPercentage,
  toDecimal,
  toMoneyString,
} from "@/lib/utils/money";
import type { BudgetDto } from "@/types/api";

function formatBudgetDto(
  budget: {
    id: string;
    month: string;
    amount: Prisma.Decimal;
    category: {
      id: string;
      name: string;
      icon: string | null;
      color: string | null;
    };
  },
  spentDecimal: Prisma.Decimal
): BudgetDto {
  const remaining = budget.amount.minus(spentDecimal);
  return {
    id: budget.id,
    category: {
      id: budget.category.id,
      name: budget.category.name,
      icon: budget.category.icon,
      color: budget.category.color,
    },
    month: budget.month,
    limit: toMoneyString(budget.amount),
    spent: toMoneyString(spentDecimal),
    remaining: toMoneyString(remaining),
    percentage: calculateBudgetPercentage(spentDecimal, budget.amount),
  };
}

export async function listBudgets(
  userId: string,
  month: string
): Promise<BudgetDto[]> {
  const bounds = getMonthBounds(month);

  const [budgets, spentByCategory] = await Promise.all([
    prisma.budget.findMany({
      where: { userId, month },
      orderBy: { category: { name: "asc" } },
      include: {
        category: {
          select: { id: true, name: true, icon: true, color: true },
        },
      },
    }),
    prisma.transaction.groupBy({
      by: ["categoryId"],
      where: {
        userId,
        type: "EXPENSE",
        date: {
          gte: bounds.start,
          lt: bounds.endExclusive,
        },
      },
      _sum: {
        amount: true,
      },
    }),
  ]);

  const spentMap = new Map<string, Prisma.Decimal>();
  for (const row of spentByCategory) {
    spentMap.set(row.categoryId, row._sum.amount ?? new Prisma.Decimal(0));
  }

  return budgets.map((b) =>
    formatBudgetDto(b, spentMap.get(b.categoryId) ?? new Prisma.Decimal(0))
  );
}

export async function getBudgetById(
  userId: string,
  id: string
): Promise<BudgetDto> {
  const budget = await prisma.budget.findFirst({
    where: { id, userId },
    include: {
      category: {
        select: { id: true, name: true, icon: true, color: true },
      },
    },
  });

  if (!budget) {
    throw new NotFoundError("Budget not found.");
  }

  const bounds = getMonthBounds(budget.month);
  const agg = await prisma.transaction.aggregate({
    where: {
      userId,
      categoryId: budget.categoryId,
      type: "EXPENSE",
      date: {
        gte: bounds.start,
        lt: bounds.endExclusive,
      },
    },
    _sum: { amount: true },
  });

  return formatBudgetDto(budget, agg._sum.amount ?? new Prisma.Decimal(0));
}

export async function createBudget(
  userId: string,
  input: {
    categoryId: string;
    month: string;
    amount: string;
  }
): Promise<BudgetDto> {
  const category = await prisma.category.findFirst({
    where: { id: input.categoryId, userId },
  });

  if (!category) {
    throw new ValidationError("Selected category was not found.", {
      fields: { categoryId: ["Invalid category for your account."] },
    });
  }

  if (category.type !== "EXPENSE") {
    throw new ValidationError(
      "Budgets can only be created for expense categories.",
      {
        fields: {
          categoryId: ["Only EXPENSE categories can have budgets."],
        },
      }
    );
  }

  const existing = await prisma.budget.findUnique({
    where: {
      userId_categoryId_month: {
        userId,
        categoryId: input.categoryId,
        month: input.month,
      },
    },
    select: { id: true },
  });

  if (existing) {
    throw new ConflictError(
      `A budget for "${category.name}" in ${input.month} already exists.`
    );
  }

  const created = await prisma.budget.create({
    data: {
      userId,
      categoryId: category.id,
      month: input.month,
      amount: toDecimal(input.amount),
    },
    include: {
      category: {
        select: { id: true, name: true, icon: true, color: true },
      },
    },
  });

  const bounds = getMonthBounds(input.month);
  const agg = await prisma.transaction.aggregate({
    where: {
      userId,
      categoryId: category.id,
      type: "EXPENSE",
      date: {
        gte: bounds.start,
        lt: bounds.endExclusive,
      },
    },
    _sum: { amount: true },
  });

  return formatBudgetDto(created, agg._sum.amount ?? new Prisma.Decimal(0));
}

export async function updateBudget(
  userId: string,
  id: string,
  input: { amount: string }
): Promise<BudgetDto> {
  const existing = await prisma.budget.findFirst({
    where: { id, userId },
    select: { id: true, categoryId: true, month: true },
  });

  if (!existing) {
    throw new NotFoundError("Budget not found.");
  }

  const updated = await prisma.budget.update({
    where: { id },
    data: { amount: toDecimal(input.amount) },
    include: {
      category: {
        select: { id: true, name: true, icon: true, color: true },
      },
    },
  });

  const bounds = getMonthBounds(updated.month);
  const agg = await prisma.transaction.aggregate({
    where: {
      userId,
      categoryId: updated.categoryId,
      type: "EXPENSE",
      date: {
        gte: bounds.start,
        lt: bounds.endExclusive,
      },
    },
    _sum: { amount: true },
  });

  return formatBudgetDto(updated, agg._sum.amount ?? new Prisma.Decimal(0));
}

export async function deleteBudget(userId: string, id: string) {
  const existing = await prisma.budget.findFirst({
    where: { id, userId },
    select: { id: true },
  });

  if (!existing) {
    throw new NotFoundError("Budget not found.");
  }

  await prisma.budget.delete({ where: { id } });
  return { deleted: true, id };
}
