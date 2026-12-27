#!/usr/bin/env python3
"""What the subagents of this session cost, and what other cache settings would have cost.
  python3 交接/缓存统计.py [folder with the a*.output records]     default: all sessions of this project under /tmp/claude-0
Prices in dollars per million tokens (Opus 5.6, December 2026); check them before relying on the result. See 交接/省用量.md"""
import json, glob, sys, math, datetime as D
READ, W5, W1, OUT = 0.20, 5, 8, 20
stamp = lambda s: D.datetime.fromisoformat(s.replace('Z', '+00:00'))
files = sorted(glob.glob(sys.argv[1] + '/a*.output' if len(sys.argv) > 1 else '/tmp/claude-0/-home-user-drive-safe/*/tasks/a*.output'))
total = [0, 0, 0]; expired = 0
print('agent   requests context  new(k) rewritten(k) expired after (s)        | as is  look every 4 min  1 hour cache ($)')
for f in files:
    seen = {}
    for line in open(f, errors='ignore'):
        try: o = json.loads(line)
        except ValueError: continue
        m = o.get('message'); u = m.get('usage') if isinstance(m, dict) else None
        if o.get('type') != 'assistant' or not u: continue
        first = seen[m['id']][0] if m['id'] in seen else o['timestamp']; seen[m['id']] = (first, o['timestamp'], u)
    r = list(seen.values()); new = again = read = out = looks = extra = 0; gone = []; size = 0
    for k, (a, b, u) in enumerate(r):
        R, W, lost = u.get('cache_read_input_tokens', 0), u.get('cache_creation_input_tokens', 0), 0; out += u.get('output_tokens', 0)
        if k:
            gap = (stamp(a) - stamp(r[k - 1][1])).total_seconds()
            if size > 20000 and R < size * 0.7: lost = min(size - R, W); gone.append(round(gap))
            if gap > 290: n = math.ceil(gap / 240) - 1; looks += n; extra += n * (size * READ + 300 * W5 + 200 * OUT)
        size = R + W; new += W - lost; again += lost; read += R
    if not r: continue
    c = [(read * READ + (new + again) * W5 + out * OUT) / 1e6, ((read + again) * READ + new * W5 + out * OUT + extra) / 1e6, ((read + again) * READ + new * W1 + out * OUT) / 1e6]
    total = [x + y for x, y in zip(total, c)]; expired += len(gone)
    print(f"{f.split('/')[-1][:7]} {len(r):7d} {size // 1000:6d}k {new // 1000:7d} {again // 1000:12d} {str(gone):25s} | {c[0]:5.2f} {c[1]:16.2f} {c[2]:13.2f}")
print(f'total: as is ${total[0]:.2f}, look every 4 minutes ${total[1]:.2f}, 1 hour cache ${total[2]:.2f}; expired {expired} times')
try: log = open('.git/ds-wait.log').read().splitlines(); print(f"wait limit (.claude/hooks/wait_limit.py): {len(log)} commands checked, {sum(l.endswith('refused') for l in log)} refused")
except OSError: print('wait limit: nothing logged, is the hook on?')
