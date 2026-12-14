"""Convert movement features into the four 0-100 performance metrics.

Each metric is a linear rescaling of one or two features between a "poor"
value (score 0) and an "excellent" value (score 100), clamped to 0-100.

    speed        <- peak_speed (70%) and mean_speed (30%)
    agility      <- direction_changes_per_sec (60%) and mean_acceleration (40%)
    accuracy     <- torso_angle_std   (steadier posture is better)
    consistency  <- speed_variation   (steadier pace is better)

The ranges are an initial baseline kept in REFERENCE_RANGES so they can be
re-calibrated later with real athlete data.
"""

import math

# feature: (value that scores 0, value that scores 100)
REFERENCE_RANGES = {
    "peak_speed": (0.0, 12.0),             # torso lengths / second
    "mean_speed": (0.0, 6.0),
    "direction_changes_per_sec": (0.0, 1.5),
    "mean_acceleration": (0.0, 30.0),      # torso lengths / second^2
    "torso_angle_std": (20.0, 0.0),        # degrees (lower is better)
    "speed_variation": (1.0, 0.0),         # coefficient of variation (lower is better)
}

REQUIRED_FEATURES = tuple(REFERENCE_RANGES)


def _scale(value: float, poor: float, excellent: float) -> float:
    """Map value linearly so poor -> 0 and excellent -> 100 (clamped)."""
    score = (value - poor) / (excellent - poor) * 100
    return max(0.0, min(100.0, score))


def features_to_metrics(features: dict) -> dict:
    """Return speed, agility, accuracy and consistency (each 0-100)."""

    if not isinstance(features, dict):
        raise ValueError("Features must be a dictionary")

    for name in REQUIRED_FEATURES:
        value = features.get(name)

        if isinstance(value, bool) or not isinstance(value, (int, float)):
            raise ValueError(f"Feature '{name}' must be a number")
        if not math.isfinite(value) or value < 0:
            raise ValueError(f"Feature '{name}' must be finite and non-negative")

    def score(name):
        poor, excellent = REFERENCE_RANGES[name]
        return _scale(features[name], poor, excellent)

    speed = 0.7 * score("peak_speed") + 0.3 * score("mean_speed")
    agility = (
        0.6 * score("direction_changes_per_sec")
        + 0.4 * score("mean_acceleration")
    )
    accuracy = score("torso_angle_std")
    consistency = score("speed_variation")

    return {
        "speed": round(speed, 2),
        "agility": round(agility, 2),
        "accuracy": round(accuracy, 2),
        "consistency": round(consistency, 2),
    }