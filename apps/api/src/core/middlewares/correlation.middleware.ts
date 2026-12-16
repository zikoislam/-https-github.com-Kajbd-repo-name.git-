import { Request, Response, NextFunction } from "express";
import crypto from "crypto";

declare global {
  namespace Express {
    interface Request {
      correlationId?: string;
    }
  }
}

export function correlationMiddleware(req: Request, res: Response, next: NextFunction) {
  const incoming = req.headers["x-correlation-id"];
  const correlationId =
    typeof incoming === "string" && incoming.trim()
      ? incoming.trim()
      : `corr_${Date.now()}_${crypto.randomBytes(4).toString("hex")}`;

  req.correlationId = correlationId;
  res.setHeader("x-correlation-id", correlationId);
  next();
}
