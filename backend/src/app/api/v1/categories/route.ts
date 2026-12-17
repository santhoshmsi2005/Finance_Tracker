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
  createCategory,
  listCategories,
} from "@/lib/services/category.service";
import {
  categoryQuerySchema,
  createCategorySchema,
} from "@/lib/validators/category";

export async function OPTIONS(request: NextRequest) {
  return handlePreflight(request);
}

export async function GET(request: NextRequest) {
  const requestId = createRequestId(request);
  try {
    const user = await requireUser(request);
    const { searchParams } = new URL(request.url);
    const query = categoryQuerySchema.parse({
      type: searchParams.get("type") ?? undefined,
    });

    const items = await listCategories(user.id, query.type);
    return jsonSuccess(items, { request, requestId });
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
    const input = createCategorySchema.parse(body);

    const created = await createCategory(user.id, input);
    return jsonSuccess(created, { status: 201, request, requestId });
  } catch (err) {
    return jsonError(err, request, requestId);
  }
}
