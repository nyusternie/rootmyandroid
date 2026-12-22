#!/usr/bin/env python3
# apps/web/tools/gen-image.py — NanoGPT image generation for brand assets.
#
# Reconstructed 2026-12-19 after the workspace image-generation skill went
# missing from this host (pi skills dir empty, no gen-image.py anywhere in
# /Workspace). Mechanics rebuilt from live evidence only:
#   - base URL + auth scheme: ~/.pi/agent/extensions/nanogpt.ts
#   - endpoint + response shape (data[].b64_json): the 2026-12-06 banner
#     session artifacts (apecsdev/banner-candidates)
#   - model roster probed live 2026-12-19: 588 models; image models
#     `google/gemini-nano-banana-3` and `gemini-3-pro-image-preview`
#
# The API key is read from pi's /login store (~/.pi/agent/auth.json, mode
# 600) — never a CLI arg, never an env copy, never written elsewhere, never
# in git. Billed per image; NanoGPT enforces its own account budgets.
#
# Usage:
#   gen-image.py --prompt-file canon.txt --out art.png [--out2 art2.png]
#               [--model google/gemini-nano-banana-3] [--n 1] [--timeout 120]
#   gen-image.py --list-models          # print the live image-model roster
#
# Canon discipline (brand-image skill): full-body characters, brand hexes,
# the no-text/no-cape/no-halo exclusion line in every prompt, OCR-verify
# text-free after render, owner picks before ship. Source jpgs + prompt txts
# belong in apps/web/tools/assets/.

import argparse
import base64
import json
import os
import sys
import urllib.request
from pathlib import Path

BASE_URL = "https://nano-gpt.com/api/v1"
AUTH_STORE = Path.home() / ".pi" / "agent" / "auth.json"
IMAGE_MODELS = ["google/gemini-nano-banana-3", "gemini-3-pro-image-preview"]


def load_key() -> str:
    # Transient env override (added 2026-12-22): the MEDIA team's
    # dedicated NanoGPT account (owner ruling: "use the Media team's
    # NanoGPT account — theirs is DEDICATED for this purpose") flows in
    # via NANOGPT_API_KEY from a pipe/stdin launcher (rule 11: read
    # secrets where they live, never copy them onto this workstation).
    # Env-var wins; nothing is ever written to disk or git.
    env_key = os.environ.get('NANOGPT_API_KEY', '').strip()
    if env_key:
        return env_key
    try:
        auth = json.loads(AUTH_STORE.read_text())
        key = auth["nanogpt"]["key"]
        if isinstance(key, str) and key:
            return key
    except Exception as e:  # noqa: BLE001 — report, never guess a fallback
        sys.exit(f"gen-image: cannot read NanoGPT key from {AUTH_STORE}: {e}")
    sys.exit("gen-image: no nanogpt key in auth.json (run /login nanogpt)")


def api(path: str, payload: dict | None, key: str, timeout: int):
    req = urllib.request.Request(
        f"{BASE_URL}{path}",
        data=json.dumps(payload).encode() if payload is not None else None,
        headers={
            "Authorization": f"Bearer {key}",
            "content-type": "application/json",
        },
        method="POST" if payload is not None else "GET",
    )
    try:
        with urllib.request.urlopen(req, timeout=timeout) as r:
            return json.loads(r.read())
    except urllib.error.HTTPError as e:
        body = e.read().decode(errors="replace")[:400]
        sys.exit(f"gen-image: HTTP {e.code} from {path}: {body}")


def main() -> None:
    ap = argparse.ArgumentParser(description="NanoGPT brand-image generator")
    ap.add_argument("--prompt-file", help="path to a canon prompt .txt")
    ap.add_argument("--out", nargs="+", help="output PNG path(s), one per image")
    ap.add_argument("--model", default=IMAGE_MODELS[0], help=f"image model id (default {IMAGE_MODELS[0]})")
    ap.add_argument("--n", type=int, default=1, help="images per call")
    ap.add_argument("--timeout", type=int, default=180)
    ap.add_argument("--list-models", action="store_true", help="print image-capable roster + exit")
    args = ap.parse_args()

    key = load_key()

    if args.list_models:
        for m in api("/models", None, key, 30)["data"]:
            mid = m["id"].lower()
            if any(s in mid for s in ("image", "banana", "flux", "dall", "seedream")):
                print(m["id"])
        return

    if not args.prompt_file or not args.out:
        sys.exit("gen-image: --prompt-file and --out are required (or --list-models)")
    prompt = Path(args.prompt_file).read_text().strip()
    if len(args.out) != args.n:
        sys.exit(f"gen-image: {args.n} image(s) requested but {len(args.out)} --out path(s) given")

    res = api(
        "/images/generations",
        {"model": args.model, "prompt": prompt, "n": args.n},
        key,
        args.timeout,
    )
    data = res.get("data") or []
    if len(data) != args.n:
        sys.exit(f"gen-image: expected {args.n} image(s), got {len(data)}; response keys: {list(res)}")
    for item, out in zip(data, args.out):
        b64 = item.get("b64_json")
        if not b64:
            sys.exit(f"gen-image: no b64_json in image item; keys: {list(item)}")
        Path(out).write_bytes(base64.b64decode(b64))
        print(f"wrote {out}")
    usage = res.get("usage") or res.get("cost") or {}
    if usage:
        print(f"usage: {json.dumps(usage)}")


if __name__ == "__main__":
    main()
