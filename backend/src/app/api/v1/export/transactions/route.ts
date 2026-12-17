import { NextRequest, NextResponse } from "next/server";
import { requireUser } from "@/lib/auth/require-user";
import { applyCorsHeaders, handlePreflight } from "@/lib/http/cors";
import { createRequestId, jsonError } from "@/lib/http/response";
import { exportTransactionsCsv } from "@/lib/services/transaction.service";
import { transactionQuerySchema } from "@/lib/validators/transaction";

export async function OPTIONS(request: NextRequest) {
  return handlePreflight(request);
}

export async function GET(request: NextRequest) {
  const requestId = createRequestId(request);
  try {
    const user = await requireUser(request);
    const { searchParams } = new URL(request.url);
    const query = transactionQuerySchema.parse({
      month: searchParams.get("month") ?? undefined,
      startDate: searchParams.get("startDate") ?? undefined,
      endDate: searchParams.get("endDate") ?? undefined,
      type: searchParams.get("type") ?? undefined,
      categoryId: searchParams.get("categoryId") ?? undefined,
      paymentMethod: searchParams.get("paymentMethod") ?? undefined,
      search: searchParams.get("search") ?? undefined,
      sortBy: searchParams.get("sortBy") ?? undefined,
      sortOrder: searchParams.get("sortOrder") ?? undefined,
    });

    const { csv, filename } = await exportTransactionsCsv(user.id, query);
    const safeFilename = filename.replace(/[^a-zA-Z0-9._-]/g, "_");

    const response = new NextResponse(csv, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="${safeFilename}"`,
        "X-Request-Id": requestId,
      },
    });
    return applyCorsHeaders(response, request);
  } catch (err) {
    return jsonError(err, request, requestId);
  }
}
