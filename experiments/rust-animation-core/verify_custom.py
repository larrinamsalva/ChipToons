"""Verify custom MP4 against its actual saved project and generated soundtrack."""
import array, hashlib, json, math, subprocess, sys, wave
from pathlib import Path
def verify(out,quality):
    p=json.loads((out/"project.json").read_text(encoding="utf-8"))
    seconds=sum(s["duration"] for s in p["scenes"])
    expected=seconds*24
    path=out/f"cartoon-{quality}.mp4"
    w,h=(1920,1080) if quality=="1080p" else (1280,720)
    info=json.loads(subprocess.check_output(["ffprobe","-v","error","-show_streams","-show_format","-count_frames","-of","json",str(path)]))
    v=next(s for s in info["streams"] if s["codec_type"]=="video")
    a=next(s for s in info["streams"] if s["codec_type"]=="audio")
    assert (v["width"],v["height"],v["codec_name"])==(w,h,"h264")
    assert v["avg_frame_rate"]=="24/1" and int(v["nb_read_frames"])==expected
    assert a["codec_name"]=="aac" and abs(float(a["duration"])-seconds)<.1
    assert abs(float(info["format"]["duration"])-seconds)<.1
    subprocess.run(["ffmpeg","-v","error","-xerror","-i",str(path),"-f","null","-"],check=True)
    audio=json.loads((out/"audio-cues.json").read_text(encoding="utf-8"))
    assert len(audio["mouths"])==expected and len(audio["cues"])==2*len(p["scenes"])
    cursor=0
    for scene in p["scenes"]:
        for i,key in enumerate(("a","b")):
            cue=audio["cues"].pop(0)
            assert cue["character"]==i and cue["text"]==scene[key]
            assert cue["start"]==cursor+i*scene["duration"]/2
            if scene[key].strip(): assert cue["spoken_samples"]>0
        cursor+=scene["duration"]
    raw=subprocess.check_output(["ffmpeg","-v","error","-i",str(path),"-map","0:a:0","-ac","1","-ar","22050","-f","s16le","-"])
    samples=array.array("h");samples.frombytes(raw)
    if sys.byteorder!="little":samples.byteswap()
    assert len(samples)>=22050*(seconds-.1)
    rms=math.sqrt(sum(v*v for v in samples)/len(samples))
    assert rms>100
    report=dict(title=p["title"],file=path.name,resolution=[w,h],decoded_frames=expected,duration=seconds,audio_rms=round(rms,1),sha256=hashlib.sha256(path.read_bytes()).hexdigest())
    (out/"verification.json").write_text(json.dumps(report,indent=2),encoding="utf-8")
    print(json.dumps(report,indent=2))
if __name__=="__main__":verify(Path(sys.argv[1]),sys.argv[2])
