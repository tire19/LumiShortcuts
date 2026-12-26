// @bun
// src/core.ts
var format = "LumiShortcuts/1";
var topicToken = "{{\uC8FC\uC81C}}";
var limits = { alias: 32, note: 120, prompt: 12000, entries: 200, total: 240000 };
var key = (s) => s.normalize("NFC").toLowerCase();
var validName = (s) => /^[\p{L}\p{M}\p{N}_-]{1,32}$/u.test(s);
function parse(text) {
  if (typeof text !== "string")
    return null;
  const m = text.trim().match(/^\/([\p{L}\p{M}\p{N}_-]{1,32})(?:[ \t]+([^\r\n]*))?$/u);
  return m ? { alias: m[1], topic: (m[2] || "").trim() } : null;
}
var skins = { forum: "\uAC8C\uC2DC\uD310", news: "\uC2E0\uBB38", stream: "\uC2E4\uC2DC\uAC04 \uBC18\uC751", bonds: "\uAD00\uACC4\uB3C4", scene: "\uC7A5\uBA74 \uC804\uD658" };
var skinKeys = Object.keys(skins);
var originalAliases = ["\uCEE4\uBBA4", "\uC2E0\uBB38", "\uC2DC\uCCAD\uBC18\uC751", "\uAD00\uACC4\uB3C4", "\uC2DC\uC810\uC804\uD658"];
function seeds() {
  const rows = [
    ["\uCEE4\uBBA4", "\uC138\uACC4\uAD00 \uC8FC\uBBFC\uB4E4\uC758 \uC778\uAE30\uAE00\uACFC \uB313\uAE00", "\uAD00\uC2EC \uC8FC\uC81C\uB294 {{\uC8FC\uC81C}}. \uD604\uC9C0 \uC8FC\uBBFC\xB7\uC0C1\uC778\xB7\uC120\uC6D0\uB4E4\uC758 \uAC00\uC0C1 \uC775\uBA85 \uAC8C\uC2DC\uD310\uC744 \uD55C\uAD6D\uC5B4\uB85C \uBCF4\uC5EC \uC918. \uD83D\uDD25 \uC2E4\uC2DC\uAC04 BEST\uC5D0 \uB9D0\uBA38\uB9AC\xB7\uC81C\uBAA9\xB7\uB313\uAE00 \uC218\uAC00 \uC788\uB294 \uC11C\uB85C \uB2E4\uB978 \uAE00 4\uAC1C, \uADF8\uC911 3\uAC1C\uB294 \uC791\uC131\uC790\xB7\uC2DC\uAC01\xB7\uC870\uD68C\xB7\uCD94\uCC9C\uACFC \uC9E7\uC740 \uBCF8\uBB38, \uB2C9\uB124\uC784\uBCC4 \uB313\uAE00 2~4\uAC1C\uB97C \uC801\uC5B4 \uC918. \uC81C\uBAA9\uACFC \uB313\uAE00 \uC218\uB294 \uB9DE\uCDB0 \uC918. \uADF8 \uC2DC\uC810\uC758 \uBAA9\uACA9\uB2F4\uACFC \uC804\uB2EC\uB41C \uC18C\uC2DD\uB9CC \uC0AC\uC6A9\uD558\uACE0 \uC9C0\uC5ED\uACFC \uC774\uD574\uAD00\uACC4\uBCC4 \uC624\uD574\xB7\uB18D\uB2F4\xB7\uBC18\uBC15\uB3C4 \uC0B4\uB824 \uC918. \uBBF8\uACF5\uAC1C \uC815\uBCF4\uC640 \uBBF8\uB798, \uB2F9\uC0AC\uC790\uB9CC \uC544\uB294 \uB300\uD654\uB294 \uC81C\uC678\uD574. \uC8FC\uC81C\uAC00 \uC544\uC9C1 \uC548 \uC54C\uB824\uC84C\uB2E4\uBA74 \uC8FC\uBCC0\uC758 \uACF5\uAC1C \uC18C\uC2DD\uC744 \uB2E4\uB904 \uC918. \uB9E4\uBC88 \uC0C8 \uC18C\uC7AC\uB85C \uC4F0\uACE0 PC \uC774\uC57C\uAE30\uB85C\uB9CC \uCC44\uC6B0\uC9C0 \uB9C8."],
    ["\uC2E0\uBB38", "\uC624\uB298\uC758 \uC2E0\uBB38 1\uBA74\uACFC \uD574\uC5ED\uBCC4 \uC18C\uC2DD", "{{\uC8FC\uC81C}}\uC5D0 \uAD00\uD55C \uD574\uB2F9 \uC138\uACC4\uC758 \uC624\uB298\uC790 \uC2E0\uBB38 1\uBA74\uC744 \uBCF4\uC5EC \uC918. \uC6D0\uD53C\uC2A4 \uC138\uACC4\uB77C\uBA74 \uC138\uACC4\uACBD\uC81C\uC2E0\uBB38\uC758 \uD3B8\uC9D1 \uAD00\uC810\uACFC \uB274\uC2A4 \uCFE0\uC758 \uC804\uB2EC \uBC94\uC704\uB97C \uC0B4\uB824 \uC918. \uB300\uBB38 \uAE30\uC0AC \uD558\uB098\uC640 \uC9C0\uC5ED\uBCC4 \uB2E8\uC2E0 \uC138 \uAC1C\uB85C \uAD6C\uC131\uD558\uACE0 \uBCF4\uB3C4\xB7\uC18C\uBB38\xB7\uC120\uC804\uC758 \uCC28\uC774\uB97C \uBC18\uC601\uD574. \uC544\uC9C1 \uCDE8\uC7AC\uD560 \uC218 \uC5C6\uB294 \uC77C\uACFC \uBBF8\uB798\uB294 \uB204\uC124\uD558\uC9C0 \uB9C8."],
    ["\uC2DC\uCCAD\uBC18\uC751", "\uBC29\uAE08 \uC7A5\uBA74\uC744 \uBCF8 \uC2DC\uCCAD\uC790\uB4E4\uC758 \uC2E4\uC2DC\uAC04 \uBC18\uC751", "{{\uC8FC\uC81C}}\uC5D0 \uCD08\uC810\uC744 \uB450\uACE0 \uBC29\uAE08 \uC7A5\uBA74\uC774 \uC560\uB2C8\uBA54\uC774\uC158\uC73C\uB85C \uCC98\uC74C \uBC29\uC601\uB41C \uAC83\uCC98\uB7FC \uAC00\uC0C1 \uC2DC\uCCAD\uC790 \uCC44\uD305\uC744 \uC368 \uC918. \uC11C\uB85C \uB2E4\uB978 \uB2C9\uB124\uC784\uACFC \uB9D0\uD22C\uB85C \uB4DC\uB9BD\xB7\uAD00\uCC30\xB7\uC5C7\uAC08\uB9B0 \uCD94\uCE21\uC744 \uC11E\uACE0 \uC774\uD6C4 \uC804\uAC1C\uC5D0 \uB300\uD55C \uC2A4\uD3EC\uC77C\uB7EC\uB294 \uBE7C \uC918."],
    ["\uAD00\uACC4\uB3C4", "\uC778\uBB3C\uC758 \uAD00\uACC4\uC640 \uBCC0\uD654\uC758 \uADFC\uAC70", "{{\uC8FC\uC81C}}\uC640 \uAD00\uB828\uB41C \uC778\uBB3C\uC758 \uAD00\uACC4\uB97C \uC591\uBC29\uD5A5\uC73C\uB85C \uC815\uB9AC\uD574 \uC918. \uC778\uBB3C A \u2192 B\uC640 B \u2192 A\uAC00 \uB2E4\uB97C \uC218 \uC788\uC5B4. \uD604\uC7AC\uAE4C\uC9C0 \uD655\uC778\uB41C \uD0DC\uB3C4, \uB2EC\uB77C\uC9C4 \uACC4\uAE30\uC640 \uC0AC\uAC74\uC744 \uC9E7\uAC8C \uC801\uACE0 \uCD94\uC815\uC740 \uAD6C\uBD84\uD574. PC\uC758 \uAC10\uC815\uACFC \uBBF8\uACF5\uAC1C \uBE44\uBC00\uC740 \uC9C0\uC5B4\uB0B4\uC9C0 \uB9C8."],
    ["\uC2DC\uC810\uC804\uD658", "\uB2E4\uB978 \uC7A5\uC18C\uB098 \uC778\uBB3C\uC758 \uC2DC\uC810\uC73C\uB85C \uC774\uC5B4\uAC00\uAE30", "{{\uC8FC\uC81C}}\uC640 \uAD00\uB828\uB41C \uB2E4\uB978 \uC7A5\uC18C\uB098 NPC\uC758 \uC2DC\uC810\uC73C\uB85C \uC804\uD658\uD574 \uC7A5\uBA74\uC744 \uC774\uC5B4 \uAC00. \uAE30\uC874 \uC2DC\uAC04\uACFC \uB3D9\uC120\xB7\uC815\uBCF4 \uBC94\uC704\uB97C \uC9C0\uD0A4\uACE0 PC\uC758 \uD310\uB2E8\uC774\uB098 \uD589\uB3D9\uC740 \uB300\uC2E0 \uACB0\uC815\uD558\uC9C0 \uB9C8."]
  ];
  return rows.map(([alias, note, prompt], i) => ({ id: "starter-" + i, alias, note, prompt, scope: "all", target: "", mode: i === 4 ? "play" : "pause", pin: i < 2, skin: skinKeys[i], styled: true }));
}
function clean(x) {
  if (!x || typeof x !== "object" || typeof x.alias !== "string" || typeof x.prompt !== "string")
    throw Error("\uC774\uB984\uACFC \uC9C0\uC2DC\uBB38\uC774 \uD544\uC694\uD569\uB2C8\uB2E4.");
  const alias = x.alias.trim().replace(/^\//, "").normalize("NFC");
  const note = typeof x.note === "string" ? x.note.trim() : "", prompt = x.prompt.trim();
  if (!validName(alias))
    throw Error("\uC774\uB984\uC740 \uACF5\uBC31 \uC5C6\uC774 \uAE00\uC790\xB7\uC22B\uC790\xB7\uBC11\uC904\xB7\uBD99\uC784\uD45C\uB85C 1~32\uC790\uAE4C\uC9C0 \uC4F8 \uC218 \uC788\uC5B4\uC694.");
  if (!prompt || prompt.length > limits.prompt || note.length > limits.note)
    throw Error("\uC9C0\uC2DC\uBB38\uC740 1~12,000\uC790, \uC124\uBA85\uC740 120\uC790 \uC774\uB0B4\uB85C \uC801\uC5B4 \uC8FC\uC138\uC694.");
  if (!["all", "character", "chat"].includes(x.scope) || !["pause", "play"].includes(x.mode))
    throw Error("\uB2E8\uCD95\uC5B4 \uBC94\uC704 \uB610\uB294 \uC9C4\uD589 \uBC29\uC2DD\uC774 \uC62C\uBC14\uB974\uC9C0 \uC54A\uC2B5\uB2C8\uB2E4.");
  const legacy = skinKeys[originalAliases.indexOf(alias)];
  const known = skinKeys.includes(x.skin);
  const skin = known ? x.skin : legacy || "forum";
  const styled = typeof x.styled === "boolean" ? x.styled && known : !!legacy;
  return { id: String(x.id || ""), alias, note, prompt, scope: x.scope, target: x.scope === "all" ? "" : String(x.target || ""), mode: x.mode, pin: x.pin === true, skin, styled };
}
function validate(rows) {
  if (!Array.isArray(rows) || rows.length > limits.entries)
    throw Error("\uB2E8\uCD95\uC5B4\uB294 200\uAC1C\uAE4C\uC9C0 \uC800\uC7A5\uD560 \uC218 \uC788\uC2B5\uB2C8\uB2E4.");
  const names = new Set, ids = new Set;
  const items = rows.map(clean);
  for (const r of items) {
    if (!/^[a-zA-Z0-9_-]{1,100}$/.test(r.id) || ids.has(r.id))
      throw Error("\uB2E8\uCD95\uC5B4 ID\uB97C \uD655\uC778\uD574 \uC8FC\uC138\uC694.");
    if (r.scope !== "all" && (!r.target || r.target.length > 150))
      throw Error("\uB300\uC0C1 \uCC44\uD305\uC744 \uBA3C\uC800 \uC5F4\uC5B4 \uC8FC\uC138\uC694.");
    const tag = JSON.stringify([r.scope, r.target, key(r.alias)]);
    if (names.has(tag))
      throw Error("\uAC19\uC740 \uBC94\uC704\uC5D0 /" + r.alias + " \uB2E8\uCD95\uC5B4\uAC00 \uC788\uC2B5\uB2C8\uB2E4. \uB2E4\uB978 \uC774\uB984\uC744 \uC368 \uC8FC\uC138\uC694.");
    names.add(tag);
    ids.add(r.id);
  }
  if (JSON.stringify(items).length > limits.total)
    throw Error("\uC800\uC7A5 \uC6A9\uB7C9\uC744 \uB118\uC5C8\uC2B5\uB2C8\uB2E4. \uC9C0\uC2DC\uBB38 \uAE38\uC774\uB97C \uC904\uC5EC \uC8FC\uC138\uC694.");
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
  const subject = topic || "\uD604\uC7AC \uC7A5\uBA74";
  const body = it.prompt.includes(topicToken) ? it.prompt.split(topicToken).join(subject) : it.prompt + (topic ? `
\uC694\uCCAD \uC8FC\uC81C \u2014 ` + topic : "");
  const mode = it.mode === "pause" ? "\uC774\uBC88 \uD55C \uC751\uB2F5\uC740 \uBCF8\uD3B8 \uBC16\uC758 \uBCC4\uB3C4 \uD654\uBA74\uC774\uB2E4. \uC7A5\uBA74\xB7\uC2DC\uAC04\xB7\uD68C\uCC28\uB97C \uC9C4\uD589\uD558\uC9C0 \uB9D0\uACE0 INFO\xB7\uB798\uBE57\xB7\uBCF8\uD3B8 \uC11C\uC220 \uC5C6\uC774 \uC694\uCCAD\uD55C \uACB0\uACFC\uB9CC \uCD9C\uB825\uD55C\uB2E4. \uC774 \uD654\uBA74\uC758 \uB0B4\uC6A9\uACFC \uCD94\uCE21\uC740 \uBCF8\uD3B8\uC758 \uC0AC\uAC74\uC774\uB098 \uC778\uBB3C\uC758 \uC9C0\uC2DD\uC73C\uB85C \uD655\uC815\uD558\uC9C0 \uC54A\uB294\uB2E4. \uB2E4\uC74C \uC77C\uBC18 \uC785\uB825\uC740 \uC9C1\uC804 \uBCF8\uD3B8 \uC7A5\uBA74\uACFC \uB9C8\uC9C0\uB9C9 INFO\uC5D0\uC11C \uC774\uC5B4\uAC04\uB2E4." : "\uC774\uBC88\uC5D0\uB294 \uD604\uC7AC \uBCF8\uD3B8\uC758 \uC9C4\uD589\xB7\uD45C\uAE30 \uADDC\uCE59\uC744 \uC720\uC9C0\uD558\uBA70 \uC694\uCCAD\uD55C \uC5F0\uCD9C\uC744 \uC801\uC6A9\uD55C\uB2E4.";
  return "[\uB2E8\uCD95\uC5B4 /" + it.alias + ` \xB7 \uC774\uBC88 \uC751\uB2F5\uC5D0\uB9CC \uC801\uC6A9]
` + mode + `
` + body;
}
function lastCommand(messages, context) {
  if (!context?.chatId || !["normal", "regenerate", "swipe"].includes(context.generationType))
    return null;
  for (let i = messages.length - 1;i >= 0; i--) {
    const m = messages[i];
    if (!m.__isChatHistory)
      continue;
    if (m.role !== "user")
      return null;
    const text = Array.isArray(m.content) ? m.content.filter((p) => p?.type === "text").map((p) => p.text).join(`
`) : m.content;
    const parsed = parse(text);
    return parsed ? { ...parsed, i } : null;
  }
  return null;
}
function applyCommand(messages, cmd, items, place) {
  const it = active(items, place).find((r) => key(r.alias) === key(cmd.alias));
  if (!it)
    return messages;
  const extra = { role: "system", content: guidance(it, cmd.topic) };
  const out = messages.slice();
  out.splice(cmd.i, 0, extra);
  return { messages: out, breakdown: [{ messageIndex: cmd.i, name: "LumiShortcuts /" + it.alias }] };
}
function portable(items) {
  return { format, items: items.map(({ id, target, ...it }) => it) };
}

// src/backend.ts
var file = "shortcuts-v1.json";
var queues = new Map;
var ids = new Map;
function remember(uid, place) {
  if (!place.chat || !place.character)
    return;
  if (ids.size >= 128)
    ids.delete(ids.keys().next().value);
  ids.set(uid + "|" + place.chat, place.character);
}
async function resolvePlace(userId, chatId) {
  if (typeof chatId !== "string" || !chatId)
    return { chat: "", character: "" };
  const chat = await spindle.chats.get(chatId, userId);
  if (!chat || chat.id !== chatId)
    return { chat: "", character: "" };
  const place = { chat: chatId, character: chat.character_id || "" };
  remember(userId, place);
  return place;
}
async function load(userId) {
  if (!await spindle.userStorage.exists(file, userId))
    return { revision: 0, items: seeds(), designs: true };
  const obj = JSON.parse(await spindle.userStorage.read(file, userId));
  if (!Number.isSafeInteger(obj.revision))
    throw Error("\uC800\uC7A5\uB41C \uB2E8\uCD95\uC5B4 \uBC84\uC804\uC744 \uD655\uC778\uD574 \uC8FC\uC138\uC694.");
  return { revision: obj.revision, items: validate(obj.items), designs: obj.designs !== false };
}
async function save(userId, store, req, place) {
  if (req.revision !== store.revision)
    throw Error("\uB2E4\uB978 \uCC3D\uC5D0\uC11C \uBAA9\uB85D\uC744 \uBC14\uAFE8\uC2B5\uB2C8\uB2E4. \uB2E4\uC2DC \uBD88\uB7EC\uC628 \uB4A4 \uC800\uC7A5\uD574 \uC8FC\uC138\uC694.");
  const next = validate(req.items);
  for (const r of next) {
    const old = store.items.find((row) => row.id === r.id);
    if (r.scope !== "all" && r.target !== place[r.scope] && !(old?.scope === r.scope && old?.target === r.target))
      throw Error("\uD574\uB2F9 \uCC44\uD305\uC744 \uC5F4\uACE0 \uB2E4\uC2DC \uC800\uC7A5\uD574 \uC8FC\uC138\uC694.");
  }
  const updated = { revision: store.revision + 1, items: next, designs: typeof req.designs === "boolean" ? req.designs : store.designs };
  await spindle.userStorage.write(file, JSON.stringify(updated), userId);
  return updated;
}
async function exportFile(userId, items) {
  const data = new TextEncoder().encode(JSON.stringify(portable(items), null, 2));
  const f = await spindle.files.create({ userId, fileName: "LumiShortcuts.json", mimeType: "application/json", maxBytes: data.byteLength + 1 });
  try {
    for (let i = 0;i < data.byteLength; i += 65536)
      await spindle.files.writeChunk(f.fileId, i, data.slice(i, i + 65536), userId);
    await spindle.files.finish(f.fileId, userId);
    setTimeout(() => {
      spindle.files.delete(f.fileId, userId).catch(() => {});
    }, 600000);
    return f.fileId;
  } catch (e) {
    await spindle.files.delete(f.fileId, userId).catch(() => {});
    throw e;
  }
}
spindle.onFrontendMessage((req, userId, session) => {
  if (!userId || !req || typeof req.reqId !== "string" || !["read", "save", "export"].includes(req.op))
    return;
  const send = (v) => spindle.sendToFrontend({ reqId: req.reqId, ...v }, userId, session ? { frontendSessionId: session } : undefined);
  const run = async () => {
    try {
      const place = await resolvePlace(userId, req.chat);
      let store = await load(userId);
      if (req.op === "save")
        store = await save(userId, store, req, place);
      if (req.op === "export") {
        const list = place.chat ? active(store.items, place) : store.items.filter((r) => r.scope === "all");
        if (!list.length)
          throw Error("\uD604\uC7AC \uC0AC\uC6A9\uD560 \uC218 \uC788\uB294 \uB2E8\uCD95\uC5B4\uAC00 \uC5C6\uC2B5\uB2C8\uB2E4.");
        send({ fileId: await exportFile(userId, list), count: list.length });
      } else
        send({ place, ...store });
    } catch (e) {
      send({ error: String(e.message || "\uB2E8\uCD95\uC5B4\uB97C \uBD88\uB7EC\uC624\uC9C0 \uBABB\uD588\uC2B5\uB2C8\uB2E4.").slice(0, 220) });
    }
  };
  const q = (queues.get(userId) || Promise.resolve()).then(run, run);
  queues.set(userId, q);
  q.finally(() => {
    if (queues.get(userId) === q)
      queues.delete(userId);
  }).catch(() => {});
});
spindle.registerInterceptor(async (messages, context) => {
  const cmd = lastCommand(messages, context);
  if (!cmd || !context.userId)
    return messages;
  const { userId, chatId } = context;
  const pending = queues.get(userId);
  if (pending)
    await pending;
  const store = await load(userId);
  const cached = ids.get(userId + "|" + chatId);
  const place = cached ? { chat: chatId, character: cached } : await resolvePlace(userId, chatId);
  if (!place.chat)
    return messages;
  return applyCommand(messages, cmd, store.items, place);
}, 75);
