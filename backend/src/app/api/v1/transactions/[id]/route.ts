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
  deleteTransaction,
  getTransactionById,
  updateTransaction,
} from "@/lib/services/transaction.service";
import {
  transactionIdSchema,
  updateTransactionSchema,
} from "@/lib/validators/transaction";

type RouteContext = { params: Promise<{ id: string }> };

export async function OPTIONS(request: NextRequest) {
  return handlePreflight(request);
}

export async function GET(request: NextRequest, context: RouteContext) {
  const requestId = createRequestId(request);
  try {
    const user = await requireUser(request);
    const { id } = await context.params;
    const validId = transactionIdSchema.parse(id);

    const item = await getTransactionById(user.id, validId);
    return jsonSuccess(item, { request, requestId });
  } catch (err) {
    return jsonError(err, request, requestId);
  }
}

export async function PATCH(request: NextRequest, context: RouteContext) {
  const requestId = createRequestId(request);
  try {
    verifyCsrfOrigin(request);
    const user = await requireUser(request);
    const { id } = await context.params;
    const validId = transactionIdSchema.parse(id);

    const body = await parseJsonBody(request);
    const input = updateTransactionSchema.parse(body);

    const updated = await updateTransaction(user.id, validId, input);
    return jsonSuccess(updated, { request, requestId });
  } catch (err) {
    return jsonError(err, request, requestId);
  }
}

export async function DELETE(request: NextRequest, context: RouteContext) {
  const requestId = createRequestId(request);
  try {
    verifyCsrfOrigin(request);
    const user = await requireUser(request);
    const { id } = await context.params;
    const validId = transactionIdSchema.parse(id);

    const result = await deleteTransaction(user.id, validId);
    return jsonSuccess(result, { request, requestId });
  } catch (err) {
    return jsonError(err, request, requestId);
  }
}
