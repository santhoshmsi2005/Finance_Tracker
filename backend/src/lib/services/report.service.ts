import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import {
  buildCategoryBreakdown,
  calculatePeriodSummary,
  getMonthlySeries,
} from "@/lib/services/dashboard.service";
import { formatCalendarDate, getMonthBounds } from "@/lib/utils/date";
import { toMoneyString } from "@/lib/utils/money";

export async function getMonthlyReport(userId: string, month: string) {
  const bounds = getMonthBounds(month);

  const [user, summary, transactions, monthlyTrend] = await Promise.all([
    prisma.user.findUnique({
      where: { id: userId },
      select: { currency: true },
    }),
    calculatePeriodSummary(userId, bounds.start, bounds.endExclusive),
    prisma.transaction.findMany({
      where: {
        userId,
        date: {
          gte: bounds.start,
          lt: bounds.endExclusive,
        },
      },
      orderBy: [{ date: "asc" }],
      select: {
        type: true,
        amount: true,
        date: true,
        paymentMethod: true,
      },
    }),
    getMonthlySeries(userId, month, 6),
  ]);

  const [expenseCategories, incomeCategories] = await Promise.all([
    buildCategoryBreakdown(
      userId,
      "EXPENSE",
      bounds.start,
      bounds.endExclusive,
      summary.totalExpenses
    ),
    buildCategoryBreakdown(
      userId,
      "INCOME",
      bounds.start,
      bounds.endExclusive,
      summary.totalIncome
    ),
  ]);

  // Daily series across the reporting month
  const dailyMap = new Map<
    string,
    { income: Prisma.Decimal; expenses: Prisma.Decimal }
  >();

  for (let day = 1; day <= bounds.daysInMonth; day++) {
    const dayStr = `${month}-${String(day).padStart(2, "0")}`;
    dailyMap.set(dayStr, {
      income: new Prisma.Decimal(0),
      expenses: new Prisma.Decimal(0),
    });
  }

  const paymentMap = new Map<
    string,
    { income: Prisma.Decimal; expenses: Prisma.Decimal; count: number }
  >();

  for (const tx of transactions) {
    const dateKey = formatCalendarDate(tx.date);
    const dayEntry = dailyMap.get(dateKey);
    if (dayEntry) {
      if (tx.type === "INCOME") {
        dayEntry.income = dayEntry.income.plus(tx.amount);
      } else {
        dayEntry.expenses = dayEntry.expenses.plus(tx.amount);
      }
    }

    const pmEntry = paymentMap.get(tx.paymentMethod) ?? {
      income: new Prisma.Decimal(0),
      expenses: new Prisma.Decimal(0),
      count: 0,
    };
    pmEntry.count += 1;
    if (tx.type === "INCOME") {
      pmEntry.income = pmEntry.income.plus(tx.amount);
    } else {
      pmEntry.expenses = pmEntry.expenses.plus(tx.amount);
    }
    paymentMap.set(tx.paymentMethod, pmEntry);
  }

  const dailySeries = Array.from(dailyMap.entries()).map(([date, vals]) => ({
    date,
    label: date.slice(8, 10),
    income: toMoneyString(vals.income),
    expenses: toMoneyString(vals.expenses),
    netSavings: toMoneyString(vals.income.minus(vals.expenses)),
  }));

  const paymentMethodBreakdown = Array.from(paymentMap.entries()).map(
    ([method, vals]) => ({
      paymentMethod: method,
      count: vals.count,
      income: toMoneyString(vals.income),
      expenses: toMoneyString(vals.expenses),
      total: toMoneyString(vals.income.plus(vals.expenses)),
    })
  );

  return {
    month,
    currency: user?.currency ?? "INR",
    summary: {
      totalIncome: toMoneyString(summary.totalIncome),
      totalExpenses: toMoneyString(summary.totalExpenses),
      netSavings: toMoneyString(summary.netSavings),
      savingsRate: summary.savingsRate,
      transactionCount: summary.transactionCount,
    },
    categoryTotals: {
      expenses: expenseCategories,
      income: incomeCategories,
    },
    paymentMethodBreakdown,
    dailySeries,
    incomeExpenseSeries: monthlyTrend,
  };
}
