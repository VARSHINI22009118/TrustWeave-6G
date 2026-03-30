// src/pages/StationDetail.jsx
// 3-column layout:
// Left   — Station info + Trust gauge + Threat analysis
// Center — Traffic chart + AI Chatbot
// Right  — Network Summary + Critical Station Events

import { useEffect, useState } from "react";
import { fetchTimeline, fetchEvents, fetchStats } from "../api/client";
import TrustGauge      from "../components/dashboard/TrustGauge";
import ThreatCard      from "../components/dashboard/ThreatCard";
import NetworkChart    from "../components/charts/NetworkChart";
import ActivityLog     from "../components/logs/ActivityLog";
import ThreatAssistant from "../components/ai/ThreatAssistant";

const THREAT_POOL = [
  "Rogue Tower",       "Signal Hijack",      "Fake Node",
  "Replay Attack",     "MITM Attack",        "Packet Injection",
  "Spoofed Identity",  "Unauthorized Access","Data Leak",
  "Protocol Abuse",    "Traffic Spike",      "Timing Attack",
  "Location Drift",    "Frequency Jam",      "Sync Failure",
];

const genThreats = () => [
  // 2 safe (green)
  ...[0, 1].map(() => {
    const score = 80 + Math.floor(Math.random() * 20);
    return {
      name:     THREAT_POOL[Math.floor(Math.random() * THREAT_POOL.length)],
      severity: "LOW",
      score,
      station:  "BS-" + Math.floor(100 + Math.random() * 900),
      status:   "SAFE",
    };
  }),
  // 2 critical (red/orange)
  ...[0, 1].map(() => {
    const score = 10 + Math.floor(Math.random() * 35);
    return {
      name:     THREAT_POOL[Math.floor(Math.random() * THREAT_POOL.length)],
      severity: score < 20 ? "HIGH" : "MEDIUM",
      score,
      station:  "BS-" + Math.floor(100 + Math.random() * 900),
      status:   score < 20 ? "BLOCK" : "RESTRICT",
    };
  }),
];

