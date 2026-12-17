import "dotenv/config";
import { Prisma, PrismaClient } from "@prisma/client";
import { hashPassword } from "../src/lib/auth/password";
import { DEFAULT_CATEGORIES } from "../src/lib/services/auth.service";

const prisma = new PrismaClient();

export const DEMO_USER_EMAIL = "alex.demo@financetracker.dev";
export const DEMO_USER_PASSWORD = "DemoUser@2026";

async function main() {
  if (
    process.env.NODE_ENV === "production" &&
    process.env.SEED_DEMO_DATA !== "true"
  ) {
    console.log("Skipping demo seed in production (SEED_DEMO_DATA != true).");
    return;
  }

  console.log("Seeding demo Personal Finance Tracker data...");

  const passwordHash = await hashPassword(DEMO_USER_PASSWORD);

  const user = await prisma.user.upsert({
    where: { email: DEMO_USER_EMAIL },
    update: {
      name: "Alex Sharma (Demo)",
      currency: "INR",
    },
    create: {
      name: "Alex Sharma (Demo)",
      email: DEMO_USER_EMAIL,
      passwordHash,
      currency: "INR",
      theme: "DARK",
    },
  });

  // Ensure default categories exist idempotently
  for (const cat of DEFAULT_CATEGORIES) {
    await prisma.category.upsert({
      where: {
        userId_type_normalizedName: {
          userId: user.id,
          type: cat.type,
          normalizedName: cat.name.toLowerCase(),
        },
      },
      update: {
        icon: cat.icon,
        color: cat.color,
      },
      create: {
        userId: user.id,
        name: cat.name,
        normalizedName: cat.name.toLowerCase(),
        type: cat.type,
        icon: cat.icon,
        color: cat.color,
        isDefault: true,
      },
    });
  }

  const categories = await prisma.category.findMany({
    where: { userId: user.id },
  });
  const catId = (name: string, type: "INCOME" | "EXPENSE") => {
    const found = categories.find(
      (c) => c.normalizedName === name.toLowerCase() && c.type === type
    );
    if (!found) {
      throw new Error(`Missing seeded category ${name} (${type})`);
    }
    return found.id;
  };

  // Clear and re-insert demo transactions/budgets/goals for idempotency
  const existingTxCount = await prisma.transaction.count({
    where: { userId: user.id },
  });

  if (existingTxCount === 0) {
    const sampleTransactions: Array<{
      type: "INCOME" | "EXPENSE";
      title: string;
      amount: string;
      categoryName: string;
      date: string;
      paymentMethod: "CASH" | "UPI" | "CARD" | "BANK_TRANSFER" | "OTHER";
      description: string;
    }> = [
      // 2026-07
      { type: "INCOME", title: "Monthly Salary — July", amount: "92000.00", categoryName: "Salary", date: "2026-07-01", paymentMethod: "BANK_TRANSFER", description: "Tech Corp payroll" },
      { type: "INCOME", title: "UI Design Freelance", amount: "18500.00", categoryName: "Freelance", date: "2026-07-14", paymentMethod: "BANK_TRANSFER", description: "Design sprint" },
      { type: "EXPENSE", title: "Apartment Rent", amount: "24000.00", categoryName: "Housing", date: "2026-07-03", paymentMethod: "BANK_TRANSFER", description: "Monthly rent" },
      { type: "EXPENSE", title: "Groceries & Fresh Produce", amount: "7800.00", categoryName: "Food", date: "2026-07-09", paymentMethod: "UPI", description: "Supermarket" },
      { type: "EXPENSE", title: "Metro & Cab Commute", amount: "3400.00", categoryName: "Transport", date: "2026-07-18", paymentMethod: "UPI", description: "Monthly travel" },
      { type: "EXPENSE", title: "Electricity & Broadband", amount: "3100.00", categoryName: "Utilities", date: "2026-07-21", paymentMethod: "UPI", description: "Home bills" },

      // 2026-08
      { type: "INCOME", title: "Monthly Salary — August", amount: "92000.00", categoryName: "Salary", date: "2026-08-01", paymentMethod: "BANK_TRANSFER", description: "Tech Corp payroll" },
      { type: "INCOME", title: "Dividend Payout", amount: "12400.00", categoryName: "Investments", date: "2026-08-19", paymentMethod: "BANK_TRANSFER", description: "Equity mutual fund" },
      { type: "EXPENSE", title: "Apartment Rent", amount: "24000.00", categoryName: "Housing", date: "2026-08-03", paymentMethod: "BANK_TRANSFER", description: "Monthly rent" },
      { type: "EXPENSE", title: "Dining & Groceries", amount: "9200.00", categoryName: "Food", date: "2026-08-12", paymentMethod: "CARD", description: "Groceries and dinner" },
      { type: "EXPENSE", title: "Health Checkup", amount: "4200.00", categoryName: "Healthcare", date: "2026-08-16", paymentMethod: "CARD", description: "Annual lab panel" },
      { type: "EXPENSE", title: "Fuel & Ride Share", amount: "3800.00", categoryName: "Transport", date: "2026-08-25", paymentMethod: "UPI", description: "Commute" },

      // 2026-09
      { type: "INCOME", title: "Monthly Salary — September", amount: "95000.00", categoryName: "Salary", date: "2026-09-01", paymentMethod: "BANK_TRANSFER", description: "Tech Corp payroll" },
      { type: "INCOME", title: "API Consulting", amount: "22000.00", categoryName: "Freelance", date: "2026-09-20", paymentMethod: "BANK_TRANSFER", description: "Backend architecture review" },
      { type: "EXPENSE", title: "Apartment Rent", amount: "24000.00", categoryName: "Housing", date: "2026-09-03", paymentMethod: "BANK_TRANSFER", description: "Monthly rent" },
      { type: "EXPENSE", title: "Groceries & Meals", amount: "8400.00", categoryName: "Food", date: "2026-09-11", paymentMethod: "UPI", description: "Monthly food" },
      { type: "EXPENSE", title: "Online Course Subscription", amount: "5500.00", categoryName: "Education", date: "2026-09-15", paymentMethod: "CARD", description: "System design cohort" },
      { type: "EXPENSE", title: "Utilities & Mobile", amount: "3350.00", categoryName: "Utilities", date: "2026-09-22", paymentMethod: "UPI", description: "Fiber + power" },

      // 2026-10
      { type: "INCOME", title: "Monthly Salary — October", amount: "95000.00", categoryName: "Salary", date: "2026-10-01", paymentMethod: "BANK_TRANSFER", description: "Tech Corp payroll" },
      { type: "INCOME", title: "Festive Performance Bonus", amount: "25000.00", categoryName: "Bonus", date: "2026-10-24", paymentMethod: "BANK_TRANSFER", description: "Q3 performance bonus" },
      { type: "EXPENSE", title: "Apartment Rent", amount: "24000.00", categoryName: "Housing", date: "2026-10-03", paymentMethod: "BANK_TRANSFER", description: "Monthly rent" },
      { type: "EXPENSE", title: "Festive Shopping", amount: "11800.00", categoryName: "Shopping", date: "2026-10-18", paymentMethod: "CARD", description: "Gifts and apparel" },
      { type: "EXPENSE", title: "Food & Catering", amount: "9600.00", categoryName: "Food", date: "2026-10-21", paymentMethod: "UPI", description: "Family dinner" },
      { type: "EXPENSE", title: "Cab & Train Tickets", amount: "4900.00", categoryName: "Transport", date: "2026-10-26", paymentMethod: "UPI", description: "Weekend trip" },

      // 2026-11
      { type: "INCOME", title: "Monthly Salary — November", amount: "95000.00", categoryName: "Salary", date: "2026-11-01", paymentMethod: "BANK_TRANSFER", description: "Tech Corp payroll" },
      { type: "INCOME", title: "Portfolio Interest", amount: "8200.00", categoryName: "Investments", date: "2026-11-15", paymentMethod: "BANK_TRANSFER", description: "Bond coupon" },
      { type: "EXPENSE", title: "Apartment Rent", amount: "24000.00", categoryName: "Housing", date: "2026-11-03", paymentMethod: "BANK_TRANSFER", description: "Monthly rent" },
      { type: "EXPENSE", title: "Weekly Groceries", amount: "8100.00", categoryName: "Food", date: "2026-11-10", paymentMethod: "UPI", description: "Organic store" },
      { type: "EXPENSE", title: "Electricity & Gas", amount: "3200.00", categoryName: "Utilities", date: "2026-11-14", paymentMethod: "UPI", description: "Monthly utility" },
      { type: "EXPENSE", title: "Concert & Movies", amount: "3600.00", categoryName: "Entertainment", date: "2026-11-22", paymentMethod: "CARD", description: "Weekend outing" },
      { type: "EXPENSE", title: "Commute Pass", amount: "2900.00", categoryName: "Transport", date: "2026-11-27", paymentMethod: "UPI", description: "Metro + cab" },

      // 2026-12 (Current month)
      { type: "INCOME", title: "Monthly Salary — December", amount: "98000.00", categoryName: "Salary", date: "2026-12-01", paymentMethod: "BANK_TRANSFER", description: "Tech Corp payroll" },
      { type: "INCOME", title: "Freelance Dashboard Audit", amount: "21500.00", categoryName: "Freelance", date: "2026-12-06", paymentMethod: "BANK_TRANSFER", description: "Client retainer" },
      { type: "INCOME", title: "Mutual Fund Dividend", amount: "6400.00", categoryName: "Investments", date: "2026-12-09", paymentMethod: "BANK_TRANSFER", description: "Index fund payout" },
      { type: "EXPENSE", title: "Apartment Rent", amount: "24000.00", categoryName: "Housing", date: "2026-12-02", paymentMethod: "BANK_TRANSFER", description: "Monthly rent" },
      { type: "EXPENSE", title: "Supermarket Groceries", amount: "6450.50", categoryName: "Food", date: "2026-12-04", paymentMethod: "UPI", description: "Weekly staples & veggies" },
      { type: "EXPENSE", title: "Coffee & Bistro Lunch", amount: "1850.00", categoryName: "Food", date: "2026-12-07", paymentMethod: "CARD", description: "Team lunch" },
      { type: "EXPENSE", title: "Fiber Internet & Power", amount: "3420.00", categoryName: "Utilities", date: "2026-12-08", paymentMethod: "UPI", description: "Monthly bills" },
      { type: "EXPENSE", title: "Airport Cab & Fuel", amount: "4100.00", categoryName: "Transport", date: "2026-12-10", paymentMethod: "UPI", description: "City travel" },
      { type: "EXPENSE", title: "Dental & Pharmacy", amount: "2950.00", categoryName: "Healthcare", date: "2026-12-11", paymentMethod: "CARD", description: "Routine checkup" },
      { type: "EXPENSE", title: "Winter Jacket & Books", amount: "4600.00", categoryName: "Shopping", date: "2026-12-11", paymentMethod: "CARD", description: "Seasonal shopping" },
    ];

    await prisma.transaction.createMany({
      data: sampleTransactions.map((tx) => ({
        userId: user.id,
        categoryId: catId(tx.categoryName, tx.type),
        type: tx.type,
        title: tx.title,
        amount: new Prisma.Decimal(tx.amount),
        date: new Date(`${tx.date}T00:00:00.000Z`),
        paymentMethod: tx.paymentMethod,
        description: tx.description,
      })),
    });
  }

  // Seed 2026-12 monthly budgets
  const decemberBudgets = [
    { category: "Housing", amount: "25000.00" },
    { category: "Food", amount: "10000.00" },
    { category: "Transport", amount: "5000.00" },
    { category: "Utilities", amount: "4000.00" },
    { category: "Healthcare", amount: "4000.00" },
    { category: "Shopping", amount: "4000.00" }, // Intentionally slightly exceeded to show exceeded state!
  ];

  for (const b of decemberBudgets) {
    const categoryId = catId(b.category, "EXPENSE");
    await prisma.budget.upsert({
      where: {
        userId_categoryId_month: {
          userId: user.id,
          categoryId,
          month: "2026-12",
        },
      },
      update: { amount: new Prisma.Decimal(b.amount) },
      create: {
        userId: user.id,
        categoryId,
        month: "2026-12",
        amount: new Prisma.Decimal(b.amount),
      },
    });
  }

  // Seed savings goals if none exist
  const existingGoals = await prisma.savingsGoal.count({
    where: { userId: user.id },
  });

  if (existingGoals === 0) {
    const goalsData = [
      {
        name: "Emergency Fund",
        icon: "shield-check",
        color: "#22C55E",
        targetAmount: "300000.00",
        currentAmount: "210000.00",
        targetDate: "2027-06-30",
        contributions: [
          { amount: "150000.00", date: "2026-09-05", note: "Initial reserve transfer recorded" },
          { amount: "60000.00", date: "2026-11-05", note: "Bonus allocation recorded" },
        ],
      },
      {
        name: "Home Downpayment",
        icon: "home",
        color: "#6366F1",
        targetAmount: "800000.00",
        currentAmount: "536000.00",
        targetDate: "2028-03-31",
        contributions: [
          { amount: "536000.00", date: "2026-10-10", note: "Accumulated savings record" },
        ],
      },
      {
        name: "Japan Autumn Trip",
        icon: "plane",
        color: "#F59E0B",
        targetAmount: "180000.00",
        currentAmount: "126000.00",
        targetDate: "2027-10-15",
        contributions: [
          { amount: "126000.00", date: "2026-11-18", note: "Travel fund milestone" },
        ],
      },
      {
        name: "Executive MBA Fund",
        icon: "graduation-cap",
        color: "#8B5CF6",
        targetAmount: "250000.00",
        currentAmount: "172500.00",
        targetDate: "2027-12-31",
        contributions: [
          { amount: "172500.00", date: "2026-12-01", note: "Education reserve recorded" },
        ],
      },
    ];

    for (const g of goalsData) {
      const createdGoal = await prisma.savingsGoal.create({
        data: {
          userId: user.id,
          name: g.name,
          icon: g.icon,
          color: g.color,
          targetAmount: new Prisma.Decimal(g.targetAmount),
          currentAmount: new Prisma.Decimal(g.currentAmount),
          targetDate: new Date(`${g.targetDate}T00:00:00.000Z`),
        },
      });

      await prisma.goalContribution.createMany({
        data: g.contributions.map((c) => ({
          goalId: createdGoal.id,
          userId: user.id,
          amount: new Prisma.Decimal(c.amount),
          date: new Date(`${c.date}T00:00:00.000Z`),
          note: c.note,
        })),
      });
    }
  }

  console.log("Demo seed complete!");
  console.log(`Demo Login Email: ${DEMO_USER_EMAIL}`);
  console.log(`Demo Login Password: ${DEMO_USER_PASSWORD}`);
}

main()
  .catch((err) => {
    console.error("Seed failed:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
