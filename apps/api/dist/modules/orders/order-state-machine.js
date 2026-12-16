"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.assertValidTransition = assertValidTransition;
const app_error_1 = require("../../core/errors/app.error");
const ALLOWED_TRANSITIONS = {
    PENDING: ["CONFIRMED", "CANCELLED"],
    CONFIRMED: ["DISPATCHED", "CANCELLED"],
    DISPATCHED: ["DELIVERED", "RTO_INITIATED"],
    RTO_INITIATED: ["RTO_RETURNED"],
    DELIVERED: [],
    CANCELLED: [],
    RTO_RETURNED: [],
};
function assertValidTransition(current, next) {
    const normalized = current.toUpperCase();
    const allowed = ALLOWED_TRANSITIONS[normalized] ?? [];
    if (!allowed.includes(next)) {
        throw new app_error_1.ConflictError(`INVALID_TRANSITION: Cannot transition from ${normalized} to ${next}`);
    }
}
