// src/core.ts
var format = "LumiShortcuts/1";
var topicToken = "{{주제}}";
var limits = { alias: 32, note: 120, prompt: 12000, entries: 200, total: 240000 };
var labels = { all: "모든 채팅", character: "현재 캐릭터", chat: "이 채팅" };
var modes = { pause: "본편 일시정지", play: "본편 이어가기" };
var key = (s) => s.normalize("NFC").toLowerCase();
var validName = (s) => /^[\p{L}\p{M}\p{N}_-]{1,32}$/u.test(s);
function parse(text) {
  if (typeof text !== "string")
    return null;
  const m = text.trim().match(/^\/([\p{L}\p{M}\p{N}_-]{1,32})(?:[ \t]+([^\r\n]*))?$/u);
  return m ? { alias: m[1], topic: (m[2] || "").trim() } : null;
}
var skins = { forum: "게시판", news: "신문", stream: "실시간 반응", bonds: "관계도", scene: "장면 전환" };
var skinKeys = Object.keys(skins);
var originalAliases = ["커뮤", "신문", "시청반응", "관계도", "시점전환"];
function clean(x) {
  if (!x || typeof x !== "object" || typeof x.alias !== "string" || typeof x.prompt !== "string")
    throw Error("이름과 지시문이 필요합니다.");
  const alias = x.alias.trim().replace(/^\//, "").normalize("NFC");
  const note = typeof x.note === "string" ? x.note.trim() : "", prompt = x.prompt.trim();
  if (!validName(alias))
    throw Error("이름은 공백 없이 글자·숫자·밑줄·붙임표로 1~32자까지 쓸 수 있어요.");
  if (!prompt || prompt.length > limits.prompt || note.length > limits.note)
    throw Error("지시문은 1~12,000자, 설명은 120자 이내로 적어 주세요.");
  if (!["all", "character", "chat"].includes(x.scope) || !["pause", "play"].includes(x.mode))
    throw Error("단축어 범위 또는 진행 방식이 올바르지 않습니다.");
  const legacy = skinKeys[originalAliases.indexOf(alias)];
  const known = skinKeys.includes(x.skin);
  const skin = known ? x.skin : legacy || "forum";
  const styled = typeof x.styled === "boolean" ? x.styled && known : !!legacy;
  return { id: String(x.id || ""), alias, note, prompt, scope: x.scope, target: x.scope === "all" ? "" : String(x.target || ""), mode: x.mode, pin: x.pin === true, skin, styled };
}
function validate(rows) {
  if (!Array.isArray(rows) || rows.length > limits.entries)
    throw Error("단축어는 200개까지 저장할 수 있습니다.");
  const names = new Set, ids = new Set;
  const items = rows.map(clean);
  for (const r of items) {
    if (!/^[a-zA-Z0-9_-]{1,100}$/.test(r.id) || ids.has(r.id))
      throw Error("단축어 ID를 확인해 주세요.");
    if (r.scope !== "all" && (!r.target || r.target.length > 150))
      throw Error("대상 채팅을 먼저 열어 주세요.");
    const tag = JSON.stringify([r.scope, r.target, key(r.alias)]);
    if (names.has(tag))
      throw Error("같은 범위에 /" + r.alias + " 단축어가 있습니다. 다른 이름을 써 주세요.");
    names.add(tag);
    ids.add(r.id);
  }
  if (JSON.stringify(items).length > limits.total)
    throw Error("저장 용량을 넘었습니다. 지시문 길이를 줄여 주세요.");
  return items;
}
function active(items, place) {
  const map = new Map;
  for (const scope of ["all", "character", "chat"]) {
    for (const r of items)
      if (r.scope === scope && (r.scope === "all" || r.target === place[r.scope]))
        map.set(key(r.alias), r);
  }
  return Array.from(map.values()).sort((a, b) => Number(b.pin) - Number(a.pin));
}
function guidance(it, topic) {
  const subject = topic || "현재 장면";
  const body = it.prompt.includes(topicToken) ? it.prompt.split(topicToken).join(subject) : it.prompt + (topic ? `
요청 주제 — ` + topic : "");
  const mode = it.mode === "pause" ? "이번 한 응답은 본편 밖의 별도 화면이다. 장면·시간·회차를 진행하지 말고 INFO·래빗·본편 서술 없이 요청한 결과만 출력한다. 이 화면의 내용과 추측은 본편의 사건이나 인물의 지식으로 확정하지 않는다. 다음 일반 입력은 직전 본편 장면과 마지막 INFO에서 이어간다." : "이번에는 현재 본편의 진행·표기 규칙을 유지하며 요청한 연출을 적용한다.";
  return "[단축어 /" + it.alias + ` · 이번 응답에만 적용]
` + mode + `
` + body;
}
function readImport(value) {
  if (value?.format !== format || !Array.isArray(value.items) || !value.items.length || value.items.length > limits.entries)
    throw Error("LumiShortcuts 단축어 JSON을 선택해 주세요.");
  return value.items.map((x) => clean({ ...x, id: "", target: "" }));
}

// src/style.ts
var css = `
.lsq{--q-accent:var(--lumiverse-primary,#9884e4);--q-dim:var(--lumiverse-text-muted,#9296a6);--q-edge:var(--lumiverse-border,#86869845);--q-soft:color-mix(in srgb,var(--q-accent) 12%,transparent);color:var(--lumiverse-text,inherit);font:inherit;font-size:calc(14px * var(--lumiverse-font-scale,1));line-height:1.52;min-width:0;overflow-wrap:anywhere;word-break:keep-all;box-sizing:border-box;max-width:100%}
.lsq *{box-sizing:border-box;min-width:0}
.lsq [hidden]{display:none!important}
.lsq button,.lsq input,.lsq textarea,.lsq select{font:inherit;color:inherit;letter-spacing:inherit}
.lsq button{display:inline-flex;align-items:center;justify-content:center;border:1px solid transparent;gap:5px;background:none;border-radius:10px;min-height:34px;padding:5px 9px;text-align:center;line-height:1.35;cursor:pointer;flex-shrink:0}
.lsq button:hover,.lsq .soft{background:var(--q-soft);color:var(--q-accent)}
.lsq button:focus-visible,.lsq input:focus-visible,.lsq textarea:focus-visible,.lsq select:focus-visible{outline:2px solid var(--q-accent);outline-offset:1px}
.lsq button:disabled{opacity:.5;cursor:default}
.lsq .main{background:var(--q-accent);color:var(--lumiverse-primary-contrast,#15121d);font-weight:650}
.lsq .main:hover{background:var(--lumiverse-primary-hover,var(--q-accent));color:var(--lumiverse-primary-contrast,#15121d)}
.lsq .danger{color:var(--lumiverse-danger,#eb656e)}
.lsq .sq{width:34px;padding:4px;color:var(--q-dim)}
.lsq .fav{color:var(--lumiverse-warning,#da9729)}
.lsq .line{display:flex;align-items:center;gap:6px;flex-wrap:wrap}
.lsq .spread{justify-content:space-between}
.lsq .tiny,.lsq .help{color:var(--q-dim);font-size:.88em;font-weight:400;line-height:1.5}
.lsq .tiny{white-space:nowrap}
.lsq .entry{display:flex;align-items:center;gap:2px;border-bottom:1px solid var(--q-edge);padding:5px 0}
.lsq .pick{min-height:48px;flex:1;flex-shrink:1;display:flex;align-items:stretch;flex-direction:column;gap:3px;padding:7px 8px;text-align:left}
.lsq .pick b{font-size:1.03em;font-weight:650}
.lsq .pick .help{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.lsq .tag{font-size:.8em;font-weight:500;color:var(--q-accent);background:var(--q-soft);border-radius:6px;padding:2px 6px;white-space:nowrap}
.lsq .lead{font-weight:650;font-size:1.08em}
.lsq .feedback{border-radius:10px;background:var(--q-soft);padding:8px 11px;font-size:.92em;white-space:pre-wrap}
.lsq .feedback:empty{display:none}
.lsq .form{display:grid;gap:13px;margin:0}
.lsq label{display:grid;gap:5px;font-size:.95em;font-weight:600}
.lsq .control{width:100%;font-size:1em;font-weight:400;background:var(--lumiverse-fill-subtle,#89899910);border:1px solid var(--q-edge);border-radius:10px;min-height:39px;padding:9px 11px}
.lsq textarea{resize:vertical;min-height:116px;line-height:1.65}
.lsq .control::placeholder{color:var(--q-dim)}
.lsq option{background:var(--lumiverse-bg-elevated,#22222e);color:var(--lumiverse-text,inherit)}
.lsq .two{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,164px),1fr));gap:10px}
.lsq .check{display:flex;align-items:center;gap:8px;cursor:pointer}
.lsq .check input{width:17px;height:17px;accent-color:var(--q-accent)}
.lsq .text{white-space:pre-wrap;border:1px solid var(--q-edge);padding:11px;border-radius:11px;max-height:36dvh;overflow:auto}
.lsq .foot{border-top:1px solid var(--q-edge);padding-top:10px}
.lsq .empty{padding:16px 6px;color:var(--q-dim);text-align:center}
.lsq .slim{font-size:.92em;padding-inline:7px;gap:4px}
.lsq svg{width:16px;height:16px;flex:none;pointer-events:none}
.lsq:is(.drawer,.modal){padding:12px;display:flex;flex-direction:column;gap:11px;overflow-y:auto;overscroll-behavior:contain;scrollbar-width:thin}
.lsq.drawer{height:100%}
.lsq.modal{max-height:min(72dvh,640px);padding:4px 6px 8px}
.lsq .catalog{display:flex;flex-direction:column;flex:none}
.lsq.strip{width:100%;padding:3px 0}
.lsq:is(.drawer,.modal)>*{flex-shrink:0}
.lsq summary{cursor:pointer;padding:5px 0}
.lsq details+details{border-top:1px solid var(--q-edge)}
.lsq .actions{display:flex;align-items:center;gap:5px;flex-wrap:wrap}
.lsq .chips{display:flex;gap:4px;align-items:center;overflow-x:auto;scrollbar-width:thin}
.lsq .chips button{border-radius:9px;min-height:29px;padding:4px 9px;font-size:12px;max-width:45%;text-overflow:ellipsis;overflow:hidden;white-space:nowrap}
.lsq .chips .chip{color:var(--lumiverse-text-secondary,inherit);border-color:var(--q-edge);display:block}
.lsq .chips .hint{color:var(--q-dim);font-size:12px;padding:0 5px;white-space:nowrap}
.lsq .chips .soft{font-weight:600}
.lsq .auto{display:flex;align-items:center;gap:4px;flex-wrap:wrap;max-height:22dvh;overflow-y:auto;margin-top:5px;border-top:1px solid var(--q-edge);padding-top:5px}
.lsq .auto:empty{display:none}
.lsq .auto button{min-width:0;text-align:left;max-width:100%;padding:6px 9px;flex-shrink:1;background:var(--q-soft);color:var(--q-accent);font-weight:550}
.lsq .auto .tiny{max-width:125px;overflow:hidden;text-overflow:ellipsis}
.lsq .push{margin-left:auto}
@media(pointer:coarse){.lsq button{min-height:42px}.lsq .chips button{min-height:36px}.lsq .sq{width:39px}.lsq .control{font-size:16px}.lsq .auto button{min-height:38px}}
`;
var quickCss = `
/* InputArea also assigns position:relative to every direct child. Keep
   this overlay out of its flex layout regardless of stylesheet order. */
[data-component="InputArea"][data-lsq-open]{z-index:36!important}
[data-component="ChatView"]:has([data-lsq-open]) [data-component="ScrollToBottom"]{visibility:hidden!important}
[data-component="InputArea"][data-lsq-open]>.lsq.lq-panel{
 position:absolute!important;top:auto!important;bottom:calc(100% + 7px)!important;
 inset-inline:0;z-index:44;display:flex;flex-direction:column;min-height:0;
 width:auto;max-width:520px;margin:0;overflow:hidden;isolation:isolate;container-type:inline-size;
 border-radius:16px;border:1px solid var(--q-edge);
 background:var(--lumiverse-bg-opaque,var(--lumiverse-bg-elevated,#25232e));color:var(--lumiverse-text,#f8f7fc);
 box-shadow:0 6px 22px #0d0c1c26;line-height:1.3;letter-spacing:-.02em;
 animation:lq-show .13s ease-out
}
@keyframes lq-show{from{opacity:.55;transform:translateY(4px)}to{opacity:1;transform:translateY(0)}}
@media(prefers-reduced-motion:reduce){.lsq.lq-panel{animation:none!important}}
.lsq.lq-panel button{touch-action:manipulation;min-height:40px;font-size:13px;padding:0 9px;line-height:1.3;box-sizing:border-box;white-space:nowrap;-webkit-tap-highlight-color:transparent}
.lsq.lq-panel .lq-head{flex:none;display:flex;align-items:center;padding:0 5px;gap:1px;border-bottom:1px solid var(--q-edge)}
.lsq.lq-panel .lq-tab{font-weight:600;color:var(--q-dim);border:0;border-radius:0}
.lsq.lq-panel .lq-tab[aria-pressed=true]{box-shadow:inset 0 -2px var(--q-accent);color:inherit;font-weight:750}
.lsq.lq-panel .lq-manage{margin-left:auto;color:var(--q-dim);font-weight:600}
.lsq.lq-panel .lq-add{gap:2px;color:var(--q-accent);font-weight:700}
.lsq.lq-panel .lq-x{font-size:20px;color:var(--q-dim);width:40px}
.lsq.lq-panel .lq-rows{overflow-y:auto;overflow-x:hidden;min-height:0;scrollbar-width:thin;overscroll-behavior:contain;touch-action:pan-y;padding:3px 0}
.lsq.lq-panel .lq-entry{display:flex;align-items:center;padding:0 5px;min-height:51px}
.lsq.lq-panel .lq-pick{flex:1 1 0;flex-direction:column;align-items:stretch;text-align:left;gap:2px;padding:5px 9px;min-height:51px;touch-action:pan-y}
.lsq.lq-panel .lq-name,.lsq.lq-panel .lq-ask{display:flex;align-items:center;gap:5px}
.lsq.lq-panel .lq-name strong,.lsq.lq-panel .lq-note,.lsq.lq-panel .lq-ask strong{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.lsq.lq-panel .lq-name strong{font-size:14px;font-weight:700}
.lsq.lq-panel .lq-name small{flex:none;color:var(--q-accent);font-size:10px}
.lsq.lq-panel .lq-name svg{width:12px;height:12px;color:var(--lumiverse-warning,#d79931)}
.lsq.lq-panel .lq-more{width:44px;min-height:44px;font-size:21px;color:var(--q-dim);touch-action:pan-y}
.lsq.lq-panel .lq-more[aria-expanded=true]{background:var(--q-soft);color:var(--q-accent)}
.lsq.lq-panel .lq-note{color:color-mix(in srgb,currentColor 73%,transparent);font-size:12px;font-weight:400}
.lsq.lq-panel .lq-actions{display:flex;gap:4px;align-items:center;margin-inline:3px}
.lsq.lq-panel .lq-actions button,.lsq.lq-panel .lq-confirm,.lsq.lq-panel .lq-cancel{font-weight:650;min-width:50px;gap:4px}
.lsq.lq-panel .lq-actions svg{width:14px;height:14px}
.lsq.lq-panel .lq-edit{color:var(--q-accent);background:var(--q-soft)}
.lsq.lq-panel :is(.lq-remove,.lq-confirm){color:var(--lumiverse-danger,#f57780);background:color-mix(in srgb,currentColor 12%,transparent)}
.lsq.lq-panel .lq-ask{padding-left:9px;flex:1;font-size:13px}
.lsq.lq-panel .lq-ask span{flex:none}
.lsq.lq-panel .lq-cancel{min-width:76px}
.lsq.lq-panel .lq-empty{padding:16px 12px;font-size:12px;text-align:center;color:var(--q-dim)}
.lsq.lq-panel .feedback{font-size:12px;overflow:auto;max-height:45%;padding:5px 12px}
.lsq.lq-panel[data-lq-small] .lq-note{display:none}
.lsq.lq-panel[data-lq-small] :is(.lq-pick,.lq-entry){min-height:44px}
.lsq.lq-panel[data-lq-short]{overflow-y:auto;overscroll-behavior:contain}
.lsq.lq-panel[data-lq-short] .lq-rows{overflow:visible;flex:none}
@container (max-width:330px){
 .lsq.lq-panel .lq-actions svg{display:none}
 .lsq.lq-panel .lq-head button{padding:0 6px}
}
@container (max-width:278px){
 .lsq.lq-panel .lq-head button{padding:0 4px;font-size:12px}
 .lsq.lq-panel .lq-add{font-size:0!important;gap:0;width:35px}
 .lsq.lq-panel .lq-name small{display:none}
 .lsq.lq-panel .lq-ask{display:grid;gap:0}
}
@media(hover:none){.lsq.lq-panel :is(.lq-pick,.lq-tab,.lq-more[aria-expanded=false]):hover:not(:active){background:none;color:inherit}}
[data-easy-input] .lsq.strip:has([data-lsq-quick]){display:none!important}
[data-component="InputArea"] .lsq.strip:has([data-lsq-quick]) .auto{display:none!important}
`;

// src/look-style.ts
var lookStyle = `
.lsq .skin-bar{display:flex;align-items:center;justify-content:space-between;gap:6px;flex-wrap:wrap;padding:7px 10px;background:var(--q-soft);border-radius:11px}
.lsq .skin-bar .slim{font-size:.88em;min-height:30px}
.lsq button.ls-switch{display:inline-flex;gap:7px;padding:3px 4px;font-weight:600;font-size:.94em}
.lsq .ls-track{display:inline-flex;width:32px;height:19px;padding:3px;border-radius:999px;background:color-mix(in srgb,var(--q-dim) 57%,transparent);flex:none}
.lsq .ls-track::before{content:"";border-radius:50%;width:13px;height:13px;background:white;box-shadow:0 1px 3px #0003}
.lsq [aria-checked=true] .ls-track{background:var(--q-accent);justify-content:flex-end}
.lsq .ls-design{display:flex;align-items:center;justify-content:space-between;gap:5px;flex-wrap:wrap}
.lsq .ls-design select{width:auto;flex:1}
.lsq .ls-design [data-ls-preview]{flex:auto}
.lsq .ls-small.ls-switch{font-size:.82em;flex-direction:column;gap:4px;min-width:42px;min-height:44px;line-height:1.2;color:var(--q-dim)}
.lsq .ls-small.ls-switch .ls-track{transform:scale(.85)}
.lsq .ls-small[aria-checked=true]{color:var(--q-accent)}
.lsq .ls-small:disabled{visibility:hidden}
.lsq .ls-off{font-size:.84em;color:var(--q-dim)}
.lsq .ls-samples{display:flex;gap:4px;flex-wrap:wrap}
.lsq .ls-samples button{font-size:.88em;min-height:29px;padding:5px 9px;border:1px solid var(--q-edge)}
.lsq .ls-samples [aria-pressed=true]{border-color:var(--q-accent);color:var(--q-accent);background:var(--q-soft)}
.lsq .ls-original{border-radius:12px;border:1px solid var(--q-edge);padding:16px;line-height:1.75;white-space:pre-wrap}
.lsq .look-bar{display:flex;align-items:center;justify-content:space-between;gap:8px}
.lsq .look-bar button{background:var(--q-soft);color:var(--q-accent);min-height:28px}
.lsq.lsc-look{padding:4px 0;display:grid;gap:7px;width:100%}
[data-spindle-mount="message_body_before"]:has(.lsc-look[data-view="styled"]) ~ [data-component="MessageContent"]:not([data-display-pending]){display:none!important}
.lsq .look-bar .tiny{overflow-wrap:anywhere}
.lsq .look-bar .slim{flex-shrink:0}
.lsq .look-live{color:var(--q-accent);font-size:.93em;font-weight:600}
.lsq .look-card{--ink:#eaf2ff;--soft:#9fb2cc;--ground:#141f31;--edge:#adcdff26;--accent:#8ecbff;--pad:clamp(13px,3.4cqw,21px);width:100%;border:1px solid var(--edge);border-radius:15px;overflow:hidden;background:var(--ground);color:var(--ink);font-size:1em;line-height:1.7;letter-spacing:-.01em;overflow-wrap:anywhere;white-space:normal;container:look / inline-size;isolation:isolate;box-shadow:0 3px 12px #00000012}
.lsq .look-head{display:flex;align-items:center;flex-wrap:wrap;position:relative;column-gap:10px;row-gap:7px;padding:16px var(--pad);border-bottom:1px solid var(--edge)}
.lsq .look-brand{display:flex;gap:8px;align-items:center;font-size:1.18em;line-height:1.3;font-weight:740;letter-spacing:-.025em}
.lsq .look-brand svg{width:1.22em;height:1.22em;fill:none;stroke:var(--accent);stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round}
.lsq .look-topic{flex-basis:100%;font-size:.9em;color:var(--soft)}
.lsq .look-edition{margin-left:auto;display:inline-flex;align-items:center;font:700 10px/1.2 system-ui,sans-serif;letter-spacing:.12em;color:var(--accent)}
.lsq .look-body{padding:15px var(--pad) 18px;display:grid;gap:10px}
.lsq .look-headline{font-weight:720;font-size:1.07em;line-height:1.53}
.lsq .look-meta{font-size:.85em;color:var(--soft)}
.lsq .look-divider{height:1px;background:var(--edge)}
.lsq .look-reply{display:flex;gap:9px;align-items:flex-start;padding:3px 0;font-size:.96em}
.lsq .look-initial{align-self:flex-start;flex:none;display:grid;place-items:center;border-radius:50%;width:24px;height:24px;background:color-mix(in srgb,var(--tint) 16%,var(--ground));color:var(--tint);font-size:12px;font-weight:700}
.lsq .look-who{font-weight:700;color:var(--tint);margin-right:.68em}
.lsq .tone-0{--tint:#aabaff}.lsq .tone-1{--tint:#f5c582}.lsq .tone-2{--tint:#77dbcc}.lsq .tone-3{--tint:#f5a1cd}.lsq .tone-4{--tint:#92cdff}.lsq .tone-5{--tint:#bdde88}
.lsq .look-forum .look-head{background:linear-gradient(117deg,#163662,#1d467b 70%,#275894);border-bottom:2px solid var(--accent);--soft:#cbdefc}
.lsq .look-forum .look-edition{color:#c3defd;border:1px solid #c3defd55;border-radius:5px;padding:4px 7px}
.lsq .look-thread{display:grid;gap:9px}
.lsq .look-kicker{color:var(--accent);font-size:.96em;font-weight:650;line-height:1.6}
.lsq .look-kicker+.look-meta{margin-top:-6px}
.lsq .look-thread+.look-thread{padding-top:12px;border-top:1px solid var(--edge)}
.lsq .look-thread .look-headline{display:flex;align-items:baseline;gap:9px}
.lsq .look-index{font:800 12px system-ui,sans-serif;color:var(--accent);font-variant-numeric:tabular-nums}
.lsq .look-forum .look-reply{padding:8px 10px;background:#afd0ff0c;border-radius:8px;line-height:1.55}
.lsq .look-forum .look-reply+.look-reply{margin-top:-5px}
.lsq .look-forum .sub{margin-left:20px;border-left:2px solid #79b7ff77;border-radius:0 8px 8px 0}
.lsq .look-news{--ground:#efe4c9;--ink:#30251c;--accent:#793a29;--soft:#72503d;--edge:#70482c52;font-family:"Batang","Noto Serif KR","Nanum Myeongjo",Georgia,serif;background:linear-gradient(111deg,#fff9e850,transparent 60%,#bb945d18),repeating-linear-gradient(0deg,transparent 0 3px,#90541507 3px 4px),var(--ground);border-radius:4px}
.lsq .look-news .look-head{display:grid;grid-template-columns:1fr;text-align:center;gap:6px;padding:14px 0 9px;margin:0 var(--pad);border-bottom:4px double var(--ink)}
.lsq .look-news .look-brand{font-size:clamp(23px,7cqw,46px);font-weight:900;justify-content:center;letter-spacing:.06em;line-height:1.24}
.lsq .look-news .look-brand svg{width:.94em;height:.94em;stroke:var(--ink);stroke-width:1.2}
.lsq .look-news .look-edition{order:-1;justify-self:center;margin:0;letter-spacing:.23em;font-family:Georgia,serif}
.lsq .look-news .look-topic{border-top:1px solid var(--ink);padding-top:5px}
.lsq .look-news .look-feature{font-size:clamp(19px,5cqw,31px);font-weight:900;letter-spacing:-.035em;line-height:1.32;text-wrap:balance}
.lsq .look-news .look-p{line-height:1.85}
.lsq .look-news .look-headline{border-top:1px solid var(--ink);padding-top:9px;color:var(--accent)}
.lsq .look-news .look-meta{font-family:inherit;color:var(--soft)}
.lsq .look-stream{--ground:#151425;--ink:#f1efff;--soft:#b2acca;--edge:#bfacff2b;--accent:#c7acff}
.lsq .look-stream .look-head{background:linear-gradient(120deg,#312456,#211b36)}
.lsq .look-stream .look-edition{background:#f44365;color:white;padding:4px 7px;border-radius:5px;gap:5px}
.lsq .look-stream .look-edition:before{content:"";width:6px;height:6px;border-radius:50%;background:currentColor}
.lsq .look-stream .look-reply{font-size:1em;line-height:1.65}
.lsq .look-stream .look-body{gap:6px}

.lsq .look-bonds{--ground:#102728;--ink:#e6f4f3;--soft:#a2c5c3;--accent:#88dec8;--edge:#81c5bf40}
.lsq .look-bonds .look-head{background:linear-gradient(109deg,#164042,#0f2e2e)}
.lsq .look-group{border:1px solid var(--edge);border-radius:11px;background:#d5fff909;padding:12px;display:grid;gap:10px}
.lsq .look-group .look-p{font-size:.95em;color:#c9e0df;text-align:center}
.lsq .look-pair{display:grid;grid-template-columns:minmax(0,1fr) 42px minmax(0,1fr);align-items:center;gap:4px;justify-items:center}
.lsq .look-node{display:flex;align-items:center;justify-content:center;gap:7px;font-weight:700;flex-wrap:wrap;text-align:center}
.lsq .look-node .look-initial{height:29px;width:29px;border:1px solid color-mix(in srgb,var(--tint) 34%,transparent)}
.lsq .look-arrow{font-size:1.65em;line-height:1;color:var(--accent);font-family:system-ui,sans-serif}
.lsq .look-scene{--ground:#101e33;--ink:#edf3ff;--accent:#ffdc9b;--soft:#f2dfbd;--edge:#94b6da40}
.lsq .look-scene .look-head{isolation:isolate;min-height:122px;align-content:flex-end;justify-content:flex-start;background:linear-gradient(0deg,#102139 0 17%,#b5846c 18%,#7e7e9d 44%,#2f4b73 76%,#192c4b)}
.lsq .look-scene .look-head:before,.lsq .look-scene .look-head:after{content:"";position:absolute;z-index:-1;inset:0;pointer-events:none}
.lsq .look-scene .look-head:before{background:radial-gradient(circle at 77% 51%,#fff0ce 0 19px,#ffe4ae33 20px,transparent 52px),radial-gradient(circle at 66% 18%,#ffe 0 1px,transparent 1.5px),radial-gradient(circle at 28% 24%,#ffe 0 1px,transparent 1.5px),radial-gradient(circle at 36% 31%,#ffe 0 1px,transparent 1.5px)}
.lsq .look-scene .look-head:after{background:linear-gradient(0deg,#0e1e35,#274562);clip-path:polygon(0 29%,9% 53%,14% 46%,24% 65%,31% 58%,47% 78%,54% 69%,64% 82%,76% 82%,87% 68%,92% 73%,100% 57%,100% 100%,0 100%)}
.lsq .look-scene .look-brand,.lsq .look-scene .look-topic{text-shadow:0 1px 5px #06101e}
.lsq .look-scene .look-edition{position:absolute;top:13px;left:var(--pad);color:#fff9de;letter-spacing:.19em}
.lsq .look-scene .look-body{font:1.02em/1.9 "Batang","Noto Serif KR",Georgia,serif;gap:13px}
.lsq .look-scene .look-headline{color:var(--accent);font-size:1.16em}
.lsq .look-scene .look-quote{padding-left:13px;border-left:2px solid #ffda9288;color:#ffebcb}
.lsq.lsc-look[data-view=native] .look-card{border-radius:10px}
.lsq.lsc-look[data-view=native] .look-head{border-bottom:none}
@container look (max-width:330px){.lsq .look-group{padding:9px}.lsq .look-pair{grid-template-columns:1fr 27px 1fr}.lsq .look-node{flex-direction:column}.lsq .look-node .look-initial{align-self:center}}
.lsq:is(.modal,.drawer){container-type:inline-size}
@container (max-width:360px){.lsq .entry{gap:0}.lsq .entry .sq{width:29px}.lsq .pick{padding-inline:5px}.lsq .ls-small.ls-switch{min-width:35px}.lsq .entry .help{font-size:.83em}.lsq .entry .tag{font-size:.74em}.lsq .skin-bar{padding:5px}.lsq .entry .pick .line{gap:3px}}
`;

// src/board.ts
var pref = "lumi_shortcuts:board:theme:1";
var dark = false;
try {
  dark = window.localStorage.getItem(pref) === "dark";
} catch {}
function el(cls, text = "", tag = "div") {
  const e = document.createElement(tag);
  e.className = cls;
  e.textContent = text;
  return e;
}
function button(label, cls, run) {
  const b = el(cls, label, "button");
  b.type = "button";
  b.addEventListener("click", (ev) => {
    ev.stopPropagation();
    run();
  });
  return b;
}
function paint(root) {
  root.dataset.galleryMode = dark ? "dark" : "light";
  root.querySelectorAll("[data-lsg-mode]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.lsgMode === root.dataset.galleryMode)));
}
function boardTheme() {
  const sw = el("lsg-switch");
  sw.setAttribute("role", "group");
  sw.setAttribute("aria-label", "커뮤 배경");
  for (const [mode, label] of [["light", "밝게"], ["dark", "어둡게"]]) {
    const b = button(label, "lsg-choice", () => {
      dark = mode === "dark";
      try {
        window.localStorage.setItem(pref, mode);
      } catch {}
      document.querySelectorAll(".lsq .look-forum,.lsq .lsg-switch").forEach((e) => paint(e));
    });
    b.dataset.lsgMode = mode;
    b.title = "커뮤 배경 " + label;
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    const p = document.createElementNS(svg.namespaceURI, "path");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("aria-hidden", "true");
    p.setAttribute("d", mode === "light" ? "M17 12a5 5 0 1 1-10 0 5 5 0 0 1 10 0M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5" : "M20.8 14.2A9 9 0 0 1 9.7 3.1 9 9 0 1 0 20.8 14.2Z");
    svg.append(p);
    b.prepend(svg);
    sw.append(b);
  }
  paint(sw);
  return sw;
}
var clean2 = (line) => line.replace(/^#{1,6}\s+/, "").replace(/\*\*([^*]+)\*\*/g, "$1").replace(/\x60([^\x60]+)\x60/g, "$1").trim();
function splitPosts(text) {
  const before = [], posts = [];
  let cur, branchList = false;
  for (const src of text.split(/\r?\n/)) {
    const raw = src.trim(), t = clean2(raw).replace(/^[-*•]\s+(?=\[[^\]]+\]\s*.+\[\d+\]$)/, "");
    if (!t || /^([-_=━─═])\1{2,}$/.test(t) || /^(?:\x60{3,}|~{3,})[\w-]*$/.test(t))
      continue;
    if (!cur && /^(?:\[|【)[^\]】]*(?:갤러리|게시판|커뮤니티)[^\]】]*(?:\]|】)$/.test(t)) {
      before.push(t);
      continue;
    }
    const headline = /^#{1,6}\s/.test(raw) || /^\*\*[^*]+\*\*$/.test(raw);
    const titled = /^(?:\d{1,3}[.)]\s*)?(?:\[[^\]]{1,16}\]|제목\s*[:：])/.test(t);
    const postCount = /(?:\[\d+\]|\(\d+\)|💬\s*\d+)$/.test(t);
    const section = /^(?:💬\s*)?\[?(?:댓글|덧글|본문|대댓글|글쓴이|작성자)(?:[\s\]:：(\d]|$)/u.test(t);
    if (!cur && !titled && (/(?:게시판|갤러리|커뮤니티|인기글|실시간\s*(?:BEST|베스트)|개념글)/i.test(t) || /^(?:🏴|⚓|🌐|🏝|📣|📌|🔥)/u.test(t) || /^(?:지역|시각|시간|주제|위치)\s*[:：]/.test(t))) {
      before.push(t);
      continue;
    }
    const meta = /^(?:작성자|글쓴이|닉네임|조회수?|추천수?|작성일|👤|🕒|📅)\s*[:：\s|·\d]|(?:조회수?|추천수?)\s*[:：]?\s*[\d,]+/u.test(t);
    const isReply = /^(?:ㄴ|↳|⤷|>|└|┗|[-•*]\s*)|^[^:：]{1,28}[:：]\s+/.test(t);
    if (!meta && !section && (!isReply && (!cur || titled || headline || postCount) || /^제목\s*[:：]/.test(t) || titled && postCount)) {
      const title = t.replace(/^제목\s*[:：]\s*/, "");
      const key = (s) => s.replace(/^\d{1,3}[.)]\s*/, "").replace(/\s*(?:\[\d+\]|\(\d+\)|💬\s*\d+)$/, "").replace(/\s+/g, "");
      const prior = posts.find((p) => !p.rows.length && !p.meta.length && key(p.title) === key(title));
      branchList = false;
      if (prior) {
        cur = prior;
        continue;
      }
      cur = { title, rows: [], meta: [], who: "", time: "", views: "", up: "" };
      posts.push(cur);
      continue;
    }
    if (!cur) {
      before.push(t);
      continue;
    }
    if (meta && !cur.rows.length) {
      cur.meta.push(t);
      cur.views = t.match(/조회수?\s*[:：]?\s*([\d,.]+(?:만|천)?)/)?.[1] || cur.views;
      cur.up = t.match(/추천수?\s*[:：]?\s*([\d,.]+(?:만|천)?)/)?.[1] || cur.up;
      const parts = t.split(/\s*[·｜|ㅣ／]\s*|\s{2,}/);
      if (!/^(?:조회|추천|작성일|\d{1,2}:\d{2})/.test(parts[0]))
        cur.who = parts[0].replace(/^(?:👤|작성자|글쓴이|닉네임)\s*[:：]?\s*/u, "").split(/\s+(?:조회|추천)/)[0] || cur.who;
      cur.time = parts.find((x) => /전$|\d:\d{2}|\d{2}[./]\d{2}/.test(x) && !/조회|추천/.test(x)) || cur.time;
    } else {
      if (/^ㄴ\s/.test(t) && /^(?:💬\s*)?\[?(?:댓글|덧글)/.test(cur.rows.at(-1) || ""))
        branchList = true;
      cur.rows.push(branchList && /^ㄴ\s/.test(src) ? t.replace(/^ㄴ\s+/, "") : t);
    }
  }
  return { before, posts };
}
function subject(s) {
  const h = el("lsg-subject");
  const parts = s.match(/^((?:\d{1,3}[.)]\s*)?\[[^\]]{1,16}\]\s*)?(.*?)(\s*(?:\[\d+\]|\(\d+\)|💬\s*\d+))?$/u);
  if (parts[1])
    h.append(el("lsg-category", parts[1], "span"));
  h.append(document.createTextNode(parts[2]));
  if (parts[3])
    h.append(el("lsg-count", parts[3], "span"));
  return h;
}
function detail(p, collapsed = false) {
  const post = el("look-thread"), head = el("lsg-title"), body = el("lsg-copy"), comments = el("lsg-comments");
  const tones = new Map;
  head.append(subject(p.title));
  if (p.meta.length)
    head.append(el("lsg-meta", p.meta.join("  |  ")));
  post.append(head);
  let label = "", count = 0;
  for (const row of p.rows) {
    if (/^(?:💬\s*)?\[?(댓글|덧글)\s*(?:[\[(]?\d+개?[\])]?)?\]?\s*[:：]?$/u.test(row)) {
      label = row;
      continue;
    }
    const r = row.match(/^(?:[-•*]\s*)?(?:(ㄴ+|↳|⤷|>|└|┗)\s*)?(?:[-•]\s*)?([^:：]{1,32}?)\s*[:：]\s*(.+)$/u);
    if (r && !/^(?:본문|내용|출처|장소|제목|시간|시각|조회|작성자|추천|글쓴이|\d+)$/.test(r[2])) {
      const nick = r[2].trim(), name = el("look-who"), ip = nick.match(/^(.+?)(\(\d{1,3}\.[\d.*]+\))$/);
      name.textContent = ip ? ip[1] : nick;
      if (ip)
        name.append(el("lsg-ip", ip[2], "span"));
      if (!tones.has(nick))
        tones.set(nick, tones.size % 6);
      const reply = el("look-reply tone-" + tones.get(nick) + (r[1] ? " sub" : ""));
      reply.append(name, el("look-said", r[3]));
      comments.append(reply);
      count++;
    } else
      (count || label ? comments : body).append(el("lsg-par", row));
  }
  if (body.childElementCount)
    post.append(body);
  if (count || label) {
    let sync = function() {
      toggle.textContent = comments.hidden ? "펼치기 ▾" : "접기 ▴";
      toggle.setAttribute("aria-expanded", String(!comments.hidden));
    };
    comments.hidden = collapsed;
    const line = el("lsg-commentline");
    const toggle = button("", "lsg-toggle", () => {
      comments.hidden = !comments.hidden;
      sync();
    });
    sync();
    line.append(el("", "전체 댓글"), el("lsg-count", String(count)), toggle);
    if (label && (!count || /\d/.test(label) && Number(label.match(/\d+/)?.[0]) !== count))
      line.firstElementChild.textContent = label + " · 표시";
    post.append(line, comments);
  }
  return post;
}
var galleries = new WeakMap;
function refreshForum(panel, text) {
  galleries.get(panel)?.(text);
}
function forum(topic, text) {
  const panel = el("look-card look-forum"), brand = el("lsg-brand"), logo = el("lsg-logo", "Lumi"), heading = el("lsg-heading");
  const name = el("look-topic", topic.trim() || "자유", "span"), suffix = document.createTextNode("");
  heading.append(name, suffix);
  brand.append(logo, heading, boardTheme());
  panel.append(brand);
  paint(panel);
  const wrap = el("look-body"), intro = el("lsg-intro"), nav = el("lsg-nav"), feed = el("lsg-feed"), rows = el("lsg-rows");
  const tabs = [button("전체글", "lsg-tab", () => setMode(-1)), button("목록", "lsg-tab", () => setMode(-2))];
  const status = el("lsg-status"), cols = el("lsg-cols");
  nav.append(...tabs, status);
  for (const label of ["번호", "제목", "글쓴이", "작성일", "조회", "추천"])
    cols.append(el("", label));
  rows.append(cols);
  const entries = [];
  let mode = -1;
  function setMode(next) {
    mode = next >= entries.length ? -1 : next;
    rows.hidden = mode !== -2;
    feed.hidden = !rows.hidden;
    tabs[0].setAttribute("aria-pressed", String(mode === -1));
    tabs[1].setAttribute("aria-pressed", String(mode === -2));
    entries.forEach(({ post }, i) => {
      post.hidden = mode >= 0 && mode !== i;
    });
    const label = mode >= 0 ? mode + 1 + " / " + entries.length : "게시글 " + entries.length + "개";
    if (status.textContent !== label)
      status.textContent = label;
    if (mode >= 0)
      entries[mode].post.querySelector(".lsg-title")?.setAttribute("tabindex", "-1");
  }
  function update(next) {
    const { before, posts } = splitPosts(next);
    const found = before[0]?.match(/^(?:\[|【)([^\]】]{1,64}갤러리(?:\s*\([^)]*\))?)(?:\]|】)$/)?.[1]?.trim();
    const title = topic.trim() || found || "자유";
    const tag = /갤러리(?:\s*\([^)]*\))?$/.test(title) ? "" : " 갤러리";
    if (name.textContent !== title)
      name.textContent = title;
    if (suffix.data !== tag)
      suffix.data = tag;
    if (found === title + tag && posts.length)
      before.shift();
    if (!before.length && !posts.length) {
      wrap.remove();
      return;
    }
    if (!wrap.parentNode)
      panel.append(wrap);
    if (before.length) {
      const label = before.join(`
`);
      if (intro.textContent !== label)
        intro.textContent = label;
      if (!intro.parentNode)
        wrap.prepend(intro);
    } else
      intro.remove();
    while (entries.length > posts.length) {
      const prev = entries.pop();
      prev.row.remove();
      prev.post.remove();
    }
    if (!posts.length) {
      nav.remove();
      feed.remove();
      rows.remove();
      mode = -1;
      return;
    }
    if (!nav.parentNode)
      wrap.append(nav, rows, feed);
    posts.forEach((p, i) => {
      const old = entries[i], sig = JSON.stringify(p);
      if (old?.sig === sig)
        return;
      const summary = JSON.stringify([p.title, p.who, p.time, p.views, p.up]);
      const row = old?.row ?? button("", "lsg-row", () => {
        setMode(i);
        entries[i]?.post.querySelector(".lsg-title")?.focus({ preventScroll: true });
      });
      if (summary !== old?.summary) {
        row.replaceChildren(el("lsg-no", String(i + 1)), subject(p.title), el("lsg-author", p.who || "—"), el("", p.time || "—"), el("", p.views || "—"), el("lsg-up", p.up || "—"));
      }
      let post = detail(p, !!old?.post.querySelector(".lsg-comments[hidden]"));
      if (old) {
        const line = old.post.querySelector(".lsg-commentline"), fresh = post.querySelector(".lsg-commentline");
        if (line && fresh) {
          for (let n = 0;n < 2; n++)
            if (line.children[n].textContent !== fresh.children[n].textContent)
              line.children[n].textContent = fresh.children[n].textContent;
          const oldComments = old.post.querySelector(".lsg-comments"), newComments = post.querySelector(".lsg-comments");
          while (oldComments.childElementCount > newComments.childElementCount)
            oldComments.lastElementChild.remove();
          Array.from(newComments.children).forEach((reply, j) => {
            const previous = oldComments.children[j];
            if (!previous)
              oldComments.append(reply);
            else if (!previous.isEqualNode(reply))
              previous.replaceWith(reply);
          });
          for (const cls of [".lsg-title", ".lsg-copy"]) {
            const prior = old.post.querySelector(cls), next = post.querySelector(cls);
            if (!next)
              prior?.remove();
            else if (!prior)
              line.before(next);
            else if (!prior.isEqualNode(next))
              prior.replaceWith(next);
          }
          post = old.post;
        } else
          old.post.replaceWith(post);
      } else {
        rows.append(row);
        feed.append(post);
      }
      entries[i] = { sig, summary, row, post };
    });
    setMode(mode);
  }
  galleries.set(panel, update);
  update(text);
  return panel;
}
var boardStyle = `
.lsq .look-card.look-forum{--ink:#202126;--soft:#646875;--edge:#d8dae2;--accent:#354484;--ground:#fff;--tint-bg:#f6f7fa;--spot:#c13c2d;--bar:#3b4890;--pad:clamp(11px,3cqw,20px);font-family:"Malgun Gothic","Apple SD Gothic Neo",system-ui,sans-serif;line-height:1.55;border-radius:5px;word-break:normal;letter-spacing:-.02em;box-shadow:none}
.lsq .look-card.look-forum[data-gallery-mode=dark]{--ink:#e9eaf0;--soft:#afb4c5;--edge:#393e4a;--accent:#aabaff;--ground:#1b1e26;--tint-bg:#242832;--spot:#ff9082;--bar:#293467;color-scheme:dark}
.lsq .lsg-brand{display:flex;gap:11px;align-items:center;background:var(--bar);color:white;padding:10px var(--pad);line-height:1.35}
.lsq .lsg-logo{font:italic 900 23px/1 Arial,sans-serif;letter-spacing:-1.4px;border-right:1px solid #ffffff55;padding-right:12px}
.lsq .lsg-heading{font-weight:700;font-size:1.07em;flex:1;overflow-wrap:anywhere}
.lsq .look-forum .look-topic{font:inherit;color:inherit}
.lsq .lsg-switch{display:inline-flex;flex:none;background:#22295166;border:1px solid #cdd8ff66;padding:2px;border-radius:5px;gap:1px}
.lsq .lsg-switch .lsg-choice{font-size:12px;color:#f3f6ff;min-height:31px;border-radius:3px;padding:4px 8px;gap:4px}
.lsq .lsg-switch .lsg-choice[aria-pressed=true]{background:white;color:#33417e;font-weight:700}
.lsq .lsg-switch[data-gallery-mode=dark] .lsg-choice[aria-pressed=true]{background:#c7d2ff;color:#172156}
.lsq .lsg-switch .lsg-choice:hover{box-shadow:inset 0 0 0 1px #ffffff80}
.lsq .lsg-choice svg{width:15px;height:15px;fill:none;stroke:currentColor;stroke-width:1.9;stroke-linecap:round;stroke-linejoin:round}
.lsq .look-forum .look-body{padding:0;display:block}
.lsq .lsg-intro{white-space:pre-line;padding:8px var(--pad);background:var(--tint-bg);border-bottom:1px solid var(--edge);font-weight:700;font-size:.93em;color:var(--accent)}
.lsq .lsg-nav{display:flex;align-items:center;gap:16px;padding:0 var(--pad);border-bottom:2px solid var(--accent)}
.lsq .lsg-nav .lsg-tab{border:0;border-radius:0;color:var(--soft);padding:0 3px;min-height:41px;font-weight:600}
.lsq .lsg-tab[aria-pressed=true]{color:var(--accent);box-shadow:inset 0 -3px var(--accent);font-weight:800}
.lsq .lsg-status,.lsq .lsg-toggle{margin-left:auto;color:var(--soft);font-size:12px}
.lsq .look-forum .look-thread{display:block;padding:0;border:0}
.lsq .look-forum .look-thread+.look-thread{border-top:7px solid var(--tint-bg);box-shadow:0 -1px var(--edge)}
.lsq .lsg-title{padding:12px var(--pad);border-bottom:1px solid var(--edge)}
.lsq .lsg-subject{font-size:1.1em;font-weight:700;color:var(--ink);overflow-wrap:anywhere}
.lsq .lsg-category{color:var(--accent);font-size:.93em;margin-right:3px}
.lsq .lsg-count{color:var(--spot);font-size:.92em;font-weight:700}
.lsq .lsg-meta{font-size:.88em;color:var(--soft);margin-top:5px;white-space:pre-wrap;word-break:keep-all}
.lsq .lsg-copy{padding:21px var(--pad) 25px;line-height:1.75;font-size:1.055em}
.lsq .lsg-par+.lsg-par{margin-top:9px}
.lsq .lsg-commentline{display:flex;align-items:center;gap:5px;font-size:.94em;font-weight:700;padding:2px var(--pad);border-top:1px solid var(--edge);border-bottom:1px solid var(--edge);background:var(--tint-bg)}
.lsq .look-forum .lsg-toggle{padding:2px 1px 2px 8px;min-height:34px}
.lsq .look-forum .look-reply{display:grid;grid-template-columns:minmax(80px,19%) 1fr;gap:12px;padding:10px var(--pad);margin:0;border:0;border-radius:0;background:var(--ground);border-bottom:1px dotted var(--edge);line-height:1.6}
.lsq .look-forum .look-reply+.look-reply{margin-top:0}
.lsq .look-forum .look-who{color:var(--accent);margin:0;font-size:.94em}
.lsq .look-forum .lsg-ip{color:var(--soft);font-size:.91em;font-weight:400}
.lsq .look-forum .sub{position:relative;padding-left:calc(var(--pad) + 23px);background:var(--tint-bg);margin-left:0}
.lsq .look-forum .sub:before{content:"";position:absolute;top:14px;left:var(--pad);width:9px;height:9px;border-left:1.5px solid var(--soft);border-bottom:1.5px solid var(--soft)}
.lsq .lsg-comments>.lsg-par{padding:5px var(--pad)}
.lsq .look-forum :is(.lsg-cols,.lsg-row){display:grid;width:100%;grid-template-columns:38px minmax(0,1fr) 15% 13% 10% 9%;color:var(--soft);font-size:.9em;gap:5px;align-items:center;text-align:center;padding:9px 8px;border:0;border-bottom:1px solid var(--edge);border-radius:0}
.lsq .lsg-cols{background:var(--tint-bg);font-weight:700}
.lsq .lsg-row .lsg-subject{text-align:left;font-weight:500;font-size:1.08em}
.lsq .lsg-row:hover{background:var(--tint-bg)}
.lsq .lsg-up{font-weight:700;color:var(--accent)}
.lsq .look-forum button:focus-visible{outline:2px solid currentColor;outline-offset:-3px}
@container look (max-width:570px){
 .lsq .lsg-logo,.lsq .look-forum .lsg-cols,.lsq .lsg-no{display:none}
 .lsq .look-forum .lsg-row{grid-template-columns:minmax(0,1fr) auto auto auto;gap:6px 10px;padding:12px var(--pad);text-align:left;font-size:.86em;line-height:1.5}
 .lsq .lsg-row .lsg-subject{grid-column:1/-1;font-size:1.2em}
 .lsq .lsg-row>:nth-child(5):before{content:"조회 "}.lsq .lsg-up:before{content:"추천 "}
 .lsq .look-forum .look-reply{grid-template-columns:1fr;gap:3px;padding-block:11px}
 .lsq .lsg-switch .lsg-choice{padding-inline:6px;min-height:34px}
 .lsq .lsg-brand{gap:6px}
}
@container look (max-width:355px){
 .lsq .lsg-brand .lsg-choice svg{display:none}
 .lsq .look-forum .lsg-row{grid-template-columns:1fr 1fr;gap:5px}
 .lsq .lsg-heading{font-size:.99em}
}
`;

