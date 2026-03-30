// src/pages/AuditLog.jsx
// 3-column layout:
// Left   — Filters (type, search, time range)
// Center — Accumulated scrollable log feed (color-coded, timestamped)
// Right  — Stats summary (counts by type + mini bar chart)

import { useEffect, useState, useRef, useCallback } from "react";

// ─── Log pools by category ────────────────────────────────────────────────────

const NORMAL_POOL = [
  { action: "ALLOW",   message: "Normal activity — node operating within thresholds." },
  { action: "ALLOW",   message: "Routine traffic observed. Heartbeat stable."          },
  { action: "ALLOW",   message: "Authentication successful. Node verified."             },
  { action: "ALLOW",   message: "Handshake completed. Signal strength nominal."         },
  { action: "ALLOW",   message: "Sync pulse received. Station operating normally."      },
  { action: "MONITOR", message: "Periodic health check passed."                         },
  { action: "MONITOR", message: "Traffic within expected parameters."                   },
  { action: "MONITOR", message: "Node latency within acceptable range."                 },
  { action: "MONITOR", message: "Beacon received. Trust score maintained."              },
  { action: "MONITOR", message: "Scheduled scan completed. No anomalies found."         },
];

const SUSPICIOUS_POOL = [
  { action: "RESTRICT", message: "Traffic deviation detected — monitoring closely."     },
  { action: "RESTRICT", message: "Signal irregularity detected. Bandwidth throttled."   },
  { action: "RESTRICT", message: "Minor deviation in control signals. Under watch."     },
  { action: "RESTRICT", message: "Handover inconsistency flagged. Re-auth required."    },
  { action: "RESTRICT", message: "Packet loss above threshold. Connection restricted."  },
  { action: "RESTRICT", message: "Frequency drift detected. Station under review."      },
  { action: "MONITOR",  message: "Suspicious pattern emerging. Elevated monitoring."    },
  { action: "MONITOR",  message: "Trust score declining. Continuous monitoring active." },
  { action: "MONITOR",  message: "Location data inconsistency. Flagged for review."     },
];

const CRITICAL_POOL = [
  { action: "BLOCK", message: "Unauthorized access blocked. Station isolated."          },
  { action: "BLOCK", message: "Spoofing attempt prevented. Node quarantined."           },
  { action: "BLOCK", message: "Replay attack detected. Connection terminated."          },
  { action: "BLOCK", message: "Identity mismatch — rogue station blocked."              },
  { action: "BLOCK", message: "Critical trust failure. Node removed from network."      },
  { action: "ALERT", message: "Protocol anomaly detected. Security team notified."      },
  { action: "ALERT", message: "MITM attack signature identified. Traffic blocked."      },
  { action: "ALERT", message: "Jamming signal detected. Countermeasures deployed."      },
];

// ─── Color map ────────────────────────────────────────────────────────────────
const ACTION_COLOR = {
  ALLOW:    "#00ff88",
  MONITOR:  "#00d4ff",
  RESTRICT: "#ff8c00",
  ALERT:    "#ff8c00",
  BLOCK:    "#ff2244",
};

const ACTION_BG = {
  ALLOW:    "rgba(0,255,136,0.08)",
  MONITOR:  "rgba(0,212,255,0.08)",
  RESTRICT: "rgba(255,140,0,0.08)",
  ALERT:    "rgba(255,140,0,0.08)",
  BLOCK:    "rgba(255,34,68,0.08)",
};

// ─── Station pool ─────────────────────────────────────────────────────────────
const STATIONS = Array.from({ length: 20 }, (_, i) =>
  `BS_NSL_${String(10000 + i * 1337).slice(0,5)}`
);

let logCounter = 0;

// Weighted random: 80% normal, 15% suspicious, 5% critical
const makeLogBatch = (count = 15) => {
  const logs = [];
  for (let i = 0; i < count; i++) {
    const r = Math.random();
    let pool, scoreRange;
    if (r < 0.80) {
      pool = NORMAL_POOL;
      scoreRange = [65, 100];
    } else if (r < 0.95) {
      pool = SUSPICIOUS_POOL;
      scoreRange = [30, 64];
    } else {
      pool = CRITICAL_POOL;
      scoreRange = [5, 29];
    }
    const item  = pool[Math.floor(Math.random() * pool.length)];
    const score = (Math.random() * (scoreRange[1] - scoreRange[0]) + scoreRange[0]).toFixed(1);
    logs.push({
      id:          ++logCounter,
      ts:          Date.now(),
      time:        new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" }),
      station:     STATIONS[Math.floor(Math.random() * STATIONS.length)],
      action:      item.action,
      message:     item.message,
      trust_score: score,
      source:      Math.random() > 0.5 ? "NSL" : "NWDAF",
    });
  }
  return logs;
};

