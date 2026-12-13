"""Validate two-actor Rust scene data and build offline HTML."""
import csv,json,math,sys
from pathlib import Path
def build(source,destination):
    scenes={name:[] for name in ("walk","hello","party","happy","surprised","worried")}
    fields=("x","lift","left_foot","right_foot","left_up","right_up","left_arm","right_arm","eyes","mouth","tilt")
    with open(source,encoding="utf-8",newline="") as f:
        for row in csv.DictReader(f):
            frames=scenes[row["scene"]]
            frame,actor=int(row["frame"]),int(row["actor"])
            pose={key:float(row[key]) for key in fields}
            if not all(map(math.isfinite,pose.values())):
                raise ValueError("nonfinite pose")
            if not (0<=pose["x"]<=360 and 0<=pose["lift"]<=12 and 0<pose["eyes"]<=1.25 and -1<=pose["mouth"]<=1.5 and all(0<=pose[k]<=9 for k in ("left_up","right_up"))):
                raise ValueError("pose bounds")
            if actor==0 and frame==len(frames):
                frames.append([pose])
            elif actor==1 and frame==len(frames)-1 and len(frames[-1])==1:
                frames[-1].append(pose)
            else:
                raise ValueError("invalid actor/frame ordering")
    if any(len(clip)!=97 or any(len(frame)!=2 for frame in clip) for clip in scenes.values()):
        raise ValueError("missing scene data")
    for clip in scenes.values():
        for a,b in clip:
            if b["x"]-a["x"]<134:
                raise ValueError("actor spacing")
    template=Path(__file__).with_name("duo.template.html").read_text(encoding="utf-8")
    if template.count("__RUST_DUO__")!=1:
        raise ValueError("invalid template")
    Path(destination).write_text(template.replace("__RUST_DUO__",json.dumps(scenes,allow_nan=False)),encoding="utf-8")
if __name__=="__main__":
    build(*sys.argv[1:])
