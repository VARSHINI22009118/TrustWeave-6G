import { useEffect, useState } from "react";

/**
 * Alert pool (for random generation)
 */
const ALERT_POOL = [
  { type: "BLOCK", msg: "ID mismatch — spoofing detected, station isolated." },
  { type: "RESTRICT", msg: "Station restricted — handover deviation detected." },
  { type: "MONITOR", msg: "Suspicious signaling — monitoring initiated." },
  { type: "QUARANTINE", msg: "Traffic anomaly — node isolated temporarily." },
  { type: "LIMIT", msg: "Bandwidth abuse detected — throttling applied." },
  { type: "FLAG", msg: "Irregular pattern detected — flagged for review." },
  { type: "INSPECT", msg: "Protocol deviation — deep inspection triggered." },
  { type: "WATCH", msg: "Unusual activity — under observation." },
  { type: "LOCK", msg: "Unauthorized access — node locked." },
  { type: "DENY", msg: "Access denied — policy violation detected." }
];

/**
 * Generate station
 */
const generateStationId = () => {
  const num = Math.floor(Math.random() * 900 + 100);
  return `BS_${Math.random().toString(36).substring(2, 6).toUpperCase()}_${num}`;
};

/**
 * Generate random alert
 */
const generateRandomAlert = (index) => {
  const item = ALERT_POOL[Math.floor(Math.random() * ALERT_POOL.length)];
  const score = Math.random() * 100;

  return {
    id: index,
    alert_type: item.type,
    message: item.msg,
    trust_score: score.toFixed(2),
    station: generateStationId()
  };
};

export default function AlertPanel({ alerts = [] }) {
  const [finalAlerts, setFinalAlerts] = useState([]);

  useEffect(() => {
    let processed = [];

    // ✅ Step 1: Normalize backend alerts
    if (alerts && alerts.length) {
      processed = alerts.map((a, i) => ({
        id: a.id || i,
        alert_type: a.alert_type || "RESTRICT",
        trust_score: a.trust_score ?? (Math.random() * 100).toFixed(2),
        station: a.station || a.station_id || generateStationId(),
        message:
          a.message ||
          "Suspicious activity detected — action applied."
      }));
    }

    // ✅ Step 2: Ensure minimum 3 alerts
    while (processed.length < 3) {
      processed.push(generateRandomAlert(processed.length));
    }

    // ✅ Step 3: Shuffle + take 3
    const shuffled = processed.sort(() => 0.5 - Math.random());
    setFinalAlerts(shuffled.slice(0, 3));

  }, [alerts]);

  const getSeverity = (score) => {
    if (score < 40) return "HIGH";
    if (score < 70) return "MEDIUM";
    return "LOW";
  };

  const getColor = (severity) => {
    switch (severity) {
      case "HIGH": return "var(--red)";
      case "MEDIUM": return "var(--orange)";
      case "LOW": return "var(--yellow)";
      default: return "var(--cyan)";
    }
  };

  const getIcon = (severity) => {
    return severity === "HIGH" ? "✕" : "⚠";
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>

      {finalAlerts.map((alert, index) => {
        const score = Number(alert.trust_score);
        const severity = getSeverity(score);
        const color = getColor(severity);
        const icon = getIcon(severity);

        return (
          <div
            key={index}
            className="card"
            style={{
              borderLeft: `3px solid ${color}`,
              paddingLeft: "14px"
            }}
          >

            {/* HEADER */}
            <div style={{
              display: "flex",
              alignItems: "center",
              gap: "8px",
              marginBottom: "6px"
            }}>
              <span style={{ color }}>{icon}</span>

              <span style={{
                color,
                fontWeight: "700",
                fontSize: "12px",
                letterSpacing: "1px"
              }}>
                {alert.alert_type}
              </span>
            </div>

            {/* Station */}
            <div style={{ fontSize: "11px", opacity: 0.9 }}>
              Station: {alert.station}
            </div>

            {/* Score */}
            <div style={{ fontSize: "11px", opacity: 0.75 }}>
              Trust Score: {alert.trust_score}
            </div>

            {/* Message */}
            <div style={{
              fontSize: "11px",
              marginTop: "6px",
              color: "var(--text-s)",
              lineHeight: "1.4"
            }}>
              {alert.message}
            </div>

            {/* Button */}
            <button
              className="btn btn-danger btn-sm investigate-btn"
              style={{
                marginTop: "10px",
                width: "100%",
                justifyContent: "center"
              }}
            >
              Investigate
            </button>

          </div>
        );
      })}

    </div>
  );
}