# backend/api/routes.py
# All API endpoints — frontend calls these to get data
# and trigger real-time pipeline analysis

from fastapi import APIRouter, HTTPException, Query
from typing import List, Optional
from backend.api.schemas import (
    StationInput, SecurityEventResponse,
    AlertResponse, StatsResponse,
    PipelineResponse, BaselineResponse
)
from backend.logging_system.logger import pipeline_logger
from backend.logging_system.database import SessionLocal
from backend.logging_system.log_schema import (
    SecurityEvent, SystemAlert, BaselineProfile
)
from backend.pipeline.pipeline_runner import runner

router = APIRouter(prefix="/api", tags=["TrustWeave-6G"])


# ─────────────────────────────────────────────
# REAL-TIME ANALYSIS
# ─────────────────────────────────────────────

@router.post("/analyze", response_model=PipelineResponse)
def analyze_station(station: StationInput):
    """
    Runs a single station record through the complete
    5-agent pipeline in real time.
    Returns trust score, decision, and explanation.
    """
    try:
        record = station.model_dump()
        result = runner.run_single_record(record)

        return PipelineResponse(
            station_id=         result.get('station_id'),
            trust_score=        result.get('trust_score', 0),
            decision=           result.get('decision', 'Unknown'),
            decision_color=     result.get('decision_color', 'gray'),
            explanation=        result.get('explanation', ''),
            action_taken=       result.get('action_taken', ''),
            alert_triggered=    result.get('alert_triggered', False),
            anomaly_confidence= result.get('anomaly_confidence'),
            flags=              result.get('flags', [])
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


# ─────────────────────────────────────────────
# SECURITY EVENTS
# ─────────────────────────────────────────────

@router.get("/events", response_model=List[SecurityEventResponse])
def get_events(
    limit:   int = Query(default=100, le=1000),
    offset:  int = Query(default=0),
    decision: Optional[str] = Query(default=None),
    dataset:  Optional[str] = Query(default=None)
):
    """
    Returns paginated list of security events.
    Supports filtering by decision type and dataset.
    """
    db = SessionLocal()
    try:
        query = db.query(SecurityEvent)

        if decision:
            query = query.filter(SecurityEvent.decision == decision)
        if dataset:
            query = query.filter(SecurityEvent.source_dataset == dataset)

        events = (
            query
            .order_by(SecurityEvent.timestamp.desc())
            .offset(offset)
            .limit(limit)
            .all()
        )
        return [e.to_dict() for e in events]
    finally:
        db.close()


@router.get("/events/{event_id}", response_model=SecurityEventResponse)
def get_event(event_id: int):
    """Returns a single security event by ID."""
    db = SessionLocal()
    try:
        event = db.query(SecurityEvent).filter(
            SecurityEvent.id == event_id
        ).first()

        if not event:
            raise HTTPException(
                status_code=404,
                detail=f"Event {event_id} not found"
            )
        return event.to_dict()
    finally:
        db.close()


@router.get("/stations/{station_id}/events",
            response_model=List[SecurityEventResponse])
def get_station_events(station_id: str, limit: int = 50):
    """Returns all events for a specific station."""
    db = SessionLocal()
    try:
        events = (
            db.query(SecurityEvent)
            .filter(SecurityEvent.station_id == station_id)
            .order_by(SecurityEvent.timestamp.desc())
            .limit(limit)
            .all()
        )
        return [e.to_dict() for e in events]
    finally:
        db.close()


# ─────────────────────────────────────────────
# ALERTS
# ─────────────────────────────────────────────

@router.get("/alerts", response_model=List[AlertResponse])
def get_alerts(resolved: Optional[bool] = Query(default=False)):
    """
    Returns system alerts.
    By default returns only unresolved alerts.
    """
    db = SessionLocal()
    try:
        query = db.query(SystemAlert)
        if resolved is not None:
            query = query.filter(SystemAlert.resolved == resolved)

        alerts = query.order_by(SystemAlert.timestamp.desc()).all()
        return [a.to_dict() for a in alerts]
    finally:
        db.close()


@router.patch("/alerts/{alert_id}/resolve")
def resolve_alert(alert_id: int):
    """Marks an alert as resolved by operator."""
    from datetime import datetime, timezone
    db = SessionLocal()
    try:
        alert = db.query(SystemAlert).filter(
            SystemAlert.id == alert_id
        ).first()

        if not alert:
            raise HTTPException(
                status_code=404,
                detail=f"Alert {alert_id} not found"
            )

        alert.resolved    = True
        alert.resolved_at = datetime.now(timezone.utc)
        db.commit()

        return {"message": f"Alert {alert_id} resolved successfully"}
    finally:
        db.close()


# ─────────────────────────────────────────────
# DASHBOARD STATS
# ─────────────────────────────────────────────

@router.get("/stats", response_model=StatsResponse)
def get_stats():
    """
    Returns summary statistics for the overview dashboard.
    Total events, decision breakdown, active alerts.
    """
    stats = pipeline_logger.get_stats()
    return StatsResponse(**stats)


@router.get("/stats/decisions")
def get_decision_breakdown():
    """Returns decision counts grouped by type for charts."""
    db = SessionLocal()
    try:
        from sqlalchemy import func
        results = (
            db.query(
                SecurityEvent.decision,
                func.count(SecurityEvent.id).label('count'),
                func.avg(SecurityEvent.trust_score).label('avg_score')
            )
            .group_by(SecurityEvent.decision)
            .all()
        )

        return [
            {
                'decision':  r.decision,
                'count':     r.count,
                'avg_score': round(r.avg_score, 2)
            }
            for r in results
        ]
    finally:
        db.close()


@router.get("/stats/timeline")
def get_timeline(hours: int = Query(default=24)):
    """Returns event count per hour for the last N hours."""
    from datetime import datetime, timezone, timedelta
    from sqlalchemy import func

    db = SessionLocal()
    try:
        since = datetime.now(timezone.utc) - timedelta(hours=hours)

        results = (
            db.query(
                func.date_format(
                    SecurityEvent.timestamp, '%Y-%m-%d %H:00'
                ).label('hour'),
                func.count(SecurityEvent.id).label('count')
            )
            .filter(SecurityEvent.timestamp >= since)
            .group_by('hour')
            .order_by('hour')
            .all()
        )

        return [{'hour': r.hour, 'count': r.count} for r in results]
    finally:
        db.close()


# ─────────────────────────────────────────────
# BASELINE
# ─────────────────────────────────────────────

@router.get("/baseline", response_model=List[BaselineResponse])
def get_baseline():
    """Returns the normal behavior baseline profile."""
    db = SessionLocal()
    try:
        profiles = db.query(BaselineProfile).all()
        return [p.to_dict() for p in profiles]
    finally:
        db.close()


# ─────────────────────────────────────────────
# HEALTH CHECK
# ─────────────────────────────────────────────

@router.get("/health")
def health_check():
    """Simple health check — confirms API is running."""
    return {
        "status":  "healthy",
        "service": "TrustWeave-6G API",
        "version": "1.0.0"
    }

@router.get("/dashboard")
def dashboard():
    return {
        "stats": pipeline_logger.get_stats()
    }