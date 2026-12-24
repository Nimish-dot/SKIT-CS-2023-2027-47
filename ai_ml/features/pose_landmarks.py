"""Turn pose-detector output into the frames used by the movement analysis.

MediaPipe Pose returns 33 landmarks per video frame. The movement features
only need four of them (both shoulders and both hips), so this module picks
those out and builds the pose data that analyze_pose_file.py expects.
"""

import math

# Position of each landmark in the MediaPipe Pose landmark list
LANDMARK_INDEX = {
    "left_shoulder": 11,
    "right_shoulder": 12,
    "left_hip": 23,
    "right_hip": 24,
}

MIN_USABLE_FRAMES = 3


def landmarks_to_frame(landmarks, min_visibility=0.5):
    """Convert one detected pose into a frame dictionary.

    landmarks: the list of landmarks for one video frame (objects with
    x, y and an optional visibility between 0 and 1), or None when no
    person was detected.

    Returns {"left_shoulder": [x, y], ...}, or None if the pose is missing,
    incomplete, not clearly visible, or has invalid coordinates.
    """

    if landmarks is None:
        return None

    frame = {}

    for name, index in LANDMARK_INDEX.items():
        if index >= len(landmarks):
            return None

        landmark = landmarks[index]
        visibility = getattr(landmark, "visibility", None)

        if visibility is not None and visibility < min_visibility:
            return None

        x = getattr(landmark, "x", None)
        y = getattr(landmark, "y", None)

        if (
            isinstance(x, bool)
            or isinstance(y, bool)
            or not isinstance(x, (int, float))
            or not isinstance(y, (int, float))
            or not math.isfinite(x)
            or not math.isfinite(y)
        ):
            return None

        frame[name] = [float(x), float(y)]

    return frame


def longest_run(frames):
    """Return the longest stretch of consecutive usable frames.

    frames: list where undetected frames are None.

    The speed and direction features compare neighbouring frames, so a gap
    (where the athlete was not detected) must not be treated as one short
    step. Only an unbroken stretch is used.
    """

    best = []
    current = []

    for frame in frames:
        if frame is None:
            if len(current) > len(best):
                best = current
            current = []
        else:
            current.append(frame)

    if len(current) > len(best):
        best = current

    return best


def build_pose_data(frame_landmarks, fps, every_nth=1, sport=None, min_visibility=0.5):
    """Build the pose JSON data from per-frame detector output.

    frame_landmarks: one entry per analysed video frame (a landmark list,
    or None when nobody was detected).
    fps: frame rate of the original video.
    every_nth: only every nth video frame was analysed, so the effective
    frame rate is fps / every_nth.

    Returns {"fps": ..., "frames": [...]} plus "sport" when given.
    Raises ValueError if the pose cannot be used.
    """

    if isinstance(fps, bool) or not isinstance(fps, (int, float)) or fps <= 0:
        raise ValueError("fps must be greater than zero")

    if isinstance(every_nth, bool) or not isinstance(every_nth, int) or every_nth < 1:
        raise ValueError("every_nth must be a whole number of 1 or more")

    converted = [landmarks_to_frame(item, min_visibility) for item in frame_landmarks]
    frames = longest_run(converted)

    if len(frames) < MIN_USABLE_FRAMES:
        detected = sum(1 for frame in converted if frame is not None)

        raise ValueError(
            "The athlete was clearly detected in only "
            + str(detected)
            + " of "
            + str(len(converted))
            + " analysed frames (at least "
            + str(MIN_USABLE_FRAMES)
            + " in a row are needed). "
            + "Use a video where the whole upper body stays in view."
        )

    data = {"fps": fps / every_nth, "frames": frames}

    if sport is not None:
        data["sport"] = sport

    return data