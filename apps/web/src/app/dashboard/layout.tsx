import Link from "next/link";

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const nav = [
    { href: "/dashboard/orders", label: "Orders" },
    { href: "/dashboard/inventory", label: "Inventory" },
    { href: "/dashboard/couriers", label: "Couriers" },
    { href: "/dashboard/mfs", label: "MFS" },
    { href: "/dashboard/analytics", label: "Analytics" },
    { href: "/dashboard/profile", label: "Profile" },
  ];

  return (
    <div style={{ minHeight: "100vh", display: "flex", flexDirection: "column", background: "#f8faf9", color: "#0f172a", fontFamily: "system-ui, -apple-system, sans-serif" }}>
      <header
        style={{
          background: "#ffffff",
          borderBottom: "1px solid #e2e8f0",
          padding: "0.85rem 2rem",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          position: "sticky",
          top: 0,
          zIndex: 20,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "2rem" }}>
          <Link href="/dashboard/orders" style={{ display: "flex", alignItems: "center", gap: "0.6rem", textDecoration: "none", color: "#0f172a" }}>
            <span
              style={{
                width: 34,
                height: 34,
                borderRadius: 10,
                background: "linear-gradient(135deg, #0f766e, #14b8a6)",
                color: "#ffffff",
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                fontWeight: 800,
                fontSize: 16,
              }}
            >
              K
            </span>
            <span style={{ fontWeight: 700, fontSize: 17, letterSpacing: "-0.02em" }}>KaajBD Hub</span>
          </Link>

          <nav style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
            {nav.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                style={{
                  color: "#475569",
                  textDecoration: "none",
                  fontSize: 14,
                  fontWeight: 500,
                  padding: "0.45rem 0.85rem",
                  borderRadius: 999,
                  background: "#f1f5f9",
                }}
              >
                {item.label}
              </Link>
            ))}
          </nav>
        </div>

        <Link
          href="/dashboard/profile"
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: "0.5rem",
            padding: "0.4rem 0.9rem",
            borderRadius: 999,
            border: "1px solid #cbd5e1",
            background: "#ffffff",
            color: "#0f172a",
            textDecoration: "none",
            fontSize: 13,
            fontWeight: 600,
          }}
        >
          <span style={{ width: 8, height: 8, borderRadius: "50%", background: "#10b981" }} />
          Account
        </Link>
      </header>

      <main style={{ padding: "2rem", flex: 1, maxWidth: 1120, width: "100%", margin: "0 auto", boxSizing: "border-box" }}>
        {children}
      </main>
    </div>
  );
}
