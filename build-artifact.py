"""Bundle Split Second into one self-contained HTML file.

The claude.ai Artifact host serves a strict CSP that blocks every
external request, and wraps the file in its own doctype/head/body.
So the output has no document tags of its own, and carries the
stylesheet, the webfonts and all six scripts inline.

    python build-artifact.py

Writes dist/split-second.html. Regenerate fonts-inline.css with
fetch-fonts.py if the typefaces ever change.
"""
import pathlib
import re
import sys

HERE = pathlib.Path(__file__).parent
DIST = HERE / "dist"

SCRIPTS = [
    "data-banks.js",
    "data-generators.js",
    "store.js",
    "achievements.js",
    "quiz.js",
    "app.js",
]


def read(name):
    path = HERE / name
    if not path.exists():
        sys.exit(f"missing {name}")
    return path.read_text(encoding="utf-8")


# The bundle cannot declare its own encoding: <meta charset> only counts
# inside <head>, which the host owns. A browser that guesses latin-1 would
# mangle every em dash, accent and emoji. So the output is pure ASCII, and
# the encoding stops mattering.

def js_ascii(text):
    """Non-ASCII -> \\uXXXX, valid in JS strings, templates and comments."""
    out = []
    for ch in text:
        code = ord(ch)
        if code < 128:
            out.append(ch)
        elif code > 0xFFFF:                      # astral: emoji
            code -= 0x10000
            out.append(f"\\u{0xD800 + (code >> 10):04X}"
                       f"\\u{0xDC00 + (code & 0x3FF):04X}")
        else:
            out.append(f"\\u{code:04X}")
    return "".join(out)


def html_ascii(text):
    """Non-ASCII -> numeric character reference."""
    return "".join(c if ord(c) < 128 else f"&#{ord(c)};" for c in text)


def css_ascii(text):
    """Only comments carry non-ASCII here, so fold them down to ASCII."""
    folded = text.translate(str.maketrans({
        "─": "-", "═": "=", "—": "-", "‘": "'",
        "’": "'", "“": '"', "”": '"',
    }))
    return "".join(c for c in folded if ord(c) < 128)


def main():
    html = read("index.html")

    # The pre-paint theme script lives in <head>; carry it over so the
    # palette is still correct on the very first frame.
    head_script = re.search(r"<script>(.*?)</script>", html, re.S).group(1).strip()

    # Body markup, minus the <script src> tags the bundle replaces.
    body = re.search(r"<body>(.*?)</body>", html, re.S).group(1)
    body = re.sub(r'\s*<script src="[^"]+"></script>', "", body).strip()

    fonts = read("fonts-inline.css")
    styles = read("styles.css")

    parts = [
        html_ascii("<title>Split Second — Quiz Arena</title>"),
        "",
        "<style>",
        "/* Webfonts inlined as data URIs: the Artifact CSP blocks font CDNs. */",
        css_ascii(fonts),
        "",
        css_ascii(styles),
        "</style>",
        "",
        f"<script>\n{js_ascii(head_script)}\n</script>",
        "",
        html_ascii(body),
        "",
    ]
    # Kept as separate blocks, in load order, so scope behaves exactly
    # as it does when the files are served individually.
    for name in SCRIPTS:
        parts.append(f"<script>\n/* -- {name} -- */\n{js_ascii(read(name))}</script>")

    out = "\n".join(parts) + "\n"

    DIST.mkdir(exist_ok=True)
    target = DIST / "split-second.html"
    target.write_text(out, encoding="utf-8")

    # A stray document tag would nest inside the host's own skeleton.
    # Word-boundary match, so <header> is not mistaken for <head>.
    stray = re.search(r"<\s*/?\s*(!doctype|html|head|body)\b", out, re.I)
    if stray:
        line = out[:stray.start()].count("\n") + 1
        sys.exit(f"ERROR: document tag {stray.group(0)!r} at line {line}")

    bad = [(i + 1, c) for i, c in enumerate(out) if ord(c) > 127]
    if bad:
        sys.exit(f"ERROR: {len(bad)} non-ASCII chars survived, first {bad[0]}")

    print(f"  {target}")
    print(f"  {len(out)/1024:.0f} KB  ({len(SCRIPTS)} scripts, "
          f"{len(fonts)/1024:.0f} KB fonts, pure ASCII)")


main()
