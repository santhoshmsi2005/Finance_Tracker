import { z } from "zod";
import { transactionTypeEnum } from "@/lib/validators/transaction";

const COLOR_REGEX = /^#[0-9A-Fa-f]{6}$/;

export const createCategorySchema = z.strictObject({
  name: z
    .string()
    .trim()
    .min(1, "Category name is required")
    .max(60, "Category name must be at most 60 characters"),
  type: transactionTypeEnum,
  icon: z
    .string()
    .trim()
    .min(1)
    .max(50, "Icon name must be at most 50 characters")
    .regex(/^[a-zA-Z0-9_-]+$/, "Invalid icon identifier")
    .optional()
    .nullable(),
  color: z
    .string()
    .trim()
    .regex(COLOR_REGEX, "Color must be a 6-digit hex code like #F59E0B")
    .optional()
    .nullable(),
});

export const updateCategorySchema = z
  .strictObject({
    name: z
      .string()
      .trim()
      .min(1, "Category name is required")
      .max(60, "Category name must be at most 60 characters")
      .optional(),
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
      .regex(COLOR_REGEX, "Color must be a 6-digit hex code like #F59E0B")
      .optional()
      .nullable(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one field must be provided for update",
  });

export const categoryQuerySchema = z.object({
  type: transactionTypeEnum.optional(),
});

export const categoryIdSchema = z.string().uuid("Invalid category ID");

export const deleteCategoryQuerySchema = z.object({
  reassignToCategoryId: z.string().uuid("Invalid reassignment category ID").optional(),
});
