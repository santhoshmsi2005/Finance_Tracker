import { NextRequest } from "next/server";
import { getSessionUser } from "@/lib/auth/session";
import { UnauthorizedError } from "@/lib/http/errors";
import type { UserProfile } from "@/types/api";

export async function requireUser(request: NextRequest): Promise<UserProfile> {
  const result = await getSessionUser(request);
  if (!result) {
    throw new UnauthorizedError("Authentication required.");
  }
  return result.user;
}
