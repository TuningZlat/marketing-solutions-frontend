"""Offline smoke checks for the static homepage. No dependencies."""
from html.parser import HTMLParser
from pathlib import Path
import re
import shutil
import subprocess
from urllib.parse import urlsplit, unquote

ROOT = Path(__file__).resolve().parents[1]
ASSETS = ROOT / "assets"
paths = set()
errors = []
ids = set()
anchors = set()


def check_url(raw, parent=ROOT):
    url = urlsplit(raw.strip())
    if url.scheme or url.netloc:
        return
    if not url.path:
        if url.fragment and parent == ROOT:
            anchors.add(url.fragment)
        return
    base = ROOT if url.path.startswith("/") else parent
    file = (base / unquote(url.path.lstrip("/"))).resolve()
    if ROOT not in file.parents or not file.is_file() or file.stat().st_size == 0:
        errors.append(f"Missing or invalid file: {raw} in {parent.relative_to(ROOT)}")
    else:
        paths.add(file)


def check_css(text, parent):
    for match in re.finditer(r"""url\(\s*['"]?([^'")]+)['"]?\s*\)""", text, re.I):
        check_url(match[1], parent)


class Page(HTMLParser):
    def handle_starttag(self, tag, attrs):
        for key, value in attrs:
            if not value:
                continue
            if key == "id":
                ids.add(value)
            elif key in ("src", "href", "poster", "data-src"):
                check_url(value)
            elif key in ("srcset", "imagesrcset"):
                for src in value.split(","):
                    check_url(src.strip().split()[0])
            elif key == "style":
                check_css(value, ROOT)


page = Page()
page.feed((ROOT / "index.html").read_text(encoding="utf-8"))
page.close()
for anchor in sorted(anchors - ids):
    errors.append(f"Missing anchor: #{anchor}")
for file in sorted(ASSETS.rglob("*.css")):
    check_css(file.read_text(encoding="utf-8"), file.parent)

scripts = sorted(ASSETS.rglob("*.js"))
node = shutil.which("node")
if node:
    for script in scripts:
        if subprocess.run([node, "--check", str(script)]).returncode:
            errors.append(f"JS syntax: {script.name}")
else:
    print("Node.js is unavailable. Skipped JavaScript syntax checks.")
if errors:
    raise SystemExit("\n".join(errors))
print(f"OK: {len(paths)} referenced files, {len(anchors)} anchors, "
      f"{len(scripts) if node else 0} JavaScript syntax checks.")
