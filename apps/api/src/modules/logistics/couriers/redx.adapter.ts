import { ICourierAdapter, CourierOrderPayload, CourierBookingResult } from "./courier.interface";

export class RedxAdapter implements ICourierAdapter {
  readonly provider = "redx" as const;

  async bookConsignment(order: CourierOrderPayload): Promise<CourierBookingResult> {
    return {
      trackingCode: `RX-${order.orderId.slice(0, 8).toUpperCase()}`,
      consignmentId: `RX-CID-${Date.now()}`,
    };
  }

  async getTracking(consignmentId: string) {
    return { status: "in_transit", updatedAt: new Date().toISOString(), consignmentId };
  }
}
