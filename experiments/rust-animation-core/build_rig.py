"""Validate genuine pose CSV and embed it in an offline preview."""
import csv
import json
import math
import sys
from pathlib import Path
def build(source,destination):
    clips = {name: [] for name in ("walk","jump","dance")}
    fields = ("x","lift","left_arm","right_arm","left_leg","right_leg","eyes","tilt","smile")
    with open(source, encoding="utf-8", newline="") as f:
        for row in csv.DictReader(f):
            frames = clips[row["action"]]
            i = int(row["frame"])
            pose = {key:float(row[key]) for key in fields}
            if i != len(frames) or not all(map(math.isfinite,pose.values())):
                raise ValueError("invalid pose sequence")
            if not (0 <= pose["x"] <= 200 and 0 <= pose["lift"] <= 48 and 0 < pose["eyes"] <= 1 and 1 <= pose["smile"] <= 1.6):
                raise ValueError("invalid pose bounds")
            frames.append(dict(pose,time=i/24))
    if any(len(frames)!=49 for frames in clips.values()):
        raise ValueError("missing frames")
    assert clips["walk"][-1]["x"] == 200
    assert clips["jump"][24]["lift"] == 48
    assert clips["walk"][18]["eyes"] < .2
    assert clips["dance"][4]["tilt"] > 7
    template=Path(__file__).with_name("rig.template.html").read_text(encoding="utf-8")
    if template.count("__RUST_POSES__")!=1:
        raise ValueError("invalid template")
    Path(destination).write_text(template.replace("__RUST_POSES__",json.dumps(clips,allow_nan=False)),encoding="utf-8")
if __name__=="__main__":
    build(*sys.argv[1:])
