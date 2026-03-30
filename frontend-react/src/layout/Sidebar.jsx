import { NavLink } from "react-router-dom";

export default function Sidebar() {
  return (
    <div className="sidebar">
      
      {/* BRAND */}
      <div className="sidebar-brand">
        <div className="sidebar-logo">🧠</div>
        <div className="sidebar-title">TRUSTWEAVE</div>
        <div className="sidebar-sub">6G XAI SECURITY</div>
      </div>

      {/* STATUS */}
      <div className="sidebar-status">
        <div className="status-dot"></div>
        <div className="status-text">SYSTEM ACTIVE</div>
      </div>

      {/* NAV */}
      <div className="sidebar-nav">

        <div className="sidebar-nav-label">CORE</div>

        <NavLink to="/" className="sidebar-nav-item">
          <span className="sidebar-nav-icon">🏠</span>
          Overview
        </NavLink>

        <NavLink to="/station" className="sidebar-nav-item">
          <span className="sidebar-nav-icon">📡</span>
          Station Detail
        </NavLink>

        <div className="sidebar-nav-label">SECURITY</div>

        <NavLink to="/alerts" className="sidebar-nav-item">
          <span className="sidebar-nav-icon">🚨</span>
          Alerts
          <span className="sidebar-nav-badge">3</span>
        </NavLink>

        <NavLink to="/audit" className="sidebar-nav-item">
          <span className="sidebar-nav-icon">📜</span>
          Audit Logs
        </NavLink>

      </div>

      {/* FOOTER */}
      <div className="sidebar-footer">
        <div className="sidebar-info-row">
          <span>VERSION</span>
          <span>v1.0</span>
        </div>

        <div className="sidebar-info-row">
          <span>STATUS</span>
          <span style={{ color: "#00ff88" }}>ONLINE</span>
        </div>
      </div>

    </div>
  );
}