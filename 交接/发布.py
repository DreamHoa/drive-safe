#!/usr/bin/env python3
"""Which files of the site have changed since the last time it went online.
  python3 交接/发布.py list [site folder]     prints JSON for publish_files: {"files": [...], "remove": [...]}
  python3 交接/发布.py done VERSION [site folder]   after publishing: remembers what is online now (交接/online.json)
Only what changed is sent, so a car, a road or a picture can be replaced on its own."""
import hashlib, json, os, sys
here = os.path.dirname(os.path.abspath(__file__)); state = os.path.join(here, 'online.json')
cmd = sys.argv[1] if len(sys.argv) > 1 else 'list'; rest = sys.argv[3 if cmd == 'done' else 2:]; site = os.path.abspath(rest[0] if rest else os.path.join(here, '../site'))
now = {}
for d, _, fs in os.walk(site):
    for f in fs:
        p = os.path.join(d, f); now[os.path.relpath(p, site)] = hashlib.sha256(open(p, 'rb').read()).hexdigest()
old = json.load(open(state)) if os.path.exists(state) else {'version': None, 'files': {}}
if cmd == 'done':
    json.dump({'version': sys.argv[2], 'files': dict(sorted(now.items()))}, open(state, 'w'), indent=1); print('remembered', len(now), 'files as', sys.argv[2])
else:
    ch = sorted(k for k in now if old['files'].get(k) != now[k]); size = sum(os.path.getsize(os.path.join(site, k)) for k in ch)
    print(json.dumps({'online': old['version'], 'megabytes': round(size / 1e6, 1), 'files': [{'as': k, 'path': os.path.join(site, k)} for k in ch], 'remove': sorted(k for k in old['files'] if k not in now)}, ensure_ascii=False))
