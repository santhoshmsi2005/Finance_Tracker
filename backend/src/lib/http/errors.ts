import { Prisma } from "@prisma/client";
import { ZodError } from "zod";

export class AppError extends Error {
  public readonly status: number;
  public readonly code: string;
  public readonly details?: Record<string, unknown>;

  constructor(
    code: string,
    message: string,
    status: number,
    details?: Record<string, unknown>
  ) {
    super(message);
    this.name = "AppError";
    this.code = code;
    this.status = status;
    this.details = details;
  }
}

export class BadRequestError extends AppError {
  constructor(message = "Malformed request.", details?: Record<string, unknown>) {
    super("BAD_REQUEST", message, 400, details);
  }
}

export class UnauthorizedError extends AppError {
  constructor(message = "Authentication required.") {
    super("UNAUTHORIZED", message, 401);
  }
}

export class ForbiddenError extends AppError {
  constructor(message = "You do not have permission to perform this action.") {
    super("FORBIDDEN", message, 403);
  }
}

export class NotFoundError extends AppError {
  constructor(message = "Resource not found.") {
    super("NOT_FOUND", message, 404);
  }
}

export class ConflictError extends AppError {
  constructor(message = "Resource conflict.", details?: Record<string, unknown>) {
    super("CONFLICT", message, 409, details);
  }
}

export class ValidationError extends AppError {
  constructor(
    message = "Please check the submitted fields.",
    details?: Record<string, unknown>
  ) {
    super("VALIDATION_ERROR", message, 422, details);
  }
}

export class RateLimitError extends AppError {
  constructor(
    message = "Too many attempts. Please try again later.",
    retryAfterSeconds?: number
  ) {
    super(
      "RATE_LIMIT_EXCEEDED",
      message,
      429,
      retryAfterSeconds ? { retryAfterSeconds } : undefined
    );
  }
}

export function formatZodError(err: ZodError): Record<string, string[]> {
  const fieldErrors: Record<string, string[]> = {};
  for (const issue of err.issues) {
    const key = issue.path.length > 0 ? issue.path.join(".") : "_root";
    if (!fieldErrors[key]) {
      fieldErrors[key] = [];
    }
    fieldErrors[key].push(issue.message);
  }
  return fieldErrors;
}

export function normalizeError(err: unknown, requestId: string): AppError {
  if (err instanceof AppError) {
    return err;
  }

  if (err instanceof ZodError) {
    return new ValidationError("Please check the submitted fields.", {
      fields: formatZodError(err),
    });
  }

  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    if (err.code === "P2002") {
      return new ConflictError("A matching record already exists.");
    }
    if (err.code === "P2025") {
      return new NotFoundError("Resource not found.");
    }
    if (err.code === "P2003") {
      return new ConflictError("This record is referenced by other data.");
    }
  }

  if (err instanceof SyntaxError) {
    return new BadRequestError("Invalid JSON request body.");
  }

  console.error(`[API Error][requestId=${requestId}]`, err);
  return new AppError(
    "INTERNAL_ERROR",
    "An unexpected server error occurred.",
    500
  );
}
