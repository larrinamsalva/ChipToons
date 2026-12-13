"""Offline custom project speech and synchronized original soundtrack."""
import json, math, struct, subprocess, tempfile, wave, sys, shutil
from pathlib import Path
from build_sound import RATE, add, tone
def speech(line,who,seconds,path):
    if not line.strip(): return []
    engine=shutil.which("espeak-ng")
    if not engine: raise RuntimeError("eSpeak NG must be installed and on PATH")
    subprocess.run([engine,"-v","en-us","-p","66" if who==0 else "35","-s","190","-w",str(path),"--stdin"],input=line,text=True,encoding="utf-8",check=True)
    with wave.open(str(path),"rb") as w:
        if w.getnchannels()!=1 or w.getsampwidth()!=2: raise ValueError("unexpected speech format")
        rate=w.getframerate()
        raw=struct.unpack("<"+"h"*w.getnframes(),w.readframes(w.getnframes()))
    if not raw: raise ValueError("empty speech")
    length=min(int(len(raw)*RATE/rate),int((seconds-.16)*RATE))
    peak=max(1,max(abs(v) for v in raw))
    samples=[]
    for i in range(length):
        pos=i*(len(raw)-1)/max(1,length-1); j=int(pos);f=pos-j
        samples.append(.65*(raw[j]*(1-f)+raw[min(j+1,len(raw)-1)]*f)/peak*min(1,i/110,(length-1-i)/220))
    return samples
def build(project_file,out):
    project=json.loads(Path(project_file).read_text(encoding="utf-8"))
    scenes=project["scenes"]
    seconds=sum(s["duration"] for s in scenes)
    n=seconds*RATE; voice=[0.0]*n; music=[0.0]*n; fx=[0.0]*n
    start=0; cues=[]
    with tempfile.TemporaryDirectory() as tmp:
        for scene in scenes:
            half=scene["duration"]/2
            for who,key in enumerate(("a","b")):
                line=scene[key]; t=start+who*half
                signal=speech(line,who,half,Path(tmp)/"line.wav")
                add(voice,int((t+.08)*RATE),signal)
                cues.append(dict(start=t,end=t+half,character=who,text=line,spoken_samples=len(signal)))
            for step in range(8 if scene["action"]=="walk" else 2):
                count=8 if scene["action"]=="walk" else 2
                t=start+scene["duration"]*step/count
                add(fx,int(t*RATE),tone(110 if count==8 else 700+step*180,.10,.18,1))
            start+=scene["duration"]
    notes=[72,76,79,76,74,77,81,77]
    for beat in range(seconds*2):
        add(music,int(beat*.5*RATE),tone(440*2**((notes[beat%8]-69)/12),.38,.16,1))
    mixed=[.68*v+.28*m+.48*e for v,m,e in zip(voice,music,fx)]
    if max(map(abs,mixed))>1: raise ValueError("audio clipped")
    with wave.open(str(out/"soundtrack.wav"),"wb") as w:
        w.setparams((1,2,RATE,0,"NONE","not compressed"))
        w.writeframes(struct.pack("<"+"h"*n,*(round(v*32767) for v in mixed)))
    mouths=[]
    for frame in range(seconds*24):
        chunk=voice[round(frame*RATE/24):round((frame+1)*RATE/24)]
        mouths.append(round(min(1,7*math.sqrt(sum(v*v for v in chunk)/max(1,len(chunk)))),3))
    (out/"audio-cues.json").write_text(json.dumps(dict(cues=cues,mouths=mouths)),encoding="utf-8")
if __name__=="__main__":build(sys.argv[1],Path(sys.argv[2]))
