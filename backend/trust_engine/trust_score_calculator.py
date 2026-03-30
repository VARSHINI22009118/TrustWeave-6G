# backend/trust_engine/trust_score_calculator.py
# Core trust score formula — combines weighted deviations into final score
# Higher score = more trustworthy station (0-100)

from backend.trust_engine.deviation_calculator import (
    calculate_all_deviations,
    load_baseline
)
from backend.trust_engine.feature_weights import (
    get_weighted_deviations,
    get_top_contributors
)


def calculate_trust_score(observation: dict, baseline: dict = None) -> dict:
    """
    Main function — calculates complete trust score for one station observation.

    Formula:
        weighted_penalty = sum(deviation_i × weight_i)  for all features
        trust_score      = 100 × (1 - weighted_penalty)
        trust_score      = clamped to 0 - 100

    Args:
        observation: dict with 5 feature values for one station
        baseline:    optional — loads from file if not provided

    Returns:
        dict containing:
            - trust_score       (float 0-100)
            - deviations        (per feature deviation scores)
            - weighted_penalty  (total penalty before inversion)
            - top_contributors  (top 3 anomalous features)
    """
    # Load baseline if not provided
    if baseline is None:
        baseline = load_baseline()

    # Step 1 — Calculate raw deviations
    deviations = calculate_all_deviations(observation, baseline)

    # Step 2 — Apply weights to deviations
    weighted = get_weighted_deviations(deviations)

    # Step 3 — Sum all weighted deviations into total penalty
    # This gives a value between 0.0 (perfect) and 1.0 (maximum anomaly)
    total_penalty = sum(weighted.values())

    # Clamp penalty to 0.0 - 1.0
    total_penalty = min(max(total_penalty, 0.0), 1.0)

    # Step 4 — Convert penalty to trust score
    # Penalty of 0.0 → Trust Score of 100 (fully trusted)
    # Penalty of 1.0 → Trust Score of 0   (fully blocked)
    trust_score = round(100 * (1 - total_penalty), 2)

    # Step 5 — Identify top contributing anomaly factors
    top_contributors = get_top_contributors(deviations)

    return {
        'trust_score':      trust_score,
        'deviations':       deviations,
        'weighted_penalty': round(total_penalty, 4),
        'top_contributors': top_contributors
    }


def batch_calculate(observations: list, baseline: dict = None) -> list:
    """
    Calculates trust scores for a list of observations.
    Used by the pipeline runner to process dataset records in bulk.

    Returns:
        List of trust score result dicts
    """
    if baseline is None:
        baseline = load_baseline()

    results = []
    for obs in observations:
        result = calculate_trust_score(obs, baseline)
        results.append(result)

    return results