// src/looks.ts
var samples = {
  forum: { topic: "하트 해적단", text: [
    "## [목격담] 방금 항구에 노란 잠수함 들어옴 [3]",
    "부두지기 · 10분 전 · 조회 1,482 · 추천 86",
    "아까부터 부두에 사람들 몰리길래 해왕류라도 뜬 줄 알았는데, 흰곰이 장바구니 들고 나오는 중.",
    "항해중독: 잠수함보다 그게 더 신기한데?",
    "ㄴ 소금빵: 그 곰 우리 가게 단골임. 빵 사러 오면 꼭 인사함.",
    "이스트블루: 사진 좀 올려 봐 ㅋㅋ",
    "## [질문] 오늘 장터에 생선이 안 보이는 이유 [7]",
    "## [잡담] 부두에 줄 선 사람들 다 빵집 손님이냐 [12]"
  ].join(`
`) },
  news: { topic: "워터 세븐", text: [
    "## 바다 열차, 폭풍을 뚫고 다시 기적을 울리다",
    "워터 세븐 특파원 · 아침판",
    "첫차가 기나긴 밤을 지나 역으로 미끄러져 들어왔다. 플랫폼을 가득 메운 조선공들이 일제히 모자를 허공에 던졌다.",
    "## 해역 단신",
    "조선소, 파손된 선박 수리 접수 재개",
    "항구의 새벽 시장, 사흘 만에 문 열어"
  ].join(`
`) },
  stream: { topic: "밀짚모자 일당의 첫 상륙", text: [
    "귤도둑: 와 저기서 저렇게 뛰어내린다고?",
    "주먹밥: 조로 벌써 다른 섬 가는 중 ㅋㅋㅋ",
    "파란코: 잠깐 뒤에 표지판 봤어?",
    "해군견습: 저거 지난 화에 나온 문양이잖아",
    "귤도둑: 소름… 다시 보러 간다",
    "구름수집가: 나미 표정 너무 현실적임 ㅋㅋ"
  ].join(`
`) },
  bonds: { topic: "동료들의 관계", text: [
    "## 나미 → 루피",
    "잔소리는 늘었지만 바다에서 내린 결정은 믿고 따른다.",
    "## 루피 → 나미",
    "폭풍이 몰아치자 키를 맡기며 망설임 없이 웃었다.",
    "## 조로 ↔ 상디",
    "말만 붙으면 다투지만 전투 중에는 서로의 빈틈을 메운다."
  ].join(`
`) },
  scene: { topic: "새벽의 등대", text: [
    "## 그 무렵, 동쪽 곶",
    "파도가 방파제를 넘을 때마다 등대의 낡은 창틀이 가늘게 떨렸다.",
    "“오늘은 배가 올 리가 없는데.”",
    "노인은 손에 든 신문을 접었다. 수평선 저편에서 두 번째 불빛이 반짝였다."
  ].join(`
`) }
};
var element = (tag, name, text = "") => {
  const e = document.createElement(tag);
  if (name)
    e.className = name;
  if (text)
    e.textContent = text;
  return e;
};
var div = (cls, t = "") => element("div", cls, t);
var span = (cls, t = "") => element("span", cls, t);
function add(parent, ...children) {
  parent.append(...children);
  return parent;
}
var titles = { forum: "자유 게시판", news: "세계경제신문", stream: "실시간 반응", bonds: "인물 관계도", scene: "시점 전환" };
var editions = { forum: "POPULAR", news: "WORLD ECONOMY JOURNAL", stream: "LIVE", bonds: "RELATIONS", scene: "MEANWHILE" };
var iconPaths = {
  forum: "M4 3h16a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1h-9l-6 4v-4H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1ZM7 8h10M7 12h6",
  news: "M3 12h18M12 3c-6 4-6 14 0 18M12 3c6 4 6 14 0 18M5 7h14M5 17h14M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0",
  stream: "M8 8a6 6 0 0 0 0 8m8-8a6 6 0 0 1 0 8M5 5a10 10 0 0 0 0 14M19 5a10 10 0 0 1 0 14M14 12a2 2 0 1 1-4 0 2 2 0 0 1 4 0",
  bonds: "M15 6a3 3 0 1 1-6 0 3 3 0 0 1 6 0ZM9 18a3 3 0 1 1-6 0 3 3 0 0 1 6 0ZM21 18a3 3 0 1 1-6 0 3 3 0 0 1 6 0ZM10 9l-3 6m7-6 3 6m-8 0h6",
  scene: "M3 15l18-10-7 16-3-7-8 1ZM11 14l10-9"
};
function mark(kind) {
  const ns = "http://www.w3.org/2000/svg";
  const s = document.createElementNS(ns, "svg"), p = document.createElementNS(ns, "path");
  s.setAttribute("viewBox", "0 0 24 24");
  s.setAttribute("aria-hidden", "true");
  p.setAttribute("d", iconPaths[kind]);
  s.append(p);
  return s;
}
function band(kind, topic) {
  const h = div("look-head");
  const title = div("look-brand");
  title.append(mark(kind), span("", titles[kind]));
  h.append(title, span("look-edition", editions[kind]));
  if (topic)
    h.append(div("look-topic", topic.slice(0, 140) + (topic.length > 140 ? "…" : "")));
  return h;
}
var hashName = (name) => Array.from(name).reduce((n, x) => (n * 31 + x.charCodeAt(0)) % 1013, 0) % 6;
var first = (text) => Array.from(text)[0] || "•";
function userLine(name, body, colors, nested = false) {
  if (!colors.has(name)) {
    let color = hashName(name);
    const used = new Set(colors.values());
    while (used.size < 6 && used.has(color))
      color = (color + 1) % 6;
    colors.set(name, color);
  }
  const row = div("look-reply tone-" + colors.get(name) + (nested ? " sub" : ""));
  row.append(span("look-initial", first(name)), add(div("look-post"), span("look-who", name), span("look-said", body)));
  return row;
}
function pair(a, dir, b) {
  const row = div("look-pair");
  for (const text of [a, b]) {
    if (row.childElementCount)
      row.append(span("look-arrow", dir));
    row.append(add(div("look-node tone-" + hashName(text)), span("look-initial", first(text)), span("", text)));
  }
  return row;
}
function drawText(body, kind, text) {
  const lines = text.split(/\r?\n/).map((x) => x.trim()).filter(Boolean);
  let seq = 0, section = body;
  const colors = new Map;
  for (const row of lines) {
    if (/^(?:-{3,}|={3,}|_{3,}|[━─]{3,})$/.test(row)) {
      section.append(div("look-divider"));
      continue;
    }
    const line = row.replace(/^#{1,6}\s+/, "").replace(/^\*\*([^*]+)\*\*$/, "$1").trim();
    const header = /^#{1,6}\s+/.test(row) || /^\*\*[^*]+\*\*$/.test(row);
    const meta = /^(?:작성자|글쓴이|조회|추천|[🕒👤📰📅📍🗓🌐])|(?:조회\s*[\d:]|추천\s*[\d:]|기자\s*[|·]|특파원\s*[|·])/.test(line);
    const reply = line.match(/^(?:(ㄴ|↳|⤷|>|└|┗)\s*)?(?:[-•]\s*)?(?:\*\*)?([^:：\n]{1,24}?)(?:\*\*)?\s*[:：]\s+?(.+)$/u);
    const relation = line.match(/^(.{1,24}?)\s*(↔|→|←|⇄|⟷|⇢|<->|->|<-)\s*([^:：|｜]{1,24})(?:\s*[:：|｜]\s*(.+))?$/u);
    if (kind === "bonds" && relation) {
      section = div("look-group");
      body.append(section);
      section.append(pair(relation[1].trim(), relation[2], relation[3].trim()));
      if (relation[4])
        section.append(div("look-p", relation[4]));
      continue;
    }
    if (kind === "forum" && !seq && (/^(?:🏴|🌐|⚓|🏝|🔥|📣|📌)/u.test(line) || !line.startsWith("[") && /(?:커뮤니티|갤러리|게시판|인기글|\bBEST\b)/i.test(line))) {
      body.append(div("look-kicker", line));
      continue;
    }
    if (kind === "forum" && !seq && body.querySelector(".look-kicker") && reply) {
      body.append(div("look-meta", line));
      continue;
    }
    if (kind === "forum" && (header || /^(?:\d{1,2}[.)]\s+|\[[^\]]{1,12}\]|제목\s*[:：]|🔥|📌)/.test(line) && !reply && !meta || !seq && !meta && !reply)) {
      section = div("look-thread");
      body.append(section);
      section.append(add(div("look-headline"), span("look-index", String(++seq).padStart(2, "0")), span("", line)));
      continue;
    }
    if ((kind === "stream" || kind === "forum") && reply && !meta && !header) {
      section.append(userLine(reply[2].trim(), reply[3], colors, !!reply[1]));
      continue;
    }
    if (kind === "news" && (header || !seq || /^【|^\[.+\]|^■/.test(line))) {
      section.append(div(++seq === 1 ? "look-feature" : "look-headline", line));
      continue;
    }
    if (kind === "stream" && !header && !meta) {
      const nick = line.match(/^\[([^\]]{1,24})\]\s*(.+)$/);
      if (nick) {
        section.append(userLine(nick[1], nick[2], colors));
        continue;
      }
    }
    const cls = header ? "look-headline" : meta ? "look-meta" : kind === "scene" && /^[“「『"]/.test(line) ? "look-quote" : "look-p";
    section.append(div(cls, line));
  }
}
function artwork(kind, topic, text) {
  if (kind === "forum")
    return forum(topic, text);
  const card = div("look-card look-" + kind);
  card.append(band(kind, topic));
  if (text) {
    const body = div("look-body");
    drawText(body, kind, text);
    if (body.childElementCount)
      card.append(body);
  }
  return card;
}
var native = '[data-component="MessageContent"]';
var bubble = '[data-component="BubbleMessage"],[data-component="MinimalMessage"]';
var anchor = '[data-spindle-mount="message_body_before"]';
function displayedText(node) {
  if (typeof CSS !== "undefined" && !CSS.supports("selector(:has(*))"))
    return "";
  const skip = new Set;
  for (const copy of node.querySelectorAll("button[data-code-copy]")) {
    const header = copy.parentElement;
    if (header?.nextElementSibling?.matches("pre") && header.nextElementSibling.querySelector(":scope > code"))
      skip.add(header);
  }
  for (const toggle of node.querySelectorAll(":scope > button[data-long-message-toggle]"))
    skip.add(toggle);
  const rich = 'img,video,audio,iframe,canvas,object,svg,math,table,button,a,input,textarea,select,details,mark,[data-spindle-message-widget-host],[data-lumiverse-html-island],[data-lumiverse-regex-action],[hidden],[aria-hidden="true"]';
  for (const control of node.querySelectorAll(rich)) {
    if (!Array.from(skip).some((root) => root.contains(control)))
      return "";
  }
  let text = "";
  const walk = (n) => {
    if (n.nodeType === 3) {
      text += n.textContent || "";
      return;
    }
    if (n.nodeType !== 1)
      return;
    const e = n;
    if (skip.has(e) || /^(SCRIPT|STYLE|TEMPLATE|NOSCRIPT)$/.test(e.tagName) || e.style.display === "none")
      return;
    if (e !== node && (e.classList.length || e.hasAttribute("style")) && typeof getComputedStyle === "function") {
      const style = getComputedStyle(e);
      if (style.display === "none" || style.visibility === "hidden" || style.opacity === "0")
        return;
    }
    if (e.tagName === "BR") {
      text += `
`;
      return;
    }
    const heading = /^H[1-6]$/.test(e.tagName);
    const block = heading || /^(DIV|P|LI|SECTION|BLOCKQUOTE|PRE|UL|OL|HR)$/.test(e.tagName);
    if (block && !text.endsWith(`
`))
      text += `
`;
    if (heading)
      text += "## ";
    if (e.tagName === "HR")
      text += "---";
    if (e.tagName === "LI" && e.parentElement?.tagName === "OL")
      text += e.parentElement.start + Array.prototype.indexOf.call(e.parentElement.children, e) + ". ";
    for (const c of Array.from(e.childNodes))
      walk(c);
    if (block && !text.endsWith(`
`))
      text += `
`;
  };
  walk(node);
  text = text.trim();
  return text.length <= 36000 && text.split(`
`).length <= 500 ? text : "";
}
function installLooks(ctx, options) {
  const mounted = new Set, plain = new Set;
  let queued = 0, stopped = false;
  if (!ctx.messages?.listMessageIds || !ctx.messages?.getContent)
    return { refresh: () => {}, destroy: () => {} };
  function clear(x) {
    if (x.timer) {
      clearTimeout(x.timer);
      x.timer = 0;
    }
    x.out?.remove();
    x.out = x.art = x.badge = null;
    x.key = x.body = "";
    x.nextFrame = 0;
  }
  function render(x, r, topic, content, slot, streaming) {
    const isPlain = plain.has(slot);
    const signature = JSON.stringify([slot, r.skin, r.alias, topic, isPlain]);
    if (signature !== x.key || !x.out?.isConnected) {
      clear(x);
      const out = div("lsq lsc-look");
      const control = element("button", "slim", isPlain ? "디자인 보기" : "원문 보기");
      control.type = "button";
      control.addEventListener("click", (e) => {
        e.stopPropagation();
        if (isPlain)
          plain.delete(slot);
        else {
          if (plain.size >= 300)
            plain.delete(plain.values().next().value);
          plain.add(slot);
        }
        refresh();
      });
      const label = span("tiny", "/" + r.alias + " · " + (isPlain ? "원문" : skins[r.skin]));
      x.badge = span("look-live", " · 출력 중");
      label.append(x.badge);
      out.append(add(div("look-bar"), label, control));
      out.dataset.view = "native";
      x.host.replaceChildren(out);
      x.out = out;
      x.key = signature;
    }
    x.badge.hidden = !streaming;
    if (isPlain)
      return;
    if (streaming && x.art && performance.now() < x.nextFrame) {
      if (!x.timer)
        x.timer = setTimeout(() => {
          x.timer = 0;
          refresh(x);
        }, Math.max(1, x.nextFrame - performance.now()));
      return;
    }
    if (x.timer) {
      clearTimeout(x.timer);
      x.timer = 0;
    }
    const body = displayedText(content);
    x.nextFrame = streaming ? performance.now() + 60 : 0;
    if (x.body === body)
      return;
    if (!body) {
      x.art?.remove();
      x.art = null;
    } else if (x.art && r.skin === "forum") {
      refreshForum(x.art, body);
    } else {
      const art = artwork(r.skin, topic, body);
      if (x.art)
        x.art.replaceWith(art);
      else
        x.out.append(art);
      x.art = art;
    }
    x.body = body;
    x.out.dataset.view = x.art?.querySelector(".look-body") ? "styled" : "native";
  }
  function flush() {
    queued = 0;
    if (stopped || !mounted.size)
      return;
    try {
      const opt = options();
      const active = new Map(opt.items.filter((r) => r.styled).map((r) => [key(r.alias), r]));
      if (!opt.enabled || !opt.chat || !active.size) {
        mounted.forEach(clear);
        return;
      }
      const ids = ctx.messages.listMessageIds();
      const indices = new Map(ids.map((id, i) => [id, i]));
      const parts = new Map;
      for (const x of mounted)
        if (x.card.isConnected)
          parts.set(x.card.dataset.messageId, x.card.dataset.part);
      for (const x of mounted) {
        if (!x.dirty)
          continue;
        x.dirty = false;
        try {
          const part = x.card.dataset.part;
          const i = indices.get(x.card.dataset.messageId);
          if (!i || part !== "character" && part !== "streaming" || !x.host.isConnected) {
            clear(x);
            continue;
          }
          const prev = ids[i - 1], role = parts.get(prev);
          if (role && role !== "user") {
            clear(x);
            continue;
          }
          const cmd = parse(ctx.messages.getContent(prev));
          const r = cmd && active.get(key(cmd.alias));
          if (!cmd || !r) {
            clear(x);
            continue;
          }
          if (!role) {
            if (ids.length - i >= 200) {
              clear(x);
              continue;
            }
            const msg = ctx.messages.getRecent(ids.length - i + 1).find((m) => m.id === prev);
            if (!msg?.is_user || msg.chat_id !== opt.chat) {
              clear(x);
              continue;
            }
          }
          const content = x.parent.querySelector(":scope > " + native);
          if (!content) {
            clear(x);
            continue;
          }
          if (content.hasAttribute("data-display-pending") || x.row?.hasAttribute("data-message-row-measuring"))
            continue;
          render(x, r, cmd.topic, content, JSON.stringify([opt.chat, prev]), part === "streaming" || content.hasAttribute("data-message-streaming"));
        } catch {
          clear(x);
        }
      }
    } catch {
      mounted.forEach(clear);
    }
  }
  function refresh(target) {
    if (stopped)
      return;
    if (target && mounted.has(target))
      target.dirty = true;
    else
      for (const x of mounted)
        x.dirty = true;
    if (!queued && mounted.size)
      queued = requestAnimationFrame(flush);
  }
  const off = ctx.ui.registerDomDecorator({ mount: "message_body_before", render(host, c) {
    const point = c.node || host.closest(anchor);
    const card = point?.closest(bubble);
    const parent = point?.parentElement;
    if (!card?.dataset.messageId || !parent)
      return;
    const row = card.closest("[data-virtual-index]");
    const x = { host, card, parent, row, dirty: true, timer: 0, nextFrame: 0 };
    mounted.add(x);
    const observer = new MutationObserver((changes) => {
      for (const ch of changes) {
        const t = ch.target.nodeType === 1 ? ch.target : ch.target.parentElement;
        if (t === card || t === parent || t === row || t?.closest(native)) {
          if (card.dataset.part === "user" || ch.attributeName === "data-message-id")
            refresh();
          else
            refresh(x);
          break;
        }
      }
    });
    observer.observe(card, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ["data-part", "data-message-id", "data-display-pending", "data-message-streaming"] });
    if (row)
      observer.observe(row, { attributes: true, attributeFilter: ["data-message-row-measuring"] });
    refresh();
    return () => {
      observer.disconnect();
      mounted.delete(x);
      clear(x);
      refresh();
    };
  } });
  return { refresh, destroy() {
    stopped = true;
    if (queued)
      cancelAnimationFrame(queued);
    off();
    mounted.forEach(clear);
    mounted.clear();
    plain.clear();
  } };
}

