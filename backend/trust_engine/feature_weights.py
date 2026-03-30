# backend/trust_engine/feature_weights.py
# Maps deviation scores to their corresponding weights
# Imported by trust_score_calculator to apply weighted formula

from backend.config.weights import FEATURE_WEIGHTS

# Map deviation keys to weight keys
DEVIATION_TO_WEIGHT = {
    'signal_deviation':   'signal_strength',
    'interval_deviation': 'broadcast_interval',
    'handover_deviation': 'handover_consistency',
    'id_deviation':       'id_match',
    'traffic_deviation':  'traffic_volume',
}


def get_weighted_deviations(deviations: dict) -> dict:
    """
    Multiplies each deviation score by its corresponding weight.

    Returns:
        dict of weighted deviation values
    """
    weighted = {}
    for dev_key, weight_key in DEVIATION_TO_WEIGHT.items():
        deviation = deviations.get(dev_key, 0.0)
        weight    = FEATURE_WEIGHTS.get(weight_key, 0.0)
        weighted[dev_key] = deviation * weight

    return weighted


def get_top_contributors(deviations: dict, top_n: int = 3) -> list:
    """
    Returns the top N features contributing most to the anomaly.
    Used by the Explanation Agent to identify what to explain.

    Returns:
        List of tuples (feature_name, deviation_score) sorted descending
    """
    weighted = get_weighted_deviations(deviations)

    # Sort by contribution — highest first
    sorted_contributions = sorted(
        weighted.items(),
        key=lambda x: x[1],
        reverse=True
    )

    return sorted_contributions[:top_n]