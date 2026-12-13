"""Package the movie viewer with offline download payloads."""
import base64,json
from pathlib import Path
FILES={"pip-pop-720p.mp4":"video/mp4","pip-pop-1080p.mp4":"video/mp4","pip-pop-thumbnail.png":"image/png","movie-verification.json":"application/json"}
def build():
    out=Path("rust-preview")
    template=Path(__file__).with_name("movie.html").read_text(encoding="utf-8")
    if template.count("__MOVIE_DOWNLOADS__")!=1:
        raise ValueError("invalid movie viewer template")
    payload={}
    for name,mime in FILES.items():
        raw=(out/name).read_bytes()
        if not raw: raise ValueError("empty download: "+name)
        payload[name]={"mime":mime,"base64":base64.b64encode(raw).decode("ascii")}
    (out/"movie.html").write_text(template.replace("__MOVIE_DOWNLOADS__",json.dumps(payload)),encoding="utf-8")
if __name__=="__main__":build()
