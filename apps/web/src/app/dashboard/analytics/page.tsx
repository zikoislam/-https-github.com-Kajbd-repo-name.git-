"use client";

import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";

export default function AnalyticsPage() {
  const dateTo = new Date().toISOString();
  const dateFrom = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString();

  const { data: kpi } = useQuery({
    queryKey: ["executive-kpi"],
    queryFn: async () => {
      const res = await api.get("/reports/executive-kpi", { params: { dateFrom, dateTo } });
      return res.data.data;
    },
  });

  const { data: audit } = useQuery({
    queryKey: ["remittance-audit"],
    queryFn: async () => {
      const res = await api.get("/reports/remittance-audit");
      return res.data.data;
    },
  });

  return (
    <div>
      <h2>Executive Analytics &amp; Remittance Audit</h2>
      {kpi && (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 12, marginBottom: "1.5rem" }}>
          <div style={{ background: "#fff", padding: 16, borderRadius: 6 }}>Total Orders: <strong>{kpi.totalOrders}</strong></div>
          <div style={{ background: "#fff", padding: 16, borderRadius: 6 }}>Gross Revenue: <strong>{kpi.grossRevenue} BDT</strong></div>
          <div style={{ background: "#fff", padding: 16, borderRadius: 6 }}>Delivery Success: <strong>{kpi.deliverySuccessRatePercent}%</strong></div>
          <div style={{ background: "#fff", padding: 16, borderRadius: 6 }}>RTO Rate: <strong>{kpi.rtoRatePercent}%</strong></div>
        </div>
      )}
      {audit && (
        <div style={{ background: "#fff", padding: 16, borderRadius: 6 }}>
          <h3>Courier Remittance Discrepancies ({audit.unreconciledCount})</h3>
          <p>Total Discrepancy: {audit.totalDiscrepancyAmount} BDT</p>
        </div>
      )}
    </div>
  );
}
