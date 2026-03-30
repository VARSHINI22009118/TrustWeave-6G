# backend/config/thresholds.py
# Trust score decision thresholds — defines what action to take based on score range
# Higher score = more trustworthy station

# Decision labels
DECISION_ALLOW    = "Allow"
DECISION_MONITOR  = "Monitor"
DECISION_RESTRICT = "Restrict"
DECISION_BLOCK    = "Block"

# Score thresholds
THRESHOLD_ALLOW    = 80   # 80 - 100 → Allow
THRESHOLD_MONITOR  = 60   # 60 - 79  → Monitor
THRESHOLD_RESTRICT = 40   # 40 - 59  → Restrict
                          # 0  - 39  → Block

def get_decision(trust_score: float) -> str:
    """
    Takes a trust score (0-100) and returns the security decision.
    Higher score means more trustworthy — lower score means more suspicious.
    """
    if trust_score >= THRESHOLD_ALLOW:
        return DECISION_ALLOW
    elif trust_score >= THRESHOLD_MONITOR:
        return DECISION_MONITOR
    elif trust_score >= THRESHOLD_RESTRICT:
        return DECISION_RESTRICT
    else:
        return DECISION_BLOCK


def get_decision_color(decision: str) -> str:
    """
    Returns color code for dashboard display.
    Used by frontend to color-code trust indicators.
    """
    colors = {
        DECISION_ALLOW:    "green",
        DECISION_MONITOR:  "yellow",
        DECISION_RESTRICT: "orange",
        DECISION_BLOCK:    "red"
    }
    return colors.get(decision, "gray")