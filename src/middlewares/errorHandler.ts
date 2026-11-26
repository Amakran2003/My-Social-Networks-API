import { ErrorRequestHandler } from "express";

export const errorHandler: ErrorRequestHandler = (error: any, _req, res, _next) => {
  const statusCode = error.statusCode ?? 500;
  res.status(statusCode).json({
    error: error.message ?? "Une erreur interne est survenue."
  });
};
