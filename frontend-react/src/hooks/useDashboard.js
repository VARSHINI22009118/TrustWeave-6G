import { useEffect, useState } from "react";
import { fetchDashboard } from "../api/client";

export default function useDashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadData();

    const interval = setInterval(loadData, 3000); // 🔴 real-time refresh

    return () => clearInterval(interval);
  }, []);

  const loadData = async () => {
    try {
      const res = await fetchDashboard();
      setData(res.data);
      setLoading(false);
    } catch (err) {
      console.error("API error", err);
    }
  };

  return { data, loading };
}