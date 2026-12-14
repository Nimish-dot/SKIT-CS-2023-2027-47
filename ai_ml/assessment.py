from features.movement_features import extract_movement_features
from scoring.feature_to_metrics import features_to_metrics
from scoring.performance_score import calculate_performance_score
from scoring.performance_level import get_performance_level
from scoring.feedback import generate_feedback


def assess_performance(
    speed: float,
    agility: float,
    accuracy: float,
    consistency: float,
) -> dict:
    """Return a complete assessment for four performance metrics."""

    score = calculate_performance_score(
        speed=speed,
        agility=agility,
        accuracy=accuracy,
        consistency=consistency,
    )

    level = get_performance_level(score)

    feedback = generate_feedback(
        speed=speed,
        agility=agility,
        accuracy=accuracy,
        consistency=consistency,
    )

    return {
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


def assess_from_pose(frames: list, fps: float) -> dict:
    """Assess an athlete directly from pose-detection keypoints.

    Pipeline: pose keypoints -> movement features -> four metrics
    -> overall score, level and feedback. Same shape as assess_performance(),
    plus a "features" entry.
    """

    features = extract_movement_features(frames, fps)
    metrics = features_to_metrics(features)

    result = assess_performance(**metrics)
    result["features"] = features

    return result