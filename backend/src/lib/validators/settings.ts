import { z } from "zod";

export const SUPPORTED_CURRENCIES = ["INR", "USD", "EUR", "GBP"] as const;
export const THEME_PREFERENCES = ["LIGHT", "DARK", "SYSTEM"] as const;

export const updateSettingsSchema = z
  .strictObject({
    name: z
      .string()
      .trim()
      .min(2, "Name must be at least 2 characters")
      .max(100, "Name must be at most 100 characters")
      .optional(),
    currency: z
      .enum(SUPPORTED_CURRENCIES, {
        message: "Currency must be one of INR, USD, EUR, GBP",
      })
      .optional(),
    theme: z
      .enum(THEME_PREFERENCES, {
        message: "Theme must be LIGHT, DARK, or SYSTEM",
      })
      .optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one setting field must be provided",
  });
