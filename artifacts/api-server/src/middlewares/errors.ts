import type { ErrorRequestHandler, RequestHandler } from "express";

export const notFoundHandler: RequestHandler = (_req, res) => {
  res.status(404).json({ error: "not_found", message: "Route not found" });
};

export const jsonErrorHandler: ErrorRequestHandler = (err, req, res, _next) => {
  req.log?.error({ err }, "Unhandled request error");
  if (res.headersSent) return;
  const status = typeof err?.status === "number" ? err.status : 500;
  res.status(status).json({
    error: status >= 500 ? "internal_error" : "request_error",
    message:
      process.env["NODE_ENV"] === "production"
        ? "Server xatosi yuz berdi"
        : err?.message ?? "Unexpected error",
  });
};
