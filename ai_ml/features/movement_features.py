"""Movement feature extraction from pose keypoints.

Input comes from pose detection (MediaPipe): one dictionary per video frame
mapping a keypoint name to normalized (x, y) image coordinates.

All distances are measured in *torso lengths* (shoulder centre to hip centre),
so the features do not depend on how far the camera is from the athlete.
"""

import math

REQUIRED_KEYPOINTS = (
    "left_shoulder",
    "right_shoulder",
    "left_hip",
    "right_hip",
)

# A step shorter than this (in torso lengths) is treated as noise.
MIN_STEP = 0.02

# Heading change (degrees) between two moves that counts as a direction change.
DIRECTION_CHANGE_DEGREES = 45.0


def _validate(frames, fps):
    if isinstance(fps, bool) or not isinstance(fps, (int, float)):
        raise ValueError("fps must be a number")
    if not math.isfinite(fps) or fps <= 0:
        raise ValueError("fps must be greater than zero")

    if not isinstance(frames, (list, tuple)) or len(frames) < 3:
        raise ValueError("At least 3 frames are required")

    for index, frame in enumerate(frames):
        if not isinstance(frame, dict):
            raise ValueError(f"Frame {index} must be a dictionary")

        for name in REQUIRED_KEYPOINTS:
            point = frame.get(name)

            if (
                not isinstance(point, (list, tuple))
                or len(point) != 2
                or any(
                    isinstance(v, bool)
                    or not isinstance(v, (int, float))
                    or not math.isfinite(v)
                    for v in point
                )
            ):
                raise ValueError(
                    f"Frame {index} is missing a valid '{name}' keypoint"
                )


def _midpoint(a, b):
    return ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2)


def _distance(a, b):
    return math.hypot(b[0] - a[0], b[1] - a[1])


def _mean(values):
    return sum(values) / len(values)


def _std(values):
    mean = _mean(values)
    return math.sqrt(sum((v - mean) ** 2 for v in values) / len(values))


def _heading(a, b):
    return math.degrees(math.atan2(b[1] - a[1], b[0] - a[0]))


def _angle_difference(a, b):
    """Smallest absolute difference between two headings, 0 to 180 degrees."""
    diff = abs(a - b) % 360
    return 360 - diff if diff > 180 else diff


def extract_movement_features(frames, fps):
    """Convert pose keypoints into objective movement features.

    Returns a dictionary with:
      mean_speed, peak_speed        (torso lengths / second)
      mean_acceleration             (torso lengths / second^2)
      direction_changes_per_sec     sharp turns per second
      torso_angle_std               variation of torso lean (degrees)
      speed_variation               std / mean of the speed
      duration_seconds              length of the analysed clip
    """

    _validate(frames, fps)

    dt = 1.0 / fps

    shoulders = []
    hips = []
    for frame in frames:
        shoulders.append(_midpoint(frame["left_shoulder"], frame["right_shoulder"]))
        hips.append(_midpoint(frame["left_hip"], frame["right_hip"]))

    torso_lengths = [_distance(s, h) for s, h in zip(shoulders, hips)]
    torso = _mean(torso_lengths)

    if torso <= 0:
        raise ValueError("Torso length is zero; keypoints are invalid")

    # Body centre path, in torso lengths
    centre = [
        ((s[0] + h[0]) / 2 / torso, (s[1] + h[1]) / 2 / torso)
        for s, h in zip(shoulders, hips)
    ]

    steps = [_distance(centre[i], centre[i + 1]) for i in range(len(centre) - 1)]
    speeds = [step / dt for step in steps]

    mean_speed = _mean(speeds)
    peak_speed = max(speeds)

    accelerations = [
        abs(speeds[i + 1] - speeds[i]) / dt for i in range(len(speeds) - 1)
    ]
    mean_acceleration = _mean(accelerations) if accelerations else 0.0

    # Direction changes: compare headings of successive real moves
    direction_changes = 0
    previous_heading = None

    for i in range(len(centre) - 1):
        if steps[i] < MIN_STEP:
            continue

        heading = _heading(centre[i], centre[i + 1])

        if (
            previous_heading is not None
            and _angle_difference(heading, previous_heading)
            >= DIRECTION_CHANGE_DEGREES
        ):
            direction_changes += 1

        previous_heading = heading

    duration = (len(frames) - 1) * dt
    direction_changes_per_sec = direction_changes / duration

    # Torso lean from vertical (image y axis points down)
    lean_angles = []
    for s, h in zip(shoulders, hips):
        dx = s[0] - h[0]
        dy = h[1] - s[1]
        lean_angles.append(math.degrees(math.atan2(dx, dy)))

    torso_angle_std = _std(lean_angles)

    speed_variation = _std(speeds) / mean_speed if mean_speed > 0 else 0.0

    return {
        "mean_speed": round(mean_speed, 4),
        "peak_speed": round(peak_speed, 4),
        "mean_acceleration": round(mean_acceleration, 4),
        "direction_changes_per_sec": round(direction_changes_per_sec, 4),
        "torso_angle_std": round(torso_angle_std, 4),
        "speed_variation": round(speed_variation, 4),
        "duration_seconds": round(duration, 4),
    }