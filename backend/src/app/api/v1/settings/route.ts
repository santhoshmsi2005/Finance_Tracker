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
import { updateUserSettings } from "@/lib/services/auth.service";
import { updateSettingsSchema } from "@/lib/validators/settings";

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

export async function PATCH(request: NextRequest) {
  const requestId = createRequestId(request);
  try {
    verifyCsrfOrigin(request);
    const user = await requireUser(request);
    const body = await parseJsonBody(request);
    const input = updateSettingsSchema.parse(body);

    const updated = await updateUserSettings(user.id, input);
    return jsonSuccess(updated, { request, requestId });
  } catch (err) {
    return jsonError(err, request, requestId);
  }
}
