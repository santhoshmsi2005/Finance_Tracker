import { prisma } from "@/lib/prisma";
import { getEnv } from "@/lib/env";
import { hashPassword, verifyPassword } from "@/lib/auth/password";
import { createSession } from "@/lib/auth/session";
import { ConflictError, UnauthorizedError } from "@/lib/http/errors";
import type { UserProfile } from "@/types/api";

export const DEFAULT_CATEGORIES: Array<{
  name: string;
  type: "INCOME" | "EXPENSE";
  icon: string;
  color: string;
}> = [
  { name: "Salary", type: "INCOME", icon: "briefcase", color: "#16A34A" },
  { name: "Freelance", type: "INCOME", icon: "laptop", color: "#10B981" },
  { name: "Investments", type: "INCOME", icon: "trending-up", color: "#8B5CF6" },
  { name: "Bonus", type: "INCOME", icon: "gift", color: "#06B6D4" },
  { name: "Other Income", type: "INCOME", icon: "wallet", color: "#6366F1" },
  { name: "Housing", type: "EXPENSE", icon: "home", color: "#6366F1" },
  { name: "Food", type: "EXPENSE", icon: "utensils", color: "#F59E0B" },
  { name: "Transport", type: "EXPENSE", icon: "car", color: "#3B82F6" },
  { name: "Utilities", type: "EXPENSE", icon: "zap", color: "#10B981" },
  { name: "Healthcare", type: "EXPENSE", icon: "heart-pulse", color: "#EF4444" },
  { name: "Shopping", type: "EXPENSE", icon: "shopping-bag", color: "#EC4899" },
  { name: "Entertainment", type: "EXPENSE", icon: "film", color: "#8B5CF6" },
  { name: "Education", type: "EXPENSE", icon: "graduation-cap", color: "#14B8A6" },
  { name: "Other", type: "EXPENSE", icon: "circle-ellipsis", color: "#64748B" },
];

export async function registerUser(input: {
  name: string;
  email: string;
  password: string;
}): Promise<{
  user: UserProfile;
  rawToken: string;
  expiresAt: Date;
}> {
  const email = input.email.trim().toLowerCase();
  const existing = await prisma.user.findUnique({
    where: { email },
    select: { id: true },
  });

  if (existing) {
    throw new ConflictError("An account with this email already exists.");
  }

  const passwordHash = await hashPassword(input.password);
  const { DEFAULT_CURRENCY } = getEnv();

  const user = await prisma.$transaction(async (tx) => {
    const createdUser = await tx.user.create({
      data: {
        name: input.name.trim(),
        email,
        passwordHash,
        currency: DEFAULT_CURRENCY,
        theme: "SYSTEM",
      },
      select: {
        id: true,
        name: true,
        email: true,
        currency: true,
        theme: true,
      },
    });

    await tx.category.createMany({
      data: DEFAULT_CATEGORIES.map((cat) => ({
        userId: createdUser.id,
        name: cat.name,
        normalizedName: cat.name.toLowerCase(),
        type: cat.type,
        icon: cat.icon,
        color: cat.color,
        isDefault: true,
      })),
    });

    return createdUser;
  });

  const session = await createSession(user.id);
  return {
    user,
    rawToken: session.rawToken,
    expiresAt: session.expiresAt,
  };
}

export async function loginUser(input: {
  email: string;
  password: string;
}): Promise<{
  user: UserProfile;
  rawToken: string;
  expiresAt: Date;
}> {
  const email = input.email.trim().toLowerCase();
  const found = await prisma.user.findUnique({
    where: { email },
    select: {
      id: true,
      name: true,
      email: true,
      currency: true,
      theme: true,
      passwordHash: true,
    },
  });

  if (!found) {
    throw new UnauthorizedError("Invalid email or password.");
  }

  const valid = await verifyPassword(input.password, found.passwordHash);
  if (!valid) {
    throw new UnauthorizedError("Invalid email or password.");
  }

  const session = await createSession(found.id);

  return {
    user: {
      id: found.id,
      name: found.name,
      email: found.email,
      currency: found.currency,
      theme: found.theme,
    },
    rawToken: session.rawToken,
    expiresAt: session.expiresAt,
  };
}

export async function updateUserSettings(
  userId: string,
  input: {
    name?: string;
    currency?: string;
    theme?: "LIGHT" | "DARK" | "SYSTEM";
  }
): Promise<UserProfile> {
  return prisma.user.update({
    where: { id: userId },
    data: {
      ...(input.name !== undefined ? { name: input.name.trim() } : {}),
      ...(input.currency !== undefined ? { currency: input.currency } : {}),
      ...(input.theme !== undefined ? { theme: input.theme } : {}),
    },
    select: {
      id: true,
      name: true,
      email: true,
      currency: true,
      theme: true,
    },
  });
}
