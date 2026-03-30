# backend/trust_engine/deviation_calculator.py
# Calculates how far each feature deviates from the normal baseline
# Uses Z-score method — deviation = (value - mean) / std
# Result is clamped to 0.0 - 1.0 (0 = no deviation, 1 = maximum deviation)

import json
from backend.config.settings import BASELINE_DIR
from backend.config.weights import MAX_DEVIATION_MULTIPLIER


def load_baseline() -> dict:
    """Loads baseline profile from JSON file."""
    path = BASELINE_DIR / "baseline_profile.json"
    with open(path, 'r') as f:
        return json.load(f)


def calculate_deviation(value: float, mean: float, std: float) -> float:
    """
    Calculates normalized deviation of a value from baseline.

    Formula:
        raw_deviation = |value - mean| / std
        normalized    = raw_deviation / MAX_DEVIATION_MULTIPLIER
        clamped       = min(normalized, 1.0)

    Returns:
        float between 0.0 (no deviation) and 1.0 (maximum deviation)
    """
    if std == 0 or std is None:
        return 0.0

    raw_deviation = abs(value - mean) / std

    # Normalize — deviations beyond MAX_DEVIATION_MULTIPLIER get full penalty
    normalized = raw_deviation / MAX_DEVIATION_MULTIPLIER

    # Clamp to 0.0 - 1.0
    return min(normalized, 1.0)


def calculate_id_deviation(id_match: int) -> float:
    """
    Special handler for id_match — it's a binary feature.
    0 = ID mismatch (spoofing) → full deviation (1.0)
    1 = ID match               → no deviation (0.0)
    """
    return 0.0 if id_match == 1 else 1.0


def calculate_all_deviations(observation: dict, baseline: dict) -> dict:
    """
    Calculates deviation scores for all 5 trust features.

    Args:
        observation: dict with feature values for one station
        baseline:    dict with mean/std for each feature

    Returns:
        dict with deviation score (0.0-1.0) for each feature
    """
    deviations = {}

    # Signal strength deviation
    deviations['signal_deviation'] = calculate_deviation(
        observation.get('signal_strength', 0),
        baseline['signal_strength']['mean'],
        baseline['signal_strength']['std']
    )

    # Broadcast interval deviation
    deviations['interval_deviation'] = calculate_deviation(
        observation.get('broadcast_interval', 0),
        baseline['broadcast_interval']['mean'],
        baseline['broadcast_interval']['std']
    )

    # Handover consistency deviation
    deviations['handover_deviation'] = calculate_deviation(
        observation.get('handover_consistency', 0),
        baseline['handover_consistency']['mean'],
        baseline['handover_consistency']['std']
    )

    # ID match — binary, special handler
    deviations['id_deviation'] = calculate_id_deviation(
        observation.get('id_match', 0)
    )

    # Traffic volume deviation
    deviations['traffic_deviation'] = calculate_deviation(
        observation.get('traffic_volume', 0),
        baseline['traffic_volume']['mean'],
        baseline['traffic_volume']['std']
    )

    return deviations