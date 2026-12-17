import { z } from "zod";
import { isValidCalendarDate } from "@/lib/utils/date";
import {
  isValidNonNegativeMoneyString,
  isValidPositiveMoneyString,
} from "@/lib/utils/money";

const COLOR_REGEX = /^#[0-9A-Fa-f]{6}$/;

export const createGoalSchema = z.strictObject({
  name: z
    .string()
    .trim()
    .min(1, "Goal name is required")
    .max(100, "Goal name must be at most 100 characters"),
  icon: z
    .string()
    .trim()
    .min(1)
    .max(50)
    .regex(/^[a-zA-Z0-9_-]+$/, "Invalid icon identifier")
    .optional()
    .nullable(),
  color: z
    .string()
    .trim()
    .regex(COLOR_REGEX, "Color must be a 6-digit hex code")
    .optional()
    .nullable(),
  targetAmount: z
    .string()
    .trim()
    .refine(
      isValidPositiveMoneyString,
      "Target amount must be greater than zero"
    ),
  currentAmount: z
    .string()
    .trim()
    .refine(
      isValidNonNegativeMoneyString,
      "Current amount must be zero or positive"
    )
    .default("0.00"),
  targetDate: z
    .string()
    .trim()
    .refine(isValidCalendarDate, "Target date must be a valid YYYY-MM-DD date")
    .optional()
    .nullable(),
});

export const updateGoalSchema = z
  .strictObject({
    name: z.string().trim().min(1).max(100).optional(),
    icon: z
      .string()
      .trim()
      .min(1)
      .max(50)
      .regex(/^[a-zA-Z0-9_-]+$/, "Invalid icon identifier")
      .optional()
      .nullable(),
    color: z
      .string()
      .trim()
      .regex(COLOR_REGEX, "Color must be a 6-digit hex code")
      .optional()
      .nullable(),
    targetAmount: z
      .string()
      .trim()
      .refine(
        isValidPositiveMoneyString,
        "Target amount must be greater than zero"
      )
      .optional(),
    currentAmount: z
      .string()
      .trim()
      .refine(
        isValidNonNegativeMoneyString,
        "Current amount must be zero or positive"
      )
      .optional(),
    targetDate: z
      .string()
      .trim()
      .refine(
        isValidCalendarDate,
        "Target date must be a valid YYYY-MM-DD date"
      )
      .optional()
      .nullable(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one field must be provided for update",
  });

export const createGoalContributionSchema = z.strictObject({
  amount: z
    .string()
    .trim()
    .refine(
      isValidPositiveMoneyString,
      "Contribution amount must be greater than zero"
    ),
  date: z
    .string()
    .trim()
    .refine(isValidCalendarDate, "Date must be a valid YYYY-MM-DD date"),
  note: z
    .string()
    .trim()
    .max(300, "Note must be at most 300 characters")
    .optional()
    .nullable(),
});

export const goalIdSchema = z.string().uuid("Invalid goal ID");
export const contributionIdSchema = z
  .string()
  .uuid("Invalid contribution ID");
