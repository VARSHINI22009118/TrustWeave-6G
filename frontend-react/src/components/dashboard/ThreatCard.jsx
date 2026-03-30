import { useEffect, useState } from "react";

/**
 * Threat pool
 */
const THREAT_POOL = [
  "Rogue Base Station",
  "Signal Tampering",
  "Protocol Abuse",
  "Data Leak",
  "Unauthorized Access",
  "Frequency Hijack",
  "Identity Spoofing",
  "Replay Attack",
  "Man-in-the-Middle",
  "Beacon Flooding",
  "Handover Manipulation",
  "Traffic Injection",
  "Control Channel Attack",
  "Location Spoofing",
  "Jamming Attempt"
];

/**
 * Generate random station ID
 */
const generateStationId = () => {
  const num = Math.floor(Math.random() * 900 + 100);
  return `BS-${num}`;
};

/**
 * 🔥 FORCE TYPES (THIS FIXES YOUR ISSUE)
 */
const generateThreatWithType = (name, type) => {
  let severity, score;

  if (type === "MONITOR") {
    severity = "MONITOR";
    score = Math.floor(Math.random() * 30) + 70; // GOOD score
  } else if (type === "HIGH") {
    severity = "HIGH";
    score = Math.floor(Math.random() * 30) + 70;
  } else if (type === "MEDIUM") {
    severity = "MEDIUM";
    score = Math.floor(Math.random() * 30) + 40;
  } else {
    severity = "LOW";
    score = Math.floor(Math.random() * 40) + 10;
  }

  return {
    name,
    severity,
    score,
    station: generateStationId()
  };
};

export default function ThreatCard({ threat }) {
  const [randomThreats, setRandomThreats] = useState([]);

  useEffect(() => {
    const shuffled = [...THREAT_POOL].sort(() => 0.5 - Math.random());

    // ✅ FORCE 4 threats
    const selectedNames = shuffled.slice(0, 4);

    // ✅ FORCE 2 MONITOR + 2 random types
    const generated = [
      generateThreatWithType(selectedNames[0], "MONITOR"),
      generateThreatWithType(selectedNames[1], "MONITOR"),
      generateThreatWithType(selectedNames[2], "HIGH"),
      generateThreatWithType(selectedNames[3], "MEDIUM"),
    ];

    setRandomThreats(generated);
  }, []);

  /**
   * 🎨 COLOR FIX (ADD GREEN HERE)
   */
  const getColor = (severity) => {
    switch (severity) {
      case "MONITOR": return "var(--green)";   // ✅ THIS WAS MISSING
      case "HIGH": return "var(--red)";
      case "MEDIUM": return "var(--orange)";
      case "LOW": return "var(--yellow)";
      default: return "var(--cyan)";
    }
  };

  /**
   * ICONS BASED ON TYPE
   */
  const getIcon = (severity) => {
    if (severity === "MONITOR") return "●";
    if (severity === "HIGH") return "✕";
    return "⚠";
  };

  const threatsToRender = threat ? [threat] : randomThreats;

  return (
    <div className="space-y-3">
      {threatsToRender.map((t, index) => {
        const color = getColor(t.severity);

        // 🔵 Mini gauge
        const radius = 16;
        const stroke = 4;
        const normalized = radius - stroke * 0.5;
        const circumference = normalized * 2 * Math.PI;
        const offset =
          circumference - (t.score / 100) * circumference;

        return (
          <div
            key={index}
            className="threat-card animate-in"
            style={{
              borderLeft: `4px solid ${color}`,
              paddingLeft: "12px"
            }}
          >
            {/* ICON */}
            <div
              className="threat-icon"
              style={{ color, fontSize: "18px" }}
            >
              {getIcon(t.severity)}
            </div>

            {/* INFO */}
            <div className="threat-info">

              <div className="threat-name" style={{ color }}>
                {t.name}
              </div>

              <div className="threat-label">
                Station: {t.station}
              </div>

              <div className="confidence-bar-track">
                <div
                  className="confidence-bar-fill"
                  style={{
                    width: `${t.score}%`,
                    background: color,
                  }}
                />
              </div>
            </div>

            {/* MINI GAUGE */}
            <div style={{ width: 40, height: 40, position: "relative" }}>
              <svg width="40" height="40">
                <circle
                  stroke="rgba(255,255,255,0.08)"
                  fill="transparent"
                  strokeWidth={stroke}
                  r={normalized}
                  cx="20"
                  cy="20"
                />
                <circle
                  stroke={color}
                  fill="transparent"
                  strokeWidth={stroke}
                  strokeDasharray={circumference}
                  strokeDashoffset={offset}
                  strokeLinecap="round"
                  r={normalized}
                  cx="20"
                  cy="20"
                  style={{ transition: "stroke-dashoffset 0.6s ease" }}
                />
              </svg>

              <div
                style={{
                  position: "absolute",
                  top: "50%",
                  left: "50%",
                  transform: "translate(-50%, -50%)",
                  fontSize: "9px",
                  fontFamily: "var(--font-mono)",
                  color
                }}
              >
                {t.score}
              </div>
            </div>

          </div>
        );
      })}
    </div>
  );
}