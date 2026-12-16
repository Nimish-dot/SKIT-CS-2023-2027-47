"""Sport-specific scoring profiles.

Different sports value the four metrics differently, so each sport has its
own weights for the overall score. Weights are relative: they are normalized
by calculate_performance_score(), so only their proportions matter.

IMPORTANT: these weights are an initial baseline chosen from general
knowledge of each sport. They should be reviewed with a coach and adjusted
once real athlete data is available.
"""

SPORT_PROFILES = {
    "Athletics": {"speed": 4, "agility": 1, "accuracy": 2, "consistency": 3},
    "Badminton": {"speed": 2, "agility": 4, "accuracy": 2, "consistency": 2},
    "Basketball": {"speed": 3, "agility": 3, "accuracy": 2, "consistency": 2},
    "Cricket": {"speed": 2, "agility": 2, "accuracy": 4, "consistency": 2},
    "Football": {"speed": 3, "agility": 3, "accuracy": 2, "consistency": 2},
}

EQUAL_WEIGHTS = {"speed": 1, "agility": 1, "accuracy": 1, "consistency": 1}

SUPPORTED_SPORTS = tuple(sorted(SPORT_PROFILES))


def get_sport_profile(sport=None) -> dict:
    """Return {"sport": <name>, "weights": {...}} for a sport.

    sport=None gives the general profile with equal weights.
    The sport name is not case sensitive. An unsupported sport raises ValueError.
    """

    if sport is None:
        return {"sport": "General", "weights": dict(EQUAL_WEIGHTS)}

    if not isinstance(sport, str) or not sport.strip():
        raise ValueError("Sport must be a non-empty string")

    wanted = sport.strip().lower()

    for name, weights in SPORT_PROFILES.items():
        if name.lower() == wanted:
            return {"sport": name, "weights": dict(weights)}

    raise ValueError(
        "Unsupported sport: "
        + sport.strip()
        + ". Supported sports: "
        + ", ".join(SUPPORTED_SPORTS)
    )