import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { getEnv } from "@/lib/env";
import { prisma } from "@/lib/prisma";
import type { UserProfile } from "@/types/api";

export const SESSION_COOKIE_NAME = "ft_session";
const SESSION_TTL_SECONDS = 7 * 24 * 60 * 60; // 7 days

export function hashSessionToken(rawToken: string): string {
  const { SESSION_SECRET } = getEnv();
  return crypto
    .createHmac("sha256", SESSION_SECRET)
    .update(rawToken)
    .digest("hex");
}

export function generateSessionToken(): string {
  return crypto.randomBytes(32).toString("base64url");
}

export async function createSession(userId: string): Promise<{
  rawToken: string;
  expiresAt: Date;
}> {
  const rawToken = generateSessionToken();
  const tokenHash = hashSessionToken(rawToken);
  const expiresAt = new Date(Date.now() + SESSION_TTL_SECONDS * 1000);

  await prisma.session.create({
    data: {
      tokenHash,
      userId,
      expiresAt,
    },
  });

  return { rawToken, expiresAt };
}

export function getCookieAttributes(expiresAt?: Date) {
  const env = getEnv();
  const isProd = env.NODE_ENV === "production";
  const crossSite = env.COOKIE_CROSS_SITE;

  return {
    httpOnly: true,
    secure: isProd || crossSite,
    sameSite: (crossSite ? "none" : "lax") as "none" | "lax",
    path: "/",
    ...(expiresAt ? { expires: expiresAt } : {}),
  };
}

export function attachSessionCookie(
  response: NextResponse,
  rawToken: string,
  expiresAt: Date
): void {
  response.cookies.set(SESSION_COOKIE_NAME, rawToken, {
    ...getCookieAttributes(expiresAt),
    maxAge: SESSION_TTL_SECONDS,
  });
}

export function clearSessionCookie(response: NextResponse): void {
  response.cookies.set(SESSION_COOKIE_NAME, "", {
    ...getCookieAttributes(new Date(0)),
    maxAge: 0,
  });
}

export async function getSessionUser(
  request: NextRequest
): Promise<{ user: UserProfile; tokenHash: string } | null> {
  const rawToken = request.cookies.get(SESSION_COOKIE_NAME)?.value;
  if (!rawToken) return null;

  const tokenHash = hashSessionToken(rawToken);
  const session = await prisma.session.findUnique({
    where: { tokenHash },
    include: {
      user: {
        select: {
          id: true,
          name: true,
          email: true,
          currency: true,
          theme: true,
        },
      },
    },
  });

  if (!session) return null;

  if (session.expiresAt <= new Date()) {
    await prisma.session.deleteMany({ where: { tokenHash } });
    return null;
  }

  return {
    user: session.user,
    tokenHash,
  };
}

export async function revokeSessionByToken(rawToken: string): Promise<void> {
  const tokenHash = hashSessionToken(rawToken);
  await prisma.session.deleteMany({
    where: { tokenHash },
  });
}
