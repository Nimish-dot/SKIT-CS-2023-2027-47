"""Extract pose keypoints from a video file.

Usage:
    python extract_pose_from_video.py video.mp4 --model pose_landmarker_lite.task
    python extract_pose_from_video.py video.mp4 --model pose_landmarker_lite.task --output pose.json
    python extract_pose_from_video.py video.mp4 --model pose_landmarker_lite.task --sport Cricket --analyze

Without --analyze the pose data is written as JSON (the input format of
analyze_pose_file.py). With --analyze the performance assessment is printed
instead.

Needs:  pip install opencv-python mediapipe
        and the MediaPipe "pose landmarker" model file (pose_landmarker_lite.task),
        downloaded from the MediaPipe pose landmarker documentation page.
        Do not commit the model file to git.

Tips for the video: one athlete, the whole upper body in view, steady camera,
good light. Use --every-nth 2 to analyse every second frame (faster).
"""

import argparse
import json
import os
import sys

from analyze_pose_file import analyze_pose_data
from features.pose_landmarks import build_pose_data


def make_mediapipe_detector(model_path):
    """Create the real pose detector: detect(rgb_frame, timestamp_ms) -> landmarks or None."""

    if not os.path.isfile(model_path):
        raise ValueError("Pose model file not found: " + model_path)

    try:
        import mediapipe as mp
        from mediapipe.tasks import python as mp_python
        from mediapipe.tasks.python import vision
    except ImportError:
        raise ValueError("MediaPipe is not installed. Run: pip install mediapipe")

    try:
        options = vision.PoseLandmarkerOptions(
            base_options=mp_python.BaseOptions(model_asset_path=model_path),
            running_mode=vision.RunningMode.VIDEO,
            num_poses=1,
        )
        landmarker = vision.PoseLandmarker.create_from_options(options)
    except Exception as error:
        raise ValueError("Could not load the pose model: " + str(error))

    def detect(rgb_frame, timestamp_ms):
        image = mp.Image(image_format=mp.ImageFormat.SRGB, data=rgb_frame)
        result = landmarker.detect_for_video(image, timestamp_ms)

        if result.pose_landmarks:
            return result.pose_landmarks[0]

        return None

    return detect


def read_video_landmarks(video_path, detect, every_nth=1):
    """Run the detector over a video file.

    Returns (fps, landmarks_per_analysed_frame). Only every nth frame is analysed.
    """

    try:
        import cv2
    except ImportError:
        raise ValueError("OpenCV is not installed. Run: pip install opencv-python")

    capture = cv2.VideoCapture(video_path)

    if not capture.isOpened():
        raise ValueError("Could not open the video: " + video_path)

    try:
        fps = capture.get(cv2.CAP_PROP_FPS)

        if not fps or fps <= 0:
            raise ValueError("Could not read the video frame rate")

        results = []
        index = 0

        while True:
            ok, frame = capture.read()

            if not ok:
                break

            if index % every_nth == 0:
                rgb = cv2.cvtColor(frame, cv2.COLOR_BGR2RGB)
                timestamp_ms = int(index * 1000 / fps)
                results.append(detect(rgb, timestamp_ms))

            index += 1
    finally:
        capture.release()

    if not results:
        raise ValueError("The video contains no frames")

    return fps, results


def main(argv=None, detector_factory=make_mediapipe_detector) -> int:
    parser = argparse.ArgumentParser(
        description="Extract pose keypoints from a video file."
    )
    parser.add_argument("video", help="path to the video file")
    parser.add_argument("--model", required=True, help="path to pose_landmarker_lite.task")
    parser.add_argument("--sport", help="sport name (for example Cricket)")
    parser.add_argument("--every-nth", type=int, default=1, help="analyse every nth frame")
    parser.add_argument("--min-visibility", type=float, default=0.5,
                        help="minimum landmark visibility, 0 to 1")
    parser.add_argument("--output", help="write the result to this file")
    parser.add_argument("--analyze", action="store_true",
                        help="print the performance assessment instead of the pose data")

    args = parser.parse_args(argv)

    try:
        if args.every_nth < 1:
            raise ValueError("--every-nth must be 1 or more")

        if not os.path.isfile(args.video):
            raise ValueError("Video file not found: " + args.video)

        detect = detector_factory(args.model)
        fps, landmarks = read_video_landmarks(args.video, detect, args.every_nth)

        pose_data = build_pose_data(
            landmarks,
            fps,
            every_nth=args.every_nth,
            sport=args.sport,
            min_visibility=args.min_visibility,
        )

        result = analyze_pose_data(pose_data) if args.analyze else pose_data
    except ValueError as error:
        print("Error: " + str(error), file=sys.stderr)
        return 1

    text = json.dumps(result, indent=2)

    if args.output:
        with open(args.output, "w", encoding="utf-8") as file:
            file.write(text + "\n")
    else:
        print(text)

    return 0


if __name__ == "__main__":
    sys.exit(main())