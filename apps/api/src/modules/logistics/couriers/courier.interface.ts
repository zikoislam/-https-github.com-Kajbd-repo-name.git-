export interface CourierOrderPayload {
  orderId: string;
  customerName: string;
  customerPhone: string;
  deliveryAddress: string;
  codAmountBdt: number;
}

export interface CourierBookingResult {
  trackingCode: string;
  consignmentId: string;
  rawResponse?: unknown;
}

export interface ICourierAdapter {
  readonly provider: "steadfast" | "pathao" | "redx";
  bookConsignment(order: CourierOrderPayload, options?: Record<string, unknown>): Promise<CourierBookingResult>;
  getTracking(consignmentId: string): Promise<{ status: string; updatedAt: string }>;
}
