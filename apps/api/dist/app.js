"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.app = void 0;
const express_1 = __importDefault(require("express"));
const cors_1 = __importDefault(require("cors"));
const correlation_middleware_1 = require("./core/middlewares/correlation.middleware");
const security_middleware_1 = require("./core/middlewares/security.middleware");
const error_middleware_1 = require("./core/middlewares/error.middleware");
const admin_auth_routes_1 = require("./modules/admin-auth/admin-auth.routes");
const auth_routes_1 = require("./modules/auth/auth.routes");
const catalog_routes_1 = require("./modules/catalog/catalog.routes");
const inventory_routes_1 = require("./modules/inventory/inventory.routes");
const webhooks_routes_1 = require("./modules/webhooks/webhooks.routes");
const geo_routes_1 = require("./modules/geo/geo.routes");
const risk_routes_1 = require("./modules/risk/risk.routes");
const order_otp_routes_1 = require("./modules/orders/order-otp.routes");
const orders_routes_1 = require("./modules/orders/orders.routes");
const logistics_routes_1 = require("./modules/logistics/logistics.routes");
const mfs_routes_1 = require("./modules/payments/mfs.routes");
const pos_routes_1 = require("./modules/pos/pos.routes");
const reports_routes_1 = require("./modules/reports/reports.routes");
const profile_routes_1 = require("./modules/profile/profile.routes");
const cost_guide_routes_1 = require("./modules/cost-guide/cost-guide.routes");
const ai_routes_1 = require("./modules/ai/ai.routes");
const kaaj_jobs_routes_1 = require("./modules/kaaj-jobs/kaaj-jobs.routes");
const wallet_routes_1 = require("./modules/wallet/wallet.routes");
const sos_routes_1 = require("./modules/sos/sos.routes");
exports.app = (0, express_1.default)();
exports.app.use(security_middleware_1.securityHeadersMiddleware);
exports.app.use((0, security_middleware_1.createRateLimiter)({ windowMs: 60 * 1000, max: 120, keyPrefix: "global_api" }));
exports.app.use(correlation_middleware_1.correlationMiddleware);
exports.app.use((0, cors_1.default)({
    origin: process.env.CORS_ORIGIN?.split(",") || ["http://localhost:3000"],
    credentials: true,
}));
// Capture rawBody BEFORE route registration (required for Meta HMAC-SHA256 verification)
exports.app.use(express_1.default.json({
    verify: (req, _res, buf) => {
        req.rawBody = buf;
    },
}));
exports.app.get("/health", (_req, res) => {
    res.json({ status: "ok", service: "apps/api" });
});
exports.app.use("/api/admin/auth", admin_auth_routes_1.adminAuthRouter);
exports.app.use("/api/v1/auth", auth_routes_1.authRouter);
exports.app.use("/api/v1/products/variants", inventory_routes_1.inventoryRouter);
exports.app.use("/api/v1/products", catalog_routes_1.catalogRouter);
exports.app.use("/api/v1/webhooks", webhooks_routes_1.webhooksRouter);
exports.app.use("/api/v1/geo", geo_routes_1.geoRouter);
exports.app.use("/api/v1/customers", risk_routes_1.riskRouter);
exports.app.use("/api/v1/orders", orders_routes_1.ordersRouter);
exports.app.use("/api/v1/orders", order_otp_routes_1.orderOtpRouter);
exports.app.use("/api/v1/couriers", logistics_routes_1.logisticsRouter);
exports.app.use("/api/v1/logistics", logistics_routes_1.logisticsRouter);
exports.app.use("/api/v1/mfs", mfs_routes_1.mfsRouter);
exports.app.use("/api/v1/pos", pos_routes_1.posRouter);
exports.app.use("/api/v1/reports", reports_routes_1.reportsRouter);
exports.app.use("/api/v1/profile", profile_routes_1.profileRouter);
exports.app.use("/api/v1", cost_guide_routes_1.costGuideRouter);
exports.app.use("/api/v1/ai", ai_routes_1.aiRouter);
exports.app.use("/api/v1/kaaj", kaaj_jobs_routes_1.kaajJobsRouter);
exports.app.use("/api/v1/wallet", wallet_routes_1.walletRouter);
exports.app.use("/api/v1/sos", sos_routes_1.sosRouter);
exports.app.use(error_middleware_1.globalErrorHandler);
