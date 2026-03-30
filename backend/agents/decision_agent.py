# backend/agents/decision_agent.py
# Agent 3 — The Decision Maker
# Applies threshold rules to trust score
# Returns final security decision

from backend.agents.base_agent import BaseAgent
from backend.config.thresholds import get_decision, get_decision_color


class DecisionAgent(BaseAgent):
    """
    Third agent in the pipeline.
    Converts trust score into a clear security decision.
    Decision is based purely on trust score thresholds —
    making it transparent and auditable.
    """

    def __init__(self):
        super().__init__("DecisionAgent")

    def process(self, data: dict) -> dict:
        """
        Takes risk assessment from ReasoningAgent.
        Applies threshold rules and returns decision.
        """
        trust_score = data.get('trust_score', 0)

        # Apply threshold rules
        decision = get_decision(trust_score)
        color    = get_decision_color(decision)

        data['decision']       = decision
        data['decision_color'] = color

        return data


# Shared instance
decision_agent = DecisionAgent()