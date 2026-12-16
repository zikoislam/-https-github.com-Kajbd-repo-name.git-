import { Worker, Job } from "bullmq";
import sql from "mssql";
import { env } from "../core/config/env";
import { logger } from "../core/utils/logger";
import { withTenantContext } from "../database/connection";
import { SteadfastAdapter } from "../modules/logistics/couriers/steadfast.adapter";
import { PathaoAdapter } from "../modules/logistics/couriers/pathao.adapter";
import { RedxAdapter } from "../modules/logistics/couriers/redx.adapter";

const adapters = {
  steadfast: new SteadfastAdapter(),
  pathao: new PathaoAdapter(),
  redx: new RedxAdapter(),
};

export const courierWorker = new Worker(
  "courier-retry",
  async (job: Job) => {
    const { tenantId, provider, order } = job.data as {
      tenantId: string;
      provider: "steadfast" | "pathao" | "redx";
      order: { orderId: string; customerName: string; customerPhone: string; deliveryAddress: string; codAmountBdt: number };
    };

    const adapter = adapters[provider];
    const booking = await adapter.bookConsignment(order);

    await withTenantContext(tenantId, async (request) => {
      request.input("TenantId", sql.UniqueIdentifier, tenantId);
      request.input("OrderId", sql.UniqueIdentifier, order.orderId);
      request.input("CourierName", sql.NVarChar(50), provider);
      request.input("TrackingCode", sql.NVarChar(100), booking.trackingCode);
      request.input("CodAmountBdt", sql.Decimal(12, 2), order.codAmountBdt);
      await request.query(`
        INSERT INTO dbo.CourierConsignments (TenantId, OrderId, CourierName, TrackingCode, CodAmountBdt, Status)
        VALUES (@TenantId, @OrderId, @CourierName, @TrackingCode, @CodAmountBdt, 'booked');
        UPDATE dbo.Orders SET Status = 'DISPATCHED' WHERE Id = @OrderId;
      `);
    });

    logger.info("Courier retry succeeded", { orderId: order.orderId, provider, trackingCode: booking.trackingCode });
    return booking;
  },
  { connection: { url: env.REDIS_URL } }
);
