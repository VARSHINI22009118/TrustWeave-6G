export default function MetricCard({ label, value, color }) {
  return (
    <div
      className="metric-card animate-in"
      style={{
        "--accent": color,
        "--accent-rgb": "0,212,255"
      }}
    >
      <div className="metric-label">{label}</div>
      <div className="metric-value">{value}</div>
    </div>
  );
}