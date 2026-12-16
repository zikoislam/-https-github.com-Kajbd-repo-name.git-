"use client";

import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";

export default function MfsPage() {
  const queryClient = useQueryClient();
  const [orderIdMap, setOrderIdMap] = useState<Record<string, string>>({});

  const { data, dataUpdatedAt, isLoading } = useQuery({
    queryKey: ["mfs-unmatched"],
    queryFn: async () => {
      const res = await api.get("/mfs/transactions", { params: { status: "UNMATCHED" } });
      return res.data.data as Array<{ Id: string; Provider: string; TrxId: string; AmountBdt: number; Status: string }>;
    },
    refetchInterval: 30_000,
  });

  const matchMutation = useMutation({
    mutationFn: ({ mfsTransactionId, orderId }: { mfsTransactionId: string; orderId: string }) =>
      api.post("/mfs/match", { mfsTransactionId, orderId }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["mfs-unmatched"] }),
  });

  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1rem" }}>
        <h2>MFS Unmatched Inbox (bKash / Nagad)</h2>
        <span style={{ fontSize: 12, color: "#475569" }}>
          Polling every 30s · Last updated: {dataUpdatedAt ? new Date(dataUpdatedAt).toLocaleTimeString() : "—"}
        </span>
      </div>
      {isLoading ? <p>Loading transactions...</p> : (
        <table style={{ width: "100%", background: "#fff", borderCollapse: "collapse" }}>
          <thead>
            <tr style={{ textAlign: "left", borderBottom: "1px solid #e2e8f0" }}>
              <th style={{ padding: 8 }}>Provider</th>
              <th style={{ padding: 8 }}>TrxID</th>
              <th style={{ padding: 8 }}>Amount (BDT)</th>
              <th style={{ padding: 8 }}>Link Order UUID</th>
            </tr>
          </thead>
          <tbody>
            {(data ?? []).map((t) => (
              <tr key={t.Id} style={{ borderBottom: "1px solid #f1f5f9" }}>
                <td style={{ padding: 8 }}>{t.Provider.toUpperCase()}</td>
                <td style={{ padding: 8 }}>{t.TrxId}</td>
                <td style={{ padding: 8 }}>{t.AmountBdt}</td>
                <td style={{ padding: 8, display: "flex", gap: 6 }}>
                  <input
                    placeholder="Order UUID"
                    value={orderIdMap[t.Id] || ""}
                    onChange={(e) => setOrderIdMap((prev) => ({ ...prev, [t.Id]: e.target.value }))}
                  />
                  <button onClick={() => matchMutation.mutate({ mfsTransactionId: t.Id, orderId: orderIdMap[t.Id] })}>
                    Match
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
