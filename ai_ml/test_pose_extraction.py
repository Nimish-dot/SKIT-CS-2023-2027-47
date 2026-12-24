import contextlib
import io
import json
import math
import os
import tempfile
import unittest
from types import SimpleNamespace

from analyze_pose_file import analyze_pose_data
from extract_pose_from_video import (
    main,
    make_mediapipe_detector,
    read_video_landmarks,
)
from features.pose_landmarks import (
    LANDMARK_INDEX,
    build_pose_data,
    landmarks_to_frame,
    longest_run,
)

try:
    import cv2
    import numpy as np
except ImportError:
    cv2 = None
    np = None


def make_landmarks(cx=0.5, cy=0.5, torso=0.2, visibility=0.9):
    """A full list of 33 landmarks with the shoulders and hips set."""
    points = [SimpleNamespace(x=0.0, y=0.0, visibility=visibility) for _ in range(33)]
    half = 0.05

    positions = {
        "left_shoulder": (cx - half, cy - torso),
        "right_shoulder": (cx + half, cy - torso),
        "left_hip": (cx - half, cy),
        "right_hip": (cx + half, cy),
    }

    for name, (x, y) in positions.items():
        points[LANDMARK_INDEX[name]] = SimpleNamespace(x=x, y=y, visibility=visibility)

    return points


def walking(count, step=0.01):
    return [make_landmarks(cx=0.1 + i * step) for i in range(count)]


class TestLandmarksToFrame(unittest.TestCase):

    def test_picks_the_four_landmarks(self):
        frame = landmarks_to_frame(make_landmarks(cx=0.5, cy=0.6))

        self.assertEqual(set(frame), set(LANDMARK_INDEX))
        self.assertAlmostEqual(frame["left_hip"][0], 0.45)
        self.assertAlmostEqual(frame["left_hip"][1], 0.6)
        self.assertAlmostEqual(frame["right_shoulder"][0], 0.55)
        self.assertAlmostEqual(frame["right_shoulder"][1], 0.4)

    def test_no_detection_gives_none(self):
        self.assertIsNone(landmarks_to_frame(None))

    def test_low_visibility_gives_none(self):
        self.assertIsNone(landmarks_to_frame(make_landmarks(visibility=0.2)))

    def test_visibility_limit_can_be_changed(self):
        landmarks = make_landmarks(visibility=0.3)

        self.assertIsNone(landmarks_to_frame(landmarks))
        self.assertIsNotNone(landmarks_to_frame(landmarks, min_visibility=0.2))

    def test_missing_visibility_is_accepted(self):
        landmarks = [SimpleNamespace(x=0.5, y=0.5) for _ in range(33)]

        self.assertIsNotNone(landmarks_to_frame(landmarks))

    def test_too_few_landmarks_gives_none(self):
        self.assertIsNone(landmarks_to_frame(make_landmarks()[:20]))

    def test_invalid_coordinates_give_none(self):
        for bad in [float("nan"), float("inf"), None, "0.5", True]:
            with self.subTest(bad=bad):
                landmarks = make_landmarks()
                landmarks[LANDMARK_INDEX["left_hip"]] = SimpleNamespace(
                    x=bad, y=0.5, visibility=0.9
                )

                self.assertIsNone(landmarks_to_frame(landmarks))


class TestLongestRun(unittest.TestCase):

    def test_picks_the_longest_unbroken_stretch(self):
        frames = ["a", "b", None, "c", "d", "e", None, "f"]

        self.assertEqual(longest_run(frames), ["c", "d", "e"])

    def test_all_missing(self):
        self.assertEqual(longest_run([None, None]), [])

    def test_no_gaps(self):
        self.assertEqual(longest_run(["a", "b"]), ["a", "b"])

    def test_first_run_wins_a_tie(self):
        self.assertEqual(longest_run(["a", None, "b"]), ["a"])


class TestBuildPoseData(unittest.TestCase):

    def test_builds_fps_and_frames(self):
        data = build_pose_data(walking(10), fps=30)

        self.assertEqual(data["fps"], 30)
        self.assertEqual(len(data["frames"]), 10)
        self.assertNotIn("sport", data)

    def test_every_nth_lowers_the_frame_rate(self):
        self.assertEqual(build_pose_data(walking(10), fps=30, every_nth=2)["fps"], 15)

    def test_sport_is_included(self):
        self.assertEqual(build_pose_data(walking(5), fps=30, sport="Cricket")["sport"], "Cricket")

    def test_gaps_are_cut_out(self):
        landmarks = walking(4) + [None] + walking(8)

        self.assertEqual(len(build_pose_data(landmarks, fps=30)["frames"]), 8)

    def test_too_few_detected_frames(self):
        landmarks = [make_landmarks(), None, make_landmarks(), None, make_landmarks()]

        with self.assertRaises(ValueError) as context:
            build_pose_data(landmarks, fps=30)

        self.assertIn("3 of 5", str(context.exception))

    def test_invalid_settings(self):
        for fps in [0, -1, "30", True]:
            with self.subTest(fps=fps):
                with self.assertRaises(ValueError):
                    build_pose_data(walking(5), fps=fps)

        for every_nth in [0, -1, 1.5, True]:
            with self.subTest(every_nth=every_nth):
                with self.assertRaises(ValueError):
                    build_pose_data(walking(5), fps=30, every_nth=every_nth)

    def test_result_can_be_assessed(self):
        data = build_pose_data(walking(31), fps=30, sport="Cricket")
        result = analyze_pose_data(data)

        self.assertEqual(result["sport"], "Cricket")
        self.assertIn("overallScore", result)


