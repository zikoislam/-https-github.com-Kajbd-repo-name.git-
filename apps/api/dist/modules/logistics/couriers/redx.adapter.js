"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.RedxAdapter = void 0;
class RedxAdapter {
    provider = "redx";
    async bookConsignment(order) {
        return {
            trackingCode: `RX-${order.orderId.slice(0, 8).toUpperCase()}`,
            consignmentId: `RX-CID-${Date.now()}`,
        };
    }
    async getTracking(consignmentId) {
        return { status: "in_transit", updatedAt: new Date().toISOString(), consignmentId };
    }
}
exports.RedxAdapter = RedxAdapter;
