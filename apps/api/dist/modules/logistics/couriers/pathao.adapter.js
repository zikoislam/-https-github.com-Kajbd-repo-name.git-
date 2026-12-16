"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.PathaoAdapter = void 0;
class PathaoAdapter {
    provider = "pathao";
    async bookConsignment(order) {
        return {
            trackingCode: `PT-${order.orderId.slice(0, 8).toUpperCase()}`,
            consignmentId: `PT-CID-${Date.now()}`,
        };
    }
    async getTracking(consignmentId) {
        return { status: "in_transit", updatedAt: new Date().toISOString(), consignmentId };
    }
}
exports.PathaoAdapter = PathaoAdapter;
