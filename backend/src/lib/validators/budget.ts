import { z } from "zod";
import { isValidMonth } from "@/lib/utils/date";
import { isValidPositiveMoneyString } from "@/lib/utils/money";

export const createBudgetSchema = z.strictObject({
  categoryId: z.string().uuid("Valid categoryId is required"),
  month: z
    .string()
    .trim()
    .refine(isValidMonth, "Month must be in YYYY-MM format"),
  amount: z
    .string()
    .trim()
    .refine(
      isValidPositiveMoneyString,
      "Budget amount must be greater than zero with at most 2 decimal places"
    ),
});

export const updateBudgetSchema = z.strictObject({
  amount: z
    .string()
    .trim()
    .refine(
      isValidPositiveMoneyString,
      "Budget amount must be greater than zero with at most 2 decimal places"
    ),
});

export const budgetQuerySchema = z.object({
  month: z
    .string()
    .trim()
    .refine(isValidMonth, "Month must be in YYYY-MM format")
    .optional(),
});

export const budgetIdSchema = z.string().uuid("Invalid budget ID");
