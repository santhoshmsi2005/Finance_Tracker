import { z } from "zod";
import { isValidCalendarDate, isValidMonth } from "@/lib/utils/date";
import { isValidPositiveMoneyString } from "@/lib/utils/money";

export const transactionTypeEnum = z.enum(["INCOME", "EXPENSE"]);
export const paymentMethodEnum = z.enum([
  "CASH",
  "UPI",
  "CARD",
  "BANK_TRANSFER",
  "OTHER",
]);

export const createTransactionSchema = z.strictObject({
  type: transactionTypeEnum,
  title: z
    .string()
    .trim()
    .min(1, "Title is required")
    .max(140, "Title must be at most 140 characters"),
  amount: z
    .string()
    .trim()
    .refine(
      isValidPositiveMoneyString,
      "Amount must be greater than zero with at most 2 decimal places"
    ),
  categoryId: z.string().uuid("Valid categoryId is required"),
  date: z
    .string()
    .trim()
    .refine(isValidCalendarDate, "Date must be a valid YYYY-MM-DD date"),
  paymentMethod: paymentMethodEnum.default("UPI"),
  description: z
    .string()
    .trim()
    .max(300, "Description must be at most 300 characters")
    .optional()
    .nullable(),
  notes: z
    .string()
    .trim()
    .max(1000, "Notes must be at most 1000 characters")
    .optional()
    .nullable(),
});

export const updateTransactionSchema = createTransactionSchema
  .partial()
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one field must be provided for update",
  });

export const transactionQuerySchema = z.object({
  page: z.coerce.number().int().min(1).optional(),
  pageSize: z.coerce.number().int().min(1).max(100).optional(),
  month: z
    .string()
    .trim()
    .refine(isValidMonth, "Month must be in YYYY-MM format")
    .optional(),
  startDate: z
    .string()
    .trim()
    .refine(isValidCalendarDate, "startDate must be YYYY-MM-DD")
    .optional(),
  endDate: z
    .string()
    .trim()
    .refine(isValidCalendarDate, "endDate must be YYYY-MM-DD")
    .optional(),
  type: transactionTypeEnum.optional(),
  categoryId: z.string().uuid("Invalid categoryId").optional(),
  paymentMethod: paymentMethodEnum.optional(),
  search: z.string().trim().max(120).optional(),
  sortBy: z.enum(["date", "amount", "createdAt"]).default("date"),
  sortOrder: z.enum(["asc", "desc"]).default("desc"),
});

export const transactionIdSchema = z.string().uuid("Invalid transaction ID");
