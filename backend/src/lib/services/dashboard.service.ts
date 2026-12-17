import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { listBudgets } from "@/lib/services/budget.service";
import { listGoals } from "@/lib/services/goal.service";
import { mapTransactionDto } from "@/lib/services/transaction.service";
import {
  getMonthBounds,
  getMonthShortLabel,
  getRecentMonths,
} from "@/lib/utils/date";
import {
  calculateSavingsRate,
  toMoneyString,
} from "@/lib/utils/money";

export async function calculatePeriodSummary(
  userId: string,
  start: Date,
  endExclusive: Date
) {
  const grouped = await prisma.transaction.groupBy({
    by: ["type"],
    where: {
      userId,
      date: {
        gte: start,
        lt: endExclusive,
      },
    },
    _sum: { amount: true },
    _count: { _all: true },
  });

  let totalIncome = new Prisma.Decimal(0);
  let totalExpenses = new Prisma.Decimal(0);
  let transactionCount = 0;

  for (const row of grouped) {
    transactionCount += row._count._all;
    const sum = row._sum.amount ?? new Prisma.Decimal(0);
    if (row.type === "INCOME") {
      totalIncome = sum;
    } else if (row.type === "EXPENSE") {
      totalExpenses = sum;
    }
  }

  const netSavings = totalIncome.minus(totalExpenses);
  const savingsRate = calculateSavingsRate(totalIncome, totalExpenses);

  return {
    totalIncome,
    totalExpenses,
    netSavings,
    savingsRate,
    transactionCount,
  };
}

export async function buildCategoryBreakdown(
  userId: string,
  type: "INCOME" | "EXPENSE",
  start: Date,
  endExclusive: Date,
  totalForType: Prisma.Decimal
) {
  const grouped = await prisma.transaction.groupBy({
    by: ["categoryId"],
    where: {
      userId,
      type,
      date: {
        gte: start,
        lt: endExclusive,
      },
    },
    _sum: { amount: true },
    _count: { _all: true },
  });

  if (grouped.length === 0) return [];

  const categoryIds = grouped.map((g) => g.categoryId);
  const categories = await prisma.category.findMany({
    where: { userId, id: { in: categoryIds } },
    select: { id: true, name: true, icon: true, color: true },
  });
  const catMap = new Map(categories.map((c) => [c.id, c]));

  return grouped
    .map((row) => {
      const cat = catMap.get(row.categoryId);
      const amount = row._sum.amount ?? new Prisma.Decimal(0);
      const percentage = totalForType.gt(0)
        ? Number(amount.div(totalForType).mul(100).toFixed(2))
        : 0;
      return {
        categoryId: row.categoryId,
        name: cat?.name ?? "Uncategorized",
        icon: cat?.icon ?? "tag",
        color: cat?.color ?? "#6366F1",
        amount: toMoneyString(amount),
        count: row._count._all,
        percentage,
      };
    })
    .sort((a, b) => Number(b.amount) - Number(a.amount));
}

export async function getMonthlySeries(userId: string, endMonth: string, count = 12) {
  const months = getRecentMonths(endMonth, count);
  const firstBounds = getMonthBounds(months[0]);
  const lastBounds = getMonthBounds(months[months.length - 1]);

  const txs = await prisma.transaction.findMany({
    where: {
      userId,
      date: {
        gte: firstBounds.start,
        lt: lastBounds.endExclusive,
      },
    },
    select: {
      type: true,
      amount: true,
      date: true,
    },
  });

  const monthBuckets = new Map<
    string,
    { income: Prisma.Decimal; expenses: Prisma.Decimal }
  >();
  for (const m of months) {
    monthBuckets.set(m, {
      income: new Prisma.Decimal(0),
      expenses: new Prisma.Decimal(0),
    });
  }

  for (const tx of txs) {
    const y = tx.date.getUTCFullYear();
    const m = String(tx.date.getUTCMonth() + 1).padStart(2, "0");
    const key = `${y}-${m}`;
    const bucket = monthBuckets.get(key);
    if (!bucket) continue;
    if (tx.type === "INCOME") {
      bucket.income = bucket.income.plus(tx.amount);
    } else {
      bucket.expenses = bucket.expenses.plus(tx.amount);
    }
  }

  return months.map((m) => {
    const bucket = monthBuckets.get(m)!;
    const netSavings = bucket.income.minus(bucket.expenses);
    return {
      month: m,
      label: getMonthShortLabel(m),
      income: toMoneyString(bucket.income),
      expenses: toMoneyString(bucket.expenses),
      netSavings: toMoneyString(netSavings),
    };
  });
}

export async function getDashboardData(userId: string, month: string) {
  const bounds = getMonthBounds(month);

  const [
    user,
    currentPeriod,
    prevPeriod,
    monthlySeries,
    recentTxRows,
    budgetOverview,
    savingsGoals,
  ] = await Promise.all([
    prisma.user.findUnique({
      where: { id: userId },
      select: { currency: true },
    }),
    calculatePeriodSummary(userId, bounds.start, bounds.endExclusive),
    calculatePeriodSummary(
      userId,
      bounds.previousStart,
      bounds.previousEndExclusive
    ),
    getMonthlySeries(userId, month, 12),
    prisma.transaction.findMany({
      where: {
        userId,
        date: {
          gte: bounds.start,
          lt: bounds.endExclusive,
        },
      },
      orderBy: [{ date: "desc" }, { createdAt: "desc" }],
      take: 5,
      include: {
        category: {
          select: { id: true, name: true, type: true, icon: true, color: true },
        },
      },
    }),
    listBudgets(userId, month),
    listGoals(userId),
  ]);

  const [expenseBreakdown, incomeBreakdown] = await Promise.all([
    buildCategoryBreakdown(
      userId,
      "EXPENSE",
      bounds.start,
      bounds.endExclusive,
      currentPeriod.totalExpenses
    ),
    buildCategoryBreakdown(
      userId,
      "INCOME",
      bounds.start,
      bounds.endExclusive,
      currentPeriod.totalIncome
    ),
  ]);

  const hasPreviousMonthData = prevPeriod.transactionCount > 0;

  return {
    month,
    summary: {
      totalIncome: toMoneyString(currentPeriod.totalIncome),
      totalExpenses: toMoneyString(currentPeriod.totalExpenses),
      netSavings: toMoneyString(currentPeriod.netSavings),
      savingsRate: currentPeriod.savingsRate,
      currency: user?.currency ?? "INR",
    },
    comparison: {
      previousMonth: bounds.previousMonth,
      hasPreviousMonthData,
      previousMonthIncome: hasPreviousMonthData
        ? toMoneyString(prevPeriod.totalIncome)
        : null,
      previousMonthExpenses: hasPreviousMonthData
        ? toMoneyString(prevPeriod.totalExpenses)
        : null,
    },
    incomeExpenseSeries: monthlySeries,
    expenseBreakdown,
    incomeBreakdown,
    savingsTrend: monthlySeries.map((item) => ({
      month: item.month,
      label: item.label,
      netSavings: item.netSavings,
      income: item.income,
      expenses: item.expenses,
    })),
    recentTransactions: recentTxRows.map(mapTransactionDto),
    budgetOverview,
    savingsGoals,
  };
}
