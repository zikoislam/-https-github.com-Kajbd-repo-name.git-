"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/api";

interface UserProfile {
  Id: string;
  TenantId: string;
  Email: string;
  Role: string;
  IsActive: boolean;
  CreatedAt: string;
}

export default function ProfilePage() {
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  const [email, setEmail] = useState("");
  const [profileMsg, setProfileMsg] = useState("");
  const [profileErr, setProfileErr] = useState("");
  const [savingProfile, setSavingProfile] = useState(false);

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [passwordMsg, setPasswordMsg] = useState("");
  const [passwordErr, setPasswordErr] = useState("");
  const [savingPassword, setSavingPassword] = useState(false);

  useEffect(() => {
    let active = true;
    async function fetchProfile() {
      try {
        const res = await api.get<{ success: boolean; profile: UserProfile }>("/profile");
        if (active && res.data.profile) {
          setProfile(res.data.profile);
          setEmail(res.data.profile.Email);
        }
      } catch (err: any) {
        if (active) {
          setLoadError(err?.response?.data?.message || "Failed to load profile");
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    fetchProfile();
    return () => {
      active = false;
    };
  }, []);

  async function handleUpdateProfile(e: React.FormEvent) {
    e.preventDefault();
    setProfileMsg("");
    setProfileErr("");
    setSavingProfile(true);
    try {
      const res = await api.patch<{ success: boolean; profile: UserProfile }>("/profile", { email });
      setProfile(res.data.profile);
      setProfileMsg("Profile updated successfully.");
    } catch (err: any) {
      setProfileErr(err?.response?.data?.message || "Failed to update profile.");
    } finally {
      setSavingProfile(false);
    }
  }

  async function handleChangePassword(e: React.FormEvent) {
    e.preventDefault();
    setPasswordMsg("");
    setPasswordErr("");
    setSavingPassword(true);
    try {
      await api.patch("/profile/password", { currentPassword, newPassword });
      setCurrentPassword("");
      setNewPassword("");
      setPasswordMsg("Password updated successfully.");
    } catch (err: any) {
      setPasswordErr(err?.response?.data?.message || "Failed to update password.");
    } finally {
      setSavingPassword(false);
    }
  }

  if (loading) {
    return (
      <div style={{ padding: "3rem", textAlign: "center", color: "#64748b", fontSize: 15 }}>
        Loading your account...
      </div>
    );
  }

  if (loadError) {
    return (
      <div style={{ padding: "1.25rem", borderRadius: 12, background: "#fef2f2", border: "1px solid #fecaca", color: "#b91c1c" }}>
        {loadError}
      </div>
    );
  }

  const initials = profile?.Email ? profile.Email.slice(0, 2).toUpperCase() : "KB";

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "1.5rem" }}>
      {/* Hero Banner */}
      <section
        style={{
          background: "linear-gradient(135deg, #0f172a 0%, #134e4a 100%)",
          color: "#ffffff",
          borderRadius: 18,
          padding: "1.75rem 2rem",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: "1rem",
          boxShadow: "0 10px 25px -10px rgba(15, 23, 42, 0.3)",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "1.25rem" }}>
          <div
            style={{
              width: 64,
              height: 64,
              borderRadius: 16,
              background: "rgba(255,255,255,0.14)",
              border: "1px solid rgba(255,255,255,0.25)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: 22,
              fontWeight: 700,
              letterSpacing: "0.04em",
            }}
          >
            {initials}
          </div>
          <div>
            <h1 style={{ margin: 0, fontSize: 22, fontWeight: 700 }}>{profile?.Email || "Account"}</h1>
            <p style={{ margin: "0.3rem 0 0", fontSize: 14, color: "#cbd5e1" }}>
              Manage your personal details, login email, and account security
            </p>
          </div>
        </div>

        {profile && (
          <div style={{ display: "flex", gap: "0.6rem", alignItems: "center" }}>
            <span
              style={{
                padding: "0.35rem 0.85rem",
                borderRadius: 999,
                background: "rgba(20, 184, 166, 0.2)",
                border: "1px solid rgba(94, 234, 212, 0.4)",
                color: "#99f6e4",
                fontSize: 12,
                fontWeight: 600,
                textTransform: "capitalize",
              }}
            >
              {profile.Role}
            </span>
            <span
              style={{
                padding: "0.35rem 0.85rem",
                borderRadius: 999,
                background: profile.IsActive ? "rgba(16, 185, 129, 0.2)" : "rgba(239, 68, 68, 0.2)",
                color: profile.IsActive ? "#a7f3d0" : "#fecaca",
                fontSize: 12,
                fontWeight: 600,
              }}
            >
              {profile.IsActive ? "Active" : "Inactive"}
            </span>
          </div>
        )}
      </section>

      {/* Main Content Grid */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))", gap: "1.5rem", alignItems: "start" }}>
        {/* Left Column: Forms */}
        <div style={{ display: "flex", flexDirection: "column", gap: "1.5rem" }}>
          <form
            onSubmit={handleUpdateProfile}
            style={{
              background: "#ffffff",
              border: "1px solid #e2e8f0",
              borderRadius: 16,
              padding: "1.5rem",
              display: "flex",
              flexDirection: "column",
              gap: "1rem",
              boxShadow: "0 4px 12px rgba(15, 23, 42, 0.03)",
            }}
          >
            <div>
              <h2 style={{ fontSize: 17, fontWeight: 700, margin: 0 }}>Contact Email</h2>
              <p style={{ fontSize: 13, color: "#64748b", margin: "0.25rem 0 0" }}>
                Used for login and important account notifications.
              </p>
            </div>

            <label style={{ display: "flex", flexDirection: "column", gap: "0.4rem", fontSize: 13, fontWeight: 600, color: "#334155" }}>
              Email Address
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                style={{
                  padding: "0.65rem 0.85rem",
                  border: "1px solid #cbd5e1",
                  borderRadius: 10,
                  fontSize: 14,
                  outline: "none",
                }}
              />
            </label>

            {profileMsg && (
              <div style={{ padding: "0.6rem 0.85rem", borderRadius: 8, background: "#f0fdf4", color: "#15803d", fontSize: 13 }}>
                {profileMsg}
              </div>
            )}
            {profileErr && (
              <div style={{ padding: "0.6rem 0.85rem", borderRadius: 8, background: "#fef2f2", color: "#b91c1c", fontSize: 13 }}>
                {profileErr}
              </div>
            )}

            <button
              type="submit"
              disabled={savingProfile}
              style={{
                alignSelf: "flex-start",
                padding: "0.65rem 1.25rem",
                background: "#0f766e",
                color: "#ffffff",
                border: "none",
                borderRadius: 10,
                fontSize: 14,
                fontWeight: 600,
                cursor: "pointer",
              }}
            >
              {savingProfile ? "Saving..." : "Save Changes"}
            </button>
          </form>

          <form
            onSubmit={handleChangePassword}
            style={{
              background: "#ffffff",
              border: "1px solid #e2e8f0",
              borderRadius: 16,
              padding: "1.5rem",
              display: "flex",
              flexDirection: "column",
              gap: "1rem",
              boxShadow: "0 4px 12px rgba(15, 23, 42, 0.03)",
            }}
          >
            <div>
              <h2 style={{ fontSize: 17, fontWeight: 700, margin: 0 }}>Security & Password</h2>
              <p style={{ fontSize: 13, color: "#64748b", margin: "0.25rem 0 0" }}>
                Keep your account safe with a strong password.
              </p>
            </div>

            <label style={{ display: "flex", flexDirection: "column", gap: "0.4rem", fontSize: 13, fontWeight: 600, color: "#334155" }}>
              Current Password
              <input
                type="password"
                required
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                style={{ padding: "0.65rem 0.85rem", border: "1px solid #cbd5e1", borderRadius: 10, fontSize: 14 }}
              />
            </label>

            <label style={{ display: "flex", flexDirection: "column", gap: "0.4rem", fontSize: 13, fontWeight: 600, color: "#334155" }}>
              New Password (min 8 characters)
              <input
                type="password"
                required
                minLength={8}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                style={{ padding: "0.65rem 0.85rem", border: "1px solid #cbd5e1", borderRadius: 10, fontSize: 14 }}
              />
            </label>

            {passwordMsg && (
              <div style={{ padding: "0.6rem 0.85rem", borderRadius: 8, background: "#f0fdf4", color: "#15803d", fontSize: 13 }}>
                {passwordMsg}
              </div>
            )}
            {passwordErr && (
              <div style={{ padding: "0.6rem 0.85rem", borderRadius: 8, background: "#fef2f2", color: "#b91c1c", fontSize: 13 }}>
                {passwordErr}
              </div>
            )}

            <button
              type="submit"
              disabled={savingPassword}
              style={{
                alignSelf: "flex-start",
                padding: "0.65rem 1.25rem",
                background: "#0f172a",
                color: "#ffffff",
                border: "none",
                borderRadius: 10,
                fontSize: 14,
                fontWeight: 600,
                cursor: "pointer",
              }}
            >
              {savingPassword ? "Updating..." : "Update Password"}
            </button>
          </form>
        </div>

        {/* Right Column: Account Overview Card */}
        {profile && (
          <aside
            style={{
              background: "#ffffff",
              border: "1px solid #e2e8f0",
              borderRadius: 16,
              padding: "1.5rem",
              display: "flex",
              flexDirection: "column",
              gap: "1rem",
              boxShadow: "0 4px 12px rgba(15, 23, 42, 0.03)",
            }}
          >
            <h2 style={{ fontSize: 17, fontWeight: 700, margin: 0 }}>Account Overview</h2>
            <div style={{ display: "flex", flexDirection: "column", gap: "0.85rem", fontSize: 14 }}>
              <div style={{ display: "flex", justifyContent: "space-between", borderBottom: "1px solid #f1f5f9", paddingBottom: "0.6rem" }}>
                <span style={{ color: "#64748b" }}>User ID</span>
                <span style={{ fontWeight: 600, fontFamily: "monospace", fontSize: 12 }}>{profile.Id}</span>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", borderBottom: "1px solid #f1f5f9", paddingBottom: "0.6rem" }}>
                <span style={{ color: "#64748b" }}>Tenant ID</span>
                <span style={{ fontWeight: 600, fontFamily: "monospace", fontSize: 12 }}>{profile.TenantId}</span>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", borderBottom: "1px solid #f1f5f9", paddingBottom: "0.6rem" }}>
                <span style={{ color: "#64748b" }}>Role</span>
                <span style={{ fontWeight: 600, textTransform: "capitalize" }}>{profile.Role}</span>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", borderBottom: "1px solid #f1f5f9", paddingBottom: "0.6rem" }}>
                <span style={{ color: "#64748b" }}>Status</span>
                <span style={{ fontWeight: 600, color: profile.IsActive ? "#0f766e" : "#dc2626" }}>
                  {profile.IsActive ? "Verified & Active" : "Inactive"}
                </span>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <span style={{ color: "#64748b" }}>Member Since</span>
                <span style={{ fontWeight: 600 }}>{new Date(profile.CreatedAt).toLocaleDateString()}</span>
              </div>
            </div>
          </aside>
        )}
      </div>
    </div>
  );
}
