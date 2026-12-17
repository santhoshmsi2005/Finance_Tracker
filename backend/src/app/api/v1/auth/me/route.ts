import { NextRequest } from "next/server";
import { requireUser } from "@/lib/auth/require-user";
import { handlePreflight } from "@/lib/http/cors";
import { createRequestId, jsonError, jsonSuccess } from "@/lib/http/response";

export async function OPTIONS(request: NextRequest) {
  return handlePreflight(request);
}

export async function GET(request: NextRequest) {
  const requestId = createRequestId(request);
  try {
    const user = await requireUser(request);
    return jsonSuccess(user, { request, requestId });
  } catch (err) {
    return jsonError(err, request, requestId);
  }
}
