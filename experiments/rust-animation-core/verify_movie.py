"""Independently decode and verify exported movies, not merely file existence."""
import array,hashlib,json,math,subprocess,sys
from pathlib import Path
def call(*args): return subprocess.check_output(args)
def verify(path,width,height):
    info=json.loads(call("ffprobe","-v","error","-show_streams","-show_format","-count_frames","-of","json",str(path)))
    v=next(s for s in info["streams"] if s["codec_type"]=="video")
    a=next(s for s in info["streams"] if s["codec_type"]=="audio")
    assert (v["width"],v["height"],v["codec_name"])==(width,height,"h264")
    assert v["avg_frame_rate"]=="24/1" and int(v["nb_read_frames"])==288
    assert a["codec_name"]=="aac" and abs(float(a["duration"])-12)<.1
    assert abs(float(info["format"]["duration"])-12)<.1
    # Decode the whole movie and soundtrack; examine each story section.
    subprocess.run(["ffmpeg","-v","error","-xerror","-i",str(path),"-f","null","-"],check=True)
    raw=call("ffmpeg","-v","error","-i",str(path),"-map","0:a:0","-ac","1","-ar","22050","-f","s16le","-")
    samples=array.array("h");samples.frombytes(raw)
    if sys.byteorder!="little":samples.byteswap()
    assert len(samples)>=22050*11.9
    rms=[]
    for start in [0,4,8]:
        chunk=samples[start*22050:(start+4)*22050]
        rms.append(round(math.sqrt(sum(v*v for v in chunk)/len(chunk)),1))
    assert all(v>100 for v in rms)
    hashes=[]
    for t in [1,5,9]:
        image=call("ffmpeg","-v","error","-ss",str(t),"-i",str(path),"-frames:v","1","-vf","scale=160:90","-f","rawvideo","-pix_fmt","rgb24","-")
        assert len(image)==160*90*3
        assert len(set(image))>20
        hashes.append(hashlib.sha256(image).hexdigest())
    assert len(set(hashes))==3
    return dict(file=path.name,resolution=[width,height],fps=24,decoded_frames=288,duration=float(info["format"]["duration"]),audio_rms=rms,scene_hashes=hashes,sha256=hashlib.sha256(path.read_bytes()).hexdigest())
if __name__=="__main__":
    out=Path("rust-preview")
    results=[verify(out/f"pip-pop-{label}.mp4",w,h) for label,w,h in [("1080p",1920,1080),("720p",1280,720)]]
    thumb=out/"pip-pop-thumbnail.png"
    assert thumb.read_bytes().startswith(b"\x89PNG\r\n\x1a\n")
    (out/"movie-verification.json").write_text(json.dumps(results,indent=2),encoding="utf-8")
    print(json.dumps(results,indent=2))
