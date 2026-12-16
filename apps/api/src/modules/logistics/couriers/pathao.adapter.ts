import { ICourierAdapter, CourierOrderPayload, CourierBookingResult } from "./courier.interface";

export class PathaoAdapter implements ICourierAdapter {
  readonly provider = "pathao" as const;

  async bookConsignment(order: CourierOrderPayload): Promise<CourierBookingResult> {
    return {
      trackingCode: `PT-${order.orderId.slice(0, 8).toUpperCase()}`,
      consignmentId: `PT-CID-${Date.now()}`,
    };
  }

  async getTracking(consignmentId: string) {
    return { status: "in_transit", updatedAt: new Date().toISOString(), consignmentId };
  }
}
