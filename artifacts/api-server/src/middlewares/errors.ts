import type { ErrorRequestHandler, RequestHandler } from "express";
import { ZodError } from "zod";

export const notFoundHandler: RequestHandler = (_req, res) => {
  res.status(404).json({ error: "not_found", message: "Route not found" });
};

export const jsonErrorHandler: ErrorRequestHandler = (err, req, res, _next) => {
  if (res.headersSent) return;

  // Zod schema validation failures → 400 with the first issue's message
  if (err instanceof ZodError) {
    const issue = err.issues[0];
    const path = issue?.path?.join(".") || "body";
    const msg = issue ? `${path}: ${issue.message}` : "Invalid request body";
    req.log?.warn({ issues: err.issues }, "Validation error");
    res.status(400).json({ error: "validation_error", message: msg });
    return;
  }

  req.log?.error({ err }, "Unhandled request error");
  const status = typeof err?.status === "number" ? err.status : 500;
  res.status(status).json({
    error: status >= 500 ? "internal_error" : "request_error",
    message:
      process.env["NODE_ENV"] === "production"
        ? "Server xatosi yuz berdi"
        : err?.message ?? "Unexpected error",
  });
};
