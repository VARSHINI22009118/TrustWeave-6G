# backend/agents/explanation_agent.py
# Agent 4 — The Explainer
# Generates plain-language explanation for every decision
# This is the core XAI innovation of TrustWeave-6G

from backend.agents.base_agent import BaseAgent
from backend.config.thresholds import (
    DECISION_BLOCK, DECISION_RESTRICT,
    DECISION_MONITOR, DECISION_ALLOW
)


# Explanation templates for each deviation type
DEVIATION_TEMPLATES = {
    'id_deviation': {
        'high': "Station ID did not match the network registry — "
                "possible identity spoofing detected.",
        'low':  "Station ID verified against network registry."
    },
    'interval_deviation': {
        'high': "Broadcast interval deviated significantly from normal range "
                "({value:.1f} vs expected baseline) — "
                "abnormal transmission timing detected.",
        'low':  "Broadcast interval is within normal range."
    },
    'handover_deviation': {
        'high': "Handover consistency scored {value:.3f} — "
                "significantly below the legitimate station baseline of 0.85+, "
                "indicating unstable or irregular handover behavior.",
        'low':  "Handover consistency is within acceptable range."
    },
    'signal_deviation': {
        'high': "Signal strength showed significant deviation from baseline "
                "({value:.2f}) — unstable or abnormal signal pattern detected.",
        'low':  "Signal strength is within normal range."
    },
    'traffic_deviation': {
        'high': "Traffic volume deviated significantly from baseline "
                "({value:.2f}) — abnormal data transfer pattern detected.",
        'low':  "Traffic volume is within normal range."
    }
}

# Decision summary templates
DECISION_SUMMARIES = {
    DECISION_BLOCK: (
        "Station {station_id} has been BLOCKED. "
        "Trust score {trust_score:.1f}/100 — "
        "below the minimum threshold of 40. "
    ),
    DECISION_RESTRICT: (
        "Station {station_id} has been RESTRICTED. "
        "Trust score {trust_score:.1f}/100 — "
        "connection priority reduced pending investigation. "
    ),
    DECISION_MONITOR: (
        "Station {station_id} is under MONITORING. "
        "Trust score {trust_score:.1f}/100 — "
        "flagged for enhanced observation. "
    ),
    DECISION_ALLOW: (
        "Station {station_id} has been ALLOWED. "
        "Trust score {trust_score:.1f}/100 — "
        "behavior consistent with legitimate station baseline. "
    )
}

# Threshold above which a deviation is considered significant
DEVIATION_THRESHOLD = 0.15


class ExplanationAgent(BaseAgent):
    """
    Fourth agent in the pipeline.
    Generates a human-readable explanation for every
    security decision made by the system.
    No black box — every decision has a written justification.
    """

    def __init__(self):
        super().__init__("ExplanationAgent")

    def process(self, data: dict) -> dict:
        """
        Takes full pipeline data including trust score,
        deviations, and decision.
        Generates plain-language explanation.
        """
        station_id   = data.get('station_id', 'UNKNOWN')
        trust_score  = data.get('trust_score', 0)
        decision     = data.get('decision', 'Unknown')
        deviations   = data.get('deviations', {})
        observation  = data

        # Build explanation parts
        parts = []

        # Part 1 — Decision summary
        summary_template = DECISION_SUMMARIES.get(decision, "Decision: {decision}.")
        summary = summary_template.format(
            station_id=station_id,
            trust_score=trust_score,
            decision=decision
        )
        parts.append(summary)

        # Part 2 — Explain each significant deviation
        significant = self._get_significant_deviations(deviations)

        if significant:
            parts.append("Contributing factors:")

            for dev_key, dev_score in significant:
                explanation = self._explain_deviation(
                    dev_key, dev_score, observation
                )
                if explanation:
                    parts.append(f"• {explanation}")
        else:
            parts.append(
                "No significant individual deviations detected. "
                "Decision based on combined feature analysis."
            )

        # Part 3 — Anomaly model note
        if data.get('is_anomaly'):
            conf = data.get('anomaly_confidence', 0)
            parts.append(
                f"ML anomaly model flagged this station "
                f"(confidence: {conf:.2f})."
            )

        # Part 4 — Flag summary
        flags = data.get('flags', [])
        if flags:
            parts.append(f"Pre-observation flags: {', '.join(flags)}.")

        # Combine all parts into final explanation
        explanation = " ".join(parts)
        data['explanation'] = explanation

        return data

    def _get_significant_deviations(self, deviations: dict) -> list:
        """
        Returns deviations above significance threshold,
        sorted by magnitude (highest first).
        """
        significant = [
            (key, score)
            for key, score in deviations.items()
            if score >= DEVIATION_THRESHOLD
        ]
        return sorted(significant, key=lambda x: x[1], reverse=True)

    def _explain_deviation(self, dev_key: str,
                           dev_score: float,
                           observation: dict) -> str:
        """
        Generates explanation sentence for one deviation.
        Uses templates filled with actual observed values.
        """
        template_set = DEVIATION_TEMPLATES.get(dev_key)
        if not template_set:
            return None

        # Determine if high deviation
        level = 'high' if dev_score >= DEVIATION_THRESHOLD else 'low'
        template = template_set[level]

        # Map deviation key to observation value
        value_map = {
            'signal_deviation':   observation.get('signal_strength', 0),
            'interval_deviation': observation.get('broadcast_interval', 0),
            'handover_deviation': observation.get('handover_consistency', 0),
            'id_deviation':       observation.get('id_match', 0),
            'traffic_deviation':  observation.get('traffic_volume', 0),
        }

        value = value_map.get(dev_key, 0)

        try:
            return template.format(value=value)
        except (KeyError, IndexError):
            return template


# Shared instance
explanation_agent = ExplanationAgent()