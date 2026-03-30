# backend/pipeline/pipeline.py
# Defines the TrustWeave-6G pipeline
# Chains all 5 agents in sequence for one record

from backend.agents.observation_agent  import observation_agent
from backend.agents.reasoning_agent    import reasoning_agent
from backend.agents.decision_agent     import decision_agent
from backend.agents.explanation_agent  import explanation_agent
from backend.agents.action_agent       import action_agent


class TrustWeavePipeline:
    """
    Main pipeline — chains all 5 agents in sequence.
    One record goes in, complete security decision comes out.

    Flow:
        Raw Record
            → ObservationAgent  (structure + validate)
            → ReasoningAgent    (trust score + anomaly)
            → DecisionAgent     (apply thresholds)
            → ExplanationAgent  (generate justification)
            → ActionAgent       (execute + log to MySQL)
    """

    def __init__(self):
        self.agents = [
            observation_agent,
            reasoning_agent,
            decision_agent,
            explanation_agent,
            action_agent
        ]
        self.processed_count = 0
        self.error_count     = 0

    def run_single(self, record: dict) -> dict:
        """
        Runs one record through the complete 5-agent pipeline.

        Args:
            record: Dict with feature values for one station

        Returns:
            Complete result dict with trust score,
            decision, explanation, and action
        """
        data = record.copy()

        for agent in self.agents:
            try:
                data = agent.run(data)
            except Exception as e:
                print(f"❌ Agent {agent.name} failed: {e}")
                self.error_count += 1
                data['pipeline_error'] = str(e)
                break

        self.processed_count += 1
        return data

    def get_stats(self) -> dict:
        """Returns pipeline processing statistics."""
        return {
            'processed': self.processed_count,
            'errors':    self.error_count,
            'success':   self.processed_count - self.error_count
        }


# Shared pipeline instance
pipeline = TrustWeavePipeline()