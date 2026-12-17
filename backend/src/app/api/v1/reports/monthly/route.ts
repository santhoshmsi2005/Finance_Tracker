import { NextRequest } from "next/server";
import { z } from "zod";
import { requireUser } from "@/lib/auth/require-user";
import { handlePreflight } from "@/lib/http/cors";
import { createRequestId, jsonError, jsonSuccess } from "@/lib/http/response";
import { getMonthlyReport } from "@/lib/services/report.service";
import { getCurrentMonthUTC, isValidMonth } from "@/lib/utils/date";

const reportQuerySchema = z.object({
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
    const query = reportQuerySchema.parse({
      month: searchParams.get("month") ?? undefined,
    });

    const month = query.month ?? getCurrentMonthUTC();
    const report = await getMonthlyReport(user.id, month);
    return jsonSuccess(report, { request, requestId });
  } catch (err) {
    return jsonError(err, request, requestId);
  }
}
