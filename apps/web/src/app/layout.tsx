import type { Metadata } from "next";
import { Providers } from "@/components/providers";

export const metadata: Metadata = {
  title: "KaajBD — Merchant Admin Dashboard",
  description: "Omnichannel Operations, Inventory, Couriers & MFS Reconciliation",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body style={{ fontFamily: "system-ui, sans-serif", margin: 0, background: "#f8fafc" }}>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
