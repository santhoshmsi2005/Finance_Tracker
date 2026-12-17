import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { handlePreflight } from "@/lib/http/cors";
import { createRequestId, jsonError, jsonSuccess } from "@/lib/http/response";

export async function OPTIONS(request: NextRequest) {
  return handlePreflight(request);
}

export async function GET(request: NextRequest) {
  const requestId = createRequestId(request);
  try {
    await prisma.$queryRaw`SELECT 1`;
    return jsonSuccess(
      { status: "ok", database: "connected", timestamp: new Date().toISOString() },
      { request, requestId }
    );
  } catch (err) {
    return jsonError(err, request, requestId);
  }
}
