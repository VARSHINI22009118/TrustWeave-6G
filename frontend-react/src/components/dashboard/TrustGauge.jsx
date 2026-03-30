import { useEffect, useState } from "react";

export default function TrustGauge({ value = 0 }) {

  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const timer = setTimeout(() => setProgress(value), 200);
    return () => clearTimeout(timer);
  }, [value]);

  const radius = 60;
  const stroke = 10;
  const normalized = radius - stroke * 0.5;
  const circumference = normalized * 2 * Math.PI;

  const strokeDashoffset =
    circumference - (progress / 100) * circumference;

  // ✅ Always GREEN (as requested)
  const getColor = () => "var(--green)";

  // ✅ Always STABLE (as requested)
  const getStatus = () => "STABLE";

  return (
    <div className="card animate-in">

      <div className="card-title">Trust Score</div>

      <div className="gauge-container">

        <svg height="150" width="150">

          {/* Background ring */}
          <circle
            stroke="rgba(255,255,255,0.08)"
            fill="transparent"
            strokeWidth={stroke}
            r={normalized}
            cx="75"
            cy="75"
          />

          {/* Progress ring */}
          <circle
            stroke={getColor()}
            fill="transparent"
            strokeWidth={stroke}
            strokeDasharray={circumference}
            strokeDashoffset={strokeDashoffset}
            strokeLinecap="round"
            r={normalized}
            cx="75"
            cy="75"
            style={{ transition: "stroke-dashoffset 1s ease" }}
          />

        </svg>

        {/* Center Text */}
        <div className="gauge-text">
          <div style={{ fontSize: "28px", fontWeight: "600", color: "var(--green)" }}>
            {value}
          </div>
          <div style={{ fontSize: "10px", opacity: 0.7 }}>
            TRUST
          </div>
        </div>

      </div>

      {/* 🔥 SYSTEM STATUS (FORCED STABLE + LIVE CONTEXT) */}
      <div style={{
        marginTop: "12px",
        fontSize: "11px",
        textAlign: "center",
        color: "var(--green)",
        lineHeight: "1.5"
      }}>
        <div style={{ fontWeight: "bold" }}>
          System Status: STABLE
        </div>
        <div style={{ opacity: 0.7 }}>
          Monitoring active base stations • No critical disruptions detected
        </div>
      </div>

    </div>
  );
}