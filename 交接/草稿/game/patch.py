import re
p='/home/user/drive-safe/site/index.html'; s=open(p,encoding='utf8').read()
def cut(a,b,new,incl_b=False):
    global s
    i=s.index(a); j=s.index(b,i)+(len(b) if incl_b else 0); s=s[:i]+new+s[j:]
# ---- menu
cut('<style>\n#menu{','</main>','''<style>
#menu{left:0;top:0;bottom:0;width:min(520px,100%);padding:clamp(20px,5vh,54px) clamp(18px,3vw,42px);background:linear-gradient(90deg,rgba(13,17,20,.92) 76%,rgba(13,17,20,0));display:flex;flex-direction:column;gap:18px}
#menu h1{font-size:clamp(32px,4.6vw,46px);line-height:1.1;font-weight:700}#menu>p{max-width:25em;color:#e2e7e8}.row{display:flex;flex-wrap:wrap;gap:8px}
.set{display:grid;grid-template-columns:3em 1fr;gap:10px 12px;align-items:start}.set>span{font-size:14px;color:var(--dim);line-height:38px}.set button{min-height:38px;padding:4px 13px}.set small{flex-basis:100%;font-size:13px;color:var(--dim);line-height:1.4}.set>div[hidden]+*{margin:0}.set.side{margin-top:-8px}
.keys{display:grid;grid-template-columns:auto 1fr;gap:6px 14px;align-items:center;font-size:15px}.keys dt{display:flex;gap:4px}kbd{font:600 14px/1 system-ui,sans-serif;background:#f4f6f6;color:#15191b;border-radius:4px;padding:6px 8px;min-width:28px;text-align:center}.keys.touch{display:none}.keys.touch dt{color:var(--dim)}@media(pointer:coarse){.keys{display:none}.keys.touch{display:grid}}
.fine{font-size:13px;color:var(--dim)}#menu .fine .link{all:unset;cursor:pointer;text-decoration:underline;margin-left:6px;padding:6px 0}#menu .fine .link:focus-visible{outline:2px solid #fff}#past:empty{display:none}
@media(max-height:900px){#menu{gap:12px;padding-block:16px}#menu h1{font-size:30px}#menu h1 br{display:none}.set{gap:7px 12px}.set.side{margin-top:-5px}.set button{min-height:36px}.set>span{line-height:36px}.keys{gap:4px 14px}}
@media(max-width:560px){#menu{background:rgba(13,17,20,.86)}}
</style>
<main id="menu" class="panel" hidden>
<h1>突发路况<br>反应训练</h1>
<p>真实开车五六年才碰到一次的情况，这里几分钟就会碰到。只是更常见，并不更难：常看前后左右的人，能一路平稳开过去。</p>
<div class="row"><button id="go" class="main">开始开车</button><button id="pickone">只练一种情况</button></div>
<p id="past"></p>
<div class="set"><span>道路</span><div class="row"><button data-set="env:any">随机</button><button data-set="env:hwy">高速</button><button data-set="env:city">城市</button><button data-set="env:rural">乡村</button></div>
<span>天气</span><div class="row"><button data-set="look:any">随机</button><button data-set="look:day">晴</button><button data-set="look:rain">雨</button><button data-set="look:dusk">黄昏</button><button data-set="look:night">夜</button><button data-set="look:fog">雾</button></div>
<span>突发</span><div class="row"><button data-set="level:max">频繁</button><button data-set="level:hell">密集</button><small>只改变多久来一次，危险本身都和现实一样。</small></div></div>
<div class="set side" id="o-side" hidden><span>行驶</span><div class="row"><button data-set="side:R">靠右</button><button data-set="side:L">靠左</button></div></div>
<dl class="keys"><dt><kbd>↑</kbd><kbd>↓</kbd></dt><dd>油门、刹车：轻按轻踩，按住加重</dd><dt><kbd>空格</kbd></dt><dd>急刹（快速连按两下 ↓ 也行）</dd><dt><kbd>←</kbd><kbd>→</kbd></dt><dd>打方向：轻点小幅，按住加大，松手回正</dd><dt><kbd>Q</kbd><kbd>E</kbd></dt><dd>按住转头看左边、右边</dd><dt><kbd>C</kbd><kbd>H</kbd><kbd>M</kbd><kbd>Esc</kbd></dt><dd>定速、喇叭、后视镜、暂停</dd></dl>
<dl class="keys touch"><dt>左手</dt><dd>在方向条上左右滑动打方向，松手回正</dd><dt>右手</dt><dd>油门和刹车。刹车轻点是轻刹，手指滑得越远越重，连点两下急刹</dd><dt>转头</dt><dd>按住“看左”“看右”</dd></dl>
<div class="set"><span>设置</span><div class="row"><button data-opt="gap">车距显示</button><button data-opt="mirror">后视镜</button><button data-opt="sound">声音</button><button data-opt="lite">流畅优先</button><button class="full">全屏</button></div></div>
<p class="fine">手柄插上就能用。键盘和屏幕有延迟，也不同于脚踩刹车，成绩适合和自己比，不能代表真实驾驶能力。<button id="cr" class="link">素材来源</button></p>
''')
# ---- hud
cut('<style>\n#hud{','<style>\n#debrief{','''<style>
#hud{position:fixed;inset:0;z-index:3;pointer-events:none;text-shadow:0 1px 3px rgba(0,0,0,.75);--b:max(18px,3.2vh)}body:not([data-mode=run]) #hud{display:none}
#spd{position:absolute;left:50%;bottom:var(--b);transform:translateX(-50%);display:flex;align-items:center;gap:14px}#v{font-size:clamp(38px,6.4vh,60px);line-height:1;font-weight:600;font-variant-numeric:tabular-nums;min-width:2.1ch;text-align:right}#limit{width:46px;height:46px;border-radius:50%;border:5px solid #c4161c;background:#fff;color:#111;display:grid;place-content:center;font-weight:700;font-size:16px;text-shadow:none}
.ped{display:flex;gap:5px;height:44px}.ped span{width:6px;border-radius:3px;background:rgba(255,255,255,.2);overflow:hidden}.ped i{display:block;height:100%;transform:scaleY(0);transform-origin:bottom;background:#e8ecec}#p-b{background:#ff5a55}
.lamps{display:grid;gap:3px;font:600 12px/1.45 system-ui,"PingFang SC","Microsoft YaHei",sans-serif;width:36px;text-align:center;text-shadow:none}.lamps span{border-radius:4px;color:#1b1400;background:var(--amber);opacity:0}.lamps [data-on="1"]{opacity:1}
#info{position:absolute;left:18px;top:12px;font-size:15px;line-height:1.5}#gap{position:absolute;left:50%;bottom:calc(var(--b) + 68px);transform:translateX(-50%);display:flex;gap:16px;font-size:17px;white-space:nowrap;font-variant-numeric:tabular-nums}#gap[data-near="1"] #g-s{color:#ff8a86;font-weight:700}
#toast{position:absolute;left:43%;top:16px;transform:translateX(-50%);background:rgba(15,19,22,.78);border-radius:10px;padding:9px 18px;text-align:center;text-shadow:none;width:max-content;max-width:min(40vw,400px)}#toast div{display:flex;flex-wrap:wrap;gap:0 18px;justify-content:center;font-size:17px;font-weight:600}#t-g{color:#7fe0ab}#toast[data-bad="1"] #t-r{color:#ffd37a}#t-n{font-size:15px;color:var(--dim)}
#btns{position:absolute;left:18px;top:66px;display:flex;gap:8px}#btns button{pointer-events:auto;min-height:40px;padding:4px 14px;background:rgba(15,19,22,.45)}#btns [aria-pressed=true],#btns .on{background:#f4f6f6;color:#15191b;text-shadow:none}#b-horn{display:none;touch-action:none}
#hint{position:absolute;left:50%;bottom:calc(var(--b) + 104px);transform:translateX(-50%);font-size:18px;text-align:center;width:max-content;max-width:min(92vw,640px);background:rgba(15,19,22,.6);border-radius:8px;padding:6px 14px}#hint:empty{display:none}
#pads{display:none}@media(pointer:coarse){#pads{display:block}#b-horn{display:block}#pads button,#t-steer{position:absolute;pointer-events:auto;touch-action:none;background:rgba(15,19,22,.4);border:1px solid var(--line);border-radius:12px;font-size:16px;padding:0;text-shadow:none}#pads .on{background:rgba(255,255,255,.3)}#pads{--e:max(12px,env(safe-area-inset-left),env(safe-area-inset-right))}
#t-steer{left:var(--e);bottom:14px;width:clamp(136px,24vw,210px);height:84px;display:flex;justify-content:space-between;align-items:center;padding:0 14px}#t-steer i{position:absolute;left:50%;top:50%;width:46px;height:46px;margin:-23px;border-radius:50%;background:rgba(255,255,255,.55);transform:translateX(calc(var(--k,0)*clamp(45px,8.6vw,80px)))}
#t-gas{right:var(--e);bottom:14px;width:clamp(64px,10vw,86px);height:112px}#t-brk{right:calc(var(--e) + clamp(64px,10vw,86px) + 8px);bottom:14px;width:clamp(76px,12vw,104px);height:84px;border-color:var(--red)}#t-ll,#t-lr{width:64px;height:50px}#t-ll{left:var(--e);bottom:106px}#t-lr{right:var(--e);bottom:134px}
#toast{font-size:14px}#toast div{font-size:15px}#hint{font-size:16px}}
@media(max-height:480px){#hud{--b:8px}#gap{bottom:calc(var(--b) + 50px);font-size:15px}#hint{bottom:calc(var(--b) + 78px);max-width:min(48vw,520px)}#v{font-size:38px}#limit{width:38px;height:38px;border-width:4px;font-size:14px}#info{font-size:13px;top:6px}#btns{top:50px;gap:6px}#btns button{min-height:36px;padding:2px 11px;font-size:14px}#toast{top:8px}}
@media(max-width:600px) and (pointer:coarse){#spd{bottom:196px}#gap{bottom:252px}#hint{bottom:290px}#toast{left:50%;top:112px;max-width:92vw}}
@media(max-width:600px){#toast{left:50%;top:112px;max-width:92vw}}
</style>
<div id="hud"><div id="info"><div id="place"></div><div><span id="seen"></span>　<span id="clean"></span></div></div><div id="btns"><button id="b-pause">暂停</button><button id="b-cruise" aria-pressed="false">定速</button><button id="b-horn">喇叭</button></div><div id="toast" role="status" hidden><p id="t-n"></p><div><span id="t-r"></span><span id="t-g"></span></div></div><div id="gap" hidden><span id="g-m"></span><span id="g-s"></span><span id="g-r"></span></div><p id="hint"></p><div id="spd"><div class="lamps" aria-hidden="true"><span id="l-abs">ABS</span><span id="l-skid">打滑</span></div><div class="ped" aria-hidden="true"><span><i id="p-b"></i></span><span><i id="p-g"></i></span></div><span id="v">0</span><span>km/h</span><span id="limit" title="限速">120</span></div>
<div id="pads"><button id="t-ll">看左</button><button id="t-lr">看右</button><div id="t-steer" role="slider" aria-label="方向" aria-valuemin="-1" aria-valuemax="1" aria-valuenow="0"><span>◀</span><i></i><span>▶</span></div><button id="t-brk">刹车</button><button id="t-gas">油门</button></div></div>

''')
# ---- debrief
cut('<style>\n#debrief{','</section>','''<style>
#debrief{right:clamp(0px,2.4vw,32px);top:50%;transform:translateY(-50%);width:min(460px,100%);max-height:96vh;background:var(--panel);border-radius:12px;display:flex;flex-direction:column;overflow:hidden}
#debrief .scroll{overflow:auto;padding:22px 26px 6px;display:grid;gap:13px}#debrief .row{padding:14px 26px 20px}#debrief h2{font-size:30px;line-height:1.15}#debrief[data-state=bad] h2{color:#ff8a86}#debrief[data-state=warn] h2{color:#ffd37a}#d-sub{color:var(--dim);font-size:15px}
.big{display:flex;align-items:baseline;gap:8px}#d-react{font-size:46px;line-height:1;font-weight:700;font-variant-numeric:tabular-nums}
#d-list{list-style:none;font-size:15px;border-left:2px solid var(--line);margin-left:5px}#d-list li{position:relative;display:grid;grid-template-columns:4.1em minmax(0,auto) minmax(0,1fr);gap:0 10px;padding:3px 0 3px 14px;align-items:baseline}#d-list li::before{content:"";position:absolute;left:-6px;top:11px;width:10px;height:10px;border-radius:50%;background:#cfd6d8}#d-list time{font-variant-numeric:tabular-nums;color:var(--dim)}#d-list b{font-weight:600;white-space:nowrap}#d-list span{color:var(--dim);font-size:14px}#d-list .see::before,#d-list .last::before{background:var(--amber)}#d-list .last b{color:#ffd37a}#d-list .hit::before{background:var(--red)}#d-list .hit b{color:#ff8a86}
#d-tip{background:var(--sign);border-radius:8px;padding:11px 14px}
@media(max-width:600px){#debrief{top:auto;bottom:0;transform:none;border-radius:12px 12px 0 0}#debrief .scroll{padding:18px 18px 4px}#debrief .row{padding:12px 18px 16px}}
@media(max-height:480px) and (min-width:601px){#debrief{width:min(760px,96vw);max-height:97vh}#debrief .scroll{grid-template-columns:1fr 1fr;gap:8px 22px;padding:14px 20px 2px;align-content:start}#debrief .scroll>*{grid-column:2}#debrief .scroll>.l{grid-column:1}#debrief .scroll>.head{grid-column:1/-1}#debrief .scroll>.head p{display:inline;margin-right:14px}#debrief h2{font-size:24px}#d-react{font-size:32px}#debrief .row{padding:8px 20px 12px}#d-list li{grid-template-columns:3.6em 1fr}#d-list span{grid-column:2}#d-list span:empty{display:none}#debrief[data-plain="1"] .scroll>*{grid-column:1/-1}}
</style>
<section id="debrief" class="panel" data-state="bad" hidden aria-live="polite"><div class="scroll"><div class="head"><h2 id="d-h"></h2><p id="d-sub"></p><p id="d-name" style="font-weight:600"></p></div>
<div class="l"><div id="d-re" class="big"><span id="d-react"></span><span id="d-unit"></span></div></div><ol id="d-list" class="l"></ol>
<div class="r"><p id="d-why" style="margin-bottom:12px"></p><p id="d-tip"></p></div></div><div class="row"><button id="next" class="main">继续开</button><button id="d-end">结束，看成绩</button></div>''')
s=s.replace('@media(max-width:600px){#s-fig{grid-template-columns:1fr 1fr}#s-rows li{grid-template-columns:minmax(0,1fr) auto auto}#s-rows .t{display:none}}','@media(max-width:700px){#s-fig{grid-template-columns:1fr 1fr}#s-rows li{grid-template-columns:minmax(0,1fr) auto auto}#s-rows .t{display:none}#s-rows small{margin-left:0;display:block;white-space:normal}}')
s=s.replace('在高速、城市和乡村道路上以 0 到 180 km/h 自由行驶，周围是真实速度的车流，会遇到前车急刹','在高速、城市和乡村道路上以 0 到 180 km/h 自由行驶，周围是真实速度的车流，后视镜里会有快车冲上来，会遇到前车急刹')
open(p,'w',encoding='utf8').write(s)
