import { useEffect, useState } from "react";

import {
  fetchEvents,
  fetchAlerts,
  fetchTimeline,
} from "../api/client";

import ThreatCard   from "../components/dashboard/ThreatCard";
import TrustGauge   from "../components/dashboard/TrustGauge";
import NetworkChart from "../components/charts/NetworkChart";
import ActivityLog  from "../components/logs/ActivityLog";
import AlertPanel   from "../components/alerts/AlertPanel";

const THREAT_POOL = [
  "Rogue Tower",       "Signal Hijack",   "Fake Node",
  "Replay Attack",     "MITM Attack",     "Packet Injection",
  "Spoofed Identity",  "Unauthorized Access", "Data Leak",
  "Protocol Abuse",    "Traffic Spike",   "Timing Attack",
  "Location Drift",    "Frequency Jam",   "Sync Failure",
];

const generateThreats = () =>
  Array.from({ length: 3 }, () => {
    const score = Math.floor(Math.random() * 100);
    return {
      name:     THREAT_POOL[Math.floor(Math.random() * THREAT_POOL.length)],
      severity: score < 40 ? "HIGH" : score < 70 ? "MEDIUM" : "LOW",
      score,
      station:  "BS-" + Math.floor(100 + Math.random() * 900),
    };
  });

export default function Overview() {
  const [events,   setEvents]   = useState([]);
  const [alerts,   setAlerts]   = useState([]);
  const [timeline, setTimeline] = useState([]);
  const [threats,  setThreats]  = useState(() => generateThreats());
  const [loading,  setLoading]  = useState(true);

  useEffect(() => {
    async function loadData() {
      try {
        const [eventsRes, alertsRes, timelineRes] = await Promise.all([
          fetchEvents(),
          fetchAlerts(),
          fetchTimeline(),
        ]);
        setEvents(eventsRes.data   || []);
        setAlerts(alertsRes.data   || []);
        setTimeline(timelineRes.data || []);
      } catch {
        console.log("Using fallback UI data");
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, []);

  if (loading) {
    return (
      <div className="loading-center">
        <div className="spinner" />
        Loading system...
      </div>
    );
  }

  const latestEvent = events?.[0] || { trust_score: 72 };

  return (
    <div className="grid-overview">

      {/* ── LEFT: Threats + TrustGauge ── */}
      <div className="overview-left">

        <div className="section-label" style={{ marginBottom: 4 }}>
          Threat Detection
        </div>

        {/* Threat cards — each wrapped for controlled spacing */}
        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          {threats.map((t, i) => (
            <ThreatCard key={i} threat={t} />
          ))}
        </div>

        {/* Thin divider */}
        <div className="divider" style={{ margin: "8px 0" }} />

        {/* Trust gauge fills remaining left space */}
        <div style={{ flex: 1 }}>
          <TrustGauge value={latestEvent.trust_score} />
        </div>

      </div>

      {/* ── CENTER: Network chart + Activity log ── */}
      <div className="overview-center">

        {/* Network chart card — fixed height */}
        <div className="card" style={{ flex: "0 0 auto" }}>
          <div className="card-title">Network Traffic</div>
          <NetworkChart data={timeline} />
        </div>

        {/* Activity log card — takes remaining height */}
        <div className="card" style={{ flex: 1, overflow: "hidden", display: "flex", flexDirection: "column" }}>
          <div className="card-title">Live Activity Log</div>
          <div style={{ flex: 1, overflowY: "auto" }}>
            <ActivityLog logs={events} />
          </div>
        </div>

      </div>

      {/* ── RIGHT: Alerts panel ── */}
      <div className="overview-right">
        <div className="section-label" style={{ marginBottom: 8 }}>
          Alerts
        </div>
        <div style={{ flex: 1, overflowY: "auto" }}>
          <AlertPanel alerts={alerts} />
        </div>
      </div>

    </div>
  );
}