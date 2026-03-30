# backend/logging_system/log_schema.py
# SQLAlchemy table definitions for MySQL
# Defines the structure of every record written to the database

from sqlalchemy import (
    Column, Integer, String, Float,
    Boolean, DateTime, Text, Index
)
from datetime import datetime, timezone
from backend.logging_system.database import Base


class SecurityEvent(Base):
    """
    Main table — one row per security decision made by the pipeline.
    Every observation, trust score, decision, and explanation is stored here.
    """
    __tablename__ = "security_events"

    # Primary key
    id = Column(Integer, primary_key=True, autoincrement=True)

    # Timestamp of when this event was processed
    timestamp = Column(DateTime, default=lambda: datetime.now(timezone.utc), nullable=False)

    # Station identifier
    station_id = Column(String(100), nullable=False)

    # --- Observation Features ---
    # Raw values collected by Observation Agent

    signal_strength       = Column(Float, nullable=True)   # dBm value
    broadcast_interval    = Column(Float, nullable=True)   # milliseconds
    handover_consistency  = Column(Float, nullable=True)   # 0.0 to 1.0 score
    id_match              = Column(Boolean, nullable=True) # True = ID verified
    traffic_volume        = Column(Float, nullable=True)   # normalized traffic load

    # --- Deviation Scores ---
    # How far each feature deviated from baseline (calculated by trust engine)

    signal_deviation      = Column(Float, nullable=True)
    interval_deviation    = Column(Float, nullable=True)
    handover_deviation    = Column(Float, nullable=True)
    traffic_deviation     = Column(Float, nullable=True)

    # --- Trust Engine Output ---
    trust_score = Column(Float, nullable=False)            # Final score 0-100

    # --- Decision Agent Output ---
    decision = Column(String(20), nullable=False)          # Allow/Monitor/Restrict/Block

    # --- Explanation Agent Output ---
    explanation = Column(Text, nullable=False)             # Full plain-language explanation

    # --- Action Agent Output ---
    action_taken    = Column(String(100), nullable=True)   # What action was executed
    alert_triggered = Column(Boolean, default=False)       # Was an alert fired

    # --- Source Dataset Info ---
    source_dataset = Column(String(50), nullable=True)     # nslkdd / cicids2018 / netslab5g

    # Index on station_id and timestamp for fast dashboard queries
    __table_args__ = (
        Index("idx_station_id", "station_id"),
        Index("idx_timestamp", "timestamp"),
        Index("idx_decision", "decision"),
        Index("idx_trust_score", "trust_score"),
    )

    def to_dict(self):
        """Converts record to dictionary for API responses."""
        return {
            "id":                   self.id,
            "timestamp":            self.timestamp.isoformat() if self.timestamp else None,
            "station_id":           self.station_id,
            "signal_strength":      self.signal_strength,
            "broadcast_interval":   self.broadcast_interval,
            "handover_consistency": self.handover_consistency,
            "id_match":             self.id_match,
            "traffic_volume":       self.traffic_volume,
            "signal_deviation":     self.signal_deviation,
            "interval_deviation":   self.interval_deviation,
            "handover_deviation":   self.handover_deviation,
            "traffic_deviation":    self.traffic_deviation,
            "trust_score":          self.trust_score,
            "decision":             self.decision,
            "explanation":          self.explanation,
            "action_taken":         self.action_taken,
            "alert_triggered":      self.alert_triggered,
            "source_dataset":       self.source_dataset,
        }

    def __repr__(self):
        return (
            f"<SecurityEvent id={self.id} "
            f"station={self.station_id} "
            f"score={self.trust_score} "
            f"decision={self.decision}>"
        )


class BaselineProfile(Base):
    """
    Stores the normal behavior baseline for each feature.
    Built from clean/normal records during preprocessing.
    Used by the trust engine to calculate deviations.
    """
    __tablename__ = "baseline_profiles"

    id           = Column(Integer, primary_key=True, autoincrement=True)
    feature_name = Column(String(100), nullable=False, unique=True)
    mean_value   = Column(Float, nullable=False)
    std_deviation = Column(Float, nullable=False)
    min_value    = Column(Float, nullable=True)
    max_value    = Column(Float, nullable=True)
    sample_count = Column(Integer, nullable=True)  # How many normal records used
    created_at   = Column(DateTime, default=lambda: datetime.now(timezone.utc))

    def to_dict(self):
        return {
            "feature_name":  self.feature_name,
            "mean_value":    self.mean_value,
            "std_deviation": self.std_deviation,
            "min_value":     self.min_value,
            "max_value":     self.max_value,
            "sample_count":  self.sample_count,
        }

    def __repr__(self):
        return (
            f"<BaselineProfile feature={self.feature_name} "
            f"mean={self.mean_value:.3f} "
            f"std={self.std_deviation:.3f}>"
        )


class SystemAlert(Base):
    """
    Stores high priority alerts separately for quick dashboard access.
    Only Block and Restrict decisions generate alerts.
    """
    __tablename__ = "system_alerts"

    id             = Column(Integer, primary_key=True, autoincrement=True)
    timestamp      = Column(DateTime, default=lambda: datetime.now(timezone.utc))
    station_id     = Column(String(100), nullable=False)
    alert_type     = Column(String(50), nullable=False)   # BLOCK / RESTRICT
    trust_score    = Column(Float, nullable=False)
    explanation    = Column(Text, nullable=False)
    resolved       = Column(Boolean, default=False)       # Operator can mark resolved
    resolved_at    = Column(DateTime, nullable=True)

    __table_args__ = (
        Index("idx_alert_station", "station_id"),
        Index("idx_alert_resolved", "resolved"),
    )

    def to_dict(self):
        return {
            "id":           self.id,
            "timestamp":    self.timestamp.isoformat() if self.timestamp else None,
            "station_id":   self.station_id,
            "alert_type":   self.alert_type,
            "trust_score":  self.trust_score,
            "explanation":  self.explanation,
            "resolved":     self.resolved,
            "resolved_at":  self.resolved_at.isoformat() if self.resolved_at else None,
        }