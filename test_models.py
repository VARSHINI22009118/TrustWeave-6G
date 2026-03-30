# test_models.py
import sys
sys.path.append(".")

from backend.models.model_registry import registry

# Initialize — will train Isolation Forest on first run
registry.initialize()

# Test normal station
normal = {
    'signal_strength':      5000.0,
    'broadcast_interval':   600000.0,
    'handover_consistency': 0.55,
    'id_match':             1,
    'traffic_volume':       700000.0
}

# Test rogue station
rogue = {
    'signal_strength':      45.0,
    'broadcast_interval':   48.0,
    'handover_consistency': 0.3,
    'id_match':             0,
    'traffic_volume':       9999999.0
}

print("\n=== NORMAL STATION ===")
r1 = registry.predict_anomaly(normal)
print(f"Is Anomaly         : {r1['is_anomaly']}")
print(f"Anomaly Confidence : {r1['anomaly_confidence']}")

print("\n=== ROGUE STATION ===")
r2 = registry.predict_anomaly(rogue)
print(f"Is Anomaly         : {r2['is_anomaly']}")
print(f"Anomaly Confidence : {r2['anomaly_confidence']}")