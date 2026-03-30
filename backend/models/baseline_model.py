# backend/models/baseline_model.py
# Statistical model that stores and serves the normal behavior baseline
# Used by trust engine to compare incoming observations against normal behavior

import json
import numpy as np
from backend.config.settings import BASELINE_DIR


class BaselineModel:
    """
    Stores normal behavior statistics for each trust feature.
    Loaded once at startup and reused for every trust score calculation.
    """

    def __init__(self):
        self.baseline = None
        self.is_loaded = False

    def load(self):
        """Loads baseline profile from JSON file."""
        path = BASELINE_DIR / "baseline_profile.json"
        try:
            with open(path, 'r') as f:
                self.baseline = json.load(f)
            self.is_loaded = True
            print("✅ Baseline model loaded successfully")
        except FileNotFoundError:
            print("❌ Baseline file not found — run preprocessing first")
            raise

    def get_feature_stats(self, feature_name: str) -> dict:
        """Returns mean and std for a specific feature."""
        if not self.is_loaded:
            self.load()
        return self.baseline.get(feature_name, {})

    def get_all_stats(self) -> dict:
        """Returns complete baseline dictionary."""
        if not self.is_loaded:
            self.load()
        return self.baseline

    def is_anomalous(self, feature: str, value: float,
                     threshold: float = 2.0) -> bool:
        """
        Quick check — is this value more than threshold
        standard deviations from the mean?
        """
        stats = self.get_feature_stats(feature)
        if not stats:
            return False
        mean = stats['mean']
        std  = stats['std']
        if std == 0:
            return False
        return abs(value - mean) / std > threshold

    def summary(self):
        """Prints a summary of the baseline profile."""
        if not self.is_loaded:
            self.load()
        print("\n=== BASELINE MODEL SUMMARY ===")
        for feature, stats in self.baseline.items():
            print(f"  {feature}:")
            print(f"    mean={stats['mean']:.4f}  "
                  f"std={stats['std']:.4f}  "
                  f"samples={stats['sample_count']}")


# Single shared instance
baseline_model = BaselineModel()