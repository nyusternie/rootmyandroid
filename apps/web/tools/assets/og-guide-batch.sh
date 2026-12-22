#!/usr/bin/env bash
# tools/assets/og-guide-batch.sh — per-guide OG/hero art batch driver
# (2026-12-22; run from apps/web). Extends the og-device family
# (og-device-batch.sh, shipped 2026-11-08) to the guides corpus per the
# admin handoff docs/HANDOFF-2026-12-22-web-guide-makeover.md: reads
# tools/assets/og-batch-guides.txt lines of "slug|Title|scene", renders
# tools/assets/og-guide-prompt.txt with {TITLE}/{SCENE} substituted via
# the REBUILT tools/gen-image.py (NanoGPT; MEASURED 2026-12-22: the
# roster still lists gemini-3-pro-image-preview but the /images/
# generations endpoint 400s on it — the batch runs the default
# google/gemini-nano-banana-3, the same Gemini-3 image family, verified
# live with a probe render; the old --aspect flag is gone, the wide
# 1.91:1 framing rides in the prompt text), then renders
# the fixed success card (og-guide-success-prompt.txt), center-crops
# every render to 1200x630 into public/img/guides/<slug>.png, and
# OCR-verifies "rootmyandroid.com" (tesseract). Resumable: existing
# final PNGs are skipped. Raw renders stay in tools/assets/og-guides-raw/
# (committed per the brand-skill source-asset law). Usage:
#   bash tools/assets/og-guide-batch.sh
set -u
cd "$(dirname "$0")/../.."
MANIFEST=tools/assets/og-batch-guides.txt
TPL=tools/assets/og-guide-prompt.txt
TPL_SUCCESS=tools/assets/og-guide-success-prompt.txt
GEN=tools/gen-image.py
RAW=tools/assets/og-guides-raw
OUT=public/img/guides
LOG=tools/assets/og-guides-raw/qa.log
mkdir -p "$RAW" "$OUT"

python3 - "$MANIFEST" "$TPL" "$TPL_SUCCESS" "$GEN" "$RAW" "$OUT" "$LOG" <<'PYEOF'
import os, subprocess, sys, tempfile
from PIL import Image

manifest, tpl, tpl_success, gen, raw, out, log = sys.argv[1:8]
template = open(tpl).read().strip()
template_success = open(tpl_success).read().strip()
lines = [l.rstrip('\n') for l in open(manifest) if l.count('|') == 2]
# The fixed success card rides the same loop with its own prompt + slug.
jobs = [(slug, title, scene, template) for slug, title, scene in
        (l.split('|', 2) for l in lines)]
jobs.append(('rooted-success', 'ROOTED.', None, template_success))

def crop_1200x630(src, dst):
    im = Image.open(src).convert('RGB')
    w, h = im.size
    target = 1200 / 630
    if w / h > target:  # too wide -> crop width
        nw = int(h * target)
        im = im.crop(((w - nw) // 2, 0, (w - nw) // 2 + nw, h))
    else:               # too tall -> crop height
        nh = int(w / target)
        im = im.crop((0, (h - nh) // 2, w, (h - nh) // 2 + nh))
    im = im.resize((1200, 630), Image.LANCZOS)
    im.save(dst, 'PNG')

with open(log, 'a') as lg:
    for slug, title, scene, tpl_one in jobs:
        final = os.path.join(out, f'{slug}.png')
        if os.path.exists(final):
            lg.write(f'SKIP {slug} (exists)\n'); lg.flush(); continue
        raw_base = os.path.join(raw, slug)
        prompt = tpl_one.replace('{TITLE}', title)
        if scene:
            prompt = prompt.replace('{SCENE}', scene)
        with tempfile.NamedTemporaryFile('w', suffix='.txt', delete=False) as pf:
            pf.write(prompt); prompt_file = pf.name
        ok = False
        for attempt in (1, 2):
            r = subprocess.run(
                ['python3', gen, '--prompt-file', prompt_file, '--out', raw_base + '.png',
                 '--timeout', '600'],
                capture_output=True, text=True, timeout=600)
            if r.returncode == 0:
                ok = True
                lg.write(f'GEN {slug}: {r.stdout.strip()[-160:]}\n'); break
            lg.write(f'FAIL {slug} attempt {attempt}: {(r.stdout + r.stderr).strip()[-200:]}\n')
        os.unlink(prompt_file)
        if not ok:
            lg.flush(); continue
        src = raw_base + '.png'
        if not os.path.exists(src):
            lg.write(f'FAIL {slug}: no rendered file found\n'); lg.flush(); continue
        crop_1200x630(src, final)
        ocr = subprocess.run(['tesseract', final, '-'], capture_output=True, text=True).stdout
        verdict = 'OCR-OK' if 'rootmyandroid.com' in ocr.lower().replace(' ', '') else 'OCR-FLAG'
        lg.write(f'{verdict} {slug}: {" ".join(ocr.split())[:150]}\n')
        lg.flush()
print('guide batch done:', len(jobs))
PYEOF
