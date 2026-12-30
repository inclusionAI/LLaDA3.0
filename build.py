"""Build the standalone report with Python 3. No network access required."""
import base64
import re
import sys
from pathlib import Path

root = Path(__file__).resolve().parent
output = Path(sys.argv[1] if len(sys.argv) > 1 else "dist/LLaDA-Hybrid-Report.html")
if output.resolve() == root / "index.html":
    raise SystemExit("Choose a different path from the source index.html")

def stylesheet(match):
    path = root / match[1]
    css = path.read_text(encoding="utf-8")
    def font(url):
        data = (path.parent / url[1]).read_bytes()
        return "url(data:font/woff2;base64," + base64.b64encode(data).decode() + ")"
    css = re.sub(r"url\((\.\./fonts/[\w-]+\.woff2)\)", font, css)
    return "<style>\n" + css + "\n</style>"

def script(match):
    return "<script>\n" + (root / match[1]).read_text(encoding="utf-8") + "</script>"

html = (root / "index.html").read_text(encoding="utf-8")
html = re.sub(r'<link rel="stylesheet" href="(static/css/[^"]+)">', stylesheet, html)
# Decode embedded video before the page initializes the language switch.
html = html.replace('<script src=', '<script src="static/js/inline-video.js"></script>\n<script src=', 1)
html = re.sub(r'<script src="(static/js/[^"]+)"></script>', script, html)
images = ["static/img/inclusion-ai-logo-black.png", "static/img/logoinclusionai.png"]
images.extend(str(p.relative_to(root)) for p in (root / "prompts/creation").glob("*.png"))
for logo in images:
    encoded = base64.b64encode((root / logo).read_bytes()).decode("ascii")
    html = html.replace(f'src="{logo}"', f'src="data:image/png;base64,{encoded}"')
def demo_asset(match):
    path = root / match[1]
    if path.suffix == ".mp4":
        return base64.b64encode(path.read_bytes()).decode("ascii")
    mime = {".jpg": "image/jpeg", ".png": "image/png"}[path.suffix]
    return "data:" + mime + ";base64," + base64.b64encode(path.read_bytes()).decode("ascii")

html = re.sub(r' (src|data-en-src)="(static/demos/[a-z]+(?:-en)?\.mp4)"',
              r' data-inline-\1="\2"', html)
# Keep the replay prompts available offline, including the translated versions.
def embed_prompt(match):
    data = base64.b64encode((root / match[2]).read_bytes()).decode('ascii')
    return f' data-inline-{match[1]}="{data}"'

html = re.sub(r' (href|data-en-href)="(prompts/(?:zh-CN|en)/[a-z]+\.txt)"', embed_prompt, html)
assets = re.compile(r'(static/demos/[a-z]+(?:-en)?\.(?:jpg|png|mp4))')
licenses = [root / "static/css/UBTree-LICENSE.txt", root / "static/fonts/OFL.txt"]
notice = "\n".join(path.read_text(encoding="utf-8") for path in licenses)
# Embedded code samples also contain closing head tags.
html = html.replace("</head>", "<!--\n" + notice + "\n-->\n</head>", 1)
output.parent.mkdir(parents=True, exist_ok=True)
# Stream the two video editions into the document one asset at a time.
with output.open("w", encoding="utf-8") as out:
    pos = 0
    for match in assets.finditer(html):
        out.write(html[pos:match.start()])
        out.write(demo_asset(match))
        pos = match.end()
    out.write(html[pos:])
