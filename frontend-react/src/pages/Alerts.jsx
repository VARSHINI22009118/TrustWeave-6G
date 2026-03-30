// src/pages/Alerts.jsx
// 3-column layout:
// Left   — Live alert feed (accumulates every 30s, scrollable)
// Center — Network traffic monitor (accumulates every 15s, scrollable, narrower)
// Right  — AI chatbot (wider, Investigate / Resolve buttons + free-text input)

import { useEffect, useState, useRef } from "react";
import { fetchEvents, resolveAlert } from "../api/client";

// ─── Alert Pool ───────────────────────────────────────────────────────────────
const ALERT_POOL = [
  { type: "BLOCK",    message: "ID mismatch — spoofing detected, station isolated.",   threat: "Identity Spoofing"      },
  { type: "BLOCK",    message: "Unauthorized access attempt blocked.",                  threat: "Unauthorized Access"    },
  { type: "BLOCK",    message: "Replay attack detected — connection terminated.",       threat: "Replay Attack"          },
  { type: "BLOCK",    message: "Control channel compromised.",                          threat: "Channel Compromise"     },
  { type: "BLOCK",    message: "Man-in-the-middle attack detected.",                    threat: "MITM Attack"            },
  { type: "BLOCK",    message: "Beacon flooding attack mitigated.",                     threat: "Beacon Flooding"        },
  { type: "BLOCK",    message: "Critical trust failure — node isolated.",               threat: "Trust Failure"          },
  { type: "BLOCK",    message: "Unauthorized base station blocked.",                    threat: "Rogue Base Station"     },
  { type: "BLOCK",    message: "Identity spoofing confirmed.",                          threat: "Identity Spoofing"      },
  { type: "BLOCK",    message: "Jamming attack prevented.",                             threat: "Signal Jamming"         },
  { type: "RESTRICT", message: "Station restricted — handover deviation detected.",     threat: "Handover Deviation"     },
  { type: "RESTRICT", message: "Suspicious traffic spike detected.",                    threat: "Traffic Spike"          },
  { type: "RESTRICT", message: "Protocol anomaly detected.",                            threat: "Protocol Anomaly"       },
  { type: "RESTRICT", message: "Signal tampering suspected.",                           threat: "Signal Tampering"       },
  { type: "RESTRICT", message: "Location spoofing behavior detected.",                  threat: "Location Spoofing"      },
  { type: "RESTRICT", message: "Frequency interference detected.",                      threat: "Frequency Interference" },
  { type: "RESTRICT", message: "Traffic deviation beyond threshold.",                   threat: "Traffic Deviation"      },
  { type: "RESTRICT", message: "Handshake inconsistency detected.",                     threat: "Handshake Failure"      },
  { type: "RESTRICT", message: "Packet anomaly detected.",                              threat: "Packet Anomaly"         },
  { type: "RESTRICT", message: "Control signal irregularity.",                          threat: "Signal Irregularity"    },
];

// ─── Traffic node pool ────────────────────────────────────────────────────────
const TRAFFIC_NODES = [
  "BS_NSL_Alpha", "BS_NSL_Beta",   "BS_NSL_Gamma", "BS_NSL_Delta",
  "BS_NSL_Epsilon","BS_NSL_Zeta",  "BS_NSL_Eta",   "BS_NSL_Theta",
  "BS_NSL_Iota",  "BS_NSL_Kappa",  "BS_NSL_Lambda","BS_NSL_Mu",
];

const genStationId = () => `BS_NSL_${Math.floor(Math.random() * 90000 + 10000)}`;

let alertCounter = 0;
const makeAlert = () => {
  const item  = ALERT_POOL[Math.floor(Math.random() * ALERT_POOL.length)];
  const score = (Math.random() * 39 + 5).toFixed(2);
  return {
    id:               ++alertCounter,
    type:             item.type,
    message:          item.message,
    threat:           item.threat,
    trust_score:      score,
    station:          genStationId(),
    ts:               Date.now(),
    resolved:         false,
    pendingResolve:   false, // true after AI reply, waiting for confirm click
  };
};

