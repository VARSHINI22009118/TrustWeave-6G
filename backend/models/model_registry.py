# backend/models/model_registry.py
# Central registry — initializes and provides access to all models
# Called once at application startup

from backend.models.baseline_model import baseline_model
from backend.models.anomaly_model import anomaly_model, MODEL_FEATURES
import pandas as pd
from backend.config.settings import FEATURES_DIR


class ModelRegistry:
    """
    Manages all models in TrustWeave-6G.
    Ensures models are loaded/trained before pipeline runs.
    """

    def __init__(self):
        self.baseline = baseline_model
        self.anomaly  = anomaly_model
        self.ready    = False

    def initialize(self, force_retrain: bool = False):
        """
        Initializes all models.
        Loads from disk if available, trains if not.

        Args:
            force_retrain: If True, retrains even if saved model exists
        """
        print("\n" + "="*50)
        print("INITIALIZING MODEL REGISTRY")
        print("="*50)

        # Load baseline model
        self.baseline.load()
        self.baseline.summary()

        # Load or train anomaly model
        if force_retrain:
            self._train_anomaly_model()
        else:
            try:
                self.anomaly.load()
            except FileNotFoundError:
                print("No saved model found — training new model...")
                self._train_anomaly_model()

        self.ready = True
        print("\n✅ All models ready")

    def _train_anomaly_model(self):
        """Trains anomaly model from feature matrix."""
        feature_path = FEATURES_DIR / "feature_matrix.csv"

        print(f"Loading feature matrix from {feature_path}...")
        df = pd.read_csv(feature_path)

        self.anomaly.train(df)
        self.anomaly.save()

    def get_baseline(self) -> dict:
        """Returns baseline statistics dictionary."""
        return self.baseline.get_all_stats()

    def predict_anomaly(self, observation: dict) -> dict:
        """Runs anomaly model prediction on one observation."""
        return self.anomaly.predict(observation)

    def check_ready(self):
        """Raises exception if models not initialized."""
        if not self.ready:
            raise Exception(
                "ModelRegistry not initialized. "
                "Call registry.initialize() first."
            )


# Single shared instance used across entire application
registry = ModelRegistry()