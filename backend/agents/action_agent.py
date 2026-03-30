# backend/agents/action_agent.py
# Agent 5 — The Responder
# Executes the security decision, triggers alerts,
# and hands the complete record to the logger

from backend.agents.base_agent import BaseAgent
from backend.config.thresholds import (
    DECISION_BLOCK, DECISION_RESTRICT,
    DECISION_MONITOR, DECISION_ALLOW
)
from backend.logging_system.logger import pipeline_logger


# Action descriptions per decision type
ACTION_DESCRIPTIONS = {
    DECISION_BLOCK:    "Station isolated. All connections terminated. Alert raised.",
    DECISION_RESTRICT: "Station connection priority reduced. Enhanced monitoring enabled.",
    DECISION_MONITOR:  "Station flagged for enhanced observation. Connections allowed.",
    DECISION_ALLOW:    "Station approved. Normal operation continues."
}


class ActionAgent(BaseAgent):
    """
    Fifth and final agent in the pipeline.
    Executes the security response and writes
    the complete event record to MySQL.
    """

    def __init__(self):
        super().__init__("ActionAgent")

    def process(self, data: dict) -> dict:
        """
        Takes complete pipeline result.
        Determines action, logs to database, returns final record.
        """
        decision    = data.get('decision', DECISION_MONITOR)
        station_id  = data.get('station_id', 'UNKNOWN')
        trust_score = data.get('trust_score', 0)

        # Determine action and alert status
        action_taken    = ACTION_DESCRIPTIONS.get(decision, "Action logged.")
        alert_triggered = decision in [DECISION_BLOCK, DECISION_RESTRICT]

        data['action_taken']    = action_taken
        data['alert_triggered'] = alert_triggered

        # Print real-time console output
        icon = self._get_icon(decision)
        print(
            f"{icon} [{decision}] Station {station_id} | "
            f"Score: {trust_score:.1f} | "
            f"Alert: {alert_triggered}"
        )

        # Write complete record to MySQL
        self._log_to_database(data)

        return data

    def _log_to_database(self, data: dict):
        """Writes the complete pipeline result to MySQL."""
        deviations = data.get('deviations', {})

        event_data = {
            'station_id':           data.get('station_id'),
            'signal_strength':      data.get('signal_strength'),
            'broadcast_interval':   data.get('broadcast_interval'),
            'handover_consistency': data.get('handover_consistency'),
            'id_match':             data.get('id_match'),
            'traffic_volume':       data.get('traffic_volume'),
            'signal_deviation':     deviations.get('signal_deviation'),
            'interval_deviation':   deviations.get('interval_deviation'),
            'handover_deviation':   deviations.get('handover_deviation'),
            'traffic_deviation':    deviations.get('traffic_deviation'),
            'trust_score':          data.get('trust_score'),
            'decision':             data.get('decision'),
            'explanation':          data.get('explanation'),
            'action_taken':         data.get('action_taken'),
            'alert_triggered':      data.get('alert_triggered'),
            'source_dataset':       data.get('source_dataset'),
        }

        pipeline_logger.log_event(event_data)

    def _get_icon(self, decision: str) -> str:
        """Returns status icon for console output."""
        icons = {
            DECISION_ALLOW:    "✅",
            DECISION_MONITOR:  "👁️",
            DECISION_RESTRICT: "⚠️",
            DECISION_BLOCK:    "🚫"
        }
        return icons.get(decision, "📋")


# Shared instance
action_agent = ActionAgent()