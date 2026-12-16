"use client";

import { useState } from "react";
import { api } from "@/lib/api";

export default function CouriersPage() {
  const [orderId, setOrderId] = useState("");
  const [provider, setProvider] = useState<"steadfast" | "pathao" | "redx">("steadfast");
  const [result, setResult] = useState<string | null>(null);

  async function handleDispatch() {
    const res = await api.post("/couriers/dispatch", { orderId, provider });
    setResult(JSON.stringify(res.data.data));
  }

  return (
    <div>
      <style>{`
        @media print {
          @page { size: 100mm 150mm; margin: 0; }
          body * { visibility: hidden; }
          #thermal-label-preview, #thermal-label-preview * { visibility: visible; }
          #thermal-label-preview { position: absolute; left: 0; top: 0; width: 100mm; height: 150mm; }
        }
      `}</style>
      <h2>Courier Dispatch &amp; 4×6 Thermal Labels</h2>
      <div style={{ display: "flex", gap: 8, marginBottom: "1rem" }}>
        <input placeholder="Order UUID" value={orderId} onChange={(e) => setOrderId(e.target.value)} style={{ padding: 6, width: 280 }} />
        <select value={provider} onChange={(e) => setProvider(e.target.value as typeof provider)} style={{ padding: 6 }}>
          <option value="steadfast">Steadfast</option>
          <option value="pathao">Pathao</option>
          <option value="redx">RedX</option>
        </select>
        <button onClick={handleDispatch} disabled={!orderId}>Dispatch</button>
        <button onClick={() => window.print()}>Print 4×6 Thermal Label</button>
      </div>
      {result && <pre style={{ background: "#fff", padding: 12 }}>{result}</pre>}
      <div id="thermal-label-preview" style={{ width: "100mm", height: "150mm", background: "#fff", border: "1px dashed #94a3b8", padding: "8mm" }}>
        <h3>COURIER: {provider.toUpperCase()}</h3>
        <p>Order ID: {orderId || "N/A"}</p>
      </div>
    </div>
  );
}