// ─── PDF export ───────────────────────────────────────────────────────────────
const exportToPDF = (logs) => {
  // Use jsPDF from CDN (loaded via script tag below)
  if (!window.jspdf) {
    alert("PDF library not loaded yet. Please wait a moment and try again.");
    return;
  }
  const { jsPDF } = window.jspdf;
  const doc = new jsPDF({ orientation: "landscape", unit: "mm", format: "a4" });

  const pageW = doc.internal.pageSize.getWidth();
  let y = 14;

  // Header
  doc.setFillColor(6, 13, 20);
  doc.rect(0, 0, pageW, 22, "F");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(14);
  doc.setTextColor(0, 229, 255);
  doc.text("TRUSTWEAVE 6G — AUDIT LOG EXPORT", 14, 13);
  doc.setFontSize(8);
  doc.setTextColor(100, 160, 180);
  doc.text(`Generated: ${new Date().toLocaleString()}   |   Total Records: ${logs.length}`, pageW - 14, 13, { align: "right" });
  y = 30;

  // Column config
  const cols = [
    { label: "Time",     key: "time",        w: 24 },
    { label: "Station",  key: "station",     w: 36 },
    { label: "Action",   key: "action",      w: 22 },
    { label: "Trust",    key: "trust_score", w: 16 },
    { label: "Source",   key: "source",      w: 20 },
    { label: "Message",  key: "message",     w: 155 },
  ];

  // Table header row
  doc.setFillColor(15, 42, 63);
  doc.rect(10, y - 5, pageW - 20, 8, "F");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(7);
  doc.setTextColor(0, 212, 255);
  let cx = 12;
  cols.forEach(c => { doc.text(c.label, cx, y); cx += c.w; });
  y += 6;

  // Rows
  doc.setFont("helvetica", "normal");
  doc.setFontSize(6.5);

  logs.forEach((log, i) => {
    if (y > 195) {
      doc.addPage();
      y = 14;
    }
    // Row background alternating
    if (i % 2 === 0) {
      doc.setFillColor(10, 21, 32);
      doc.rect(10, y - 4, pageW - 20, 6.5, "F");
    }
    // Action color
    const colMap = {
      ALLOW: [0, 255, 136], MONITOR: [0, 212, 255],
      RESTRICT: [255, 140, 0], ALERT: [255, 140, 0], BLOCK: [255, 34, 68],
    };
    cx = 12;
    cols.forEach(c => {
      if (c.key === "action") {
        const [r2, g2, b2] = colMap[log[c.key]] || [200, 200, 200];
        doc.setTextColor(r2, g2, b2);
      } else if (c.key === "trust_score") {
        const s = parseFloat(log[c.key]);
        if (s >= 65)      doc.setTextColor(0, 255, 136);
        else if (s >= 30) doc.setTextColor(255, 140, 0);
        else              doc.setTextColor(255, 34, 68);
      } else {
        doc.setTextColor(180, 210, 230);
      }
      const txt = String(log[c.key] ?? "");
      doc.text(txt.length > 60 ? txt.slice(0, 57) + "..." : txt, cx, y);
      cx += c.w;
    });
    y += 6.5;
  });

  // Footer
  doc.setTextColor(60, 100, 130);
  doc.setFontSize(6);
  doc.text("TrustWeave 6G Security Platform — Confidential", 14, 205);
  doc.text(`Page 1 of ${doc.internal.getNumberOfPages()}`, pageW - 14, 205, { align: "right" });

  doc.save(`trustweave_audit_${Date.now()}.pdf`);
};

// ─── Mini bar chart ───────────────────────────────────────────────────────────
function MiniBar({ label, count, total, color }) {
  const pct = total > 0 ? (count / total) * 100 : 0;
  return (
    <div style={{ marginBottom: 10 }}>
      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 3 }}>
        <span style={{ fontFamily: "var(--font-mono)", fontSize: 9, color: "var(--text-d)", letterSpacing: 1 }}>
          {label}
        </span>
        <span style={{ fontFamily: "var(--font-mono)", fontSize: 9, color, fontWeight: 700 }}>
          {count} <span style={{ color: "var(--text-d)", fontWeight: 400 }}>({pct.toFixed(1)}%)</span>
        </span>
      </div>
      <div style={{ height: 5, background: "rgba(255,255,255,0.05)", borderRadius: 3, overflow: "hidden" }}>
        <div style={{
          width: `${pct}%`, height: "100%",
          background: color, borderRadius: 3,
          boxShadow: `0 0 6px ${color}66`,
          transition: "width 0.6s ease",
        }}/>
      </div>
    </div>
  );
}

