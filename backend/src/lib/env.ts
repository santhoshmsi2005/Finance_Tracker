import { z } from "zod";

const envSchema = z.object({
  DATABASE_URL: z.string().min(1, "DATABASE_URL is required"),
  SESSION_SECRET: z
    .string()
    .min(16, "SESSION_SECRET must be at least 16 characters"),
  NEXT_PUBLIC_APP_URL: z.string().url().default("http://localhost:3001"),
  CORS_ORIGINS: z.string().default("http://localhost:3000"),
  COOKIE_CROSS_SITE: z
    .enum(["true", "false"])
    .default("false")
    .transform((v) => v === "true"),
  DEFAULT_CURRENCY: z.string().min(3).max(10).default("INR"),
  SEED_DEMO_DATA: z
    .enum(["true", "false"])
    .default("false")
    .transform((v) => v === "true"),
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
});

let cachedEnv: z.infer<typeof envSchema> | null = null;

export function getEnv() {
  if (cachedEnv) return cachedEnv;

  const parsed = envSchema.safeParse({
    DATABASE_URL: process.env.DATABASE_URL,
    SESSION_SECRET: process.env.SESSION_SECRET,
    NEXT_PUBLIC_APP_URL: process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3001",
    CORS_ORIGINS: process.env.CORS_ORIGINS || "http://localhost:3000",
    COOKIE_CROSS_SITE: process.env.COOKIE_CROSS_SITE || "false",
    DEFAULT_CURRENCY: process.env.DEFAULT_CURRENCY || "INR",
    SEED_DEMO_DATA: process.env.SEED_DEMO_DATA || "false",
    NODE_ENV: process.env.NODE_ENV || "development",
  });

  if (!parsed.success) {
    const issues = parsed.error.issues
      .map((i) => `${i.path.join(".")}: ${i.message}`)
      .join("; ");
    throw new Error(`Invalid environment configuration: ${issues}`);
  }

  cachedEnv = parsed.data;
  return cachedEnv;
}

export function getAllowedOrigins(): string[] {
  const env = getEnv();
  const configured = env.CORS_ORIGINS.split(",")
    .map((origin) => origin.trim())
    .filter(Boolean);
  return Array.from(new Set([...configured, env.NEXT_PUBLIC_APP_URL]));
}
