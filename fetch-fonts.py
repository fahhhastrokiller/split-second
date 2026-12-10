"""Fetch Google Fonts woff2 (latin subset) and emit CSS with data: URIs.

The Artifact CSP blocks font CDNs, so the faces have to travel inside
the page. We keep only the `latin` @font-face blocks to stay small.
"""
import base64
import re
import sys
import urllib.request

UA = ("Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 "
      "(KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36")

URL = ("https://fonts.googleapis.com/css2"
       "?family=Bricolage+Grotesque:opsz,wght@12..96,600;12..96,800"
       "&family=DM+Mono:wght@400;500"
       "&family=Instrument+Sans:wght@400;500;600"
       "&display=swap")


def get(url, binary=False):
    req = urllib.request.Request(url, headers={"User-Agent": UA})
    with urllib.request.urlopen(req, timeout=60) as r:
        return r.read() if binary else r.read().decode("utf-8")


def main():
    css = get(URL)

    # Split into @font-face blocks, each preceded by a /* subset */ comment.
    blocks = re.findall(r"/\*\s*([\w\-\[\]]+)\s*\*/\s*(@font-face\s*\{[^}]*\})", css)
    if not blocks:
        print("No @font-face blocks parsed", file=sys.stderr)
        sys.exit(1)

    # A variable font is served as one file for every requested weight,
    # so group by URL and emit a single face with a weight range.
    groups = {}
    order = []
    for subset, block in blocks:
        if subset != "latin":
            continue
        m = re.search(r"url\((https://[^)]+\.woff2)\)", block)
        if not m:
            continue
        url = m.group(1)
        fam = re.search(r"font-family:\s*'([^']+)'", block).group(1)
        wgt = int(re.search(r"font-weight:\s*(\d+)", block).group(1))
        if url not in groups:
            groups[url] = {"fam": fam, "block": block, "weights": []}
            order.append(url)
        groups[url]["weights"].append(wgt)

    out = []
    total = 0
    for url in order:
        g = groups[url]
        raw = get(url, binary=True)
        total += len(raw)
        b64 = base64.b64encode(raw).decode("ascii")

        lo, hi = min(g["weights"]), max(g["weights"])
        span = str(lo) if lo == hi else f"{lo} {hi}"
        print(f"  {g['fam']:<20} {span:<10} {len(raw)/1024:6.1f} KB", file=sys.stderr)

        block = g["block"].replace(url, f"data:font/woff2;base64,{b64}")
        block = re.sub(r"font-weight:\s*\d+;", f"font-weight: {span};", block)
        out.append(block)

    css_out = "\n".join(out)
    with open("fonts-inline.css", "w", encoding="utf-8") as f:
        f.write(css_out)

    print(f"\n  raw {total/1024:.1f} KB  ->  css {len(css_out)/1024:.1f} KB "
          f"({len(out)} faces)", file=sys.stderr)


main()
