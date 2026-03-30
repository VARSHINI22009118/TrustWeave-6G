# test_agents.py
import sys
sys.path.append(".")

from backend.models.model_registry import registry
registry.initialize()

from backend.agents.observation_agent  import observation_agent
from backend.agents.reasoning_agent    import reasoning_agent
from backend.agents.decision_agent     import decision_agent
from backend.agents.explanation_agent  import explanation_agent
from backend.agents.action_agent       import action_agent

# Simulate a rogue station record
rogue = {
    'station_id':           'BS_ROGUE_TEST',
    'signal_strength':      45.0,
    'broadcast_interval':   48.0,
    'handover_consistency': 0.3,
    'id_match':             0,
    'traffic_volume':       9999999.0,
    'source_dataset':       'test',
    'label':                1
}

print("\n" + "="*50)
print("RUNNING 5-AGENT PIPELINE")
print("="*50)

# Chain all 5 agents
data = observation_agent.run(rogue)
data = reasoning_agent.run(data)
data = decision_agent.run(data)
data = explanation_agent.run(data)
data = action_agent.run(data)

print("\n=== FINAL RESULT ===")
print(f"Station    : {data['station_id']}")
print(f"Trust Score: {data['trust_score']}")
print(f"Decision   : {data['decision']}")
print(f"\nExplanation:\n{data['explanation']}")