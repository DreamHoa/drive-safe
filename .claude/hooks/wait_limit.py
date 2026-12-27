#!/usr/bin/env python3
"""Before every Bash command of a SUBAGENT: refuse one that would keep it away for more than about 4 minutes.
Its prompt cache lives 5 minutes; after that the whole context is written again (see 交接/省用量.md).
Commands of one reply run one after the other, so the time since that reply counts too. Never approves anything; on any trouble it stays out of the way."""
import sys, json, re, os, glob, time, datetime
LIMIT = 240  # seconds one command may take
TOTAL = 285  # seconds from the reply to the end of its last command
WAITS = re.compile(r'\bsleep\b|--pid|\bwait\b|\buntil\b|\bwhile\b|\btail\s+-[a-zA-Z]*f')

def since_reply(q):
    """Seconds since the reply that asked for this command (0 when not known)."""
    base = q['transcript_path'][:-len('.jsonl')]
    files = [q['transcript_path']] if '/subagents/' in q['transcript_path'] else glob.glob(f"{base}/subagents/**/agent-{q['agent_id']}.jsonl", recursive=True)
    if not files: return 0
    with open(files[0], 'rb') as f:
        f.seek(0, 2); size = f.tell(); f.seek(max(0, size - 3000000)); lines = f.read().decode('utf8', 'ignore').splitlines()
    first, ours = {}, None
    for line in lines:
        try: o = json.loads(line)
        except ValueError: continue
        m = o.get('message')
        if o.get('type') != 'assistant' or not isinstance(m, dict): continue
        first.setdefault(m.get('id'), o['timestamp'])
        if any(isinstance(c, dict) and c.get('id') == q['tool_use_id'] for c in m.get('content') or []): ours = m.get('id')
    return time.time() - datetime.datetime.fromisoformat(first[ours].replace('Z', '+00:00')).timestamp() if ours else 0

def main():
    q = json.load(sys.stdin); i = q.get('tool_input') or {}
    if not q.get('agent_id') or q.get('tool_name') != 'Bash' or i.get('run_in_background'): return
    limit = (i.get('timeout') or 120000) / 1000; why = None
    if limit > LIMIT: why = f'前台命令最多 4 分钟（timeout 不超过 {LIMIT * 1000}），这条写了 {limit:.0f} 秒。改短；跑得久的放后台（run_in_background），再分次等。'
    elif WAITS.search(i.get('command', '')) or limit > 120:
        gone = since_reply(q)
        if gone > 45 and gone + limit > TOTAL: why = f'同一次回复里的命令是一条接一条跑的，已经过去 {gone:.0f} 秒，再等就超过 5 分钟、缓存过期。先看已有结果，下一次回复里再等；一次回复只放一条等待命令。'
    with open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../.git/ds-wait.log'), 'a') as f: # local only: read by 交接/缓存统计.py
        f.write(f"{time.strftime('%Y-%m-%d %H:%M:%S')} {q['agent_id'][:7]} {limit:.0f}s {'refused' if why else 'ok'}\n")
    if why: print(json.dumps({'hookSpecificOutput': {'hookEventName': 'PreToolUse', 'permissionDecision': 'deny', 'permissionDecisionReason': why}}, ensure_ascii=False))

try: main()
except Exception as e: print('wait_limit:', e, file=sys.stderr)
