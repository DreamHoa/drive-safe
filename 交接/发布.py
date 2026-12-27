#!/usr/bin/env python3
"""Which files of the site have changed since the last time it went online.
  python3 交接/发布.py list [site folder]     prints JSON for publish_files: {"parts": [[...], ...], "remove": [...]}
  python3 交接/发布.py done VERSION [site folder]   after publishing: remembers what is online now (交接/online.json)
Only what changed is sent, so a car, a road or a picture can be replaced on its own."""
import hashlib, json, os, sys
here = os.path.dirname(os.path.abspath(__file__)); state = os.path.join(here, 'online.json')
cmd = sys.argv[1] if len(sys.argv) > 1 else 'list'; rest = sys.argv[3 if cmd == 'done' else 2:]; site = os.path.abspath(rest[0] if rest else os.path.join(here, '../site'))
now = {}
for d, _, fs in os.walk(site):
    for f in fs:
        if f.endswith('.md'): continue # notes for whoever works on it, not part of the game
        p = os.path.join(d, f); now[os.path.relpath(p, site)] = hashlib.sha256(open(p, 'rb').read()).hexdigest()
old = json.load(open(state)) if os.path.exists(state) else {'version': None, 'files': {}}
if cmd == 'done':
    json.dump({'version': sys.argv[2], 'files': dict(sorted(now.items()))}, open(state, 'w'), indent=1); print('remembered', len(now), 'files as', sys.argv[2])
else:
    ch = sorted((k for k in now if old['files'].get(k) != now[k]), key=lambda k: (k in old['files'], k == 'index.html', k)); # new files first and index.html last, so the game online keeps running in between
    size = sum(os.path.getsize(os.path.join(site, k)) for k in ch)
    # publish_files takes 256 files at a time: more come in parts, one call per part, the last one with "remove"
    parts = [ch[i:i + 250] for i in range(0, len(ch), 250)] or [[]]
    print(json.dumps({'online': old['version'], 'megabytes': round(size / 1e6, 1), 'parts': [[{'as': k, 'path': os.path.join(site, k)} for k in p] for p in parts], 'remove': sorted(k for k in old['files'] if k not in now)}, ensure_ascii=False))
