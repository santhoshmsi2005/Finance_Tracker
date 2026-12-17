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
  deleteCategory,
  getCategoryById,
  updateCategory,
} from "@/lib/services/category.service";
import {
  categoryIdSchema,
  deleteCategoryQuerySchema,
  updateCategorySchema,
} from "@/lib/validators/category";

type RouteContext = { params: Promise<{ id: string }> };

export async function OPTIONS(request: NextRequest) {
  return handlePreflight(request);
}

export async function GET(request: NextRequest, context: RouteContext) {
  const requestId = createRequestId(request);
  try {
    const user = await requireUser(request);
    const { id } = await context.params;
    const validId = categoryIdSchema.parse(id);

    const item = await getCategoryById(user.id, validId);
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
    const validId = categoryIdSchema.parse(id);

    const body = await parseJsonBody(request);
    const input = updateCategorySchema.parse(body);

    const updated = await updateCategory(user.id, validId, input);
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
    const validId = categoryIdSchema.parse(id);

    const { searchParams } = new URL(request.url);
    const query = deleteCategoryQuerySchema.parse({
      reassignToCategoryId:
        searchParams.get("reassignToCategoryId") ?? undefined,
    });

    const result = await deleteCategory(
      user.id,
      validId,
      query.reassignToCategoryId
    );
    return jsonSuccess(result, { request, requestId });
  } catch (err) {
    return jsonError(err, request, requestId);
  }
}