let trafficCounter = 0;
const makeTrafficBatch = () =>
  TRAFFIC_NODES.map(node => ({
    id:         ++trafficCounter,
    node,
    latency:    (Math.random() * 8 + 1).toFixed(1),
    throughput: (Math.random() * 400 + 100).toFixed(0),
    packets:    Math.floor(Math.random() * 900 + 100),
    ts:         Date.now(),
    time:       new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" }),
  }));

// ─── AI chatbot call ──────────────────────────────────────────────────────────
const SYSTEM_PROMPT = `You are TrustWeave-6G's AI Security Assistant, expert in 6G network security, rogue base station detection, and telecom threat mitigation. Answer any question about 6G security, network threats, trust scores, or telecom protocols. Be technical, concise, and always end with a clear recommended action. Keep responses under 150 words. No markdown headers.`;

const callAI = async (userMessage) => {
  const res = await fetch("http://127.0.0.1:8000/ai/explain", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      threat_type:   userMessage,
      logs:          "",
      system_prompt: SYSTEM_PROMPT,
    }),
  });
  if (!res.ok) throw new Error(`Server error: ${res.status}`);
  const data = await res.json();
  if (!data?.explanation) throw new Error(data?.message || "No response");
  return data.explanation.trim();
};

const alertColor = (type) => type === "BLOCK" ? "#ff2244" : "#ff7700";

// ─── Running dots ─────────────────────────────────────────────────────────────
function RunningDots() {
  const [dots, setDots] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setDots(d => (d + 1) % 4), 500);
    return () => clearInterval(id);
  }, []);
  return (
    <span style={{ fontFamily: "var(--font-mono)", fontSize: 9, color: "#00ff88", letterSpacing: 2 }}>
      {".".repeat(dots).padEnd(3, "\u00a0")}
    </span>
  );
}

function tsLabel(ts) {
  return new Date(ts).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" });
}

