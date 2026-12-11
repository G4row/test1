#!/usr/bin/env python3
"""Builds WSK-training.html: the Training module (Sector check) of the WSK Toolbox as ONE html file.

Same code as the toolbox (sector/index.html + core/schema.js, store.js, apps.js, menu.js, rain.js, plan.js),
with tools/training/glue.js instead of core/bridge.js. It signs in with the master Excel and saves
the same master Excel, so the file goes back into the toolbox as it is.
Fonts (JetBrains Mono, VT323) are put inside, so it also looks right without internet.
Run from the repo folder:  python3 tools/build_training_html.py [out.html]
"""
import base64
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
OUT = Path(sys.argv[1]) if len(sys.argv) > 1 else ROOT / "WSK-training.html"


def read(p):
    return (ROOT / p).read_text(encoding="utf-8")


def inline(code, name):
    assert "</script" not in code.lower(), name + " contains </script"
    return "<script>/* ---- " + name + " ---- */\n" + code + "\n</script>"


def font(path, family, extra=""):
    b64 = base64.b64encode((ROOT / path).read_bytes()).decode("ascii")
    return '@font-face { font-family: "%s"; src: url(data:font/ttf;base64,%s) format("truetype"); %sfont-display: swap; }' % (family, b64, extra)


html = read("sector/index.html")

# 1. the toolbox scripts, inline (bridge.js -> glue.js)
head_old = """<!-- WSK Toolbox: one sign-in, opening animation, data in the master Excel -->
<script src="../core/schema.js"></script>
<script src="../core/store.js"></script>
<script src="../core/apps.js"></script>
<script src="../core/rain.js"></script>
<script src="../core/menu.js"></script>
<script src="../core/bridge.js" data-app="sector"></script>"""
assert head_old in html, "sector/index.html head changed"
menu = read("core/menu.js")
ff = "'@font-face{font-family:\"WSKT Mono\";src:url(\"' + ROOT + 'fonts/JetBrainsMono.ttf\") format(\"truetype\");font-weight:100 800;font-display:swap}' +"
assert ff in menu, "menu.js font-face changed"
menu = menu.replace(ff, "")                      # the fonts are inside this file
head_new = "<!-- WSK Training: one file. Same Training and master Excel as the WSK Toolbox (built by tools/build_training_html.py) -->\n" + "\n".join([
    inline(read("core/schema.js"), "core/schema.js"),
    inline(read("core/store.js"), "core/store.js"),
    inline(read("core/apps.js"), "core/apps.js"),
    inline(read("core/rain.js"), "core/rain.js"),
    inline(menu, "core/menu.js"),
    inline(read("tools/training/glue.js"), "tools/training/glue.js"),
])
html = html.replace(head_old, head_new)

# 1b. the floor plan (core/plan.js, shared with Heat map and Forklift routes [2]), inline
plan_tag = '<script src="../core/plan.js"></script>'
assert plan_tag in html, "sector/index.html: core/plan.js tag missing"
html = html.replace(plan_tag, "<script>\n" + read("core/plan.js").rstrip("\n") + "\n</script>", 1)

# 2. fonts inside instead of Google Fonts
imp = '@import url("https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;500;700&family=VT323&display=swap");'
assert imp in html, "font import changed"
html = html.replace(imp, font("fonts/JetBrainsMono.ttf", "JetBrains Mono", "font-weight: 100 800; ") + "\n" + font("fonts/VT323.ttf", "VT323"))

# 3. title + header note
html = html.replace("<title>WSK · Sector check</title>", "<title>WSK · Training</title>", 1)
html = html.replace("  WSK · Sector check — one self-contained file (no server needed).",
                    "  WSK · Training — one self-contained file (no server needed). Sign in with the master Excel of the WSK Toolbox;\n"
                    "  ≡ → [SAVE EXCEL] saves the same master Excel (all sheets), so it opens in the toolbox again.\n"
                    "  The Training below is the toolbox's sector/index.html.", 1)

OUT.write_text(html, encoding="utf-8")
print("saved", OUT, round(OUT.stat().st_size / 1024), "KB")
