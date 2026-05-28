import React, { useState } from "react";
import { DesignTokens, GlassStyles } from "design-system";

export default function App() {
  const [tenantId, setTenantId] = useState("8d0938f0-9e33-4fd5-b742-0ecb75fd8538");
  const [customerId, setCustomerId] = useState("");
  const [consentGiven, setConsentGiven] = useState(false);
  const [sessionState, setSessionState] = useState<"idle" | "connecting" | "waiting" | "active">("idle");
  const [jitsiRoom, setJitsiRoom] = useState("");

  const handleStartSession = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!consentGiven || !customerId) return;

    setSessionState("connecting");

    // Mimic standard gateway call via api-client package parameters
    setTimeout(() => {
      setJitsiRoom(`room-${tenantId.substring(0, 4)}-${customerId.substring(0, 4)}`);
      setSessionState("waiting");
    }, 1500);
  };

  return (
    <div
      style={{
        backgroundColor: DesignTokens.colors.background,
        color: DesignTokens.colors.primaryForeground,
        fontFamily: DesignTokens.typography.fontFamily,
        minHeight: "100vh",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "24px",
        boxSizing: "border-box"
      }}
    >
      <main style={{ ...GlassStyles.card, maxWidth: "420px", width: "100%", padding: "32px" }}>
        <h1 style={{ margin: "0 0 8px 0", fontSize: DesignTokens.typography.sizes.title, fontWeight: "700" }}>
          EngageFlow Widget
        </h1>
        <p style={{ margin: "0 0 24px 0", color: DesignTokens.colors.muted, fontSize: DesignTokens.typography.sizes.body }}>
          Start a secure video or voice engagement with our support team.
        </p>

        {sessionState === "idle" && (
          <form onSubmit={handleStartSession} style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
            <div>
              <label htmlFor="tenant" style={{ display: "block", marginBottom: "6px", fontSize: DesignTokens.typography.sizes.caption, color: DesignTokens.colors.muted }}>
                Tenant Domain Context
              </label>
              <input
                id="tenant"
                type="text"
                value={tenantId}
                onChange={(e) => setTenantId(e.target.value)}
                style={{
                  width: "100%",
                  padding: "10px",
                  borderRadius: "8px",
                  border: "1px solid rgba(255,255,255,0.1)",
                  backgroundColor: "rgba(0,0,0,0.2)",
                  color: "#fff",
                  boxSizing: "border-box"
                }}
              />
            </div>

            <div>
              <label htmlFor="customer" style={{ display: "block", marginBottom: "6px", fontSize: DesignTokens.typography.sizes.caption, color: DesignTokens.colors.muted }}>
                Customer Account Reference
              </label>
              <input
                id="customer"
                type="text"
                placeholder="e.g. cust-1092"
                value={customerId}
                onChange={(e) => setCustomerId(e.target.value)}
                required
                style={{
                  width: "100%",
                  padding: "10px",
                  borderRadius: "8px",
                  border: "1px solid rgba(255,255,255,0.1)",
                  backgroundColor: "rgba(0,0,0,0.2)",
                  color: "#fff",
                  boxSizing: "border-box"
                }}
              />
            </div>

            <div style={{ display: "flex", gap: "10px", alignItems: "flex-start" }}>
              <input
                id="consent"
                type="checkbox"
                checked={consentGiven}
                onChange={(e) => setConsentGiven(e.target.checked)}
                style={{ marginTop: "4px" }}
              />
              <label htmlFor="consent" style={{ fontSize: DesignTokens.typography.sizes.caption, color: DesignTokens.colors.muted }}>
                I consent to call recording and transcription to assist with resolving my request.
              </label>
            </div>

            <button
              type="submit"
              disabled={!consentGiven || !customerId}
              style={{
                ...GlassStyles.glowButton,
                opacity: consentGiven && customerId ? 1 : 0.5,
                cursor: consentGiven && customerId ? "pointer" : "not-allowed",
                marginTop: "8px"
              }}
            >
              Connect to Agent
            </button>
          </form>
        )}

        {sessionState === "connecting" && (
          <div style={{ textAlign: "center", padding: "40px 0" }} role="alert">
            <div
              style={{
                width: "40px",
                height: "40px",
                border: `3px solid ${DesignTokens.colors.primary}33`,
                borderTopColor: DesignTokens.colors.primary,
                borderRadius: "50%",
                animation: "spin 1s linear infinite",
                margin: "0 auto 20px auto"
              }}
            />
            <p style={{ margin: 0, fontWeight: "600" }}>Securing connection context...</p>
          </div>
        )}

        {sessionState === "waiting" && (
          <div style={{ textAlign: "center", padding: "20px 0" }}>
            <span
              style={{
                display: "inline-block",
                padding: "6px 12px",
                borderRadius: "100px",
                backgroundColor: `${DesignTokens.colors.success}22`,
                color: DesignTokens.colors.success,
                fontSize: DesignTokens.typography.sizes.caption,
                fontWeight: "600",
                marginBottom: "16px"
              }}
            >
              Session WAITING_FOR_ROUTING
            </span>
            <h2 style={{ margin: "0 0 8px 0", fontSize: "1.3rem" }}>We're finding an advisor</h2>
            <p style={{ margin: "0 0 24px 0", color: DesignTokens.colors.muted, fontSize: DesignTokens.typography.sizes.body }}>
              Your Jitsi room is mapped as <code style={{ color: "#fff" }}>{jitsiRoom}</code>. An agent will join shortly.
            </p>
            <button
              onClick={() => setSessionState("idle")}
              style={{
                padding: "8px 16px",
                background: "transparent",
                border: "1px solid rgba(255,255,255,0.1)",
                color: DesignTokens.colors.muted,
                borderRadius: "8px",
                cursor: "pointer"
              }}
            >
              Cancel Call
            </button>
          </div>
        )}
      </main>
    </div>
  );
}
