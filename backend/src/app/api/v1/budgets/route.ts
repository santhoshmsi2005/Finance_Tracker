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
import { createBudget, listBudgets } from "@/lib/services/budget.service";
import { getCurrentMonthUTC } from "@/lib/utils/date";
import { budgetQuerySchema, createBudgetSchema } from "@/lib/validators/budget";

export async function OPTIONS(request: NextRequest) {
  return handlePreflight(request);
}

export async function GET(request: NextRequest) {
  const requestId = createRequestId(request);
  try {
    const user = await requireUser(request);
    const { searchParams } = new URL(request.url);
    const query = budgetQuerySchema.parse({
      month: searchParams.get("month") ?? undefined,
    });

    const month = query.month ?? getCurrentMonthUTC();
    const items = await listBudgets(user.id, month);
    return jsonSuccess(items, { meta: { month }, request, requestId });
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
    const input = createBudgetSchema.parse(body);

    const created = await createBudget(user.id, input);
    return jsonSuccess(created, { status: 201, request, requestId });
  } catch (err) {
    return jsonError(err, request, requestId);
  }
}