class TestMediapipeDetector(unittest.TestCase):

    def test_missing_model_file(self):
        with self.assertRaises(ValueError) as context:
            make_mediapipe_detector("does-not-exist.task")

        self.assertIn("not found", str(context.exception))

    def test_unreadable_model_file(self):
        try:
            import mediapipe  # noqa: F401
        except ImportError:
            self.skipTest("MediaPipe is not installed")

        with tempfile.TemporaryDirectory() as folder:
            path = os.path.join(folder, "bad.task")
            with open(path, "wb") as file:
                file.write(b"this is not a model")

            with self.assertRaises(ValueError) as context:
                make_mediapipe_detector(path)

        self.assertIn("Could not load the pose model", str(context.exception))


class VideoFixture(unittest.TestCase):
    """Creates a small test video and a fake pose detector (no tests here)."""

    def setUp(self):
        if cv2 is None:
            self.skipTest("OpenCV is not installed")

        self.folder = tempfile.TemporaryDirectory()
        self.addCleanup(self.folder.cleanup)
        self.video = os.path.join(self.folder.name, "clip.avi")

        writer = cv2.VideoWriter(
            self.video, cv2.VideoWriter_fourcc(*"MJPG"), 10.0, (64, 48)
        )
        for index in range(12):
            writer.write(np.full((48, 64, 3), index * 10, dtype=np.uint8))
        writer.release()

    def fake_detector(self, rgb_frame, timestamp_ms):
        # The "athlete" moves right as the video time goes on
        return make_landmarks(cx=0.1 + timestamp_ms / 1000.0 * 0.1)


class TestVideoReading(VideoFixture):

    def test_reads_every_frame(self):
        fps, results = read_video_landmarks(self.video, self.fake_detector)

        self.assertEqual(fps, 10.0)
        self.assertEqual(len(results), 12)

    def test_every_nth_skips_frames(self):
        _, results = read_video_landmarks(self.video, self.fake_detector, every_nth=3)

        self.assertEqual(len(results), 4)

    def test_timestamps_follow_the_video_time(self):
        seen = []

        def detector(rgb_frame, timestamp_ms):
            seen.append(timestamp_ms)
            return None

        read_video_landmarks(self.video, detector, every_nth=4)

        self.assertEqual(seen, [0, 400, 800])

    def test_frames_are_passed_as_rgb_images(self):
        shapes = []

        def detector(rgb_frame, timestamp_ms):
            shapes.append(rgb_frame.shape)
            return None

        read_video_landmarks(self.video, detector)

        self.assertEqual(shapes[0], (48, 64, 3))

    def test_unreadable_video(self):
        bad = os.path.join(self.folder.name, "bad.avi")
        with open(bad, "wb") as file:
            file.write(b"not a video")

        with self.assertRaises(ValueError):
            read_video_landmarks(bad, self.fake_detector)


class TestCommandLine(VideoFixture):

    def run_main(self, args):
        out, err = io.StringIO(), io.StringIO()

        with contextlib.redirect_stdout(out), contextlib.redirect_stderr(err):
            code = main(args, detector_factory=lambda model: self.fake_detector)

        return code, out.getvalue(), err.getvalue()

    def test_prints_the_pose_data(self):
        code, out, _ = self.run_main([self.video, "--model", "m.task", "--sport", "Cricket"])

        self.assertEqual(code, 0)
        data = json.loads(out)
        self.assertEqual(data["fps"], 10.0)
        self.assertEqual(data["sport"], "Cricket")
        self.assertEqual(len(data["frames"]), 12)

    def test_analyze_prints_the_assessment(self):
        code, out, _ = self.run_main([self.video, "--model", "m.task", "--analyze"])

        self.assertEqual(code, 0)
        self.assertIn("overallScore", json.loads(out))

    def test_every_nth_changes_the_frame_rate(self):
        code, out, _ = self.run_main([self.video, "--model", "m.task", "--every-nth", "2"])

        data = json.loads(out)
        self.assertEqual(data["fps"], 5.0)
        self.assertEqual(len(data["frames"]), 6)

    def test_writes_to_an_output_file(self):
        output = os.path.join(self.folder.name, "pose.json")

        code, out, _ = self.run_main([self.video, "--model", "m.task", "--output", output])

        self.assertEqual(code, 0)
        self.assertEqual(out, "")
        with open(output, "r", encoding="utf-8") as file:
            self.assertEqual(len(json.load(file)["frames"]), 12)

    def test_missing_video(self):
        code, _, err = self.run_main(["nope.avi", "--model", "m.task"])

        self.assertEqual(code, 1)
        self.assertIn("not found", err)

    def test_invalid_every_nth(self):
        code, _, err = self.run_main([self.video, "--model", "m.task", "--every-nth", "0"])

        self.assertEqual(code, 1)
        self.assertIn("--every-nth", err)

    def test_nobody_detected(self):
        out, err = io.StringIO(), io.StringIO()

        with contextlib.redirect_stdout(out), contextlib.redirect_stderr(err):
            code = main(
                [self.video, "--model", "m.task"],
                detector_factory=lambda model: (lambda frame, ts: None),
            )

        self.assertEqual(code, 1)
        self.assertIn("clearly detected", err.getvalue())

    def test_unsupported_sport_with_analyze(self):
        code, _, err = self.run_main(
            [self.video, "--model", "m.task", "--sport", "Chess", "--analyze"]
        )

        self.assertEqual(code, 1)
        self.assertIn("Unsupported sport", err)

    def test_model_errors_are_reported(self):
        def failing_factory(model):
            raise ValueError("Pose model file not found: " + model)

        err = io.StringIO()
        with contextlib.redirect_stderr(err), contextlib.redirect_stdout(io.StringIO()):
            code = main([self.video, "--model", "missing.task"], detector_factory=failing_factory)

        self.assertEqual(code, 1)
        self.assertIn("Pose model file not found", err.getvalue())


if __name__ == "__main__":
    unittest.main()