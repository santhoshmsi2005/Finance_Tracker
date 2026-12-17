import { describe, expect, it } from "vitest";
import { createTransactionSchema } from "@/lib/validators/transaction";
import { createBudgetSchema } from "@/lib/validators/budget";
import { createGoalSchema } from "@/lib/validators/goal";
import { registerSchema } from "@/lib/validators/auth";

describe("Zod request validators", () => {
  it("rejects unknown fields on strict schemas", () => {
    const res = createTransactionSchema.safeParse({
      type: "EXPENSE",
      title: "Coffee",
      amount: "250.00",
      categoryId: "11111111-1111-4111-8111-111111111111",
      date: "2026-12-11",
      paymentMethod: "UPI",
      userId: "22222222-2222-4222-8222-222222222222",
    });
    expect(res.success).toBe(false);
  });

  it("validates register password strength and email normalization", () => {
    const ok = registerSchema.safeParse({
      name: "Alex",
      email: "  ALEX@Example.COM ",
      password: "Password123",
    });
    expect(ok.success).toBe(true);
    if (ok.success) {
      expect(ok.data.email).toBe("alex@example.com");
    }

    const weak = registerSchema.safeParse({
      name: "Alex",
      email: "alex@example.com",
      password: "passwordonly",
    });
    expect(weak.success).toBe(false);
  });

  it("validates budget month and positive amount", () => {
    expect(
      createBudgetSchema.safeParse({
        categoryId: "11111111-1111-4111-8111-111111111111",
        month: "2026-12",
        amount: "10000.00",
      }).success
    ).toBe(true);

    expect(
      createBudgetSchema.safeParse({
        categoryId: "11111111-1111-4111-8111-111111111111",
        month: "2026-15",
        amount: "0.00",
      }).success
    ).toBe(false);
  });

  it("validates goal creation", () => {
    expect(
      createGoalSchema.safeParse({
        name: "Emergency Fund",
        targetAmount: "100000.00",
        currentAmount: "0.00",
        targetDate: "2027-12-31",
      }).success
    ).toBe(true);
  });
});
