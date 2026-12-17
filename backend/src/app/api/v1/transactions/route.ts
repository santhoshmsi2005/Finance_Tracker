import { NextRequest } from "next/server";
import { requireUser } from "@/lib/auth/require-user";
import { handlePreflight } from "@/lib/http/cors";
import { verifyCsrfOrigin } from "@/lib/http/csrf";
import {
  createRequestId,
  jsonError,
  jsonSuccess,
  parseJsonBody,
} from "@/lib/http/response";
import {
  createTransaction,
  listTransactions,
} from "@/lib/services/transaction.service";
import {
  createTransactionSchema,
  transactionQuerySchema,
} from "@/lib/validators/transaction";

export async function OPTIONS(request: NextRequest) {
  return handlePreflight(request);
}

export async function GET(request: NextRequest) {
  const requestId = createRequestId(request);
  try {
    const user = await requireUser(request);
    const { searchParams } = new URL(request.url);
    const query = transactionQuerySchema.parse({
      page: searchParams.get("page") ?? undefined,
      pageSize: searchParams.get("pageSize") ?? undefined,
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

    const result = await listTransactions(user.id, query);
    return jsonSuccess(result.items, {
      meta: result.meta,
      request,
      requestId,
    });
  } catch (err) {
    return jsonError(err, request, requestId);
  }
}

export async function POST(request: NextRequest) {
  const requestId = createRequestId(request);
  try {
    verifyCsrfOrigin(request);
    const user = await requireUser(request);
    const body = await parseJsonBody(request);
    const input = createTransactionSchema.parse(body);

    const created = await createTransaction(user.id, input);
    return jsonSuccess(created, { status: 201, request, requestId });
  } catch (err) {
    return jsonError(err, request, requestId);
  }
}
