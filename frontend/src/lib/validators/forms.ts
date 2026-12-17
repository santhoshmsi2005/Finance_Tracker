import { z } from "zod";

const POSITIVE_MONEY_REGEX = /^(?:0|[1-9]\d{0,11})(?:\.\d{1,2})?$/;

export const positiveAmountSchema = z
  .string()
  .trim()
  .refine(
    (v) => POSITIVE_MONEY_REGEX.test(v) && Number(v) > 0,
    "Enter a positive amount (up to 2 decimal places)"
  );

export const nonNegativeAmountSchema = z
  .string()
  .trim()
  .refine(
    (v) => POSITIVE_MONEY_REGEX.test(v) && Number(v) >= 0,
    "Enter zero or a positive amount (up to 2 decimal places)"
  );

export const loginFormSchema = z.object({
  email: z.string().trim().email("Enter a valid email address"),
  password: z.string().min(1, "Password is required"),
});

export const registerFormSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2, "Full name must be at least 2 characters")
      .max(100),
    email: z.string().trim().email("Enter a valid email address"),
    password: z
      .string()
      .min(8, "Password must be at least 8 characters")
      .refine(
        (v) => /[A-Za-z]/.test(v) && /\d/.test(v),
        "Password must include at least one letter and one number"
      ),
    confirmPassword: z.string().min(1, "Please confirm your password"),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

export const transactionFormSchema = z.object({
  type: z.enum(["INCOME", "EXPENSE"]),
  title: z.string().trim().min(1, "Title is required").max(140),
  amount: positiveAmountSchema,
  categoryId: z.string().uuid("Select a category"),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Select a valid date"),
  paymentMethod: z.enum(["CASH", "UPI", "CARD", "BANK_TRANSFER", "OTHER"]),
  description: z.string().trim().max(300).optional(),
  notes: z.string().trim().max(1000).optional(),
});

export const budgetFormSchema = z.object({
  categoryId: z.string().uuid("Select an expense category"),
  month: z.string().regex(/^\d{4}-\d{2}$/, "Select a valid month"),
  amount: positiveAmountSchema,
});

export const categoryFormSchema = z.object({
  name: z.string().trim().min(1, "Category name is required").max(60),
  type: z.enum(["INCOME", "EXPENSE"]),
  icon: z.string().trim().max(50).optional(),
  color: z
    .string()
    .trim()
    .regex(/^#[0-9A-Fa-f]{6}$/, "Use a valid hex color")
    .optional(),
});

export const goalFormSchema = z.object({
  name: z.string().trim().min(1, "Goal name is required").max(100),
  icon: z.string().trim().max(50).optional(),
  color: z
    .string()
    .trim()
    .regex(/^#[0-9A-Fa-f]{6}$/, "Use a valid hex color")
    .optional(),
  targetAmount: positiveAmountSchema,
  currentAmount: nonNegativeAmountSchema,
  targetDate: z.string().optional(),
});

export const goalContributionFormSchema = z.object({
  amount: positiveAmountSchema,
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Select a valid date"),
  note: z.string().trim().max(300).optional(),
});

export const settingsFormSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters").max(100),
  currency: z.enum(["INR", "USD", "EUR", "GBP"]),
  theme: z.enum(["LIGHT", "DARK", "SYSTEM"]),
});
