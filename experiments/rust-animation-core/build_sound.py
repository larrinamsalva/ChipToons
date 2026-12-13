"""Generate original offline music/effects and two eSpeak NG character voices."""
import base64,csv,json,math,random,shutil,struct,subprocess,sys,tempfile,wave
from pathlib import Path
RATE=22050
N=RATE*12
LINES=["Hello, Pop!","Let's go exploring!","Look at all the trees!","Adventures are better together.","We did it!","Hooray for friendship!"]
def wav_bytes(samples,path):
    with wave.open(str(path),"wb") as w:
        w.setparams((1,2,RATE,0,"NONE","not compressed"))
        w.writeframes(struct.pack("<"+"h"*len(samples),*(round(max(-1,min(1,v))*32767) for v in samples)))
    return base64.b64encode(path.read_bytes()).decode("ascii")
def add(track,start,signal):
    for i,v in enumerate(signal):
        if 0<=start+i<len(track): track[start+i]+=v
def tone(freq,duration,amp,kind=0):
    n=int(duration*RATE)
    return [amp*min(1,i/110)*math.exp(-4*i/max(1,n))* (math.sin(2*math.pi*freq*i/RATE)+(0.22*math.sin(4*math.pi*freq*i/RATE) if kind else 0)) for i in range(n)]
def speech(line,who,path):
    engine=shutil.which("espeak-ng")
    if not engine: raise RuntimeError("Install espeak-ng to generate offline voices")
    subprocess.run([engine,"-v","en-us","-p", "66" if who==0 else "35","-s","190","-w",str(path),line],check=True)
    with wave.open(str(path),"rb") as w:
        assert w.getnchannels()==1 and w.getsampwidth()==2
        rate=w.getframerate()
        raw=struct.unpack("<"+"h"*w.getnframes(),w.readframes(w.getnframes()))
    if not raw: raise ValueError("empty speech")
    # Fit each line into its two-second cue; only compress if necessary.
    length=min(int(len(raw)*RATE/rate),int(1.78*RATE))
    peak=max(1,max(abs(v) for v in raw))
    samples=[]
    for i in range(length):
        pos=i*(len(raw)-1)/max(1,length-1)
        j=int(pos); f=pos-j
        v=(raw[j]*(1-f)+raw[min(j+1,len(raw)-1)]*f)/peak
        samples.append(.65*v*min(1,i/110,(length-1-i)/220))
    return samples
def build(story,destination):
    out=Path(destination).parent
    voices=[0.0]*N; music=[0.0]*N; effects=[0.0]*N
    with tempfile.TemporaryDirectory() as tmp:
        for cue,line in enumerate(LINES):
            add(voices,int((cue*2+.08)*RATE),speech(line,cue%2,Path(tmp)/"voice.wav"))
    # Original eight-note melody, soft plucks and bass.
    melody=[72,76,79,76,74,77,81,77,72,76,79,84,81,79,76,74]
    for beat in range(24):
        f=440*2**((melody[beat%len(melody)]-69)/12)
        add(music,int(beat*.5*RATE),tone(f,.40,.18,1))
        if beat%2==0: add(music,int(beat*.5*RATE),tone(f/4,.65,.12))
    rng=random.Random(17)
    # Swing feet land on the half-second marks of the four-second walk.
    for step in range(8):
        add(effects,int((4+.5*step)*RATE),[.22*(.7*rng.uniform(-1,1)+.3*math.sin(2*math.pi*110*i/RATE))*math.exp(-6*i/(RATE*.12)) for i in range(int(RATE*.12))])
    for t,f in [(0.45,680),(2.4,810),(8.5,880),(9,1040),(10,1320),(11,1040)]:
        add(effects,int(t*RATE),tone(f,.16,.25,1))
    stems={}
    for name,samples in [("voice",voices),("music",music),("effects",effects)]:
        if not any(abs(v)>.01 for v in samples): raise ValueError("silent stem")
        if max(abs(v) for v in samples)>1: raise ValueError("clipped stem")
        stems[name]=wav_bytes(samples,out/("pip-pop-"+name+".wav"))
    # 24 fps mouth opening from actual speech RMS, with silent gaps closed.
    mouths=[]
    for frame in range(289):
        lo=round(frame*RATE/24);hi=min(N,round((frame+1)*RATE/24))
        chunk=voices[lo:hi]
        rms=math.sqrt(sum(v*v for v in chunk)/max(1,len(chunk)))
        mouths.append(round(min(1,rms*7),3))
    if max(mouths)<.2: raise ValueError("missing mouth cues")
    html=Path(story).read_text(encoding="utf-8")
    template=Path(__file__).with_name("sound.template.html").read_text(encoding="utf-8")
    marker="const data="
    payload=html.split(marker,1)[1].split(";\nconst clips=",1)[0]
    data=json.loads(payload)
    data.update(audio=stems,mouths=mouths)
    if template.count("__SOUND_STORY__")!=1: raise ValueError("invalid template")
    Path(destination).write_text(template.replace("__SOUND_STORY__",json.dumps(data,allow_nan=False)),encoding="utf-8")
if __name__=="__main__": build(*sys.argv[1:])
