from features.movement_features import extract_movement_features
from scoring.feature_to_metrics import features_to_metrics
from scoring.performance_score import calculate_performance_score
from scoring.performance_level import get_performance_level
from scoring.feedback import generate_feedback
from scoring.sport_profiles import get_sport_profile


def assess_performance(
    speed: float,
    agility: float,
    accuracy: float,
    consistency: float,
    sport: str | None = None,
) -> dict:
    """Return a complete assessment for four performance metrics.

    If a sport is given, the overall score uses that sport's weights
    (see scoring/sport_profiles.py) and the result includes a "sport" entry.
    Without a sport, all four metrics have equal weight.
    """

    profile = get_sport_profile(sport)

    score = calculate_performance_score(
        speed=speed,
        agility=agility,
        accuracy=accuracy,
        consistency=consistency,
        weights=profile["weights"],
    )

    level = get_performance_level(score)

    feedback = generate_feedback(
        speed=speed,
        agility=agility,
        accuracy=accuracy,
        consistency=consistency,
    )

    result = {
        "metrics": {
            "speed": speed,
            "agility": agility,
            "accuracy": accuracy,
            "consistency": consistency,
        },
        "overallScore": score,
        "performanceLevel": level,
        "feedback": feedback,
    }

    if sport is not None:
        result["sport"] = profile["sport"]

    return result


def assess_from_pose(frames: list, fps: float, sport: str | None = None) -> dict:
    """Assess an athlete directly from pose-detection keypoints.

    Pipeline: pose keypoints -> movement features -> four metrics
    -> overall score (sport weights), level and feedback.

    The result has the same shape as assess_performance(), plus a
    "features" entry with the measured movement features.
    """

    features = extract_movement_features(frames, fps)
    metrics = features_to_metrics(features)

    result = assess_performance(sport=sport, **metrics)
    result["features"] = features

    return result