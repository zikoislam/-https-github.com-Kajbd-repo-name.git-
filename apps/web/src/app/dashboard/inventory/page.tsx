"use client";

import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";

export default function InventoryPage() {
  const queryClient = useQueryClient();
  const [variantId, setVariantId] = useState("");
  const [qty, setQty] = useState(10);
  const [adjustmentType, setAdjustmentType] = useState<"RESTOCK" | "OVERRIDE" | "DAMAGE_WRITEOFF">("RESTOCK");

  const { data, isLoading } = useQuery({
    queryKey: ["products"],
    queryFn: async () => {
      const res = await api.get("/products");
      return res.data.data as Array<{ Id: string; Name: string; Category: string | null }>;
    },
  });

  const adjustMutation = useMutation({
    mutationFn: () => api.patch(`/products/variants/${variantId}/stock`, { adjustmentType, quantity: qty }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["products"] });
      setVariantId("");
    },
  });

  return (
    <div>
      <h2>Inventory Management</h2>
      <div style={{ background: "#fff", padding: "1rem", marginBottom: "1rem", borderRadius: 6, display: "flex", gap: 8 }}>
        <input placeholder="Variant UUID" value={variantId} onChange={(e) => setVariantId(e.target.value)} style={{ padding: 6, flex: 1 }} />
        <select value={adjustmentType} onChange={(e) => setAdjustmentType(e.target.value as typeof adjustmentType)} style={{ padding: 6 }}>
          <option value="RESTOCK">RESTOCK</option>
          <option value="OVERRIDE">OVERRIDE</option>
          <option value="DAMAGE_WRITEOFF">DAMAGE_WRITEOFF</option>
        </select>
        <input type="number" value={qty} onChange={(e) => setQty(Number(e.target.value))} style={{ padding: 6, width: 80 }} />
        <button onClick={() => adjustMutation.mutate()} disabled={!variantId}>Apply Stock</button>
      </div>

      {isLoading ? <p>Loading catalog...</p> : (
        <ul>
          {(data ?? []).map((p) => (
            <li key={p.Id}>{p.Name} ({p.Category || "Uncategorized"})</li>
          ))}
        </ul>
      )}
    </div>
  );
}
