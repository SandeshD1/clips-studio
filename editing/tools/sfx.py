#!/usr/bin/env python3
"""Search and download sound effects and music for edits.

Sources
  openverse  (default, no key) - api.openverse.org; indexes Freesound SFX,
             Jamendo music and Wikimedia Commons audio. Anonymous limit is
             100 req/min, 1000/day; set OPENVERSE_TOKEN for more.
  freesound  (optional)        - freesound.org APIv2 directly; needs a free
             API key in FREESOUND_API_KEY (https://freesound.org/apiv2/apply).

Every download is recorded in <out>/CREDITS.md and <out>/credits.json so
CC BY / BY-SA tracks can be attributed in the video description.

Examples
  python editing/tools/sfx.py search whoosh
  python editing/tools/sfx.py search "lofi chill" --music --max-seconds 240
  python editing/tools/sfx.py get whoosh --pick 1
  python editing/tools/sfx.py get "crowd cheer" --pick 1,3 --out editing/assets/sfx
  python editing/tools/sfx.py search "glitch" --source freesound
Stdlib only.
"""
from __future__ import annotations

import argparse
import json
import os
import re
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path

UA = "clips-studio-sfx/1.0"
OPENVERSE = "https://api.openverse.org/v1/audio/"
FREESOUND = "https://freesound.org/apiv2/search/text/"
DEFAULT_OUT = Path(__file__).resolve().parent.parent / "assets" / "sfx"


def _get(url: str, headers: dict | None = None, tries: int = 3) -> bytes:
    req = urllib.request.Request(url, headers={"User-Agent": UA, **(headers or {})})
    for attempt in range(tries):
        try:
            with urllib.request.urlopen(req, timeout=60) as r:
                return r.read()
        except urllib.error.HTTPError as e:
            if e.code != 429:
                raise
            m = re.search(rb"(\d+) seconds", e.read())
            wait = int(m.group(1)) if m else 5
            if wait > 60 or attempt == tries - 1:  # daily cap, not a burst: don't sit and wait
                sys.exit(f"Openverse rate limit hit; available again in ~{wait // 60} min. "
                         "Set OPENVERSE_TOKEN (see editing/README.md) for higher limits, "
                         "or use --source freesound with FREESOUND_API_KEY.")
            print(f"rate limited, retrying in {wait}s...", file=sys.stderr)
            time.sleep(wait)
    raise RuntimeError("unreachable")


def search_openverse(q: str, music: bool, n: int, commercial: bool,
                     max_s: float | None, source: str | None) -> list[dict]:
    # Openverse leaves `category` empty for Freesound, so filter by provider:
    # SFX live on Freesound + Wikimedia, music on Jamendo.
    params = {"q": q, "page_size": str(min(n, 50)),
              "source": source or ("jamendo" if music else "freesound,wikimedia_audio")}
    if commercial:
        params["license_type"] = "commercial"
    tok = os.environ.get("OPENVERSE_TOKEN")  # optional, raises rate limits
    hdr = {"Authorization": f"Bearer {tok}"} if tok else None
    data = json.loads(_get(OPENVERSE + "?" + urllib.parse.urlencode(params), hdr))
    out = []
    for r in data.get("results", []):
        dur = (r.get("duration") or 0) / 1000
        if max_s and dur > max_s:
            continue
        out.append({
            "title": r.get("title") or r["id"], "creator": r.get("creator") or "unknown",
            "license": f"CC {r['license'].upper()} {r.get('license_version') or ''}".strip()
            if r["license"] not in ("cc0", "pdm") else r["license"].upper(),
            "license_url": r.get("license_url"), "duration": round(dur, 2),
            "url": r["url"], "page": r.get("foreign_landing_url"),
            "provider": r.get("source"),
            "ext": re.sub(r"^mp3\d*$", "mp3", r.get("filetype") or "mp3"),  # Jamendo says "mp32"
        })
    return out


def _fs_license(url: str) -> str:
    # Freesound returns license URLs, e.g. .../publicdomain/zero/1.0/ or .../licenses/by/4.0/
    if "/zero/" in url:
        return "CC0"
    m = re.search(r"/licenses/([a-z-]+)/([\d.]+)", url)
    return f"CC {m.group(1).upper()} {m.group(2)}" if m else url


