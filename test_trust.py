# test_trust.py
import sys
sys.path.append(".")

from backend.trust_engine.trust_score_calculator import calculate_trust_score

# Test 1 — Simulate a normal station
normal_station = {
    'station_id':           'BS_TEST_001',
    'signal_strength':      5000.0,
    'broadcast_interval':   600000.0,
    'handover_consistency': 0.55,
    'id_match':             1,
    'traffic_volume':       700000.0
}

# Test 2 — Simulate a rogue station
rogue_station = {
    'station_id':           'BS_ROGUE_001',
    'signal_strength':      45.0,
    'broadcast_interval':   48.0,
    'handover_consistency': 0.3,
    'id_match':             0,
    'traffic_volume':       9999999.0
}

print("=== NORMAL STATION ===")
result1 = calculate_trust_score(normal_station)
print(f"Trust Score : {result1['trust_score']}")
print(f"Penalty     : {result1['weighted_penalty']}")
print(f"Top factors : {result1['top_contributors']}")

print("\n=== ROGUE STATION ===")
result2 = calculate_trust_score(rogue_station)
print(f"Trust Score : {result2['trust_score']}")
print(f"Penalty     : {result2['weighted_penalty']}")
print(f"Top factors : {result2['top_contributors']}")