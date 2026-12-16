import contextlib
import io
import json
import math
import os
import tempfile
import unittest

from analyze_pose_file import analyze_pose_data, main
from assessment import assess_from_pose


def make_frame(cx, cy, torso=0.2, lean_degrees=0.0):
    """One frame: hips at (cx, cy), shoulders one torso above them."""
    lean = math.radians(lean_degrees)
    sx = cx + torso * math.sin(lean)
    sy = cy - torso * math.cos(lean)
    half = 0.05

    return {
        "left_shoulder": [sx - half, sy],
        "right_shoulder": [sx + half, sy],
        "left_hip": [cx - half, cy],
        "right_hip": [cx + half, cy],
    }


def straight_run(frames=31, step=0.01):
    return [make_frame(0.1 + i * step, 0.5) for i in range(frames)]


class TestSportInPoseAssessment(unittest.TestCase):

    def test_sport_weights_are_used_for_pose_assessment(self):
        frames = straight_run()

        general = assess_from_pose(frames, fps=30)
        cricket = assess_from_pose(frames, fps=30, sport="Cricket")

        self.assertNotIn("sport", general)
        self.assertEqual(cricket["sport"], "Cricket")
        # steady run: accuracy 100 and consistency 100, agility 0
        # cricket weights accuracy more than the equal-weight average does
        self.assertGreater(cricket["overallScore"], general["overallScore"])

    def test_unsupported_sport_is_rejected(self):
        with self.assertRaises(ValueError):
            assess_from_pose(straight_run(), fps=30, sport="Chess")


class TestAnalyzePoseData(unittest.TestCase):

    def test_returns_an_assessment(self):
        result = analyze_pose_data({"fps": 30, "frames": straight_run()})

        self.assertIn("overallScore", result)
        self.assertIn("features", result)

    def test_sport_can_come_from_the_data(self):
        result = analyze_pose_data(
            {"fps": 30, "sport": "football", "frames": straight_run()}
        )

        self.assertEqual(result["sport"], "Football")

    def test_argument_overrides_the_sport_in_the_data(self):
        result = analyze_pose_data(
            {"fps": 30, "sport": "football", "frames": straight_run()},
            sport="Cricket",
        )

        self.assertEqual(result["sport"], "Cricket")

    def test_invalid_data_is_rejected(self):
        bad_inputs = [
            [],
            "text",
            {},
            {"frames": straight_run()},
            {"fps": 30},
            {"fps": 30, "frames": []},
            {"fps": 30, "frames": "not a list"},
            {"fps": 0, "frames": straight_run()},
        ]

        for data in bad_inputs:
            with self.subTest(data=str(data)[:40]):
                with self.assertRaises(ValueError):
                    analyze_pose_data(data)


class TestCommandLine(unittest.TestCase):

    def setUp(self):
        self.folder = tempfile.TemporaryDirectory()
        self.addCleanup(self.folder.cleanup)

    def write_json(self, name, data):
        path = os.path.join(self.folder.name, name)
        with open(path, "w", encoding="utf-8") as file:
            json.dump(data, file)
        return path

    def run_main(self, args):
        out, err = io.StringIO(), io.StringIO()

        with contextlib.redirect_stdout(out), contextlib.redirect_stderr(err):
            code = main(args)

        return code, out.getvalue(), err.getvalue()

    def test_prints_the_assessment_as_json(self):
        path = self.write_json("pose.json", {"fps": 30, "frames": straight_run()})

        code, out, _ = self.run_main([path, "--sport", "Cricket"])

        self.assertEqual(code, 0)
        result = json.loads(out)
        self.assertEqual(result["sport"], "Cricket")
        self.assertIn("performanceLevel", result)

    def test_writes_to_an_output_file(self):
        path = self.write_json("pose.json", {"fps": 30, "frames": straight_run()})
        output = os.path.join(self.folder.name, "result.json")

        code, out, _ = self.run_main([path, "--output", output])

        self.assertEqual(code, 0)
        self.assertEqual(out, "")
        with open(output, "r", encoding="utf-8") as file:
            self.assertIn("overallScore", json.load(file))

    def test_missing_file(self):
        code, _, err = self.run_main([os.path.join(self.folder.name, "nope.json")])

        self.assertEqual(code, 1)
        self.assertIn("file not found", err)

    def test_invalid_json(self):
        path = os.path.join(self.folder.name, "bad.json")
        with open(path, "w", encoding="utf-8") as file:
            file.write("{not json")

        code, _, err = self.run_main([path])

        self.assertEqual(code, 1)
        self.assertIn("invalid JSON", err)

    def test_invalid_pose_data_and_sport(self):
        path = self.write_json("bad.json", {"fps": 30, "frames": []})
        code, _, err = self.run_main([path])
        self.assertEqual(code, 1)
        self.assertIn("frames", err)

        good = self.write_json("good.json", {"fps": 30, "frames": straight_run()})
        code, _, err = self.run_main([good, "--sport", "Chess"])
        self.assertEqual(code, 1)
        self.assertIn("Unsupported sport", err)


if __name__ == "__main__":
    unittest.main()