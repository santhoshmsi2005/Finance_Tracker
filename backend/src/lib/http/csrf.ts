import { NextRequest } from "next/server";
import { getAllowedOrigins } from "@/lib/env";
import { ForbiddenError } from "@/lib/http/errors";

const SAFE_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);

/**
 * Verifies Origin / Referer on state-changing requests to defend against CSRF
 * in cookie-authenticated cross-origin setups.
 */
export function verifyCsrfOrigin(request: NextRequest): void {
  if (SAFE_METHODS.has(request.method.toUpperCase())) {
    return;
  }

  const allowedOrigins = getAllowedOrigins();
  const origin = request.headers.get("origin");
  if (origin) {
    if (!allowedOrigins.includes(origin)) {
      throw new ForbiddenError("Cross-site request origin is not allowed.");
    }
    return;
  }

  const referer = request.headers.get("referer");
  if (referer) {
    try {
      const refOrigin = new URL(referer).origin;
      if (!allowedOrigins.includes(refOrigin)) {
        throw new ForbiddenError("Cross-site request referer is not allowed.");
      }
    } catch {
      throw new ForbiddenError("Invalid request referer header.");
    }
  }
}
