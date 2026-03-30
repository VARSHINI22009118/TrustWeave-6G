// src/components/ai/ThreatAssistant.jsx
import { useState, useRef, useEffect } from "react";

const SYSTEM_INSTRUCTION = `You are TrustWeave-6G's AI Security Assistant — an expert in:
- 6G network security and base station threat detection
- Rogue base station (Fake BTS) detection and mitigation
- Network anomaly analysis and trust scoring systems
- Telecom security protocols (3GPP, O-RAN, 5G/6G standards)
- Cybersecurity best practices for wireless infrastructure
- AI-based intrusion detection in telecom networks (IDS/IPS)

Rules:
- Keep every response under 120 words
- Be technical but clear and understandable
- When discussing threats, always mention confidence level and recommended action
- Format with short paragraphs, no markdown headers
- Tailor your answer specifically to the question asked — never repeat the same generic answer
- Use the station context provided to give specific, relevant responses`;

const QUICK_QUESTIONS = [
  "Is this station safe?",
  "What is a rogue base station?",
  "How is trust score calculated?",
  "What does BLOCK decision mean?",
  "How to detect signal spoofing?",
  "What is a MITM attack in 6G?",
];

export default function ThreatAssistant({ stationId = "BS-214", trust = 72, events = [] }) {

  const [messages, setMessages] = useState([
    {
      role: "model",
      text: `TrustWeave AI Online. Monitoring ${stationId} (Trust: ${trust}/100). Ask me anything about 6G threats, network anomalies, or station behavior.`,
    },
  ]);

  const [input, setInput]     = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError]     = useState(null);
  const bottomRef             = useRef(null);
  const inputRef              = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  const buildContext = () => {
    const statusLabel =
      trust >= 80 ? "TRUSTED"  :
      trust >= 60 ? "MONITOR"  :
      trust >= 40 ? "RESTRICT" : "BLOCKED";

    const recentEvents = events
      .slice(0, 4)
      .map(e => `${e.station_id || stationId}: ${e.decision} (score ${e.trust_score?.toFixed(1)})`)
      .join(", ");

    return `
[CURRENT STATION CONTEXT]
Station ID: ${stationId}
Trust Score: ${trust}/100
Security Status: ${statusLabel}
Recent pipeline events: ${recentEvents || "No recent events available"}
[END CONTEXT]
    `.trim();
  };

  const sendMessage = async () => {
    const text = input.trim();
    if (!text || loading) return;

    const userMsg = { role: "user", text };
    setMessages(prev => [...prev, userMsg]);
    setInput("");
    setLoading(true);
    setError(null);

    try {
      const res = await fetch("http://127.0.0.1:8000/ai/explain", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          threat_type:   text,             // ← the actual user question
          logs:          buildContext(),   // ← station context
          system_prompt: SYSTEM_INSTRUCTION, // ← now sent to backend
        }),
      });

      if (!res.ok) throw new Error(`Server error: ${res.status}`);

      const data = await res.json();
      const reply = data?.explanation;

      if (!reply) throw new Error(data?.message || "No response from backend");

      setMessages(prev => [
        ...prev,
        { role: "model", text: reply.trim() },
      ]);

    } catch (err) {
      console.error("Backend error:", err);
      setError(err.message);
      setMessages(prev => [
        ...prev,
        {
          role: "model",
          text: `⚠ AI error: ${err.message}. Backend AI error.`,
        },
      ]);
    } finally {
      setLoading(false);
      inputRef.current?.focus();
    }
  };

  const handleQuick = (q) => {
    setInput(q);
    inputRef.current?.focus();
  };

  const trustColor =
    trust >= 80 ? "#00ff88" :
    trust >= 60 ? "#ffd700" :
    trust >= 40 ? "#ff8c00" : "#ff3366";

  return (
    <div style={{
      height: "100%",
      display: "flex",
      flexDirection: "column",
      background: "var(--bg-card)",
      border: "1px solid var(--border)",
      borderRadius: 12,
      overflow: "hidden",
    }}>

      {/* HEADER */}
      <div style={{
        padding: "11px 14px",
        borderBottom: "1px solid var(--border)",
        background: "rgba(124,58,237,0.07)",
        display: "flex",
        alignItems: "center",
        gap: 10,
        flexShrink: 0,
      }}>
        <div style={{
          width: 30, height: 30,
          borderRadius: "50%",
          background: "rgba(124,58,237,0.2)",
          border: "1px solid rgba(124,58,237,0.4)",
          display: "flex", alignItems: "center",
          justifyContent: "center", fontSize: 14,
        }}>🤖</div>

        <div style={{ flex: 1 }}>
          <div style={{
            fontFamily: "var(--font-display)",
            fontSize: 10, fontWeight: 700,
            color: "#a78bfa", letterSpacing: 1.5,
          }}>THREAT ASSISTANT</div>
          <div style={{
            fontFamily: "var(--font-mono)",
            fontSize: 8, color: "var(--text-d)",
          }}>Llama 3.3 70B · Monitoring {stationId}</div>
        </div>

        <div style={{ fontSize: 8, color: trustColor }}>
          Trust: {trust}/100
        </div>
      </div>

      {/* QUICK QUESTIONS */}
      <div style={{
        padding: "8px 12px",
        borderBottom: "1px solid var(--border)",
        display: "flex", flexWrap: "wrap", gap: 5,
        flexShrink: 0,
      }}>
        {QUICK_QUESTIONS.map((q, i) => (
          <button key={i} onClick={() => handleQuick(q)} style={{
            fontFamily: "var(--font-mono)",
            fontSize: 8,
            color: "var(--text-d)",
            background: "rgba(255,255,255,0.04)",
            border: "1px solid var(--border)",
            borderRadius: 4,
            padding: "3px 8px",
            cursor: "pointer",
            transition: "all 0.15s",
          }}
            onMouseEnter={e => {
              e.currentTarget.style.background = "rgba(167,139,250,0.1)";
              e.currentTarget.style.color = "#a78bfa";
              e.currentTarget.style.borderColor = "rgba(167,139,250,0.3)";
            }}
            onMouseLeave={e => {
              e.currentTarget.style.background = "rgba(255,255,255,0.04)";
              e.currentTarget.style.color = "var(--text-d)";
              e.currentTarget.style.borderColor = "var(--border)";
            }}
          >{q}</button>
        ))}
      </div>

      {/* CHAT MESSAGES */}
      <div style={{ flex: 1, overflowY: "auto", padding: 12, display: "flex", flexDirection: "column", gap: 8 }}>
        {messages.map((msg, i) => (
          <div key={i} style={{
            display: "flex",
            justifyContent: msg.role === "user" ? "flex-end" : "flex-start",
          }}>
            <div style={{
              maxWidth: "85%",
              padding: "8px 11px",
              borderRadius: msg.role === "user" ? "10px 10px 2px 10px" : "10px 10px 10px 2px",
              background: msg.role === "user"
                ? "rgba(0,212,255,0.1)"
                : "rgba(255,255,255,0.05)",
              border: msg.role === "user"
                ? "1px solid rgba(0,212,255,0.2)"
                : "1px solid rgba(255,255,255,0.07)",
              fontFamily: "var(--font-body)",
              fontSize: 11,
              color: "var(--text-p)",
              lineHeight: 1.5,
            }}>
              {msg.text}
            </div>
          </div>
        ))}

        {loading && (
          <div style={{ display: "flex", justifyContent: "flex-start" }}>
            <div style={{
              padding: "8px 14px",
              borderRadius: "10px 10px 10px 2px",
              background: "rgba(255,255,255,0.05)",
              border: "1px solid rgba(255,255,255,0.07)",
              fontFamily: "var(--font-mono)",
              fontSize: 10,
              color: "var(--text-d)",
            }}>
              🤖 Analyzing...
            </div>
          </div>
        )}

        <div ref={bottomRef}/>
      </div>

      {/* INPUT */}
      <div style={{
        padding: "10px 12px",
        borderTop: "1px solid var(--border)",
        display: "flex", gap: 8,
        flexShrink: 0,
      }}>
        <input
          ref={inputRef}
          value={input}
          onChange={e => setInput(e.target.value)}
          onKeyDown={e => e.key === "Enter" && sendMessage()}
          placeholder="Ask about threats, anomalies, trust scores..."
          style={{
            flex: 1,
            background: "rgba(255,255,255,0.05)",
            border: "1px solid var(--border)",
            borderRadius: 6,
            padding: "7px 10px",
            fontFamily: "var(--font-mono)",
            fontSize: 10,
            color: "var(--text-p)",
            outline: "none",
          }}
        />
        <button
          onClick={sendMessage}
          disabled={loading || !input.trim()}
          style={{
            background: loading ? "rgba(167,139,250,0.1)" : "rgba(167,139,250,0.2)",
            border: "1px solid rgba(167,139,250,0.3)",
            borderRadius: 6,
            padding: "7px 14px",
            fontFamily: "var(--font-mono)",
            fontSize: 10,
            color: "#a78bfa",
            cursor: loading ? "not-allowed" : "pointer",
            transition: "all 0.15s",
          }}
        >
          {loading ? "..." : "Send"}
        </button>
      </div>

    </div>
  );
}