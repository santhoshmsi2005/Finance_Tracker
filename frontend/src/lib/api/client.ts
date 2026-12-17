import type { ApiErrorEnvelope, ApiSuccessEnvelope } from "@/types/api";

export class ApiClientError extends Error {
  public readonly status: number;
  public readonly code: string;
  public readonly fieldErrors?: Record<string, string[]>;

  constructor(
    message: string,
    status: number,
    code: string,
    fieldErrors?: Record<string, string[]>
  ) {
    super(message);
    this.name = "ApiClientError";
    this.status = status;
    this.code = code;
    this.fieldErrors = fieldErrors;
  }
}

const API_BASE =
  process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, "") || "";

export function getApiUrl(path: string): string {
  const normalized = path.startsWith("/") ? path : `/${path}`;
  return `${API_BASE}/api/v1${normalized}`;
}

export async function apiRequest<T, M = Record<string, unknown>>(
  path: string,
  init?: RequestInit
): Promise<{ data: T; meta?: M }> {
  const headers = new Headers(init?.headers);
  if (init?.body && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  const response = await fetch(getApiUrl(path), {
    ...init,
    headers,
    credentials: "include",
    cache: "no-store",
  });

  const contentType = response.headers.get("content-type") || "";
  if (!contentType.includes("application/json")) {
    if (!response.ok) {
      throw new ApiClientError(
        `Request failed with status ${response.status}`,
        response.status,
        "HTTP_ERROR"
      );
    }
    throw new ApiClientError(
      "Unexpected response format from server.",
      response.status,
      "INVALID_RESPONSE"
    );
  }

  const json = (await response.json()) as
    | ApiSuccessEnvelope<T, M>
    | ApiErrorEnvelope;

  if (!response.ok || !json.success) {
    const errBody = !json.success
      ? json.error
      : { code: "HTTP_ERROR", message: "Request failed." };
    throw new ApiClientError(
      errBody.message,
      response.status,
      errBody.code,
      errBody.details?.fields
    );
  }

  return { data: json.data, meta: json.meta };
}
