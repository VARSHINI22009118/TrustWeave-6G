# backend/config/weights.py
# Feature weights used in trust score formula
# Higher weight = this feature has more influence on the final trust score
# All weights must add up to 1.0

FEATURE_WEIGHTS = {

    # ID mismatch is the strongest indicator of spoofing — highest weight
     "id_match":            0.40,  # increased from 0.30

    # Broadcast interval deviation — rogue stations broadcast at abnormal rates
    "broadcast_interval": 0.25,

    # Handover consistency — legitimate stations have stable handover patterns
    "handover_consistency": 0.20,

    # Signal strength variance — unstable signal is a strong rogue indicator
    "signal_strength": 0.10,

    # Traffic volume deviation — least reliable alone, but contributes to score
    "traffic_volume": 0.05

}

# Verify weights sum to 1.0 — catches config mistakes early
assert abs(sum(FEATURE_WEIGHTS.values()) - 1.0) < 1e-9, \
    f"Feature weights must sum to 1.0, got {sum(FEATURE_WEIGHTS.values())}"


# Penalty values for boolean features
ID_MISMATCH_PENALTY  = 100   # Full penalty if ID does not match registry
ID_MATCH_BONUS       = 0     # No deviation if ID matches — station gets full score for this feature


# Maximum allowed deviation before a feature contributes full penalty
MAX_DEVIATION_MULTIPLIER = 0.5    # Deviations beyond 3x std are treated as maximum anomaly


