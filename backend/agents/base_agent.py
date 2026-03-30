# backend/agents/base_agent.py
# Parent class for all 5 agents
# Defines shared interface every agent must implement

from abc import ABC, abstractmethod
from datetime import datetime, timezone


class BaseAgent(ABC):
    """
    Abstract base class for all TrustWeave-6G agents.
    Every agent must implement the process() method.
    """

    def __init__(self, name: str):
        self.name       = name
        self.is_active  = True
        self.call_count = 0

    @abstractmethod
    def process(self, data: dict) -> dict:
        """
        Core method every agent must implement.
        Takes input data dict, returns output data dict.
        """
        pass

    def run(self, data: dict) -> dict:
        """
        Wrapper around process().
        Tracks call count and adds agent metadata to output.
        """
        self.call_count += 1
        result = self.process(data)
        result['processed_by'] = self.name
        return result

    def __repr__(self):
        return f"<Agent name={self.name} calls={self.call_count}>"