def search_freesound(q: str, n: int, commercial: bool, max_s: float | None) -> list[dict]:
    key = os.environ.get("FREESOUND_API_KEY")
    if not key:
        sys.exit("FREESOUND_API_KEY is not set (free key: https://freesound.org/apiv2/apply)")
    flt = []
    if max_s:
        flt.append(f"duration:[0 TO {max_s}]")
    if commercial:
        flt.append('license:("Creative Commons 0" OR "Attribution")')
    params = {"query": q, "page_size": str(min(n, 150)), "token": key,
              "fields": "id,name,username,license,duration,previews,url"}
    if flt:
        params["filter"] = " ".join(flt)
    data = json.loads(_get(FREESOUND + "?" + urllib.parse.urlencode(params)))
    return [{
        "title": r["name"], "creator": r["username"], "license": _fs_license(r["license"]),
        "license_url": r["license"],
        "duration": round(r["duration"], 2), "url": r["previews"]["preview-hq-mp3"],
        "page": r["url"], "provider": "freesound", "ext": "mp3",
    } for r in data.get("results", [])]


def do_search(a) -> list[dict]:
    if a.source == "freesound":
        return search_freesound(a.query, a.n, not a.any_license, a.max_seconds)
    src = None if a.source == "openverse" else a.source
    return search_openverse(a.query, a.music, a.n, not a.any_license, a.max_seconds, src)


def slug(s: str) -> str:
    return re.sub(r"[^a-z0-9]+", "-", s.lower()).strip("-")[:60] or "audio"


def record_credit(out: Path, item: dict, path: Path) -> None:
    cj = out / "credits.json"
    credits = json.loads(cj.read_text()) if cj.exists() else []
    credits = [c for c in credits if c["file"] != path.name] + [{"file": path.name, **item}]
    cj.write_text(json.dumps(credits, indent=2))
    lines = ["# Audio credits", "", "Paste the CC BY / BY-SA lines into the video description.", ""]
    for c in credits:
        lines.append(f'- `{c["file"]}`: "{c["title"]}" by {c["creator"]} ({c["provider"]}), '
                     f'{c["license"]} {c.get("license_url") or ""} {c.get("page") or ""}'.rstrip())
    (out / "CREDITS.md").write_text("\n".join(lines) + "\n")


def main() -> None:
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument("cmd", choices=["search", "get"])
    p.add_argument("query")
    p.add_argument("--music", action="store_true", help="search music instead of sound effects")
    p.add_argument("--source", default="openverse",
                   choices=["openverse", "freesound", "jamendo", "wikimedia_audio"],
                   help="openverse = Freesound+Wikimedia for SFX, Jamendo for --music; jamendo/"
                        "wikimedia_audio = only that provider via Openverse; freesound = Freesound API directly (needs key)")
    p.add_argument("-n", type=int, default=10, help="results to fetch (default 10)")
    p.add_argument("--max-seconds", type=float)
    p.add_argument("--any-license", action="store_true",
                   help="include non-commercial (NC/ND) licenses; default is commercial-safe only")
    p.add_argument("--pick", default="1", help="result numbers to download, e.g. 1 or 1,3 (get)")
    p.add_argument("--out", type=Path, default=DEFAULT_OUT)
    p.add_argument("--json", action="store_true", help="print results as JSON")
    a = p.parse_args()

    results = do_search(a)
    if a.cmd == "search":
        if a.json:
            print(json.dumps(results, indent=2))
            return
        for i, r in enumerate(results, 1):
            print(f"{i:>2}. {r['title'][:55]:<55} {r['duration']:>7.1f}s  {r['license']:<14} "
                  f"{r['creator'][:20]}  [{r['provider']}]")
        if not results:
            print("no results")
        return

    a.out.mkdir(parents=True, exist_ok=True)
    for idx in (int(x) for x in a.pick.split(",")):
        if not 1 <= idx <= len(results):
            sys.exit(f"--pick {idx} out of range (1..{len(results)})")
        r = results[idx - 1]
        path = a.out / f"{slug(r['title'])}.{r['ext']}"
        path.write_bytes(_get(r["url"]))
        record_credit(a.out, r, path)
        print(f"saved {path}  ({r['license']}, by {r['creator']})")


if __name__ == "__main__":
    main()