export default function StationDetail() {
  const [timeline, setTimeline] = useState([]);
  const [events,   setEvents]   = useState([]);
  const [stats,    setStats]    = useState(null);
  const [loading,  setLoading]  = useState(true);
  const [threats]               = useState(() => genThreats());

  const station = {
    id: "BS-214", location: "Sector 7 · Urban Node",
    status: "ACTIVE", trust: 82,
  };

  useEffect(() => {
    async function loadData() {
      try {
        const [tlRes, evRes, stRes] = await Promise.all([
          fetchTimeline(),
          fetchEvents(),
          fetchStats(),
        ]);
        setTimeline(tlRes.data  || []);
        setEvents(evRes.data    || []);
        setStats(stRes);
      } catch (err) {
        console.error("StationDetail error:", err);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, []);

  if (loading) {
    return (
      <div className="loading-center">
        <div className="spinner"/>
        Loading station intelligence...
      </div>
    );
  }

  // Stats for summary panel
  const totalStations = stats?.total_events  || events.length || 0;
  const blockedCount  = stats?.blocked        || events.filter(e => e.decision === "Block").length;
  const monitorCount  = stats?.monitored      || events.filter(e => e.decision === "Monitor").length;
  const allowedCount  = stats?.allowed        || events.filter(e => e.decision === "Allow").length;
  const alertCount    = stats?.active_alerts  || 0;
  const avgScore      = events.length
    ? (events.reduce((s, e) => s + (e.trust_score || 0), 0) / events.length).toFixed(1)
    : "—";

  // Critical stations from real events
  const criticalEvents = events
    .filter(e => e.decision === "Block" || e.decision === "Restrict")
    .slice(0, 3);

  const decisionColor = (d) => ({
    Block:    "#ff3366",
    Restrict: "#ff8c00",
    Monitor:  "#ffd700",
    Allow:    "#00ff88",
  }[d] || "#6ba3c4");

  return (
    <div style={{
      display: "grid",
      gridTemplateColumns: "280px 1fr 300px",
      gap: 14,
      height: "calc(100vh - 100px)",
      alignItems: "start",
    }}>

      {/* ══════════════════════════════════
          LEFT COLUMN
          Station Info + Trust Gauge + Threat Analysis
          ══════════════════════════════════ */}
      <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>

        {/* Station Info */}
        <div className="card" style={{ padding: "16px" }}>
          <div className="card-title" style={{ marginBottom: 10 }}>Station Details</div>
          <div style={{ fontSize: 13, marginBottom: 6 }}>
            ID:{" "}
            <span style={{ color: "var(--cyan)", fontFamily: "var(--font-mono)", fontWeight: 700 }}>
              {station.id}
            </span>
          </div>
          <div style={{ fontSize: 11, color: "var(--text-s)", marginBottom: 8 }}>
            {station.location}
          </div>
          <div style={{
            display: "inline-flex", alignItems: "center", gap: 6,
            background: "rgba(0,255,136,0.08)",
            border: "1px solid rgba(0,255,136,0.25)",
            borderRadius: 4, padding: "3px 10px",
          }}>
            <div style={{
              width: 5, height: 5, borderRadius: "50%",
              background: "#00ff88", boxShadow: "0 0 6px #00ff88",
              animation: "pulse-dot 2s infinite",
            }}/>
            <span style={{
              fontFamily: "var(--font-mono)", fontSize: 9,
              color: "#00ff88", letterSpacing: 1,
            }}>STATUS: {station.status}</span>
          </div>
        </div>

        {/* Trust Gauge */}
        <TrustGauge value={station.trust}/>

        {/* Threat Analysis — 4 cards: 2 green, 2 critical */}
        <div>
          <div className="section-label" style={{ marginBottom: 10 }}>Threat Analysis</div>
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            {threats.map((t, i) => {
              const isSafe = t.status === "SAFE";
              const color  = isSafe ? "#00ff88"
                : t.status === "BLOCK" ? "#ff3366" : "#ff8c00";
              const icon   = isSafe ? "✓"
                : t.status === "BLOCK" ? "✕" : "⚠";

              return (
                <div key={i} style={{
                  background: `${color}08`,
                  border: `1px solid ${color}30`,
                  borderLeft: `3px solid ${color}`,
                  borderRadius: 8,
                  padding: "10px 12px",
                  display: "flex", alignItems: "center", gap: 10,
                  transition: "all 0.2s",
                  cursor: "pointer",
                }}
                  onMouseEnter={e => {
                    e.currentTarget.style.background = `${color}14`;
                    e.currentTarget.style.transform = "translateX(3px)";
                  }}
                  onMouseLeave={e => {
                    e.currentTarget.style.background = `${color}08`;
                    e.currentTarget.style.transform = "translateX(0)";
                  }}
                >
                  <div style={{
                    width: 24, height: 24, borderRadius: "50%",
                    background: `${color}18`,
                    border: `1.5px solid ${color}44`,
                    display: "flex", alignItems: "center",
                    justifyContent: "center",
                    fontSize: 11, color, flexShrink: 0,
                  }}>{icon}</div>

                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{
                      fontFamily: "var(--font-body)", fontSize: 12,
                      fontWeight: 600, color, marginBottom: 2,
                    }}>{t.name}</div>
                    <div style={{
                      fontFamily: "var(--font-mono)", fontSize: 9,
                      color: "var(--text-d)", letterSpacing: 0.5,
                    }}>Station: {t.station}</div>
                    {/* Confidence bar */}
                    <div style={{
                      marginTop: 5, height: 3,
                      background: "rgba(255,255,255,0.07)",
                      borderRadius: 2, overflow: "hidden", width: "80%",
                    }}>
                      <div style={{
                        width: `${t.score}%`, height: "100%",
                        background: color, borderRadius: 2,
                        boxShadow: `0 0 5px ${color}88`,
                        transition: "width 0.8s ease",
                      }}/>
                    </div>
                  </div>

                  {/* Score ring */}
                  <svg width="38" height="38" viewBox="0 0 38 38" style={{ flexShrink: 0 }}>
                    <circle cx="19" cy="19" r="14"
                      fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth="4"/>
                    <circle cx="19" cy="19" r="14"
                      fill="none" stroke={color} strokeWidth="4"
                      strokeDasharray={`${(t.score / 100) * 88} ${88 - (t.score / 100) * 88}`}
                      strokeLinecap="round"
                      transform="rotate(-90 19 19)"
                      style={{ filter: `drop-shadow(0 0 3px ${color})` }}
                    />
                    <text x="19" y="23" textAnchor="middle"
                      fontFamily="'Orbitron',monospace"
                      fontSize="8" fontWeight="700" fill={color}>
                      {t.score}
                    </text>
                  </svg>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* ══════════════════════════════════
          CENTER COLUMN
          Traffic Chart + AI Chatbot
          ══════════════════════════════════ */}
      <div style={{
        display: "flex", flexDirection: "column", gap: 12,
        height: "calc(100vh - 100px)",
      }}>

        {/* Network Traffic Chart */}
        <div className="card">
          <div className="card-title">Station Traffic</div>
          <NetworkChart data={timeline}/>
        </div>

        {/* AI Chatbot */}
        <div style={{ flex: 1, minHeight: 0, display: "flex", flexDirection: "column" }}>
          <ThreatAssistant
            stationId={station.id}
            trust={station.trust}
            events={events}
          />
        </div>

      </div>

      {/* ══════════════════════════════════
          RIGHT COLUMN
          Network Summary + Critical Station Events
          ══════════════════════════════════ */}
      <div style={{
        height: "calc(100vh - 100px)",
        display: "flex", flexDirection: "column", gap: 12,
      }}>

        {/* Network Summary Stats */}
        <div className="card" style={{ padding: "14px 16px" }}>
          <div style={{
            fontFamily: "var(--font-mono)", fontSize: 9,
            color: "var(--text-d)", letterSpacing: 2,
            marginBottom: 12, textTransform: "uppercase",
          }}>Network Summary</div>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 8 }}>
            {[
              { label: "Total Events", value: totalStations, color: "#00d4ff" },
              { label: "Blocked",      value: blockedCount,  color: "#ff3366" },
              { label: "Monitored",    value: monitorCount,  color: "#ffd700" },
              { label: "Allowed",      value: allowedCount,  color: "#00ff88" },
              { label: "Avg Score",    value: avgScore,      color: "#a78bfa" },
              { label: "Alerts",       value: alertCount,    color: "#ff8c00" },
            ].map((m, i) => (
              <div key={i} style={{
                background: `${m.color}08`,
                border: `1px solid ${m.color}22`,
                borderTop: `2px solid ${m.color}`,
                borderRadius: 7,
                padding: "8px 10px",
                textAlign: "center",
                transition: "all 0.18s",
                cursor: "default",
              }}
                onMouseEnter={e => {
                  e.currentTarget.style.background = `${m.color}14`;
                  e.currentTarget.style.transform = "translateY(-1px)";
                  e.currentTarget.style.boxShadow = `0 4px 14px rgba(0,0,0,0.3)`;
                }}
                onMouseLeave={e => {
                  e.currentTarget.style.background = `${m.color}08`;
                  e.currentTarget.style.transform = "translateY(0)";
                  e.currentTarget.style.boxShadow = "none";
                }}
              >
                <div style={{
                  fontFamily: "var(--font-mono)", fontSize: 8,
                  color: "var(--text-d)", letterSpacing: 1.5,
                  marginBottom: 5, textTransform: "uppercase",
                }}>{m.label}</div>
                <div style={{
                  fontFamily: "var(--font-display)",
                  fontSize: 20, fontWeight: 900,
                  color: m.color,
                  textShadow: `0 0 14px ${m.color}44`,
                  lineHeight: 1,
                }}>{m.value}</div>
              </div>
            ))}
          </div>
        </div>

        {/* Critical Station Events */}
        <div className="card" style={{
          padding: "14px 16px",
          flex: 1, minHeight: 0, overflowY: "auto",
        }}>
          <div style={{
            fontFamily: "var(--font-mono)", fontSize: 9,
            color: "var(--text-d)", letterSpacing: 2,
            marginBottom: 10, textTransform: "uppercase",
          }}>Critical Station Events</div>

          {criticalEvents.length === 0 ? (
            <div style={{
              textAlign: "center", padding: "20px",
              fontFamily: "var(--font-mono)", fontSize: 10,
              color: "var(--text-d)",
            }}>
              <span style={{ fontSize: 20, display: "block", marginBottom: 6, opacity: 0.3 }}>✓</span>
              No critical events detected
            </div>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              {criticalEvents.map((e, i) => {
                const color = decisionColor(e.decision);
                return (
                  <div key={i} style={{
                    background: `${color}07`,
                    border: `1px solid ${color}28`,
                    borderLeft: `3px solid ${color}`,
                    borderRadius: 7,
                    padding: "10px 12px",
                    transition: "all 0.18s",
                  }}
                    onMouseEnter={el => {
                      el.currentTarget.style.background = `${color}12`;
                      el.currentTarget.style.transform = "translateX(3px)";
                    }}
                    onMouseLeave={el => {
                      el.currentTarget.style.background = `${color}07`;
                      el.currentTarget.style.transform = "translateX(0)";
                    }}
                  >
                    <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 5 }}>
                      <span style={{
                        fontFamily: "var(--font-mono)", fontSize: 11,
                        fontWeight: 700, color: "#e0f4ff",
                      }}>{e.station_id}</span>
                      <span style={{
                        fontFamily: "var(--font-mono)", fontSize: 9,
                        color, padding: "1px 7px",
                        background: `${color}15`,
                        border: `1px solid ${color}40`,
                        borderRadius: 3,
                      }}>{e.decision?.toUpperCase()}</span>
                    </div>

                    <div style={{
                      fontFamily: "var(--font-mono)", fontSize: 9,
                      color: "var(--text-d)", marginBottom: 6,
                    }}>
                      Trust: <span style={{ color }}>{e.trust_score?.toFixed(1)}</span>
                      {" · "}
                      {e.source_dataset?.toUpperCase()}
                    </div>

                    {/* Score bar */}
                    <div style={{ height: 3, background: "rgba(255,255,255,0.05)", borderRadius: 2 }}>
                      <div style={{
                        width: `${e.trust_score || 0}%`, height: "100%",
                        background: color, borderRadius: 2,
                        boxShadow: `0 0 5px ${color}66`,
                        transition: "width 0.8s ease",
                      }}/>
                    </div>

                    <div style={{
                      fontFamily: "var(--font-body)", fontSize: 10,
                      color: "var(--text-s)", marginTop: 7, lineHeight: 1.4,
                    }}>
                      {e.explanation
                        ? e.explanation.slice(0, 100) + (e.explanation.length > 100 ? "..." : "")
                        : `Station flagged — ${e.decision} decision triggered by trust engine.`
                      }
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

      </div>
    </div>
  );
}