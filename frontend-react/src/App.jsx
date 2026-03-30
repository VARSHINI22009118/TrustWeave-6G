import { BrowserRouter, Routes, Route } from "react-router-dom";

import AppShell from "./layout/AppShell";
import Overview from "./pages/Overview";
import StationDetail from "./pages/StationDetail";
import Alerts from "./pages/Alerts";
import AuditLog from "./pages/AuditLogs";

export default function App() {
  return (
    <BrowserRouter>
      <AppShell>
        <Routes>
          {/* 🏠 Overview */}
          <Route path="/" element={<Overview />} />

          {/* 🛰 Station Detail */}
          <Route path="/station" element={<StationDetail />} />

          {/* 🚨 Alerts Page */}
          <Route path="/alerts" element={<Alerts />} />

          {/* 📜 Audit Logs */}
          <Route path="/audit" element={<AuditLog />} />
        </Routes>
      </AppShell>
    </BrowserRouter>
  );
}