// ─── Running dots ─────────────────────────────────────────────────────────────
function RunningDots({ color = "#00ff88" }) {
  const [dots, setDots] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setDots(d => (d + 1) % 4), 500);
    return () => clearInterval(id);
  }, []);
  return (
    <span style={{ fontFamily: "var(--font-mono)", fontSize: 9, color, letterSpacing: 2 }}>
      {".".repeat(dots).padEnd(3, "\u00a0")}
    </span>
  );
}

// ─── Main component ───────────────────────────────────────────────────────────
export default function AuditLog() {
  const [logs,        setLogs]        = useState(() => makeLogBatch(30));
  const [filter,      setFilter]      = useState("ALL");
  const [search,      setSearch]      = useState("");
  const [paused,      setPaused]      = useState(false);
  const [exporting,   setExporting]   = useState(false);
  const pausedRef = useRef(false);

  // Load jsPDF from CDN once
  useEffect(() => {
    if (!window.jspdf) {
      const s = document.createElement("script");
      s.src = "https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js";
      s.async = true;
      document.head.appendChild(s);
    }
  }, []);

  // Accumulate logs every 8s
  useEffect(() => {
    const id = setInterval(() => {
      if (!pausedRef.current) {
        const batch = makeLogBatch(8);
        setLogs(prev => [...batch, ...prev].slice(0, 500));
      }
    }, 8000);
    return () => clearInterval(id);
  }, []);

  const togglePause = () => {
    pausedRef.current = !pausedRef.current;
    setPaused(p => !p);
  };

  // ── Filtered logs ──────────────────────────────────────────────────────────
  const filtered = logs.filter(log => {
    const matchType = filter === "ALL" || log.action === filter;
    const matchSearch = search === "" ||
      log.station.toLowerCase().includes(search.toLowerCase()) ||
      log.message.toLowerCase().includes(search.toLowerCase()) ||
      log.action.toLowerCase().includes(search.toLowerCase());
    return matchType && matchSearch;
  });

  // ── Stats ──────────────────────────────────────────────────────────────────
  const counts = logs.reduce((acc, l) => {
    acc[l.action] = (acc[l.action] || 0) + 1;
    return acc;
  }, {});
  const total = logs.length;

  const handleExport = () => {
    setExporting(true);
    setTimeout(() => {
      exportToPDF(filtered);
      setExporting(false);
    }, 100);
  };

  const FILTER_OPTS = ["ALL", "ALLOW", "MONITOR", "RESTRICT", "ALERT", "BLOCK"];

  return (
    <div style={{ display: "flex", flexDirection: "column", height: "calc(100vh - 60px)" }}>

      {/* ── PAGE HEADER ─────────────────────────────────────────────────────── */}
      <div className="page-header" style={{ flexShrink: 0 }}>
        <div className="page-breadcrumb">SYSTEM / AUDIT</div>
        <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between" }}>
          <div>
            <div className="page-title">Audit Logs</div>
            <div className="page-desc">
              Complete activity trail of network decisions and events
              <span style={{
                marginLeft: 12,
                fontFamily: "var(--font-mono)", fontSize: 9,
                color: paused ? "#ff8c00" : "#00ff88", letterSpacing: 1,
                background: paused ? "rgba(255,140,0,0.1)" : "rgba(0,255,136,0.1)",
                border: `1px solid ${paused ? "rgba(255,140,0,0.3)" : "rgba(0,255,136,0.3)"}`,
                borderRadius: 4, padding: "2px 8px",
              }}>
                {paused ? "⏸ PAUSED" : <span>● LIVE <RunningDots/></span>}
              </span>
            </div>
          </div>

          {/* Export + Pause buttons */}
          <div style={{ display: "flex", gap: 8, marginBottom: 4 }}>
            <button
              onClick={togglePause}
              style={{
                fontFamily: "var(--font-mono)", fontSize: 9,
                color: paused ? "#00ff88" : "#ff8c00",
                background: paused ? "rgba(0,255,136,0.08)" : "rgba(255,140,0,0.08)",
                border: `1px solid ${paused ? "rgba(0,255,136,0.3)" : "rgba(255,140,0,0.3)"}`,
                borderRadius: 6, padding: "6px 14px",
                cursor: "pointer", letterSpacing: 0.5,
                transition: "all 0.15s",
              }}
            >{paused ? "▶ RESUME" : "⏸ PAUSE"}</button>

            <button
              onClick={handleExport}
              disabled={exporting}
              style={{
                fontFamily: "var(--font-mono)", fontSize: 9,
                color: "#00d4ff",
                background: exporting ? "rgba(0,212,255,0.05)" : "rgba(0,212,255,0.1)",
                border: "1px solid rgba(0,212,255,0.35)",
                borderRadius: 6, padding: "6px 16px",
                cursor: exporting ? "not-allowed" : "pointer",
                letterSpacing: 0.5, display: "flex", alignItems: "center", gap: 6,
                transition: "all 0.15s",
              }}
              onMouseEnter={e => { if (!exporting) e.currentTarget.style.background = "rgba(0,212,255,0.18)"; }}
              onMouseLeave={e => { e.currentTarget.style.background = "rgba(0,212,255,0.1)"; }}
            >
              {exporting ? <>⏳ Exporting<RunningDots color="#00d4ff"/></> : "⬇ EXPORT PDF"}
            </button>
          </div>
        </div>
      </div>

      {/* ── 3-COLUMN GRID ───────────────────────────────────────────────────── */}
      <div style={{
        display: "grid",
        gridTemplateColumns: "200px 1fr 220px",
        gap: 14, flex: 1, minHeight: 0, paddingBottom: 14,
      }}>

        {/* ══════════════════════════════════
            LEFT — Filters
            ══════════════════════════════════ */}
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>

          {/* Search */}
          <div className="card" style={{ padding: "12px 14px" }}>
            <div style={{
              fontFamily: "var(--font-mono)", fontSize: 8,
              color: "var(--text-d)", letterSpacing: 2,
              textTransform: "uppercase", marginBottom: 8,
            }}>Search</div>
            <input
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Station, action, message..."
              style={{
                width: "100%", boxSizing: "border-box",
                background: "rgba(255,255,255,0.05)",
                border: "1px solid var(--border)",
                borderRadius: 6, padding: "6px 9px",
                fontFamily: "var(--font-mono)", fontSize: 9,
                color: "var(--text-p)", outline: "none",
              }}
            />
          </div>

          {/* Filter by type */}
          <div className="card" style={{ padding: "12px 14px" }}>
            <div style={{
              fontFamily: "var(--font-mono)", fontSize: 8,
              color: "var(--text-d)", letterSpacing: 2,
              textTransform: "uppercase", marginBottom: 10,
            }}>Filter by Type</div>
            <div style={{ display: "flex", flexDirection: "column", gap: 5 }}>
              {FILTER_OPTS.map(f => {
                const color = f === "ALL" ? "#a78bfa" : ACTION_COLOR[f];
                const active = filter === f;
                return (
                  <button key={f} onClick={() => setFilter(f)} style={{
                    fontFamily: "var(--font-mono)", fontSize: 9,
                    color: active ? color : "var(--text-d)",
                    background: active ? `${color}15` : "transparent",
                    border: `1px solid ${active ? color + "50" : "transparent"}`,
                    borderRadius: 5, padding: "5px 10px",
                    cursor: "pointer", textAlign: "left",
                    letterSpacing: 0.5, transition: "all 0.15s",
                    display: "flex", alignItems: "center", justifyContent: "space-between",
                  }}
                    onMouseEnter={e => { if (!active) e.currentTarget.style.background = "rgba(255,255,255,0.04)"; }}
                    onMouseLeave={e => { if (!active) e.currentTarget.style.background = "transparent"; }}
                  >
                    <span>{f === "ALL" ? "◉ ALL" : `● ${f}`}</span>
                    <span style={{ fontSize: 8, opacity: 0.7 }}>
                      {f === "ALL" ? logs.length : (counts[f] || 0)}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Log count */}
          <div className="card" style={{ padding: "12px 14px" }}>
            <div style={{
              fontFamily: "var(--font-mono)", fontSize: 8,
              color: "var(--text-d)", letterSpacing: 2,
              textTransform: "uppercase", marginBottom: 8,
            }}>Session</div>
            <div style={{ fontFamily: "var(--font-mono)", fontSize: 9, color: "var(--text-s)", lineHeight: 1.8 }}>
              <div>Total: <span style={{ color: "#a78bfa", fontWeight: 700 }}>{logs.length}</span></div>
              <div>Showing: <span style={{ color: "#00d4ff", fontWeight: 700 }}>{filtered.length}</span></div>
              <div>Refresh: <span style={{ color: "#00ff88", fontWeight: 700 }}>8s</span></div>
            </div>
          </div>
        </div>

        {/* ══════════════════════════════════
            CENTER — Log Feed
            ══════════════════════════════════ */}
        <div style={{ display: "flex", flexDirection: "column", gap: 8, minHeight: 0 }}>

          {/* Table header */}
          <div style={{
            display: "grid",
            gridTemplateColumns: "80px 130px 90px 55px 70px 1fr",
            gap: 8, padding: "5px 12px",
            fontFamily: "var(--font-mono)", fontSize: 8,
            color: "var(--text-d)", letterSpacing: 1.5,
            textTransform: "uppercase", flexShrink: 0,
            borderBottom: "1px solid var(--border)",
          }}>
            <span>Time</span>
            <span>Station</span>
            <span>Action</span>
            <span>Trust</span>
            <span>Source</span>
            <span>Message</span>
          </div>

          {/* Scrollable log rows */}
          <div style={{ flex: 1, overflowY: "auto", display: "flex", flexDirection: "column", gap: 3, paddingRight: 4 }}>
            {filtered.length === 0 ? (
              <div style={{
                textAlign: "center", padding: "40px",
                fontFamily: "var(--font-mono)", fontSize: 10,
                color: "var(--text-d)",
              }}>No logs match the current filter.</div>
            ) : filtered.map((log, i) => {
              const color = ACTION_COLOR[log.action] || "#6ba3c4";
              const isNew = i < 8 && Date.now() - log.ts < 9000;
              return (
                <div key={log.id} style={{
                  display: "grid",
                  gridTemplateColumns: "80px 130px 90px 55px 70px 1fr",
                  gap: 8, padding: "7px 12px",
                  background: isNew ? ACTION_BG[log.action] : "rgba(255,255,255,0.015)",
                  border: `1px solid ${isNew ? color + "25" : "rgba(255,255,255,0.04)"}`,
                  borderLeft: `3px solid ${color}`,
                  borderRadius: 5,
                  transition: "all 0.3s",
                  animation: isNew ? "fadeIn 0.4s ease" : "none",
                  flexShrink: 0,
                  alignItems: "center",
                }}
                  onMouseEnter={e => {
                    e.currentTarget.style.background = ACTION_BG[log.action];
                    e.currentTarget.style.borderColor = color + "30";
                  }}
                  onMouseLeave={e => {
                    e.currentTarget.style.background = isNew ? ACTION_BG[log.action] : "rgba(255,255,255,0.015)";
                    e.currentTarget.style.borderColor = isNew ? color + "25" : "rgba(255,255,255,0.04)";
                  }}
                >
                  {/* Time */}
                  <span style={{ fontFamily: "var(--font-mono)", fontSize: 8, color: "var(--text-d)" }}>
                    {log.time}
                  </span>

                  {/* Station */}
                  <span style={{ fontFamily: "var(--font-mono)", fontSize: 9, fontWeight: 700, color: "#e0f4ff",
                    whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                    {log.station}
                  </span>

                  {/* Action badge */}
                  <span style={{
                    fontFamily: "var(--font-mono)", fontSize: 8, fontWeight: 700,
                    color, background: `${color}15`,
                    border: `1px solid ${color}40`,
                    borderRadius: 4, padding: "2px 7px",
                    letterSpacing: 0.5, whiteSpace: "nowrap",
                    display: "inline-block",
                  }}>{log.action}</span>

                  {/* Trust score */}
                  <span style={{ fontFamily: "var(--font-mono)", fontSize: 9, color, fontWeight: 700 }}>
                    {log.trust_score}
                  </span>

                  {/* Source */}
                  <span style={{
                    fontFamily: "var(--font-mono)", fontSize: 7,
                    color: "var(--text-d)",
                    background: "rgba(255,255,255,0.05)",
                    border: "1px solid rgba(255,255,255,0.08)",
                    borderRadius: 3, padding: "1px 5px",
                    display: "inline-block",
                  }}>{log.source}</span>

                  {/* Message */}
                  <span style={{
                    fontFamily: "var(--font-body)", fontSize: 10,
                    color: "var(--text-s)", lineHeight: 1.4,
                  }}>{log.message}</span>
                </div>
              );
            })}
          </div>
        </div>

        {/* ══════════════════════════════════
            RIGHT — Stats panel
            ══════════════════════════════════ */}
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>

          {/* Distribution chart */}
          <div className="card" style={{ padding: "14px 16px" }}>
            <div style={{
              fontFamily: "var(--font-mono)", fontSize: 8,
              color: "var(--text-d)", letterSpacing: 2,
              textTransform: "uppercase", marginBottom: 14,
            }}>Log Distribution</div>

            <MiniBar label="ALLOW"    count={counts.ALLOW    || 0} total={total} color="#00ff88" />
            <MiniBar label="MONITOR"  count={counts.MONITOR  || 0} total={total} color="#00d4ff" />
            <MiniBar label="RESTRICT" count={counts.RESTRICT || 0} total={total} color="#ff8c00" />
            <MiniBar label="ALERT"    count={counts.ALERT    || 0} total={total} color="#ff8c00" />
            <MiniBar label="BLOCK"    count={counts.BLOCK    || 0} total={total} color="#ff2244" />
          </div>

          {/* Health indicator */}
          <div className="card" style={{ padding: "14px 16px" }}>
            <div style={{
              fontFamily: "var(--font-mono)", fontSize: 8,
              color: "var(--text-d)", letterSpacing: 2,
              textTransform: "uppercase", marginBottom: 12,
            }}>Network Health</div>

            {/* Big health score */}
            {(() => {
              const normalPct = ((counts.ALLOW || 0) + (counts.MONITOR || 0)) / (total || 1) * 100;
              const healthColor = normalPct >= 85 ? "#00ff88" : normalPct >= 70 ? "#ff8c00" : "#ff2244";
              const healthLabel = normalPct >= 85 ? "STABLE" : normalPct >= 70 ? "DEGRADED" : "CRITICAL";
              return (
                <>
                  <div style={{ textAlign: "center", marginBottom: 12 }}>
                    <div style={{
                      fontFamily: "var(--font-display)", fontSize: 36,
                      fontWeight: 900, color: healthColor,
                      textShadow: `0 0 20px ${healthColor}44`,
                      lineHeight: 1,
                    }}>{normalPct.toFixed(0)}%</div>
                    <div style={{
                      fontFamily: "var(--font-mono)", fontSize: 8,
                      color: healthColor, letterSpacing: 2,
                      marginTop: 4,
                    }}>{healthLabel}</div>
                  </div>

                  {/* Health bar */}
                  <div style={{ height: 6, background: "rgba(255,255,255,0.05)", borderRadius: 4, overflow: "hidden" }}>
                    <div style={{
                      width: `${normalPct}%`, height: "100%",
                      background: `linear-gradient(90deg, ${healthColor}88, ${healthColor})`,
                      borderRadius: 4, transition: "width 0.8s ease",
                    }}/>
                  </div>
                </>
              );
            })()}
          </div>

          {/* Critical events count */}
          <div className="card" style={{ padding: "14px 16px" }}>
            <div style={{
              fontFamily: "var(--font-mono)", fontSize: 8,
              color: "var(--text-d)", letterSpacing: 2,
              textTransform: "uppercase", marginBottom: 10,
            }}>Critical Events</div>

            {[
              { label: "Blocks",    val: counts.BLOCK || 0, color: "#ff2244" },
              { label: "Alerts",    val: counts.ALERT || 0, color: "#ff8c00" },
              { label: "Restricts", val: counts.RESTRICT || 0, color: "#ff8c00" },
            ].map(({ label, val, color }) => (
              <div key={label} style={{
                display: "flex", justifyContent: "space-between",
                alignItems: "center", padding: "6px 0",
                borderBottom: "1px solid rgba(255,255,255,0.04)",
              }}>
                <span style={{ fontFamily: "var(--font-mono)", fontSize: 9, color: "var(--text-d)" }}>{label}</span>
                <span style={{
                  fontFamily: "var(--font-display)", fontSize: 18,
                  fontWeight: 900, color,
                  textShadow: `0 0 10px ${color}44`,
                }}>{val}</span>
              </div>
            ))}
          </div>

        </div>
      </div>

      <style>{`
        @keyframes fadeIn {
          from { opacity: 0; transform: translateX(-6px); }
          to   { opacity: 1; transform: translateX(0); }
        }
      `}</style>

    </div>
  );
}