# backend/agents/reasoning_agent.py
# Agent 2 — The Risk Analyst
# Takes structured observation and calculates trust score
# using the trust engine and anomaly model

from backend.agents.base_agent import BaseAgent
from backend.trust_engine.trust_score_calculator import calculate_trust_score
from backend.models.model_registry import registry


class ReasoningAgent(BaseAgent):
    """
    Second agent in the pipeline.
    Combines trust score formula with ML anomaly detection
    to produce a final risk assessment.
    """

    def __init__(self):
        super().__init__("ReasoningAgent")

    def process(self, data: dict) -> dict:
        """
        Takes observation dict from ObservationAgent.
        Calculates trust score and anomaly confidence.
        Returns enriched dict with full risk assessment.
        """
        # Step 1 — Calculate trust score
        trust_result = calculate_trust_score(
            observation=data,
            baseline=registry.get_baseline()
        )

        # Step 2 — Get ML anomaly confidence
        anomaly_result = registry.predict_anomaly(data)

        # Step 3 — Combine into final risk assessment
        # Trust score is primary — anomaly confidence is supporting
        data['trust_score']        = trust_result['trust_score']
        data['deviations']         = trust_result['deviations']
        data['weighted_penalty']   = trust_result['weighted_penalty']
        data['top_contributors']   = trust_result['top_contributors']
        data['is_anomaly']         = anomaly_result['is_anomaly']
        data['anomaly_confidence'] = anomaly_result['anomaly_confidence']

        return data


# Shared instance
reasoning_agent = ReasoningAgent()