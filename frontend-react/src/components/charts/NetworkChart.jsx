import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
} from "recharts";

export default function NetworkChart({ data = [] }) {

  // ✅ Transform backend → chart format
  const formattedData = data.map((item) => ({
    time: item.hour?.slice(11, 16), // "13:00"
    traffic: item.count,
  }));

  // ❗ fallback animation (heartbeat effect if no data)
  const fallbackData = Array.from({ length: 20 }).map((_, i) => ({
    time: i,
    traffic: Math.sin(i * 0.5) * 50 + 100 + Math.random() * 20,
  }));

  const finalData = formattedData.length ? formattedData : fallbackData;

  return (
    <div style={{ height: 250 }}>
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={finalData}>
          <XAxis dataKey="time" stroke="#6ba3c4" />
          <YAxis stroke="#6ba3c4" />
          <Tooltip />

          <Line
            type="monotone"
            dataKey="traffic"
            stroke="#00d4ff"
            strokeWidth={2}
            dot={false}
            isAnimationActive={true}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}