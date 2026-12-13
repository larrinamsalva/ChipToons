"""Build a standalone cartoon from Rust actor and shot CSV."""
import csv,json,math,sys
from pathlib import Path
def build(duo,story,destination):
    clips={name:[] for name in ("hello","walk","party")}
    fields=("x","lift","left_foot","right_foot","left_up","right_up","left_arm","right_arm","eyes","mouth","tilt")
    with open(duo,encoding="utf-8",newline="") as stream:
        for row in csv.DictReader(stream):
            if row["scene"] not in clips: continue
            clip=clips[row["scene"]]
            frame,actor=int(row["frame"]),int(row["actor"])
            pose={key:float(row[key]) for key in fields}
            if not all(map(math.isfinite,pose.values())): raise ValueError("invalid pose")
            if actor==0 and frame==len(clip): clip.append([pose])
            elif actor==1 and frame==len(clip)-1 and len(clip[-1])==1: clip[-1].append(pose)
            else: raise ValueError("actor order")
    if any(len(c)!=97 or any(len(f)!=2 for f in c) for c in clips.values()): raise ValueError("missing poses")
    shots=[]
    with open(story,encoding="utf-8",newline="") as stream:
        for row in csv.DictReader(stream):
            frame=int(row["frame"])
            s={k:int(row[k]) for k in ("scene","local","cue")}
            s.update({k:float(row[k]) for k in ("center","zoom","fade")})
            scene=min(frame//96,2)
            if frame!=len(shots) or s["scene"]!=scene or s["local"]!=frame-scene*96: raise ValueError("invalid clock")
            if not (1<=s["cue"]<=6 and 100<=s["center"]<=230 and 1<=s["zoom"]<=1.2 and 0<=s["fade"]<=1): raise ValueError("shot bounds")
            shots.append(s)
    if len(shots)!=289: raise ValueError("missing shots")
    template=Path(__file__).with_name("story.template.html").read_text(encoding="utf-8")
    if template.count("__RUST_STORY__")!=1: raise ValueError("invalid template")
    Path(destination).write_text(template.replace("__RUST_STORY__",json.dumps(dict(clips=clips,shots=shots),allow_nan=False)),encoding="utf-8")
if __name__=="__main__": build(*sys.argv[1:])
