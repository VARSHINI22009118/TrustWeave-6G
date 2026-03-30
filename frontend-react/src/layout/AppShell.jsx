import Navbar from "./Navbar";
import Sidebar from "./Sidebar";

export default function AppShell({ children }) {
  return (
    <div className="app-shell">
      <Sidebar />

      <div className="main-content">
        <Navbar />
        <div className="page-body">{children}</div>
      </div>
    </div>
  );
}