// src/frontend.ts
var paths = {
  bolt: "M13 2 4 14h7l-1 8 10-12h-8l1-8Z",
  add: "M12 5v14M5 12h14",
  star: "m12 3 2.8 5.8 6.4.9-4.6 4.5 1.1 6.4-5.7-3-5.7 3 1.1-6.4-4.6-4.5 6.4-.9Z",
  edit: "M16 4a2.82 2.82 0 0 1 4 4L8 20l-5 1 1-5Z M14 6l4 4",
  back: "m11 5-7 7 7 7M4 12h16",
  copy: "M9 9h12v12H9ZM15 6V3H3v12h3",
  download: "M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5",
  upload: "M12 16V4m-5 5 5-5 5 5M4 15v5h16v-5",
  eye: "M2 12q10-16 20 0-10 16-20 0M15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0",
  reload: "M4 10a8 8 0 1 1 0 5M4 4v6h6",
  trash: "M3 6h18M9 3h6M6 6l1 15h10l1-15M10 10v7m4-7v7"
};
var bolt = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="' + paths.bolt + '"/></svg>';
function el2(tag, cls = "", text = "") {
  const node = document.createElement(tag);
  if (cls)
    node.className = cls;
  if (text)
    node.textContent = text;
  return node;
}
function box(cls, ...children) {
  const d = el2("div", cls);
  d.append(...children);
  return d;
}
function icon(name, solid = false) {
  const ns = "http://www.w3.org/2000/svg";
  const s = document.createElementNS(ns, "svg"), p = document.createElementNS(ns, "path");
  for (const [k, v] of Object.entries({ viewBox: "0 0 24 24", stroke: "currentColor", fill: solid ? "currentColor" : "none", "stroke-width": "1.8", "stroke-linecap": "round", "stroke-linejoin": "round", "aria-hidden": "true" }))
    s.setAttribute(k, v);
  p.setAttribute("d", paths[name]);
  s.append(p);
  return s;
}
function btn(name, action, cls = "", sym = "", aria = "") {
  const b = el2("button", cls);
  b.type = "button";
  if (sym)
    b.append(icon(sym, cls.includes("fav")));
  if (name)
    b.append(document.createTextNode(name));
  if (aria) {
    b.title = aria;
    b.setAttribute("aria-label", aria);
  }
  b.addEventListener("click", (e) => {
    e.stopPropagation();
    action();
  });
  return b;
}
function label(title, ctrl) {
  const l = el2("label", "", title);
  l.append(ctrl);
  return l;
}
function input(placeholder, value, maxLength, multi = false) {
  const node = el2(multi ? "textarea" : "input", "control");
  if (multi)
    node.rows = 6;
  node.autocomplete = "off";
  node.placeholder = placeholder;
  node.value = value;
  node.maxLength = maxLength;
  return node;
}
function select(opts, value) {
  const node = el2("select", "control");
  for (const [id, title] of Object.entries(opts)) {
    const o = el2("option", "", String(title));
    o.value = id;
    node.append(o);
  }
  node.value = value;
  return node;
}
var msg = (e) => e?.message || String(e);
function setup(ctx) {
  const composer = ctx.composer;
  const removeStyle = ctx.dom.addStyle(css + lookStyle + boardStyle + quickCss);
  let designs = true;
  const id = () => ctx.uuid.v4();
  const cleanups = [];
  let ready = false, live = true, revision = 0, saving = false, ticket = 0, problem = "";
  let list = [], place = { chat: "", character: "" }, prevChat = "";
  const panels = new Set, bars = new Set, pending = new Map;
  let dialog = null;
  const getState = () => composer?.getState?.() || { mounted: false, chatId: null, text: "" };
  const current = () => getState().chatId || "";
  const choices = () => active(list, place);
  const looks = installLooks(ctx, () => ({ enabled: ready && designs && !!place.chat && place.chat === current(), items: choices(), chat: place.chat }));
  cleanups.push(looks.destroy);
  function rpc(op, data = {}) {
    const reqId = id();
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        pending.delete(reqId);
        reject(Error("응답이 없습니다. 확장 권한과 연결을 확인한 뒤 다시 불러오세요."));
      }, 12000);
      pending.set(reqId, { resolve, reject, timer });
      try {
        ctx.sendToBackend({ op, reqId, chat: current(), ...data });
      } catch (e) {
        clearTimeout(timer);
        pending.delete(reqId);
        reject(e);
      }
    });
  }
  cleanups.push(ctx.onBackendMessage((data) => {
    const task = pending.get(data?.reqId);
    if (!task)
      return;
    pending.delete(data.reqId);
    clearTimeout(task.timer);
    if (data.error)
      task.reject(Error(data.error));
    else
      task.resolve(data);
  }));
  function redraw(note = "") {
    if (!live)
      return;
    looks.refresh();
    for (const view of panels)
      if (view.page === "list")
        library(view, note);
    refreshBars();
  }
  function accept(state) {
    designs = state.designs !== false;
    list = validate(state.items);
    place = state.place;
    revision = state.revision;
    ready = true;
    problem = "";
  }
  async function read() {
    const t = ++ticket;
    try {
      const result = await rpc("read");
      if (!live || t !== ticket)
        return;
      accept(result);
    } catch (e) {
      if (t !== ticket)
        return;
      problem = msg(e);
      ready = false;
    }
    redraw();
  }
  function feedback(v, text, bad = false) {
    v.notice.textContent = text;
    v.notice.className = "feedback" + (bad ? " danger" : "");
    v.notice.setAttribute("role", bad ? "alert" : "status");
  }
  function draw(v, page, ...nodes) {
    v.page = page;
    v.root.replaceChildren(v.notice, ...nodes);
    feedback(v, "");
    v.root.scrollTop = 0;
  }
  function newView(host, kind) {
    const view = { root: el2("div", "lsq " + kind), notice: el2("div", "feedback"), page: "list", query: "", all: false };
    host.append(view.root);
    panels.add(view);
    return view;
  }
  async function write(v, next, note, enabled = designs) {
    if (saving) {
      feedback(v, "저장 중입니다. 잠시만 기다려 주세요.");
      return;
    }
    if (!ready || prevChat !== current()) {
      feedback(v, "현재 채팅 정보를 확인한 뒤 다시 시도해 주세요.", true);
      return;
    }
    saving = true;
    const t = ++ticket;
    try {
      const items = validate(next);
      feedback(v, "저장 중…");
      const state = await rpc("save", { items, revision, designs: enabled });
      if (!live || t !== ticket)
        return;
      const keep = v.page === "list", scroll = v.root.scrollTop;
      accept(state);
      if (v.page === "quick")
        feedback(v, "");
      else {
        v.page = "list";
        if (!keep)
          v.query = "";
      }
      redraw(note);
      if (keep && scroll > 30)
        v.root.scrollTop = scroll;
    } catch (e) {
      feedback(v, msg(e), true);
    } finally {
      saving = false;
    }
  }
  function open() {
    hideMini();
    if (dialog)
      return dialog.view;
    const modal = ctx.ui.showModal({ title: "LumiShortcuts · 내 단축어", width: 530, maxHeight: 730 });
    const view = newView(modal.root, "modal");
    dialog = { modal, view };
    modal.onDismiss(() => {
      panels.delete(view);
      if (dialog?.view === view)
        dialog = null;
    });
    library(view);
    return view;
  }
  function close() {
    if (dialog) {
      const d = dialog;
      dialog = null;
      d.modal.dismiss();
      panels.delete(d.view);
    }
  }
  function isHere(r) {
    return r.scope === "all" || place[r.scope] === r.target;
  }
  function applyDraft(r, v = null, topic) {
    const state = getState();
    if (!ready || !state.mounted || !state.chatId || state.chatId !== place.chat || !isHere(r)) {
      feedback(v || open(), "사용할 채팅을 먼저 열어 주세요.", true);
      return;
    }
    const draft = state.text || "";
    const parsed = parse(draft);
    if (topic === undefined && draft.trim() && !(/^\/[\p{L}\p{N}\p{M}_-]*$/u.test(draft.trim()) && key("/" + r.alias).startsWith(key(draft.trim()))) && !(parsed && choices().some((it) => key(it.alias) === key(parsed.alias)))) {
      const view = v || open();
      const use = btn("주제로 사용", () => {
        if (current() !== state.chatId || getState().text !== draft) {
          library(view, "입력 내용이 변경됐습니다. 다시 선택해 주세요.");
          return;
        }
        applyDraft(r, view, draft.trim().replace(/[\r\n]+/g, " "));
      }, "main");
      draw(view, "draft", el2("b", "lead", "작성 중인 문장이 있습니다"), el2("div", "text", draft), el2("div", "help", "현재 문장을 /" + r.alias + " 뒤에 주제로 넣을 수 있어요."), box("line spread", btn("취소", () => library(view)), use));
      return;
    }
    const text = "/" + r.alias + " " + (topic ?? parsed?.topic ?? "");
    try {
      composer.setText(text);
      if (dialog && dialog.view === v)
        close();
      composer.focus();
    } catch (e) {
      feedback(v || open(), msg(e), true);
    }
  }
  function describe(r) {
    if (!isHere(r))
      return r.scope === "chat" ? "다른 채팅" : "다른 캐릭터";
    return labels[r.scope];
  }
  function toggle(text, checked, onClick, accessible, small = false) {
    const b = btn("", onClick, "ls-switch" + (small ? " ls-small" : ""), "", accessible);
    b.setAttribute("role", "switch");
    b.setAttribute("aria-checked", String(checked));
    b.append(el2("span", "ls-track"), el2("span", "", text));
    return b;
  }
  function gallery(v, kind = "forum", pretty = true) {
    const sample = samples[kind];
    const nav = box("ls-samples");
    for (const k of skinKeys) {
      const tab = btn(skins[k], () => gallery(v, k, pretty), "slim");
      tab.setAttribute("aria-pressed", String(k === kind));
      nav.append(tab);
    }
    const head = box("line spread", btn("목록", () => library(v), "slim", "back"), el2("b", "lead", "디자인 예시"));
    const sw = toggle(pretty ? "디자인 켬" : "원문 보기", pretty, () => gallery(v, kind, !pretty), "예시 디자인 전환");
    draw(v, "gallery", head, nav, box("line spread", el2("span", "help", "예시 전용 · 저장 설정에 영향 없음"), sw), pretty ? artwork(kind, sample.topic, sample.text) : el2("div", "ls-original", sample.text));
  }
  function preview(v, r, back) {
    const original = getState().text || "";
    const last = parse(original);
    const same = last && key(r.alias) === key(last.alias);
    const subject = input("생략하면 현재 장면", same ? last.topic : "", Math.max(2000, original.length));
    const command = el2("div", "text"), payload = el2("div", "text");
    const refresh = () => {
      const topic = subject.value.trim();
      command.textContent = "/" + r.alias + (topic ? " " + topic : "");
      payload.textContent = guidance(r, topic);
    };
    subject.oninput = refresh;
    refresh();
    draw(v, "preview", box("line spread", btn("돌아가기", back, "slim", "back"), el2("b", "lead", "전송 미리보기")), label("주제 · 선택", subject), el2("span", "help", "채팅에 남는 입력"), command, el2("span", "help", "이번 요청에만 추가되는 지시문"), payload, el2("div", "help", "미리보기에는 AI를 호출하지 않습니다. 실제 전송 시 생성한 답변은 채팅 기록에 남습니다."));
    if (choices().some((a) => a.id === r.id) && current() && (!original.trim() || same)) {
      v.root.append(btn(same ? "주제를 입력창에 반영" : "입력창에 넣기", () => {
        if (getState().text !== original)
          return feedback(v, "작성 중인 메시지가 바뀌었습니다. 다시 미리보기 해 주세요.", true);
        applyDraft(r, v, subject.value.trim());
      }, "main"));
    }
  }
  function edit(v, row, source) {
    const r = row || source;
    const h = box("line spread", btn("목록", () => library(v), "slim", "back"), el2("b", "lead", row ? "단축어 수정" : source ? "단축어 복제" : "새 단축어"));
    const form = el2("div", "form");
    const alias = input("예) 항해일지", r?.alias || "", 33);
    const note = input("메뉴에 표시할 짧은 설명", r?.note || "", limits.note);
    const prompt = input("예) {{주제}}에 관한 오늘의 소식을 항구 주민들의 대화로 써 줘.", r?.prompt || "", limits.prompt, true);
    const pin = el2("input");
    pin.type = "checkbox";
    pin.checked = !!r?.pin;
    const scopeLabels = { ...labels };
    if (row && !isHere(row))
      scopeLabels[row.scope] = describe(row) + " 유지";
    const scope = select(scopeLabels, r?.scope || (place.character ? "character" : "all"));
    for (const o of scope.options)
      if (o.value !== "all" && !place[o.value] && row?.scope !== o.value)
        o.disabled = true;
    const mode = select(modes, r?.mode || "pause");
    const n = el2("span", "tiny");
    function count() {
      n.textContent = prompt.value.length.toLocaleString("ko-KR") + "자";
    }
    prompt.oninput = count;
    count();
    const insert = btn("주제 넣기", () => {
      prompt.setRangeText(topicToken, prompt.selectionStart, prompt.selectionEnd, "end");
      count();
      prompt.focus();
    }, "soft slim", "add");
    const check = box("line", pin, el2("span", "", "즐겨찾기 고정"));
    const checkLabel = el2("label", "check");
    checkLabel.append(...Array.from(check.childNodes));
    let styled = r?.styled ?? false, expanded = false;
    const styleSelect = select(skins, r?.skin || "forum");
    styleSelect.setAttribute("aria-label", "표시 디자인");
    const stylePanel = box("form");
    const paint = () => {
      const kind = styleSelect.value;
      const sample = samples[kind];
      const sw = toggle(styled ? "디자인 켬" : "디자인 끔", styled, () => {
        styled = !styled;
        paint();
      }, "이 단축어 디자인");
      const test = btn(expanded ? "예시 닫기" : "예시 보기", () => {
        expanded = !expanded;
        paint();
      }, "slim soft", "eye");
      stylePanel.replaceChildren(box("ls-design", sw, styleSelect, test));
      if (!designs)
        stylePanel.append(el2("span", "help", "전체 디자인이 꺼져 있어 현재 채팅에서는 원문으로 보입니다."));
      if (expanded)
        stylePanel.append(artwork(kind, sample.topic, sample.text));
    };
    styleSelect.onchange = () => {
      styled = true;
      paint();
    };
    paint();
    const raw = () => clean({ alias: alias.value, note: note.value, prompt: prompt.value, id: row?.id || id(), pin: pin.checked, mode: mode.value, scope: scope.value, target: row && row.scope === scope.value ? row.target : place[scope.value] || "", skin: styleSelect.value, styled });
    const submit = btn("저장", () => {
      try {
        const item = raw();
        if (item.scope !== "all" && !item.target)
          throw Error("적용할 채팅을 연 뒤 범위를 선택해 주세요.");
        const next = row ? list.map((it) => it.id === item.id ? item : it) : [item, ...list];
        write(v, next, "/" + item.alias + " 저장됨 · " + describe(item));
      } catch (e) {
        feedback(v, msg(e), true);
        v.root.scrollTop = 0;
      }
    }, "main");
    form.append(label("단축어 이름", alias), label("한 줄 설명 · 선택", note), label("AI에게 보낼 지시문", prompt), box("line spread", insert, n), el2("div", "help", "/이름 뒤에 쓴 말이 {{주제}}에 들어갑니다. 주제가 비면 현재 장면을 사용합니다."), box("two", label("사용 범위", scope), label("장면 처리", mode)), checkLabel);
    form.insertBefore(stylePanel, checkLabel);
    const actions = box("line spread foot");
    if (row) {
      const remove = btn("삭제", () => {
        if (remove.dataset.sure === "1")
          write(v, list.filter((it) => it.id !== row.id), "단축어를 삭제했습니다.");
        else {
          remove.textContent = "삭제 확인";
          remove.dataset.sure = "1";
        }
      }, "danger slim", "trash");
      const clone = btn("복제", () => {
        try {
          const c = raw();
          let j = 2;
          const base = Array.from(c.alias).slice(0, 28).join("");
          while (list.some((x) => key(x.alias) === key(base + j)))
            j++;
          edit(v, undefined, { ...c, alias: base + j, pin: false, scope: place[c.scope] ? c.scope : "all" });
        } catch (e) {
          feedback(v, msg(e), true);
        }
      }, "slim", "copy");
      actions.append(box("line", remove, clone));
    }
    actions.append(box("line push", btn("취소", () => library(v), "slim"), submit));
    form.append(actions);
    draw(v, "edit", h, form);
    alias.focus();
  }
  async function download(v) {
    try {
      const data = await rpc("export");
      if (!live)
        return;
      await ctx.files.download(data.fileId);
      feedback(v, "단축어 " + data.count + "개를 JSON으로 내보냈습니다.");
    } catch (e) {
      feedback(v, msg(e), true);
    }
  }
  async function pick(v) {
    const start = current();
    try {
      const files = await ctx.uploads.pickFile({ accept: [".json", "application/json"], multiple: false, maxSizeBytes: 1048576 });
      if (!live || !files?.length || !panels.has(v))
        return;
      if (!ready || start !== current())
        throw Error("사용할 채팅을 연 뒤 다시 불러와 주세요.");
      const rows = readImport(JSON.parse(new TextDecoder().decode(files[0].bytes).replace(/^\uFEFF/, "")));
      const incoming = validate(rows.map((r) => ({ ...r, id: id(), target: r.scope === "all" ? "" : place[r.scope] || "" })));
      const same = (r, x) => r.scope === x.scope && r.target === x.target && key(x.alias) === key(r.alias);
      const collisions = incoming.filter((r) => list.some((x) => same(r, x)));
      const fresh = incoming.filter((r) => !collisions.includes(r));
      const before = revision;
      const merge = (overwrite) => {
        if (!ready || start !== current() || before !== revision) {
          library(v, "목록이 바뀌었습니다. JSON을 다시 선택해 주세요.");
          return;
        }
        const merged = overwrite ? list.map((x) => {
          const match = collisions.find((r) => same(r, x));
          return match ? { ...match, id: x.id } : x;
        }) : list;
        write(v, [...fresh, ...merged], fresh.length + "개 추가 · " + (overwrite ? collisions.length : 0) + "개 교체");
      };
      const review = box("text");
      for (const r of incoming) {
        const details = el2("details");
        details.append(el2("summary", "", "/" + r.alias + " · " + describe(r) + (collisions.includes(r) ? " · 중복" : "")), el2("div", "help", modes[r.mode] + " · " + r.note), el2("div", "", r.prompt));
        review.append(details);
      }
      const actions = box("line", btn("취소", () => library(v), "slim"));
      if (fresh.length)
        actions.append(btn("새 항목 " + fresh.length + "개만 추가", () => merge(false), "main slim"));
      if (collisions.length) {
        const replace = btn("중복 " + collisions.length + "개 교체" + (fresh.length ? " 및 추가" : ""), () => {
          if (replace.dataset.sure === "1")
            merge(true);
          else {
            replace.textContent = "덮어쓰기 확인";
            replace.dataset.sure = "1";
          }
        }, "slim danger");
        actions.append(replace);
      }
      draw(v, "import", el2("b", "lead", "단축어 " + incoming.length + "개 가져오기"), el2("div", "help", "이름을 눌러 내용을 확인하세요. 캐릭터·채팅 한정 항목은 지금 연 곳에 연결됩니다. 같은 범위에서 이름이 겹치는 항목만 중복으로 표시합니다."), review, actions);
    } catch (e) {
      feedback(v, e instanceof SyntaxError ? "JSON 형식이 올바르지 않습니다." : msg(e), true);
    }
  }
  function library(v, note = "") {
    if (!ready) {
      draw(v, "list", el2("div", "empty", problem || "단축어를 불러오는 중…"), btn("다시 불러오기", read, "soft", "reload"));
      return;
    }
    const here = choices(), available = new Set(here.map((r) => r.id));
    const entries = v.all ? list : here;
    const catalog = box("catalog");
    const search = input("이름이나 설명으로 찾기", v.query, 120);
    search.setAttribute("aria-label", "단축어 검색");
    function render() {
      v.query = search.value;
      const q = key(v.query.trim().replace(/^\//, ""));
      catalog.replaceChildren();
      for (const r of entries.filter((r) => !q || key(r.alias + " " + r.note).includes(q))) {
        const can = available.has(r.id);
        const show = () => preview(v, r, () => library(v));
        const pin = btn("", () => write(v, list.map((it) => it.id === r.id ? { ...it, pin: !r.pin } : it), r.pin ? "즐겨찾기를 해제했습니다." : "입력창 위에 고정했습니다."), "sq" + (r.pin ? " fav" : ""), "star", "/" + r.alias + " 즐겨찾기 " + (r.pin ? "해제" : "추가"));
        pin.setAttribute("aria-pressed", String(r.pin));
        const pickButton = btn("", can && current() ? () => applyDraft(r, v) : show, "pick");
        pickButton.append(box("line", el2("b", "", "/" + r.alias), el2("span", "tag", describe(r) + (isHere(r) && !can ? " · 가려짐" : ""))), el2("span", "help", r.note || modes[r.mode]));
        const switchStyle = toggle(r.styled ? skins[r.skin] : "원문", r.styled, () => write(v, list.map((it) => it.id === r.id ? { ...it, styled: !r.styled } : it), "/" + r.alias + " · " + (r.styled ? "원문으로 표시합니다." : skins[r.skin] + " 디자인을 켰습니다.")), "/" + r.alias + " 디자인", true);
        switchStyle.disabled = !designs;
        catalog.append(box("entry", pin, pickButton, switchStyle, btn("", show, "sq", "eye", "/" + r.alias + " 미리보기"), btn("", () => edit(v, r), "sq", "edit", "/" + r.alias + " 수정")));
      }
      if (!catalog.childElementCount)
        catalog.append(el2("div", "empty", q ? "검색 결과가 없습니다." : "새 단축어를 추가해 보세요."));
    }
    search.oninput = render;
    render();
    const head = box("line spread", el2("b", "lead", (v.all ? "전체 목록" : "내 단축어") + " " + entries.length), btn("새 단축어", () => edit(v), "main slim", "add"));
    const tools = box("line spread foot", box("actions", btn("내보내기", () => download(v), "slim", "download"), btn("가져오기", () => pick(v), "slim", "upload")), btn("", read, "sq", "reload", "다시 불러오기"));
    const filters = box("line spread", el2("span", "help", current() ? "이름을 누르면 입력창에 들어갑니다." : "채팅을 열면 바로 사용할 수 있어요."));
    if (list.length !== here.length || v.all)
      filters.append(btn(v.all ? "여기서 사용 가능" : "전체 관리", () => {
        v.all = !v.all;
        library(v);
      }, "soft slim"));
    const master = toggle("전체 디자인 " + (designs ? "켬" : "끔"), designs, () => write(v, list, designs ? "모두 원문으로 표시합니다. 개별 설정은 유지됩니다." : "단축어마다 선택한 디자인을 적용합니다.", !designs), "전체 디자인");
    const designBar = box("skin-bar", master, btn("디자인 예시", () => gallery(v), "slim", "eye"));
    draw(v, "list", head, designBar, search, filters, catalog, tools, el2("div", "help", place.chat ? "지금 이 채팅에서 쓸 수 있는 단축어만 내보냅니다." : "채팅을 열지 않으면 모든 채팅용 단축어만 내보냅니다."));
    if (note)
      feedback(v, note);
  }
  let mini = null;
  function pickerArea(wrap) {
    const area = wrap.closest('[data-component="InputArea"]');
    return area?.querySelector('textarea[name="chat-message"]') ? area : null;
  }
  function hideMini() {
    if (!mini)
      return;
    const m = mini;
    mini = null;
    m.off();
    m.panel.remove();
    m.area.removeAttribute("data-lsq-open");
    for (const b of m.area.querySelectorAll(".ec-bolt,[data-lsq-quick]"))
      b.setAttribute("aria-expanded", "false");
  }
  function holdFocus(e) {
    const field = e.currentTarget.closest('[data-component="InputArea"]')?.querySelector('textarea[name="chat-message"]');
    if (field && field === document.activeElement && e.cancelable)
      e.preventDefault();
  }
  function shortcutEntry(m, r) {
    const entry = box("lq-entry");
    const go = btn("", () => {
      if (m.collapse) {
        m.collapse();
        return;
      }
      hideMini();
      applyDraft(r);
    }, "lq-pick", "", "/" + r.alias + " 입력");
    const title = box("lq-name", el2("strong", "", "/" + r.alias));
    if (r.pin)
      title.append(icon("star", true));
    if (r.scope !== "all")
      title.append(el2("small", "", labels[r.scope]));
    go.append(title, el2("span", "lq-note", r.note || modes[r.mode]));
    const more = btn("⋯", () => {
      if (m.collapse === collapse) {
        collapse();
        return;
      }
      m.collapse?.();
      m.collapse = collapse;
      more.setAttribute("aria-expanded", "true");
      const change = btn("수정", () => edit(open(), r), "lq-edit", "edit");
      const remove = btn("삭제", confirmDelete, "lq-remove", "trash");
      const actions = box("lq-actions", change, remove);
      actions.setAttribute("role", "group");
      actions.setAttribute("aria-label", "/" + r.alias + " 작업");
      entry.replaceChildren(go, actions, more);
      if (document.activeElement === more)
        change.focus({ preventScroll: true });
    }, "lq-more", "", "/" + r.alias + " 더보기");
    more.setAttribute("aria-expanded", "false");
    function collapse() {
      const focused = entry.contains(document.activeElement);
      more.setAttribute("aria-expanded", "false");
      m.collapse = null;
      entry.replaceChildren(go, more);
      if (focused)
        more.focus({ preventScroll: true });
    }
    function confirmDelete() {
      if (m !== mini || !list.includes(r) || saving)
        return;
      const original = revision, who = current();
      const ask = box("lq-ask", el2("strong", "", "/" + r.alias), el2("span", "", "삭제할까요?"));
      const cancel = btn("취소", collapse, "lq-cancel");
      const yes = btn("삭제", async () => {
        if (m !== mini || m.collapse !== collapse || saving || revision !== original || current() !== who || !list.includes(r) || !isHere(r))
          return;
        yes.disabled = true;
        await write(m, list.filter((item) => item.id !== r.id), "단축어를 삭제했습니다.");
        if (yes.isConnected)
          yes.disabled = false;
      }, "lq-confirm", "", "/" + r.alias + " 삭제 확인");
      const focused = entry.contains(document.activeElement);
      entry.replaceChildren(yes, ask, cancel);
      if (focused)
        cancel.focus({ preventScroll: true });
    }
    entry.append(go, more);
    return entry;
  }
  function miniRows(reset = false) {
    if (!mini)
      return;
    const m = mini, { head, rows } = m, scroll = reset ? 0 : rows.scrollTop;
    m.collapse = null;
    const all = ready && place.chat === current() ? choices() : [];
    const show = all.filter((r) => (!m.pin || r.pin) && (!m.query || key(r.alias).startsWith(key(m.query))));
    const tabs = ["전체", "즐겨찾기"].map((name, i) => {
      const b = btn(name, () => {
        m.pin = !!i;
        miniRows(true);
      }, "lq-tab");
      b.setAttribute("aria-pressed", String(m.pin === !!i));
      return b;
    });
    const manage = btn("관리", () => open(), "lq-manage");
    const add = btn("추가", () => edit(open()), "lq-add", "add", "단축어 추가");
    const dismiss = btn("×", hideMini, "lq-x", "", "단축어 닫기");
    head.replaceChildren(...tabs, manage, add, dismiss);
    rows.replaceChildren(...show.map((r) => shortcutEntry(m, r)));
    if (!show.length)
      rows.append(el2("div", "lq-empty", !ready ? problem || "단축어를 불러오는 중…" : m.query ? "일치하는 단축어가 없습니다." : m.pin ? "관리에서 별을 눌러 추가하세요." : "단축어를 추가해 보세요."));
    m.resize();
    rows.scrollTop = scroll;
  }
  function showMini(wrap, query = null) {
    const area = pickerArea(wrap);
    if (!area || dialog || !getState().mounted || !current()) {
      if (query === null)
        open();
      return;
    }
    if (mini?.area === area) {
      if (query === null) {
        hideMini();
        return;
      }
      const changed = mini.query !== query;
      mini.query = query;
      mini.auto = true;
      if (changed)
        mini.pin = false;
      miniRows(changed);
      return;
    }
    hideMini();
    const win = area.ownerDocument.defaultView, vv = win.visualViewport;
    const head = box("lq-head"), rows = box("lq-rows"), notice = box("feedback");
    const panel = box("lsq lq-panel", head, notice, rows);
    panel.setAttribute("role", "group");
    panel.setAttribute("aria-label", "단축어 빠른 선택");
    const transcript = area.closest('[data-component="ChatView"]')?.querySelector('[data-component="MessageList"]');
    const resize = () => {
      if (mini?.panel !== panel)
        return;
      if (!area.isConnected || pickerArea(wrap) !== area)
        return hideMini();
      const rect = area.getBoundingClientRect();
      const scale = area.offsetWidth && rect.width ? rect.width / area.offsetWidth : 1;
      const top = Math.max(0, vv?.offsetTop || 0, transcript?.getBoundingClientRect().top || 0);
      const room = Math.floor((rect.top - top) / scale) - 14;
      const height = Math.max(0, Math.min(310, room, Math.max(148, Math.floor(room * 0.78))));
      panel.style.maxHeight = height + "px";
      panel.toggleAttribute("data-lq-small", height < 173);
      panel.toggleAttribute("data-lq-short", height < 100);
    };
    const outside = (e) => {
      if (!panel.contains(e.target) && !e.target.closest?.(".ec-bolt,[data-lsq-quick]") && !e.target.matches?.('textarea[name="chat-message"]'))
        hideMini();
    };
    const esc = (e) => {
      if (e.key === "Escape" && !e.isComposing && !e.defaultPrevented) {
        e.preventDefault();
        e.stopPropagation();
        if (mini?.collapse)
          mini.collapse();
        else
          hideMini();
      }
    };
    panel.addEventListener("pointerdown", holdFocus);
    panel.addEventListener("mousedown", holdFocus);
    area.append(panel);
    area.setAttribute("data-lsq-open", "");
    const ro = win.ResizeObserver ? new win.ResizeObserver(resize) : null;
    ro?.observe(area);
    if (transcript)
      ro?.observe(transcript);
    win.addEventListener("resize", resize);
    vv?.addEventListener("resize", resize);
    vv?.addEventListener("scroll", resize);
    document.addEventListener("pointerdown", outside, true);
    document.addEventListener("keydown", esc, true);
    mini = { area, wrap, panel, head, rows, root: rows, notice, page: "quick", collapse: null, resize, pin: false, auto: query !== null, query: query || "", off() {
      ro?.disconnect();
      win.removeEventListener("resize", resize);
      vv?.removeEventListener("resize", resize);
      vv?.removeEventListener("scroll", resize);
      document.removeEventListener("pointerdown", outside, true);
      document.removeEventListener("keydown", esc, true);
    } };
    for (const b of area.querySelectorAll(".ec-bolt,[data-lsq-quick]"))
      b.setAttribute("aria-expanded", "true");
    miniRows();
  }
  function quickOrManage() {
    const wrap = [...bars].find((b) => b.isConnected && pickerArea(b));
    if (wrap)
      showMini(wrap);
    else
      open();
  }
  function refreshBars() {
    if (!live || !bars.size)
      return;
    const state = getState(), draft = state.text || "";
    const prefix = draft.trimStart().match(/^\/([\p{L}\p{M}\p{N}_-]{0,32})$/u);
    const parsed = parse(draft);
    const here = ready && state.chatId === place.chat ? choices() : [];
    const match = parsed && here.find((r) => key(r.alias) === key(parsed.alias));
    const signature = JSON.stringify([state.chatId, ready, revision, prefix?.[1], match?.id, problem]);
    for (const wrap of bars) {
      if (wrap.lastKey === signature)
        continue;
      wrap.lastKey = signature;
      const launch = btn("단축어", () => showMini(wrap), "soft", "bolt");
      const area = pickerArea(wrap);
      if (area) {
        launch.setAttribute("data-lsq-quick", "");
        launch.setAttribute("aria-expanded", String(mini?.wrap === wrap));
        launch.addEventListener("pointerdown", holdFocus);
        launch.addEventListener("mousedown", holdFocus);
      }
      const row = box("chips", launch);
      const suggestions = box("auto");
      if (match) {
        row.append(btn("/" + match.alias + " 미리보기", () => {
          const v = open();
          preview(v, match, () => library(v));
        }, "chip", "eye"), el2("span", "hint", modes[match.mode]));
      } else if (!prefix) {
        for (const r of here.filter((it) => it.pin)) {
          const b = btn("/" + r.alias, () => applyDraft(r), "chip");
          b.title = r.note || modes[r.mode];
          row.append(b);
        }
      }
      if (prefix) {
        const found = here.filter((it) => key(it.alias).startsWith(key(prefix[1])));
        if (found.length > 1 || !match)
          for (const it of found.slice(0, 8)) {
            const b = btn("/" + it.alias, () => applyDraft(it));
            b.append(el2("span", "tiny", it.note || modes[it.mode]));
            suggestions.append(b);
          }
        if (!found.length && here.length)
          row.append(el2("span", "hint", "일치하는 단축어 없음"));
      }
      wrap.replaceChildren(row, suggestions);
      if (area && prefix && area.contains(document.activeElement) && !dialog) {
        if (here.length && (!match || prefix[1] === "" || here.filter((r) => key(r.alias).startsWith(key(prefix[1]))).length > 1))
          showMini(wrap, prefix[1]);
        else if (mini?.wrap === wrap && mini.auto)
          hideMini();
      } else if (mini?.wrap === wrap) {
        if (mini.auto)
          hideMini();
        else
          miniRows();
      }
    }
  }
  prevChat = current();
  const tab = ctx.ui.registerDrawerTab({ id: "shortcuts", title: "단축어", shortName: "단축어", headerTitle: "LumiShortcuts", iconSvg: bolt, keywords: ["단축어", "LumiShortcuts"] });
  const drawer = newView(tab.root, "drawer");
  library(drawer);
  const action = ctx.ui.registerInputBarAction({ id: "shortcuts", label: "내 단축어", iconSvg: bolt, externallyInvocable: false });
  cleanups.push(action.onClick(quickOrManage), () => action.destroy(), () => tab.destroy());
  cleanups.push(ctx.ui.registerDomDecorator({ mount: "chat_composer_above", render(root) {
    const wrap = el2("div", "lsq strip");
    root.append(wrap);
    bars.add(wrap);
    refreshBars();
    return () => {
      if (mini?.wrap === wrap)
        hideMini();
      bars.delete(wrap);
      wrap.remove();
    };
  } }));
  cleanups.push(composer.onChange(() => {
    if (current() !== prevChat) {
      prevChat = current();
      ready = false;
      place = { chat: "", character: "" };
      problem = "";
      hideMini();
      close();
      drawer.page = "list";
      drawer.all = false;
      redraw();
      read();
    } else
      refreshBars();
  }));
  read();
  return () => {
    live = false;
    hideMini();
    close();
    for (const f of cleanups)
      try {
        if (typeof f === "function")
          f();
      } catch {}
    for (const task of pending.values()) {
      clearTimeout(task.timer);
      task.reject(Error("확장이 종료되었습니다."));
    }
    panels.clear();
    bars.clear();
    pending.clear();
    removeStyle();
  };
}
export {
  setup
};
