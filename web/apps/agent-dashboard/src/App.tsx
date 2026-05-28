import React, { useState } from "react";
import { DesignTokens, GlassStyles } from "design-system";

type TranscriptLine = {
  speaker: "CUSTOMER" | "AGENT" | "COPI_AI" | "SYSTEM";
  text: string;
  timestamp: string;
};

export default function App() {
  const [availability, setAvailability] = useState<"AVAILABLE" | "BUSY" | "OFFLINE">("AVAILABLE");
  const [activeSession, setActiveSession] = useState<string | null>("session-a928");
  const [transcript, setTranscript] = useState<TranscriptLine[]>([
    { speaker: "SYSTEM", text: "Customer established connection via campaign link", timestamp: "13:42:01" },
    { speaker: "SYSTEM", text: "Consent for recording and AI assistance verified", timestamp: "13:42:02" },
    { speaker: "CUSTOMER", text: "Hello, I am looking to compare premium pricing on the family plan.", timestamp: "13:42:05" },
    { speaker: "AGENT", text: "I can absolutely help you with that! Let me pull up your account.", timestamp: "13:42:12" }
  ]);
  const [aiSuggestions, setAiSuggestions] = useState([
    {
      title: "Family Plan Comparison",
      recommendation: "Suggest Gold Family Plan. Covers up to 5 members with an active 15% discount code: FAMILY15.",
      confidence: 0.94,
      citation: "KB Document: Premium Plan Tiers (revised May 2026)"
    }
  ]);

  return (
    <div
      style={{
        backgroundColor: DesignTokens.colors.background,
        color: DesignTokens.colors.primaryForeground,
        fontFamily: DesignTokens.typography.fontFamily,
        minHeight: "100vh",
        display: "flex",
        flexDirection: "column",
        boxSizing: "border-box"
      }}
    >
      {/* Top Header Bar */}
      <header
        style={{
          borderBottom: `1px solid ${DesignTokens.colors.cardBorder}`,
          padding: "16px 24px",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center"
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
          <h1 style={{ margin: 0, fontSize: "1.2rem", fontWeight: "700" }}>EngageFlow Co-Pilot</h1>
          <span style={{ fontSize: "0.8rem", color: DesignTokens.colors.muted }}>Agent Workspace</span>
        </div>

        {/* Availability Switcher */}
        <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
          <span
            style={{
              width: "8px",
              height: "8px",
              borderRadius: "50%",
              backgroundColor:
                availability === "AVAILABLE"
                  ? DesignTokens.colors.success
                  : availability === "BUSY"
                  ? DesignTokens.colors.warning
                  : DesignTokens.colors.destructive
            }}
          />
          <select
            value={availability}
            onChange={(e) => setAvailability(e.target.value as any)}
            style={{
              background: "rgba(0,0,0,0.3)",
              border: "1px solid rgba(255,255,255,0.1)",
              color: "#fff",
              padding: "6px 12px",
              borderRadius: "6px",
              cursor: "pointer"
            }}
          >
            <option value="AVAILABLE">Available</option>
            <option value="BUSY">Busy</option>
            <option value="OFFLINE">Offline</option>
          </select>
        </div>
      </header>

      {/* Main Workspace Panels */}
      <div style={{ display: "flex", flex: 1, overflow: "hidden" }}>
        
        {/* Left Panel: Active Queue */}
        <aside
          style={{
            width: "280px",
            borderRight: `1px solid ${DesignTokens.colors.cardBorder}`,
            padding: "20px",
            display: "flex",
            flexDirection: "column",
            gap: "16px"
          }}
        >
          <h2 style={{ margin: "0 0 10px 0", fontSize: "0.9rem", color: DesignTokens.colors.muted, textTransform: "uppercase", letterSpacing: "1px" }}>
            Active Routing Queue
          </h2>
          <div
            style={{
              ...GlassStyles.card,
              padding: "14px",
              border: activeSession === "session-a928" ? `1px solid ${DesignTokens.colors.primary}` : GlassStyles.card.border,
              cursor: "pointer"
            }}
            onClick={() => setActiveSession("session-a928")}
          >
            <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "8px" }}>
              <span style={{ fontWeight: "600", fontSize: "0.9rem" }}>Session #a928</span>
              <span style={{ color: DesignTokens.colors.primary, fontSize: "0.8rem", fontWeight: "600" }}>ACTIVE</span>
            </div>
            <p style={{ margin: "0 0 4px 0", fontSize: "0.8rem", color: DesignTokens.colors.muted }}>Customer: cust-1092</p>
            <p style={{ margin: 0, fontSize: "0.8rem", color: DesignTokens.colors.muted }}>Channel: Video Widget</p>
          </div>
        </aside>

        {/* Center Panel: Live Call Workspace */}
        <main style={{ flex: 1, padding: "24px", display: "flex", flexDirection: "column", gap: "20px" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <h2 style={{ margin: 0, fontSize: "1.1rem" }}>Current Call Segment</h2>
            <div style={{ display: "flex", gap: "8px" }}>
              <button style={{ ...GlassStyles.glowButton, padding: "8px 16px", fontSize: "0.85rem" }}>
                Join Jitsi Room
              </button>
            </div>
          </div>

          {/* Transcript Panel */}
          <section
            style={{
              ...GlassStyles.card,
              flex: 1,
              padding: "20px",
              display: "flex",
              flexDirection: "column",
              gap: "14px",
              overflowY: "auto"
            }}
          >
            {transcript.map((line, idx) => (
              <div
                key={idx}
                style={{
                  display: "flex",
                  flexDirection: "column",
                  alignSelf: line.speaker === "AGENT" ? "flex-end" : "flex-start",
                  maxWidth: "75%",
                  backgroundColor:
                    line.speaker === "AGENT"
                      ? "rgba(139, 92, 246, 0.15)"
                      : line.speaker === "CUSTOMER"
                      ? "rgba(255,255,255,0.05)"
                      : "transparent",
                  padding: line.speaker === "SYSTEM" ? "0px" : "12px 16px",
                  borderRadius: "12px",
                  border: line.speaker === "SYSTEM" ? "none" : `1px solid ${DesignTokens.colors.cardBorder}`
                }}
              >
                {line.speaker !== "SYSTEM" && (
                  <span style={{ fontSize: "0.75rem", color: DesignTokens.colors.muted, marginBottom: "4px" }}>
                    {line.speaker} • {line.timestamp}
                  </span>
                )}
                <p
                  style={{
                    margin: 0,
                    fontSize: DesignTokens.typography.sizes.body,
                    color: line.speaker === "SYSTEM" ? DesignTokens.colors.muted : "#fff",
                    fontStyle: line.speaker === "SYSTEM" ? "italic" : "normal"
                  }}
                >
                  {line.text}
                </p>
              </div>
            ))}
          </section>
        </main>

        {/* Right Panel: Co-Pilot Panel */}
        <aside
          style={{
            width: "350px",
            borderLeft: `1px solid ${DesignTokens.colors.cardBorder}`,
            padding: "20px",
            display: "flex",
            flexDirection: "column",
            gap: "20px"
          }}
        >
          <h2 style={{ margin: 0, fontSize: "1rem", fontWeight: "600", display: "flex", alignItems: "center", gap: "8px" }}>
            <span>⚡</span> AI Suggestions
          </h2>

          {aiSuggestions.map((s, idx) => (
            <div
              key={idx}
              style={{
                ...GlassStyles.card,
                padding: "16px",
                borderColor: `rgba(139, 92, 246, 0.3)`,
                display: "flex",
                flexDirection: "column",
                gap: "12px"
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <span style={{ fontWeight: "700", fontSize: "0.95rem" }}>{s.title}</span>
                <span
                  style={{
                    fontSize: "0.75rem",
                    fontWeight: "600",
                    color: DesignTokens.colors.success,
                    backgroundColor: `${DesignTokens.colors.success}22`,
                    padding: "2px 6px",
                    borderRadius: "4px"
                  }}
                >
                  {Math.round(s.confidence * 100)}% Conf
                </span>
              </div>
              <p style={{ margin: 0, fontSize: "0.85rem", lineHeight: "1.4", color: "rgba(255,255,255,0.9)" }}>
                {s.recommendation}
              </p>
              <div style={{ borderTop: `1px solid rgba(255,255,255,0.06)`, paddingTop: "8px" }}>
                <span style={{ fontSize: "0.75rem", color: DesignTokens.colors.muted }}>
                  📖 Citation: {s.citation}
                </span>
              </div>
              <button
                style={{
                  padding: "8px 12px",
                  background: "rgba(255,255,255,0.05)",
                  border: `1px solid ${DesignTokens.colors.cardBorder}`,
                  color: "#fff",
                  borderRadius: "6px",
                  cursor: "pointer",
                  fontWeight: "600",
                  fontSize: "0.8rem",
                  transition: "all 0.2s"
                }}
              >
                Send Suggestion to Call Chat
              </button>
            </div>
          ))}
        </aside>
      </div>
    </div>
  );
}
