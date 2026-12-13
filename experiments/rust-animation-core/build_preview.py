"""Build an offline HTML preview from genuine Rust CSV stdout."""
import csv
import json
import math
import sys
from pathlib import Path

def build(source, destination):
    with open(source, newline="", encoding="utf-8") as stream:
        rows = list(csv.DictReader(stream))
    if len(rows) != 49:
        raise ValueError("expected 49 samples, including endpoints")
    frames = []
    for i, row in enumerate(rows):
        frame = int(row["frame"])
        t, x, y = (float(row[key]) for key in ("time_seconds", "x", "y"))
        if frame != i or not all(map(math.isfinite, (t, x, y))):
            raise ValueError("invalid frame")
        if abs(t - i / 24) > 0.000001:
            raise ValueError("invalid frame clock")
        if not (0 <= x <= 200) or y != 0 or (frames and x < frames[-1]["x"]):
            raise ValueError("invalid movement")
        frames.append({"time": t, "x": x, "y": y})
    if [frames[i]["x"] for i in (0, 24, 48)] != [0, 100, 200]:
        raise ValueError("incorrect keyframe positions")
    template = Path(__file__).with_name("preview.template.html").read_text(encoding="utf-8")
    if template.count("__RUST_FRAMES__") != 1:
        raise ValueError("invalid template")
    Path(destination).write_text(template.replace("__RUST_FRAMES__", json.dumps(frames, allow_nan=False)), encoding="utf-8")

if __name__ == "__main__":
    build(*sys.argv[1:])