export default function Alerts() {
  const [alerts,       setAlerts]       = useState(() => Array.from({ length: 4 }, makeAlert));
  const [traffic,      setTraffic]      = useState(() => makeTrafficBatch());
  const [paused,       setPaused]       = useState(false);
  const pausedRef                       = useRef(false);
  const [chatMessages, setChatMessages] = useState([
    { role: "ai", text: "TrustWeave Alert Assistant ready. Click Investigate or Resolve on any alert — or type any 6G security question below." },
  ]);
  const [chatLoading,  setChatLoading]  = useState(false);
  const [chatInput,    setChatInput]    = useState("");
  const bottomRef = useRef(null);
  const inputRef  = useRef(null);

  const togglePause = () => {
    pausedRef.current = !pausedRef.current;
    setPaused(p => !p);
  };

  // ── Accumulate alerts every 30s ───────────────────────────────────────────────
  useEffect(() => {
    const id = setInterval(() => {
      if (pausedRef.current) return;
      const count   = Math.random() < 0.5 ? 1 : 2;
      const newOnes = Array.from({ length: count }, makeAlert);
      setAlerts(prev => [...newOnes, ...prev].slice(0, 60));
    }, 30000);
    return () => clearInterval(id);
  }, []);

  // ── Accumulate traffic every 15s ─────────────────────────────────────────────
  useEffect(() => {
    const id = setInterval(() => {
      if (pausedRef.current) return;
      const batch = makeTrafficBatch();
      setTraffic(prev => [...batch, ...prev].slice(0, 200));
    }, 15000);
    return () => clearInterval(id);
  }, []);

  // ── Scroll chat to bottom ─────────────────────────────────────────────────────
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [chatMessages, chatLoading]);

  // ── Generic AI send ───────────────────────────────────────────────────────────
  const sendChat = async (question, displayText) => {
    setChatMessages(prev => [...prev, { role: "user", text: displayText }]);
    setChatLoading(true);
    try {
      const reply = await callAI(question);
      setChatMessages(prev => [...prev, { role: "ai", text: reply }]);
    } catch (e) {
      setChatMessages(prev => [...prev, { role: "ai", text: `⚠ Error: ${e.message}` }]);
    } finally {
      setChatLoading(false);
      inputRef.current?.focus();
    }
  };

  // ── Free-text send ────────────────────────────────────────────────────────────
  const handleFreeText = () => {
    const text = chatInput.trim();
    if (!text || chatLoading) return;
    setChatInput("");
    sendChat(text, text);
  };

  // ── Investigate ───────────────────────────────────────────────────────────────
  const handleInvestigate = (alert) => {
    const question = `Investigate this alert: Threat="${alert.threat}", Station="${alert.station}", Trust Score=${alert.trust_score}/100, Decision=${alert.type}. Explain where this threat is found in the network, exactly what it does, how it compromises the station, and what immediate action is needed.`;
    sendChat(question, `🔍 Investigating: ${alert.threat} on ${alert.station}`);
  };

  // ── Resolve: AI reply first, then show confirm button IN THE ALERT CARD ───────
  const handleResolve = async (alert) => {
    const question = `Provide a step-by-step resolution guide for: Alert="${alert.threat}", Station="${alert.station}", Trust Score=${alert.trust_score}/100, Decision=${alert.type}. Give the exact alert name, root cause, and 3–4 concrete steps to fully resolve and prevent recurrence.`;
    setChatMessages(prev => [
      ...prev,
      { role: "user", text: `🛠 Resolving: ${alert.threat} on ${alert.station}` },
    ]);
    setChatLoading(true);
    try {
      const reply = await callAI(question);
      setChatMessages(prev => [...prev, { role: "ai", text: reply }]);
      // Mark alert as pendingResolve — shows confirm button inside the alert card
      setAlerts(prev => prev.map(a =>
        a.id === alert.id ? { ...a, pendingResolve: true } : a
      ));
    } catch (e) {
      setChatMessages(prev => [...prev, { role: "ai", text: `⚠ Error: ${e.message}` }]);
    } finally {
      setChatLoading(false);
      inputRef.current?.focus();
    }
  };

  // ── Confirm resolve — called from inside the alert card ───────────────────────
  const confirmResolve = (alertId) => {
    setAlerts(prev => prev.map(a =>
      a.id === alertId ? { ...a, resolved: true, pendingResolve: false } : a
    ));
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", height: "calc(100vh - 60px)" }}>

      {/* PAGE HEADER */}
      <div className="page-header" style={{ flexShrink: 0 }}>
        <div className="page-breadcrumb">SECURITY / ALERTS</div>
        <div className="page-title">Alert Management</div>
        <div className="page-desc">
          Real-time detection and response actions across network nodes
          <span style={{
            marginLeft: 14,
            fontFamily: "var(--font-mono)", fontSize: 9,
            color: "#ff2244", letterSpacing: 1,
            background: "rgba(255,34,68,0.1)",
            border: "1px solid rgba(255,34,68,0.25)",
            borderRadius: 4, padding: "2px 8px",
          }}>● LIVE</span>
          <button
            onClick={togglePause}
            style={{
              marginLeft: 10,
              fontFamily: "var(--font-mono)", fontSize: 8,
              color: paused ? "#00ff88" : "#ff8c00",
              background: paused ? "rgba(0,255,136,0.08)" : "rgba(255,140,0,0.08)",
              border: `1px solid ${paused ? "rgba(0,255,136,0.3)" : "rgba(255,140,0,0.3)"}`,
              borderRadius: 4, padding: "2px 10px",
              cursor: "pointer", letterSpacing: 0.5,
              transition: "all 0.15s",
            }}
          >{paused ? "▶ RESUME" : "⏸ PAUSE"}</button>
        </div>
      </div>

      {/* 3-COLUMN GRID
          Alerts  : 260px (narrow)
          Traffic : 300px (narrower)
          Chatbot : 1fr   (takes all remaining — widest)
      */}
      <div style={{
        display: "grid",
        gridTemplateColumns: "1fr 1fr 1fr",
        gap: 14,
        flex: 1,
        minHeight: 0,
        paddingBottom: 14,
      }}>

        {/* ══════════════════════════════════
            COLUMN 1 — Live Alert Feed
            ══════════════════════════════════ */}
        <div style={{ display: "flex", flexDirection: "column", gap: 8, minHeight: 0 }}>

          {/* Header */}
          <div style={{
            fontFamily: "var(--font-mono)", fontSize: 9,
            color: "var(--text-d)", letterSpacing: 2,
            textTransform: "uppercase", flexShrink: 0,
            display: "flex", alignItems: "center", gap: 8,
          }}>
            <span>Active Alerts</span>
            <span style={{
              background: "rgba(255,34,68,0.15)",
              border: "1px solid rgba(255,34,68,0.3)",
              color: "#ff2244", borderRadius: 10,
              padding: "1px 7px", fontSize: 8,
            }}>{alerts.filter(a => !a.resolved).length}</span>
            <span style={{ marginLeft: "auto", fontFamily: "var(--font-mono)", fontSize: 7, color: "var(--text-d)" }}>
              +1–2 / 30s
            </span>
          </div>

          {/* Scrollable alert list */}
          <div style={{ flex: 1, overflowY: "auto", display: "flex", flexDirection: "column", gap: 8, paddingRight: 4 }}>
            {alerts.map((alert, i) => {
              const color = alertColor(alert.type);
              const isNew = i < 2 && Date.now() - alert.ts < 31000;

              return (
                <div key={alert.id} style={{
                  background: alert.resolved
                    ? "rgba(0,255,136,0.04)"
                    : alert.pendingResolve
                      ? "rgba(0,212,255,0.05)"
                      : `${color}07`,
                  border: `1px solid ${
                    alert.resolved ? "rgba(0,255,136,0.2)"
                    : alert.pendingResolve ? "rgba(0,212,255,0.25)"
                    : color + "30"
                  }`,
                  borderLeft: `3px solid ${
                    alert.resolved ? "#00ff88"
                    : alert.pendingResolve ? "#00d4ff"
                    : color
                  }`,
                  borderRadius: 8, padding: "10px 11px",
                  transition: "all 0.35s",
                  animation: isNew ? "slideIn 0.4s ease" : "none",
                  opacity: alert.resolved ? 0.55 : 1,
                  flexShrink: 0,
                }}>

                  {/* Top row */}
                  <div style={{ display: "flex", alignItems: "center", gap: 5, marginBottom: 4, flexWrap: "wrap" }}>
                    <span style={{
                      fontFamily: "var(--font-mono)", fontSize: 8, fontWeight: 700,
                      color: alert.resolved ? "#00ff88" : alert.pendingResolve ? "#00d4ff" : color,
                      background: alert.resolved
                        ? "rgba(0,255,136,0.12)"
                        : alert.pendingResolve ? "rgba(0,212,255,0.12)"
                        : `${color}15`,
                      border: `1px solid ${
                        alert.resolved ? "rgba(0,255,136,0.3)"
                        : alert.pendingResolve ? "rgba(0,212,255,0.3)"
                        : color + "40"
                      }`,
                      borderRadius: 4, padding: "1px 6px", letterSpacing: 1,
                    }}>
                      {alert.resolved ? "RESOLVED" : alert.pendingResolve ? "PENDING" : alert.type}
                    </span>
                    {isNew && (
                      <span style={{
                        fontFamily: "var(--font-mono)", fontSize: 7,
                        color: "#ff2244", animation: "pulse-text 1s infinite",
                      }}>NEW</span>
                    )}
                    <span style={{
                      marginLeft: "auto",
                      fontFamily: "var(--font-mono)", fontSize: 7, color: "var(--text-d)",
                    }}>{tsLabel(alert.ts)}</span>
                  </div>

                  {/* Trust score */}
                  <div style={{ fontFamily: "var(--font-mono)", fontSize: 7, color: "var(--text-d)", marginBottom: 2 }}>
                    Trust: <span style={{ color }}>{alert.trust_score}</span>
                  </div>

                  {/* Station */}
                  <div style={{
                    fontFamily: "var(--font-mono)", fontSize: 9, fontWeight: 700,
                    color: "#e0f4ff", marginBottom: 2,
                    whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis",
                  }}>{alert.station}</div>

                  {/* Message */}
                  <div style={{
                    fontFamily: "var(--font-body)", fontSize: 9,
                    color: "var(--text-s)", lineHeight: 1.35, marginBottom: 7,
                  }}>{alert.message}</div>

                  {/* Score bar */}
                  <div style={{ height: 2, background: "rgba(255,255,255,0.05)", borderRadius: 2, marginBottom: 8 }}>
                    <div style={{
                      width: `${alert.trust_score}%`, height: "100%",
                      background: color, borderRadius: 2, boxShadow: `0 0 5px ${color}55`,
                      transition: "width 0.8s ease",
                    }}/>
                  </div>

                  {/* ── Normal state: Investigate + Resolve buttons ── */}
                  {!alert.resolved && !alert.pendingResolve && (
                    <div style={{ display: "flex", gap: 5 }}>
                      <button
                        onClick={() => handleInvestigate(alert)}
                        disabled={chatLoading}
                        style={{
                          flex: 1, fontFamily: "var(--font-mono)", fontSize: 8,
                          color: "#ff2244", background: "rgba(255,34,68,0.1)",
                          border: "1px solid rgba(255,34,68,0.35)",
                          borderRadius: 4, padding: "4px 0",
                          cursor: chatLoading ? "not-allowed" : "pointer",
                          letterSpacing: 0.3, transition: "all 0.15s",
                        }}
                        onMouseEnter={e => { e.currentTarget.style.background = "rgba(255,34,68,0.2)"; }}
                        onMouseLeave={e => { e.currentTarget.style.background = "rgba(255,34,68,0.1)"; }}
                      >INVESTIGATE</button>

                      <button
                        onClick={() => handleResolve(alert)}
                        disabled={chatLoading}
                        style={{
                          flex: 1, fontFamily: "var(--font-mono)", fontSize: 8,
                          color: "var(--text-d)", background: "rgba(255,255,255,0.04)",
                          border: "1px solid rgba(255,255,255,0.1)",
                          borderRadius: 4, padding: "4px 0",
                          cursor: chatLoading ? "not-allowed" : "pointer",
                          letterSpacing: 0.3, transition: "all 0.15s",
                        }}
                        onMouseEnter={e => {
                          e.currentTarget.style.background = "rgba(0,255,136,0.08)";
                          e.currentTarget.style.borderColor = "rgba(0,255,136,0.3)";
                          e.currentTarget.style.color = "#00ff88";
                        }}
                        onMouseLeave={e => {
                          e.currentTarget.style.background = "rgba(255,255,255,0.04)";
                          e.currentTarget.style.borderColor = "rgba(255,255,255,0.1)";
                          e.currentTarget.style.color = "var(--text-d)";
                        }}
                      >RESOLVE</button>
                    </div>
                  )}

                  {/* ── Pending state: confirm resolve button in alert card ── */}
                  {alert.pendingResolve && (
                    <div style={{ marginTop: 2 }}>
                      <div style={{
                        fontFamily: "var(--font-mono)", fontSize: 7,
                        color: "#00d4ff", marginBottom: 5, letterSpacing: 0.5,
                      }}>
                        ✓ Resolution guide ready in chatbot →
                      </div>
                      <button
                        onClick={() => confirmResolve(alert.id)}
                        style={{
                          width: "100%",
                          fontFamily: "var(--font-mono)", fontSize: 8,
                          color: "#00ff88",
                          background: "rgba(0,255,136,0.1)",
                          border: "1px solid rgba(0,255,136,0.35)",
                          borderRadius: 4, padding: "5px 0",
                          cursor: "pointer", letterSpacing: 0.5,
                          transition: "all 0.15s",
                        }}
                        onMouseEnter={e => { e.currentTarget.style.background = "rgba(0,255,136,0.2)"; }}
                        onMouseLeave={e => { e.currentTarget.style.background = "rgba(0,255,136,0.1)"; }}
                      >✓ MARK AS RESOLVED</button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* ══════════════════════════════════
            COLUMN 2 — Network Traffic (narrower, accumulating)
            ══════════════════════════════════ */}
        <div style={{ display: "flex", flexDirection: "column", gap: 8, minHeight: 0 }}>

          {/* Header */}
          <div style={{
            fontFamily: "var(--font-mono)", fontSize: 9,
            color: "var(--text-d)", letterSpacing: 2,
            textTransform: "uppercase", flexShrink: 0,
            display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap",
          }}>
            <span>Network Traffic</span>
            <span style={{
              background: "rgba(0,255,136,0.1)",
              border: "1px solid rgba(0,255,136,0.25)",
              color: "#00ff88", borderRadius: 10,
              padding: "1px 7px", fontSize: 8,
              display: "flex", alignItems: "center", gap: 3,
            }}>
              ALL NORMAL <RunningDots/>
            </span>
            <span style={{ marginLeft: "auto", fontFamily: "var(--font-mono)", fontSize: 7, color: "var(--text-d)" }}>
              +12 / 15s
            </span>
          </div>

          {/* Column headers */}
          <div style={{
            display: "grid",
            gridTemplateColumns: "1.6fr 0.6fr 0.9fr 0.6fr 0.8fr 0.8fr",
            gap: 6, padding: "4px 10px",
            fontFamily: "var(--font-mono)", fontSize: 7,
            color: "var(--text-d)", letterSpacing: 1,
            textTransform: "uppercase", flexShrink: 0,
          }}>
            <span>Node</span>
            <span>Latency</span>
            <span>Throughput</span>
            <span>Packets</span>
            <span>Time</span>
            <span>Status</span>
          </div>

          {/* Scrollable traffic rows */}
          <div style={{ flex: 1, overflowY: "auto", display: "flex", flexDirection: "column", gap: 4, paddingRight: 4 }}>
            {traffic.map((row, i) => {
              const isNewest = i < 12;
              return (
                <div key={row.id} style={{
                  display: "grid",
                  gridTemplateColumns: "1.6fr 0.6fr 0.9fr 0.6fr 0.8fr 0.8fr",
                  gap: 6,
                  background: isNewest ? "rgba(0,255,136,0.07)" : "rgba(0,255,136,0.03)",
                  border: `1px solid ${isNewest ? "rgba(0,255,136,0.18)" : "rgba(0,255,136,0.08)"}`,
                  borderLeft: "3px solid #00ff88",
                  borderRadius: 5, padding: "7px 10px",
                  alignItems: "center",
                  transition: "background 0.4s",
                  flexShrink: 0,
                }}
                  onMouseEnter={e => {
                    e.currentTarget.style.background = "rgba(0,255,136,0.11)";
                    e.currentTarget.style.transform = "translateX(2px)";
                  }}
                  onMouseLeave={e => {
                    e.currentTarget.style.background = isNewest ? "rgba(0,255,136,0.07)" : "rgba(0,255,136,0.03)";
                    e.currentTarget.style.transform = "translateX(0)";
                  }}
                >
                  <span style={{ fontFamily: "var(--font-mono)", fontSize: 9, fontWeight: 700, color: "#e0f4ff",
                    whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                    {row.node}
                  </span>
                  <span style={{ fontFamily: "var(--font-mono)", fontSize: 9, color: "#00ff88" }}>
                    {row.latency}ms
                  </span>
                  <span style={{ fontFamily: "var(--font-mono)", fontSize: 9, color: "#00ff88" }}>
                    {row.throughput} Mb/s
                  </span>
                  <span style={{ fontFamily: "var(--font-mono)", fontSize: 9, color: "#00ff88" }}>
                    {row.packets}
                  </span>
                  <span style={{ fontFamily: "var(--font-mono)", fontSize: 8, color: "var(--text-d)" }}>
                    {row.time}
                  </span>
                  <span style={{
                    fontFamily: "var(--font-mono)", fontSize: 7, color: "#00ff88",
                    background: "rgba(0,255,136,0.1)", border: "1px solid rgba(0,255,136,0.25)",
                    borderRadius: 4, padding: "2px 5px", letterSpacing: 0.3,
                  }}>● NORMAL</span>
                </div>
              );
            })}
          </div>
        </div>

        {/* ══════════════════════════════════
            COLUMN 3 — AI Alert Chatbot (widest — 1fr)
            ══════════════════════════════════ */}
        <div style={{
          display: "flex", flexDirection: "column",
          background: "var(--bg-card)",
          border: "1px solid var(--border)",
          borderRadius: 12, overflow: "hidden",
          minHeight: 0,
        }}>

          {/* Header */}
          <div style={{
            padding: "11px 14px",
            borderBottom: "1px solid var(--border)",
            background: "rgba(255,34,68,0.06)",
            display: "flex", alignItems: "center", gap: 10,
            flexShrink: 0,
          }}>
            <div style={{
              width: 30, height: 30, borderRadius: "50%",
              background: "rgba(255,34,68,0.15)",
              border: "1px solid rgba(255,34,68,0.35)",
              display: "flex", alignItems: "center",
              justifyContent: "center", fontSize: 14,
            }}>🛡</div>
            <div style={{ flex: 1 }}>
              <div style={{
                fontFamily: "var(--font-display)", fontSize: 10,
                fontWeight: 700, color: "#ff6688", letterSpacing: 1.5,
              }}>ALERT ASSISTANT</div>
              <div style={{ fontFamily: "var(--font-mono)", fontSize: 8, color: "var(--text-d)" }}>
                Llama 3.3 70B · Threat analysis + free Q&A
              </div>
            </div>
            {chatLoading && (
              <div style={{
                width: 8, height: 8, borderRadius: "50%",
                background: "#ff2244", animation: "pulse-dot 1s infinite",
              }}/>
            )}
          </div>

          {/* Messages */}
          <div style={{
            flex: 1, overflowY: "auto", padding: 14,
            display: "flex", flexDirection: "column", gap: 9,
          }}>
            {chatMessages.map((msg, i) => (
              <div key={i} style={{
                display: "flex",
                justifyContent: msg.role === "user" ? "flex-end" : "flex-start",
              }}>
                <div style={{
                  maxWidth: "88%",
                  padding: "9px 13px",
                  borderRadius: msg.role === "user" ? "10px 10px 2px 10px" : "10px 10px 10px 2px",
                  background: msg.role === "user" ? "rgba(255,34,68,0.1)" : "rgba(255,255,255,0.05)",
                  border: msg.role === "user"
                    ? "1px solid rgba(255,34,68,0.25)"
                    : "1px solid rgba(255,255,255,0.07)",
                  fontFamily: "var(--font-body)",
                  fontSize: 11, color: "var(--text-p)", lineHeight: 1.55,
                }}>
                  {msg.text}
                </div>
              </div>
            ))}

            {chatLoading && (
              <div style={{ display: "flex", justifyContent: "flex-start" }}>
                <div style={{
                  padding: "9px 14px",
                  borderRadius: "10px 10px 10px 2px",
                  background: "rgba(255,255,255,0.05)",
                  border: "1px solid rgba(255,255,255,0.07)",
                  fontFamily: "var(--font-mono)", fontSize: 10,
                  color: "var(--text-d)",
                  display: "flex", alignItems: "center", gap: 6,
                }}>
                  🛡 Analyzing <RunningDots/>
                </div>
              </div>
            )}
            <div ref={bottomRef}/>
          </div>

          {/* Free-text input */}
          <div style={{
            padding: "10px 12px",
            borderTop: "1px solid var(--border)",
            display: "flex", gap: 8, flexShrink: 0,
          }}>
            <input
              ref={inputRef}
              value={chatInput}
              onChange={e => setChatInput(e.target.value)}
              onKeyDown={e => e.key === "Enter" && handleFreeText()}
              placeholder="Ask any 6G security question..."
              style={{
                flex: 1,
                background: "rgba(255,255,255,0.05)",
                border: "1px solid var(--border)",
                borderRadius: 6, padding: "7px 10px",
                fontFamily: "var(--font-mono)", fontSize: 10,
                color: "var(--text-p)", outline: "none",
              }}
            />
            <button
              onClick={handleFreeText}
              disabled={chatLoading || !chatInput.trim()}
              style={{
                background: chatLoading ? "rgba(255,102,136,0.08)" : "rgba(255,102,136,0.15)",
                border: "1px solid rgba(255,102,136,0.3)",
                borderRadius: 6, padding: "7px 14px",
                fontFamily: "var(--font-mono)", fontSize: 10,
                color: "#ff6688",
                cursor: chatLoading ? "not-allowed" : "pointer",
                transition: "all 0.15s",
              }}
            >{chatLoading ? "..." : "Send"}</button>
          </div>
        </div>

      </div>

      {/* Animations */}
      <style>{`
        @keyframes slideIn {
          from { opacity: 0; transform: translateY(-10px); }
          to   { opacity: 1; transform: translateY(0); }
        }
        @keyframes pulse-text {
          0%, 100% { opacity: 1; }
          50%       { opacity: 0.3; }
        }
      `}</style>

    </div>
  );
}