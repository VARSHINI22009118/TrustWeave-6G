# backend/agents/observation_agent.py
# Agent 1 — The Observer
# Reads raw incoming records and structures them into
# clean observation objects ready for the trust engine

import pandas as pd
from backend.agents.base_agent import BaseAgent


class ObservationAgent(BaseAgent):
    """
    First agent in the pipeline.
    Reads raw feature values and structures them
    into a clean standardized observation dictionary.
    """

    def __init__(self):
        super().__init__("ObservationAgent")

    def process(self, data: dict) -> dict:
        """
        Takes a raw record and extracts the 5 trust features.
        Validates values and flags anything obviously out of range.

        Args:
            data: Raw record dict — typically one row from feature matrix

        Returns:
            Structured observation dict with validated feature values
        """
        observation = {
            # Station identity
            'station_id':     data.get('station_id', 'UNKNOWN'),
            'source_dataset': data.get('source_dataset', 'unknown'),

            # 5 core trust features
            'signal_strength':      self._safe_float(data.get('signal_strength', 0)),
            'broadcast_interval':   self._safe_float(data.get('broadcast_interval', 0)),
            'handover_consistency': self._safe_float(data.get('handover_consistency', 0)),
            'id_match':             self._safe_int(data.get('id_match', 1)),
            'traffic_volume':       self._safe_float(data.get('traffic_volume', 0)),

            # Ground truth label if available (for evaluation)
            'true_label': data.get('label', None),

            # Pre-observation flags
            'flags': []
        }

        # Flag obvious anomalies at observation level
        observation = self._flag_anomalies(observation)

        return observation

    def _safe_float(self, value) -> float:
        """Safely converts value to float, returns 0.0 on failure."""
        try:
            val = float(value)
            # Replace NaN or inf with 0.0
            if val != val or val == float('inf') or val == float('-inf'):
                return 0.0
            return val
        except (TypeError, ValueError):
            return 0.0

    def _safe_int(self, value) -> int:
        """Safely converts value to int (0 or 1)."""
        try:
            return int(float(value))
        except (TypeError, ValueError):
            return 0

    def _flag_anomalies(self, observation: dict) -> dict:
        """
        Adds quick pre-flags for obvious anomalies.
        These are not decisions — just early warning markers.
        """
        flags = []

        # ID mismatch — strongest individual signal
        if observation['id_match'] == 0:
            flags.append('ID_MISMATCH')

        # Zero signal strength
        if observation['signal_strength'] == 0:
            flags.append('ZERO_SIGNAL')

        # Zero broadcast interval — impossible for legitimate station
        if observation['broadcast_interval'] == 0:
            flags.append('ZERO_INTERVAL')

        # Perfect handover consistency — suspicious if combined with other flags
        if observation['handover_consistency'] == 0:
            flags.append('ZERO_HANDOVER')

        observation['flags'] = flags
        return observation


# Shared instance
observation_agent = ObservationAgent()