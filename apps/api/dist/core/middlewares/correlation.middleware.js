"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.correlationMiddleware = correlationMiddleware;
const crypto_1 = __importDefault(require("crypto"));
function correlationMiddleware(req, res, next) {
    const incoming = req.headers["x-correlation-id"];
    const correlationId = typeof incoming === "string" && incoming.trim()
        ? incoming.trim()
        : `corr_${Date.now()}_${crypto_1.default.randomBytes(4).toString("hex")}`;
    req.correlationId = correlationId;
    res.setHeader("x-correlation-id", correlationId);
    next();
}
