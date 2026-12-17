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
  addGoalContribution,
  listGoalContributions,
} from "@/lib/services/goal.service";
import {
  createGoalContributionSchema,
  goalIdSchema,
} from "@/lib/validators/goal";

type RouteContext = { params: Promise<{ id: string }> };

export async function OPTIONS(request: NextRequest) {
  return handlePreflight(request);
}

export async function GET(request: NextRequest, context: RouteContext) {
  const requestId = createRequestId(request);
  try {
    const user = await requireUser(request);
    const { id } = await context.params;
    const validId = goalIdSchema.parse(id);

    const items = await listGoalContributions(user.id, validId);
    return jsonSuccess(items, { request, requestId });
  } catch (err) {
    return jsonError(err, request, requestId);
  }
}

export async function POST(request: NextRequest, context: RouteContext) {
  const requestId = createRequestId(request);
  try {
    verifyCsrfOrigin(request);
    const user = await requireUser(request);
    const { id } = await context.params;
    const validId = goalIdSchema.parse(id);

    const body = await parseJsonBody(request);
    const input = createGoalContributionSchema.parse(body);

    const result = await addGoalContribution(user.id, validId, input);
    return jsonSuccess(result, { status: 201, request, requestId });
  } catch (err) {
    return jsonError(err, request, requestId);
  }
}
