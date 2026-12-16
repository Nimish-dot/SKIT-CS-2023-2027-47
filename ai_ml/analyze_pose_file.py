"""Assess an athlete from a JSON file of pose keypoints.

Usage:
    python analyze_pose_file.py pose.json
    python analyze_pose_file.py pose.json --sport Cricket
    python analyze_pose_file.py pose.json --sport Cricket --output result.json

Input file format:
    {
      "fps": 30,
      "sport": "Cricket",            (optional, --sport overrides it)
      "frames": [
        {
          "left_shoulder": [0.45, 0.30],
          "right_shoulder": [0.55, 0.30],
          "left_hip": [0.46, 0.50],
          "right_hip": [0.54, 0.50]
        },
        ...
      ]
    }

Coordinates are normalized image coordinates (0 to 1), as produced by MediaPipe.
The result is printed as JSON (or written to --output), so the backend can
call this script and read the assessment.
"""

import argparse
import json
import sys

from assessment import assess_from_pose


def analyze_pose_data(data: dict, sport: str | None = None) -> dict:
    """Validate pose data loaded from JSON and return the assessment."""

    if not isinstance(data, dict):
        raise ValueError("Pose data must be a JSON object")

    if "fps" not in data:
        raise ValueError("Pose data must contain 'fps'")

    frames = data.get("frames")

    if not isinstance(frames, list) or not frames:
        raise ValueError("Pose data must contain a non-empty 'frames' list")

    chosen_sport = sport if sport is not None else data.get("sport")

    return assess_from_pose(frames, data["fps"], sport=chosen_sport)


def main(argv=None) -> int:
    parser = argparse.ArgumentParser(
        description="Assess an athlete from a JSON file of pose keypoints."
    )
    parser.add_argument("input", help="path to the pose JSON file")
    parser.add_argument("--sport", help="sport name (for example Cricket)")
    parser.add_argument("--output", help="write the result to this file")

    args = parser.parse_args(argv)

    try:
        with open(args.input, "r", encoding="utf-8") as file:
            data = json.load(file)

        result = analyze_pose_data(data, sport=args.sport)
    except FileNotFoundError:
        print("Error: file not found: " + args.input, file=sys.stderr)
        return 1
    except json.JSONDecodeError as error:
        print("Error: invalid JSON: " + str(error), file=sys.stderr)
        return 1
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