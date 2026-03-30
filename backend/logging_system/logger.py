# backend/logging_system/logger.py
# Receives completed pipeline results and writes them to MySQL
# Called by the Action Agent after every pipeline decision

from datetime import datetime, timezone
from backend.logging_system.database import SessionLocal
from backend.logging_system.log_schema import SecurityEvent, SystemAlert
from backend.config.thresholds import DECISION_BLOCK, DECISION_RESTRICT


class PipelineLogger:
    """
    Handles all database writes for the TrustWeave-6G pipeline.
    Every decision made by the pipeline is permanently recorded here.
    """

    def log_event(self, event_data: dict) -> SecurityEvent:
        """
        Writes a complete pipeline result to the security_events table.

        Args:
            event_data: Dictionary containing all pipeline outputs
                        (observations, trust score, decision, explanation)

        Returns:
            The saved SecurityEvent object with its assigned database ID
        """
        db = SessionLocal()
        try:
            event = SecurityEvent(
                station_id            = event_data.get("station_id", "UNKNOWN"),
                signal_strength       = event_data.get("signal_strength"),
                broadcast_interval    = event_data.get("broadcast_interval"),
                handover_consistency  = event_data.get("handover_consistency"),
                id_match              = event_data.get("id_match"),
                traffic_volume        = event_data.get("traffic_volume"),
                signal_deviation      = event_data.get("signal_deviation"),
                interval_deviation    = event_data.get("interval_deviation"),
                handover_deviation    = event_data.get("handover_deviation"),
                traffic_deviation     = event_data.get("traffic_deviation"),
                trust_score           = event_data.get("trust_score", 0.0),
                decision              = event_data.get("decision", "Unknown"),
                explanation           = event_data.get("explanation", "No explanation generated."),
                action_taken          = event_data.get("action_taken"),
                alert_triggered       = event_data.get("alert_triggered", False),
                source_dataset        = event_data.get("source_dataset"),
            )

            db.add(event)
            db.commit()
            db.refresh(event)

            # If decision is Block or Restrict — also write to alerts table
            if event.decision in [DECISION_BLOCK, DECISION_RESTRICT]:
                self._create_alert(db, event)

            print(f"📝 Logged: Station {event.station_id} | "
                  f"Score {event.trust_score:.1f} | "
                  f"Decision: {event.decision}")

            return event

        except Exception as e:
            db.rollback()
            print(f"❌ Failed to log event: {e}")
            raise e
        finally:
            db.close()


    def _create_alert(self, db, event: SecurityEvent):
        """
        Creates a system alert for Block or Restrict decisions.
        Called internally after logging the main event.
        """
        try:
            alert = SystemAlert(
                station_id  = event.station_id,
                alert_type  = event.decision.upper(),
                trust_score = event.trust_score,
                explanation = event.explanation,
            )
            db.add(alert)
            db.commit()
            print(f"🚨 Alert created: {event.decision} — Station {event.station_id}")

        except Exception as e:
            db.rollback()
            print(f"❌ Failed to create alert: {e}")


    def get_recent_events(self, limit: int = 100) -> list:
        """Returns the most recent security events for dashboard display."""
        db = SessionLocal()
        try:
            events = (
                db.query(SecurityEvent)
                .order_by(SecurityEvent.timestamp.desc())
                .limit(limit)
                .all()
            )
            return [e.to_dict() for e in events]
        finally:
            db.close()


    def get_active_alerts(self) -> list:
        """Returns all unresolved alerts for the alerts dashboard page."""
        db = SessionLocal()
        try:
            alerts = (
                db.query(SystemAlert)
                .filter(SystemAlert.resolved == False)
                .order_by(SystemAlert.timestamp.desc())
                .all()
            )
            return [a.to_dict() for a in alerts]
        finally:
            db.close()


    def get_stats(self) -> dict:
        """Returns summary statistics for the overview dashboard page."""
        db = SessionLocal()
        try:
            total    = db.query(SecurityEvent).count()
            blocked  = db.query(SecurityEvent).filter(SecurityEvent.decision == "Block").count()
            restrict = db.query(SecurityEvent).filter(SecurityEvent.decision == "Restrict").count()
            monitor  = db.query(SecurityEvent).filter(SecurityEvent.decision == "Monitor").count()
            allowed  = db.query(SecurityEvent).filter(SecurityEvent.decision == "Allow").count()
            alerts   = db.query(SystemAlert).filter(SystemAlert.resolved == False).count()

            return {
                "total_events":    total,
                "blocked":         blocked,
                "restricted":      restrict,
                "monitored":       monitor,
                "allowed":         allowed,
                "active_alerts":   alerts,
            }
        finally:
            db.close()


# Single shared instance used across the entire application
pipeline_logger = PipelineLogger()