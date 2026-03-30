# backend/api/schemas.py
# Pydantic models — defines exact structure of all API
# request and response JSON objects

from pydantic import BaseModel
from typing import Optional, List
from datetime import datetime


class StationInput(BaseModel):
    """
    Input schema for real-time station analysis.
    Used by POST /api/analyze endpoint.
    """
    station_id:           str
    signal_strength:      float
    broadcast_interval:   float
    handover_consistency: float
    id_match:             int    # 1 = match, 0 = mismatch
    traffic_volume:       float
    source_dataset:       Optional[str] = "manual"


class SecurityEventResponse(BaseModel):
    """
    Response schema for a single security event.
    Returned by GET /api/events and POST /api/analyze
    """
    id:                   Optional[int]
    timestamp:            Optional[str]
    station_id:           str
    signal_strength:      Optional[float]
    broadcast_interval:   Optional[float]
    handover_consistency: Optional[float]
    id_match:             Optional[int]
    traffic_volume:       Optional[float]
    signal_deviation:     Optional[float]
    interval_deviation:   Optional[float]
    handover_deviation:   Optional[float]
    traffic_deviation:    Optional[float]
    trust_score:          float
    decision:             str
    explanation:          str
    action_taken:         Optional[str]
    alert_triggered:      Optional[bool]
    source_dataset:       Optional[str]

    class Config:
        from_attributes = True


class AlertResponse(BaseModel):
    """Response schema for system alerts."""
    id:           int
    timestamp:    Optional[str]
    station_id:   str
    alert_type:   str
    trust_score:  float
    explanation:  str
    resolved:     bool
    resolved_at:  Optional[str]

    class Config:
        from_attributes = True


class StatsResponse(BaseModel):
    """Response schema for dashboard summary statistics."""
    total_events:  int
    blocked:       int
    restricted:    int
    monitored:     int
    allowed:       int
    active_alerts: int


class PipelineResponse(BaseModel):
    """
    Response schema for real-time pipeline analysis.
    Returns complete result of running one station
    through all 5 agents.
    """
    station_id:        str
    trust_score:       float
    decision:          str
    decision_color:    str
    explanation:       str
    action_taken:      str
    alert_triggered:   bool
    anomaly_confidence: Optional[float]
    flags:             Optional[List[str]]


class BaselineResponse(BaseModel):
    """Response schema for baseline profile data."""
    feature_name:  str
    mean_value:    float
    std_deviation: float
    min_value:     Optional[float]
    max_value:     Optional[float]
    sample_count:  Optional[int]