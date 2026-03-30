export default function Navbar() {
  return (
    <div className="navbar">

      {/* LEFT */}
      <div className="navbar-brand">
        <div className="navbar-logo">⚡</div>
        <div>
          <div className="navbar-title">TRUSTWEAVE</div>
          <div className="navbar-subtitle">6G SECURITY</div>
        </div>
      </div>

      {/* RIGHT ICONS ONLY */}
      <div className="navbar-icons">
        <div className="navbar-icon-btn">🔔</div>
        <div className="navbar-icon-btn">⚙️</div>
      </div>

    </div>
  );
}