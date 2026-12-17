import "dotenv/config";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { registerUser, loginUser } from "@/lib/services/auth.service";
import {
  createCategory,
  deleteCategory,
  listCategories,
} from "@/lib/services/category.service";
import {
  createTransaction,
  listTransactions,
  updateTransaction,
  deleteTransaction,
} from "@/lib/services/transaction.service";
import { createBudget, listBudgets } from "@/lib/services/budget.service";
import {
  addGoalContribution,
  createGoal,
  deleteGoalContribution,
  listGoals,
} from "@/lib/services/goal.service";
import { getDashboardData } from "@/lib/services/dashboard.service";
import { getMonthlyReport } from "@/lib/services/report.service";
import {
  createSession,
  getSessionUser,
  SESSION_COOKIE_NAME,
} from "@/lib/auth/session";

describe("Backend service & security integration tests", () => {
  const runId = Date.now();
  const emailA = `test-a-${runId}@example.com`;
  const emailB = `test-b-${runId}@example.com`;
  let userAId = "";
  let userBId = "";

  beforeAll(async () => {
    const regA = await registerUser({
      name: "Test User A",
      email: emailA,
      password: "Password123",
    });
    userAId = regA.user.id;

    const regB = await registerUser({
      name: "Test User B",
      email: emailB,
      password: "Password123",
    });
    userBId = regB.user.id;
  });

  afterAll(async () => {
    if (userAId || userBId) {
      await prisma.user.deleteMany({
        where: { id: { in: [userAId, userBId].filter(Boolean) } },
      });
    }
    await prisma.$disconnect();
  });

  it("authenticates registered user and rejects expired sessions", async () => {
    const login = await loginUser({
      email: emailA,
      password: "Password123",
    });
    expect(login.user.email).toBe(emailA);

    const session = await createSession(userAId);
    const reqValid = new NextRequest("http://localhost:3001/api/v1/auth/me", {
      headers: {
        cookie: `${SESSION_COOKIE_NAME}=${session.rawToken}`,
      },
    });
    const loaded = await getSessionUser(reqValid);
    expect(loaded?.user.id).toBe(userAId);

    // Expire the session in DB and ensure getSessionUser rejects it
    await prisma.session.updateMany({
      where: { userId: userAId },
      data: { expiresAt: new Date(Date.now() - 10_000) },
    });
    const expiredLoaded = await getSessionUser(reqValid);
    expect(expiredLoaded).toBeNull();
  });

  it("enforces user isolation, category type matching, and safe category deletion", async () => {
    const catsA = await listCategories(userAId);
    const catsB = await listCategories(userBId);
    const salaryA = catsA.find((c) => c.name === "Salary" && c.type === "INCOME")!;
    const foodA = catsA.find((c) => c.name === "Food" && c.type === "EXPENSE")!;
    const foodB = catsB.find((c) => c.name === "Food" && c.type === "EXPENSE")!;

    // Type mismatch rejected
    await expect(
      createTransaction(userAId, {
        type: "EXPENSE",
        title: "Mismatch",
        amount: "100.00",
        categoryId: salaryA.id,
        date: "2026-12-10",
        paymentMethod: "UPI",
      })
    ).rejects.toThrow();

    // Cross-user category rejected
    await expect(
      createTransaction(userAId, {
        type: "EXPENSE",
        title: "Cross user cat",
        amount: "100.00",
        categoryId: foodB.id,
        date: "2026-12-10",
        paymentMethod: "UPI",
      })
    ).rejects.toThrow();

    // Create custom category and transaction for User A
    const customCat = await createCategory(userAId, {
      name: "Pet Care",
      type: "EXPENSE",
      color: "#EC4899",
    });

    const txA = await createTransaction(userAId, {
      type: "EXPENSE",
      title: "Vet Visit",
      amount: "1500.50",
      categoryId: customCat.id,
      date: "2026-12-10",
      paymentMethod: "CARD",
    });

    // User B cannot update or delete User A's transaction
    await expect(
      updateTransaction(userBId, txA.id, { title: "Hacked" })
    ).rejects.toThrow();
    await expect(deleteTransaction(userBId, txA.id)).rejects.toThrow();

    // Deleting category in use without reassignment fails (409)
    await expect(deleteCategory(userAId, customCat.id)).rejects.toThrow();

    // Safe deletion with reassignment succeeds
    const deleted = await deleteCategory(userAId, customCat.id, foodA.id);
    expect(deleted.deleted).toBe(true);

    const txsAfter = await listTransactions(userAId, { month: "2026-12" });
    expect(txsAfter.items[0].category.id).toBe(foodA.id);
  });

  it("keeps dashboard totals, monthly report totals, budgets, and goal contributions consistent", async () => {
    const catsA = await listCategories(userAId);
    const salaryA = catsA.find((c) => c.name === "Salary" && c.type === "INCOME")!;
    const foodA = catsA.find((c) => c.name === "Food" && c.type === "EXPENSE")!;

    await createTransaction(userAId, {
      type: "INCOME",
      title: "Dec Salary",
      amount: "50000.00",
      categoryId: salaryA.id,
      date: "2026-12-01",
      paymentMethod: "BANK_TRANSFER",
    });

    await createBudget(userAId, {
      categoryId: foodA.id,
      month: "2026-12",
      amount: "5000.00",
    });

    // Duplicate budget for same category/month fails
    await expect(
      createBudget(userAId, {
        categoryId: foodA.id,
        month: "2026-12",
        amount: "6000.00",
      })
    ).rejects.toThrow();

    const [budgets, dashboard, report] = await Promise.all([
      listBudgets(userAId, "2026-12"),
      getDashboardData(userAId, "2026-12"),
      getMonthlyReport(userAId, "2026-12"),
    ]);

    expect(budgets[0].spent).toBe("1500.50");
    expect(budgets[0].remaining).toBe("3499.50");
    expect(dashboard.summary.totalIncome).toBe(report.summary.totalIncome);
    expect(dashboard.summary.totalExpenses).toBe(report.summary.totalExpenses);
    expect(dashboard.summary.netSavings).toBe(report.summary.netSavings);
    expect(dashboard.summary.netSavings).toBe("48499.50");

    // Atomic goal contribution add + delete
    const goal = await createGoal(userAId, {
      name: "Emergency Test",
      targetAmount: "10000.00",
      currentAmount: "2000.00",
    });

    const added = await addGoalContribution(userAId, goal.id, {
      amount: "3000.00",
      date: "2026-12-12",
      note: "Monthly transfer",
    });
    expect(added.goal.currentAmount).toBe("5000.00");

    const removed = await deleteGoalContribution(
      userAId,
      goal.id,
      added.contribution.id
    );
    expect(removed.goal.currentAmount).toBe("2000.00");

    const userBGoals = await listGoals(userBId);
    expect(userBGoals.length).toBe(0);
  });
});
