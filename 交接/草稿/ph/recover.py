import json,sys # recover.py <text in the command> <out>: longest of my own earlier commands that contains it
best=''
for l in open('/root/.claude/projects/-home-user-drive-safe/0023a905-5c66-5273-8bae-1aa50878e077/subagents/agent-a4ab2418d17661142.jsonl'):
    if sys.argv[1] not in l: continue
    try: d=json.loads(l)
    except Exception: continue
    for c in (d.get('message',{}).get('content') or []):
        if isinstance(c,dict) and c.get('type')=='tool_use':
            q=c['input'].get('command','')
            if sys.argv[1] in q and len(q)>len(best): best=q
open(sys.argv[2],'w').write(best); print(len(best))
