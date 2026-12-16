import { ConflictError } from "../../core/errors/app.error";

export type OrderStatus =
  | "PENDING"
  | "CONFIRMED"
  | "DISPATCHED"
  | "DELIVERED"
  | "CANCELLED"
  | "RTO_INITIATED"
  | "RTO_RETURNED";

const ALLOWED_TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  PENDING: ["CONFIRMED", "CANCELLED"],
  CONFIRMED: ["DISPATCHED", "CANCELLED"],
  DISPATCHED: ["DELIVERED", "RTO_INITIATED"],
  RTO_INITIATED: ["RTO_RETURNED"],
  DELIVERED: [],
  CANCELLED: [],
  RTO_RETURNED: [],
};

export function assertValidTransition(current: string, next: OrderStatus): void {
  const normalized = current.toUpperCase() as OrderStatus;
  const allowed = ALLOWED_TRANSITIONS[normalized] ?? [];
  if (!allowed.includes(next)) {
    throw new ConflictError(`INVALID_TRANSITION: Cannot transition from ${normalized} to ${next}`);
  }
}
