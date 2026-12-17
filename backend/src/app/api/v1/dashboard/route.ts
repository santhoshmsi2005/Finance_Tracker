import { NextRequest } from "next/server";
import { z } from "zod";
import { requireUser } from "@/lib/auth/require-user";
import { handlePreflight } from "@/lib/http/cors";
import { createRequestId, jsonError, jsonSuccess } from "@/lib/http/response";
import { getDashboardData } from "@/lib/services/dashboard.service";
import { getCurrentMonthUTC, isValidMonth } from "@/lib/utils/date";

const dashboardQuerySchema = z.object({
  month: z
    .string()
    .trim()
    .refine(isValidMonth, "Month must be in YYYY-MM format")
    .optional(),
});

export async function OPTIONS(request: NextRequest) {
  return handlePreflight(request);
}

export async function GET(request: NextRequest) {
  const requestId = createRequestId(request);
  try {
    const user = await requireUser(request);
    const { searchParams } = new URL(request.url);
    const query = dashboardQuerySchema.parse({
      month: searchParams.get("month") ?? undefined,
    });

    const month = query.month ?? getCurrentMonthUTC();
    const data = await getDashboardData(user.id, month);
    return jsonSuccess(data, { request, requestId });
  } catch (err) {
    return jsonError(err, request, requestId);
  }
}
