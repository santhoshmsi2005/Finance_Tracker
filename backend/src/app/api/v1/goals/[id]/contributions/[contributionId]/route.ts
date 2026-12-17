import { NextRequest } from "next/server";
import { requireUser } from "@/lib/auth/require-user";
import { handlePreflight } from "@/lib/http/cors";
import { verifyCsrfOrigin } from "@/lib/http/csrf";
import { createRequestId, jsonError, jsonSuccess } from "@/lib/http/response";
import { deleteGoalContribution } from "@/lib/services/goal.service";
import { contributionIdSchema, goalIdSchema } from "@/lib/validators/goal";

type RouteContext = {
  params: Promise<{ id: string; contributionId: string }>;
};

export async function OPTIONS(request: NextRequest) {
  return handlePreflight(request);
}

export async function DELETE(request: NextRequest, context: RouteContext) {
  const requestId = createRequestId(request);
  try {
    verifyCsrfOrigin(request);
    const user = await requireUser(request);
    const { id, contributionId } = await context.params;
    const validGoalId = goalIdSchema.parse(id);
    const validContributionId = contributionIdSchema.parse(contributionId);

    const result = await deleteGoalContribution(
      user.id,
      validGoalId,
      validContributionId
    );
    return jsonSuccess(result, { request, requestId });
  } catch (err) {
    return jsonError(err, request, requestId);
  }
}
