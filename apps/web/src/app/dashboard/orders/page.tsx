"use client";

import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";

export default function OrdersPage() {
  const queryClient = useQueryClient();
  const [statusFilter, setStatusFilter] = useState("");

  const { data, dataUpdatedAt, isLoading } = useQuery({
    queryKey: ["orders", statusFilter],
    queryFn: async () => {
      const res = await api.get("/orders", { params: statusFilter ? { status: statusFilter } : {} });
      return res.data.data as Array<{
        Id: string;
        CustomerName: string;
        CustomerPhone: string;
        TotalBdt: number;
        PaymentMethod: string;
        Status: string;
      }>;
    },
    refetchInterval: 30_000,
  });

  const statusMutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: string }) => api.patch(`/orders/${id}/status`, { status }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["orders"] }),
  });

  const otpMutation = useMutation({
    mutationFn: (id: string) => api.post(`/orders/${id}/dispatch-otp`),
  });

  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1rem" }}>
        <h2>Orders</h2>
        <span style={{ fontSize: 12, color: "#475569" }}>
          Polling every 30s · Last updated: {dataUpdatedAt ? new Date(dataUpdatedAt).toLocaleTimeString() : "—"}
        </span>
      </div>

      <div style={{ marginBottom: "1rem" }}>
        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} style={{ padding: "0.4rem" }}>
          <option value="">All Statuses</option>
          <option value="PENDING">PENDING</option>
          <option value="CONFIRMED">CONFIRMED</option>
          <option value="DISPATCHED">DISPATCHED</option>
          <option value="DELIVERED">DELIVERED</option>
          <option value="RTO_RETURNED">RTO_RETURNED</option>
        </select>
      </div>

      {isLoading ? (
        <p>Loading orders...</p>
      ) : (
        <table style={{ width: "100%", background: "#fff", borderCollapse: "collapse" }}>
          <thead>
            <tr style={{ textAlign: "left", borderBottom: "1px solid #e2e8f0" }}>
              <th style={{ padding: 8 }}>Customer</th>
              <th style={{ padding: 8 }}>Phone</th>
              <th style={{ padding: 8 }}>Total (BDT)</th>
              <th style={{ padding: 8 }}>Status</th>
              <th style={{ padding: 8 }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {(data ?? []).map((o) => (
              <tr key={o.Id} style={{ borderBottom: "1px solid #f1f5f9" }}>
                <td style={{ padding: 8 }}>{o.CustomerName}</td>
                <td style={{ padding: 8 }}>{o.CustomerPhone}</td>
                <td style={{ padding: 8 }}>{o.TotalBdt}</td>
                <td style={{ padding: 8 }}>{o.Status}</td>
                <td style={{ padding: 8, display: "flex", gap: 8 }}>
                  <button onClick={() => otpMutation.mutate(o.Id)}>Dispatch OTP</button>
                  <select value={o.Status} onChange={(e) => statusMutation.mutate({ id: o.Id, status: e.target.value })}>
                    <option value="PENDING">PENDING</option>
                    <option value="CONFIRMED">CONFIRMED</option>
                    <option value="DISPATCHED">DISPATCHED</option>
                    <option value="DELIVERED">DELIVERED</option>
                    <option value="CANCELLED">CANCELLED</option>
                  </select>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
