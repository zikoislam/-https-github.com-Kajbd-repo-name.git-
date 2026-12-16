import express, { Request, Response } from "express";
import cors from "cors";
import { correlationMiddleware } from "./core/middlewares/correlation.middleware";
import { securityHeadersMiddleware, createRateLimiter } from "./core/middlewares/security.middleware";
import { globalErrorHandler } from "./core/middlewares/error.middleware";
import { adminAuthRouter } from "./modules/admin-auth/admin-auth.routes";
import { authRouter } from "./modules/auth/auth.routes";
import { catalogRouter } from "./modules/catalog/catalog.routes";
import { inventoryRouter } from "./modules/inventory/inventory.routes";
import { webhooksRouter } from "./modules/webhooks/webhooks.routes";
import { geoRouter } from "./modules/geo/geo.routes";
import { riskRouter } from "./modules/risk/risk.routes";
import { orderOtpRouter } from "./modules/orders/order-otp.routes";
import { ordersRouter } from "./modules/orders/orders.routes";
import { logisticsRouter } from "./modules/logistics/logistics.routes";
import { mfsRouter } from "./modules/payments/mfs.routes";
import { posRouter } from "./modules/pos/pos.routes";
import { reportsRouter } from "./modules/reports/reports.routes";
import { profileRouter } from "./modules/profile/profile.routes";
import { costGuideRouter } from "./modules/cost-guide/cost-guide.routes";
import { aiRouter } from "./modules/ai/ai.routes";
import { kaajJobsRouter } from "./modules/kaaj-jobs/kaaj-jobs.routes";
import { walletRouter } from "./modules/wallet/wallet.routes";
import { sosRouter } from "./modules/sos/sos.routes";
import { phase2Router } from "./modules/phase2/phase2.routes";

declare module "http" {
  interface IncomingMessage {
    rawBody?: Buffer;
  }
}

export const app = express();

app.use(securityHeadersMiddleware);
app.use(createRateLimiter({ windowMs: 60 * 1000, max: 120, keyPrefix: "global_api" }));
app.use(correlationMiddleware);
app.use(
  cors({
    origin: process.env.CORS_ORIGIN?.split(",") || ["http://localhost:3000"],
    credentials: true,
  })
);

// Capture rawBody BEFORE route registration (required for Meta HMAC-SHA256 verification)
app.use(
  express.json({
    verify: (req, _res, buf) => {
      req.rawBody = buf;
    },
  })
);

app.get("/health", (_req: Request, res: Response) => {
  res.json({ status: "ok", service: "apps/api" });
});

app.use("/api/admin/auth", adminAuthRouter);
app.use("/api/v1/auth", authRouter);
app.use("/api/v1/products/variants", inventoryRouter);
app.use("/api/v1/products", catalogRouter);
app.use("/api/v1/webhooks", webhooksRouter);
app.use("/api/v1/geo", geoRouter);
app.use("/api/v1/customers", riskRouter);
app.use("/api/v1/orders", ordersRouter);
app.use("/api/v1/orders", orderOtpRouter);
app.use("/api/v1/couriers", logisticsRouter);
app.use("/api/v1/logistics", logisticsRouter);
app.use("/api/v1/mfs", mfsRouter);
app.use("/api/v1/pos", posRouter);
app.use("/api/v1/reports", reportsRouter);
app.use("/api/v1/profile", profileRouter);
app.use("/api/v1", costGuideRouter);
app.use("/api/v1/ai", aiRouter);
app.use("/api/v1/kaaj", kaajJobsRouter);
app.use("/api/v1/wallet", walletRouter);
app.use("/api/v1/sos", sosRouter);
app.use("/api/v1/phase2", phase2Router);

app.use(globalErrorHandler);
