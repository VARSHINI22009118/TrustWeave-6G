# backend/models/anomaly_model.py
# Isolation Forest anomaly detection model
# Trained on normal records from the feature matrix
# Provides a secondary anomaly confidence score alongside trust score

import numpy as np
import pandas as pd
import joblib
from sklearn.ensemble import IsolationForest
from sklearn.preprocessing import MinMaxScaler
from backend.config.settings import MODELS_DIR, FEATURES_DIR

# Features used for ML model training
MODEL_FEATURES = [
    'signal_strength',
    'broadcast_interval',
    'handover_consistency',
    'id_match',
    'traffic_volume'
]

MODEL_PATH  = MODELS_DIR / "isolation_forest.pkl"
SCALER_PATH = MODELS_DIR / "scaler.pkl"


class AnomalyModel:
    """
    Isolation Forest model for anomaly detection.
    Trained on normal network behavior records.
    Outputs anomaly confidence score (0.0 - 1.0).
    """

    def __init__(self):
        self.model  = None
        self.scaler = None
        self.is_trained = False

    def train(self, feature_matrix: pd.DataFrame):
        """
        Trains Isolation Forest on normal records only.

        Args:
            feature_matrix: Full combined feature matrix with label column
        """
        print("\n=== TRAINING ANOMALY MODEL ===")

        # Use only normal records for training
        normal_df = feature_matrix[feature_matrix['label'] == 0].copy()
        print(f"Training on {len(normal_df)} normal records")

        # Extract feature columns
        X_train = normal_df[MODEL_FEATURES].values

        # Scale features
        self.scaler = MinMaxScaler()
        X_scaled = self.scaler.fit_transform(X_train)

        # Train Isolation Forest
        # contamination=0.35 reflects actual attack ratio in dataset
        self.model = IsolationForest(
            n_estimators=200,
            contamination=0.35,
            max_samples='auto',
            random_state=42,
            n_jobs=-1
        )
        self.model.fit(X_scaled)
        self.is_trained = True

        print("✅ Isolation Forest trained successfully")

        # Quick evaluation on full dataset
        self._evaluate(feature_matrix)

    def _evaluate(self, feature_matrix: pd.DataFrame):
        """Quick evaluation to check model performance."""
        X = feature_matrix[MODEL_FEATURES].values
        y = feature_matrix['label'].values

        X_scaled = self.scaler.transform(X)

        # Isolation Forest: -1 = anomaly, 1 = normal
        predictions = self.model.predict(X_scaled)

        # Convert to 0/1 — anomaly=1, normal=0
        predicted_labels = (predictions == -1).astype(int)

        # Calculate basic accuracy
        correct = (predicted_labels == y).sum()
        total   = len(y)
        accuracy = correct / total * 100

        attack_detected = ((predicted_labels == 1) & (y == 1)).sum()
        total_attacks   = (y == 1).sum()
        detection_rate  = attack_detected / total_attacks * 100

        print(f"\n📊 Model Evaluation:")
        print(f"   Overall Accuracy : {accuracy:.2f}%")
        print(f"   Attack Detection : {detection_rate:.2f}%")
        print(f"   ({attack_detected}/{total_attacks} attacks detected)")

    def predict(self, observation: dict) -> dict:
        """
        Predicts anomaly score for a single observation.

        Returns:
            dict with:
                - is_anomaly (bool)
                - anomaly_confidence (float 0.0-1.0)
                  0.0 = definitely normal
                  1.0 = definitely anomalous
        """
        if not self.is_trained:
            self.load()

        # Extract feature values in correct order
        values = np.array([[
            observation.get('signal_strength', 0),
            observation.get('broadcast_interval', 0),
            observation.get('handover_consistency', 0),
            observation.get('id_match', 1),
            observation.get('traffic_volume', 0)
        ]])

        # Scale
        values_scaled = self.scaler.transform(values)

        # Predict — returns -1 (anomaly) or 1 (normal)
        prediction = self.model.predict(values_scaled)[0]

        # Get anomaly score — more negative = more anomalous
        raw_score = self.model.score_samples(values_scaled)[0]

        # Convert raw score to 0.0-1.0 confidence
        # score_samples returns negative values — normalize to 0-1
        # Typical range is roughly -0.8 to 0.0
        anomaly_confidence = max(0.0, min(1.0, -raw_score))

        return {
            'is_anomaly':          prediction == -1,
            'anomaly_confidence':  round(anomaly_confidence, 4),
            'raw_score':           round(raw_score, 4)
        }

    def save(self):
        """Saves trained model and scaler to disk."""
        if not self.is_trained:
            raise Exception("Model not trained yet")

        joblib.dump(self.model,  MODEL_PATH)
        joblib.dump(self.scaler, SCALER_PATH)
        print(f"✅ Model saved to  {MODEL_PATH}")
        print(f"✅ Scaler saved to {SCALER_PATH}")

    def load(self):
        """Loads trained model and scaler from disk."""
        try:
            self.model  = joblib.load(MODEL_PATH)
            self.scaler = joblib.load(SCALER_PATH)
            self.is_trained = True
            print("✅ Anomaly model loaded from disk")
        except FileNotFoundError:
            print("❌ Model files not found — run training first")
            raise


# Single shared instance
anomaly_model = AnomalyModel()