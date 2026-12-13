"""Embed the validated Rust frame data in the offline editor."""
from pathlib import Path
import json,sys
def build(source,destination):
    html=Path(source).read_text(encoding="utf-8")
    data=json.loads(html.split("const data=",1)[1].split(";\nconst clips=",1)[0])
    assert len(data["shots"])==289
    assert all(len(data["clips"][name])==97 for name in ("hello","walk","party"))
    template=Path(__file__).with_name("editor.template.html").read_text(encoding="utf-8")
    assert template.count("__EDITOR_DATA__")==1
    Path(destination).write_text(template.replace("__EDITOR_DATA__",json.dumps(data,allow_nan=False)),encoding="utf-8")
if __name__=="__main__": build(*sys.argv[1:])
