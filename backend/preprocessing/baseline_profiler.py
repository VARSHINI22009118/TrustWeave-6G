# backend/preprocessing/baseline_profiler.py
# Builds the normal behavior baseline from clean/normal records only
# This baseline is what the trust engine compares against

import pandas as pd
import numpy as np
import json
from backend.config.settings import BASELINE_DIR
from backend.logging_system.database import SessionLocal
from backend.logging_system.log_schema import BaselineProfile

TRUST_FEATURES = [
    'signal_strength',
    'broadcast_interval',
    'handover_consistency',
    'id_match',
    'traffic_volume',
]


def build_baseline(feature_matrix: pd.DataFrame) -> dict:
    """
    Takes the full feature matrix, filters to normal records only,
    and calculates mean + std for each trust feature.
    Returns baseline as a dictionary.
    """
    print("\n" + "="*50)
    print("BUILDING BASELINE PROFILE")
    print("="*50)

    # Only use normal (label=0) records for baseline
    normal_df = feature_matrix[feature_matrix['label'] == 0]
    print(f"Using {len(normal_df)} normal records to build baseline")

    baseline = {}

    for feature in TRUST_FEATURES:
        values = normal_df[feature].dropna()

        baseline[feature] = {
            'mean':         float(values.mean()),
            'std':          float(values.std()),
            'min':          float(values.min()),
            'max':          float(values.max()),
            'sample_count': int(len(values))
        }

        print(f"  {feature}:")
        print(f"    mean={baseline[feature]['mean']:.4f} "
              f"std={baseline[feature]['std']:.4f}")

    return baseline


def save_baseline_to_file(baseline: dict):
    """Saves baseline profile to JSON file in data/baseline/"""
    path = BASELINE_DIR / "baseline_profile.json"
    with open(path, 'w') as f:
        json.dump(baseline, f, indent=2)
    print(f"\n✅ Baseline saved to {path}")


def save_baseline_to_db(baseline: dict):
    """Saves baseline profile to MySQL baseline_profiles table."""
    db = SessionLocal()
    try:
        for feature, stats in baseline.items():
            # Check if already exists — update if so
            existing = db.query(BaselineProfile)\
                         .filter(BaselineProfile.feature_name == feature)\
                         .first()

            if existing:
                existing.mean_value   = stats['mean']
                existing.std_deviation = stats['std']
                existing.min_value    = stats['min']
                existing.max_value    = stats['max']
                existing.sample_count = stats['sample_count']
            else:
                profile = BaselineProfile(
                    feature_name  = feature,
                    mean_value    = stats['mean'],
                    std_deviation = stats['std'],
                    min_value     = stats['min'],
                    max_value     = stats['max'],
                    sample_count  = stats['sample_count']
                )
                db.add(profile)

        db.commit()
        print("✅ Baseline saved to MySQL database")

    except Exception as e:
        db.rollback()
        print(f"❌ Failed to save baseline to DB: {e}")
        raise e
    finally:
        db.close()


def load_baseline_from_file() -> dict:
    """Loads baseline profile from JSON file."""
    path = BASELINE_DIR / "baseline_profile.json"
    with open(path, 'r') as f:
        return json.load(f)


def run_baseline_profiler(feature_matrix: pd.DataFrame):
    """
    Full baseline profiling pipeline.
    Builds, saves to file, and saves to database.
    """
    baseline = build_baseline(feature_matrix)
    save_baseline_to_file(baseline)
    save_baseline_to_db(baseline)
    return baseline