import { ICourierAdapter, CourierOrderPayload, CourierBookingResult } from "./courier.interface";
import { UpstreamCourierError } from "../../../core/errors/app.error";

export class SteadfastAdapter implements ICourierAdapter {
  readonly provider = "steadfast" as const;

  async bookConsignment(order: CourierOrderPayload): Promise<CourierBookingResult> {
    if (!process.env.STEADFAST_API_KEY) {
      return {
        trackingCode: `SF-${order.orderId.slice(0, 8).toUpperCase()}`,
        consignmentId: `SF-CID-${Date.now()}`,
      };
    }

    const res = await fetch("https://portal.packzy.com/api/v1/create_order", {
      method: "POST",
      headers: {
        "Api-Key": process.env.STEADFAST_API_KEY,
        "Secret-Key": process.env.STEADFAST_SECRET_KEY || "",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        invoice: order.orderId,
        recipient_name: order.customerName,
        recipient_phone: order.customerPhone,
        recipient_address: order.deliveryAddress,
        cod_amount: order.codAmountBdt,
      }),
    });

    if (res.status >= 500) {
      throw new UpstreamCourierError(`Steadfast API error: ${res.status}`);
    }
    const data = (await res.json()) as { consignment?: { tracking_code?: string; consignment_id?: string } };
    return {
      trackingCode: data.consignment?.tracking_code || `SF-${Date.now()}`,
      consignmentId: String(data.consignment?.consignment_id || Date.now()),
      rawResponse: data,
    };
  }

  async getTracking(consignmentId: string) {
    return { status: "in_transit", updatedAt: new Date().toISOString(), consignmentId };
  }
}
