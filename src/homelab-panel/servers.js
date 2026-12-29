// The Resources tab: the machines watched by Glances (the inventory's `servers`, read by glances.py), whatever else the
// panel shows of them. One line per machine, those needing attention first, a single one open at a time with Glances'
// own sections; with one machine, its sections straight away. Only the open machine's sections are built and only its
// two curves are asked for (panel.js), so the tab costs the same with two machines as with ten.
import { homelabAgo, homelabBar, homelabBytes, homelabBytesOf, homelabDuration, homelabEsc, homelabFmt, homelabNum, homelabPill, homelabSince, homelabState } from "./core.js";
import { homelabNasSvg, homelabUid } from "./drawings.js";
import { homelabDistinctVolumes } from "./model.js";
import { homelabRate, homelabRateOf } from "./rich.js";

const HOMELAB_LEVELS = { cpu: [75, 90], ram: [80, 92], disk: [80, 92], temp: [75, 90] };
const homelabLevelOf = (v, [warn, crit]) => (v === null || v === undefined ? "" : v >= crit ? "crit" : v >= warn ? "warn" : "");
const HOMELAB_RANK = { crit: 0, warn: 1, "": 2 };
// The temperature of the machine: the whole CPU package before a single core, then the board
const HOMELAB_MAIN_TEMP = [/\bpackage\b/i, /\b(tctl|tdie)\b/i, /^(cpu|soc|coretemp|k10temp|x86_pkg)/i, /\bcore\b/i, /\b(acpitz|systin|motherboard|mainboard|board|pch\w*)\b/i];
const HOMELAB_DRIVE = /^(\/dev\/)?((sd|hd)[a-z]+|nvme\d+\w*|(drivetemp|composite)( \d+)?)$/i;
const HOMELAB_CORE = /^core \d+$/i;

const homelabServer = (raw, hass, settings, now) => {
  const e = raw.entities || {};
  const num = (id) => homelabNum(hass, id);
  const size = (id) => homelabBytesOf(hass, id);
  const states = Object.values(e).map((id) => homelabState(hass, id)).filter(Boolean);
  const up = states.some((s) => s.state !== "unavailable");
  const sum = (a, b) => (a === null || b === null ? null : a + b);
  const all = raw.fs.map((f) => {
    const used = size(f.entities.used);
    const total = size(f.entities.total) ?? sum(used, size(f.entities.free));
    return { name: f.name, used, total, pct: num(f.entities.pct) ?? (used !== null && total ? (100 * used) / total : null) };
  });
  // A file system seen under two paths is listed once, as in the Storage tab
  const sized = homelabDistinctVolumes("glances", all.filter((f) => f.used !== null && f.total));
  const fs = all
    .filter((f) => f.pct !== null && (sized.includes(f) || f.used === null || !f.total))
    // An image mounted read-only is always full: under 1 GiB, a file system never needs attention
    .map((f) => ({ ...f, level: f.total !== null && f.total < 1024 ** 3 ? "" : homelabLevelOf(f.pct, HOMELAB_LEVELS.disk) }))
    .sort((a, b) => HOMELAB_RANK[a.level] - HOMELAB_RANK[b.level] || b.pct - a.pct);
  const sensors = raw.sensors.map((s) => {
    const temperature = num(s.entities.temperature ?? s.entities.drive);
    const drive = !!s.entities.drive || HOMELAB_DRIVE.test(s.name);
    const limits = drive ? [settings.disk_warning_temperature ?? 45, 70] : HOMELAB_LEVELS.temp;
    return { name: s.name.replace(/^composite/i, "NVMe"), temperature, fan: num(s.entities.fan), drive, level: homelabLevelOf(temperature, limits) };
  });
  const own = sensors.filter((s) => s.temperature !== null && !s.drive);
  const temp = HOMELAB_MAIN_TEMP.map((re) => own.find((s) => re.test(s.name))).find(Boolean) ?? null;
  const rates = (list, a, b) =>
    list
      .filter((x) => !x.minor)
      .map((x) => ({ name: x.name, [a]: homelabRateOf(hass, x.entities[a]), [b]: homelabRateOf(hass, x.entities[b]) }))
      .filter((x) => x[a] !== null || x[b] !== null);
  const ramUsed = size(e.ram_used);
  const swapUsed = size(e.swap_used);
  const s = {
    id: raw.id,
    name: raw.name,
    up,
    since: up ? null : homelabSinceChange(states, now),
    cpuId: e.cpu,
    ramId: e.ram,
    cpu: num(e.cpu),
    ram: num(e.ram),
    ramUsed,
    ramTotal: sum(ramUsed, size(e.ram_free)),
    swap: num(e.swap),
    swapUsed,
    swapTotal: sum(swapUsed, size(e.swap_free)),
    load: num(e.load),
    uptime: homelabSince(hass, e.uptime, now),
    temp,
    fs,
    net: rates(raw.net, "down", "up"),
    netMore: raw.net.filter((x) => x.minor).length,
    io: rates(raw.io, "read", "write"),
    ioMore: raw.io.filter((x) => x.minor).length,
    sensors,
    raid: raw.raid.map((r) => ({ name: r.name, used: num(r.entities.used), available: num(r.entities.available) })),
    gpu: raw.gpu.map((g) => ({ name: g.name, proc: num(g.entities.proc), mem: num(g.entities.mem), temperature: num(g.entities.temperature) })),
    containers: num(e.containers),
    containersCpu: num(e.containers_cpu),
    containersRam: size(e.containers_ram),
    tasks: num(e.tasks),
    running: num(e.tasks_running),
    sleeping: num(e.tasks_sleeping),
    threads: num(e.threads),
  };
  s.cpuLevel = homelabLevelOf(s.cpu, HOMELAB_LEVELS.cpu);
  s.ramLevel = homelabLevelOf(s.ram, HOMELAB_LEVELS.ram);
  const levels = [s.cpuLevel, s.ramLevel, temp?.level ?? "", ...fs.map((f) => f.level)];
  s.level = !up || levels.includes("crit") ? "crit" : levels.includes("warn") ? "warn" : "ok";
  return s;
};

const homelabSinceChange = (states, now) => {
  const t = Math.max(...states.map((s) => Date.parse(s.last_changed || "")).filter(Number.isFinite));
  return Number.isFinite(t) ? Math.max(0, (now - t) / 1000) : null;
};

const homelabWorstFs = (s) => s.fs[0]?.pct ?? null;
const HOMELAB_SERVER_SORTS = {
  watch: (s) => (s.up ? { crit: 1, warn: 2, ok: 3 }[s.level] : 0),
  name: () => 0,
  cpu: (s) => (s.up ? -(s.cpu ?? 0) : 1),
  ram: (s) => (s.up ? -(s.ram ?? 0) : 1),
  disk: (s) => (s.up ? -(homelabWorstFs(s) ?? 0) : 1),
};

/** The machines with their figures, in the order asked for (by default, those needing attention first). */
export const homelabServers = (inv, hass, settings = {}, sort = "watch", now = Date.now()) => {
  const order = HOMELAB_SERVER_SORTS[sort] || HOMELAB_SERVER_SORTS.watch;
  return (inv?.servers || [])
    .map((raw) => homelabServer(raw, hass, settings, now))
    .sort((a, b) => order(a) - order(b) || a.name.localeCompare(b.name, undefined, { numeric: true }));
};

/** The machine whose sections are shown: the only one, the one opened, or at first the one most in need of a look. */
export const homelabOpenServer = (list, open) => (list.length === 1 ? list[0] : open === undefined ? list.find((s) => s.up) : list.find((s) => s.id === open)) ?? null;

/** The entities the tab shows: all those of the open machine, the ones on the line of the others. */
export const homelabServerWatch = (inv, openId) =>
  (inv?.servers || []).flatMap((s) => {
    const parts = (list) => (list || []).filter((x) => !x.minor).flatMap((x) => Object.values(x.entities));
    const e = s.entities;
    return s.id === openId
      ? [...Object.values(e), ...parts(s.fs), ...parts(s.net), ...parts(s.io), ...parts(s.sensors), ...parts(s.raid), ...parts(s.gpu)]
      : [e.cpu, e.ram, e.load, e.uptime, e.containers, ...parts(s.fs), ...parts(s.net), ...parts(s.sensors)].filter(Boolean);
  });

// ── The tab ──
const homelabServerPct = (v, lang) => (v === null ? "—" : `${homelabFmt(v, lang, v < 10 ? 1 : 0)} %`);
const homelabServerCell = (label, v, level, limits, lang, extra = "") =>
  `<span class="rs-cell"><b class="${level}"><span class="rs-lab">${homelabEsc(label)} </span>${homelabServerPct(v, lang)}${extra}</b>${homelabBar(v, ...limits)}</span>`;
const homelabServerKv = (label, value, cls = "", word = false) => `<div class="rs-kv${word ? " word" : ""}"><span>${homelabEsc(label)}</span><b class="${cls}">${homelabEsc(value)}</b></div>`;
const homelabServerCard = (title, body) => `<section class="rs-sec"><h4>${homelabEsc(title)}</h4>${body}</section>`;
const homelabServerNote = (text) => (text ? `<div class="k">${homelabEsc(text)}</div>` : "");
const homelabServerOf = (used, total, lang) => (used !== null && total ? `${homelabBytes(used, lang)} / ${homelabBytes(total, lang)}` : "");
const homelabServerTemp = (v, lang) => `${homelabFmt(v, lang)} °C`;

const homelabServerRates = (list, [a, b], heads, more, c) =>
  `<div class="rs-tr rs-th"><span></span><span>${homelabEsc(heads[0])}</span><span>${homelabEsc(heads[1])}</span></div>${list
    .slice(0, 8)
    .map((x) => `<div class="rs-tr"><b>${homelabEsc(x.name)}</b><span class="rs-in">${homelabEsc(homelabRate(x[a], c.lang))}</span><span class="rs-out">${homelabEsc(homelabRate(x[b], c.lang))}</span></div>`)
    .join("")}${homelabServerNote(more + Math.max(0, list.length - 8) ? c.t("dev_hidden_n", { n: more + Math.max(0, list.length - 8) }) : "")}`;

/** CPU and memory over the last 24 hours, from the recorder's five-minute means ({ id: [{ t, v }] }). */
export const homelabServerChart = (s, stats, c) => {
  const start = c.now - 86400000;
  const line = (id) => {
    const pts = (stats?.[id] || []).filter((p) => p.t >= start);
    if (pts.length < 2) return "";
    return pts.map((p) => `${(((p.t - start) / 86400000) * 100).toFixed(2)},${(100 - Math.max(0, Math.min(100, p.v))).toFixed(1)}`).join(" ");
  };
  const cpu = line(s.cpuId);
  const ram = line(s.ramId);
  if (!cpu && !ram) return "";
  const hour = (t) => new Date(t).toLocaleTimeString(c.lang, { hour: "2-digit", minute: "2-digit" });
  const area = cpu ? `<polygon points="${cpu.split(",")[0]},100 ${cpu} ${cpu.slice(cpu.lastIndexOf(" ") + 1).split(",")[0]},100"/>` : "";
  return `<div class="rs-chart"><div class="rs-lg">${cpu ? `<span><i></i>${c.t("cpu")}</span>` : ""}${ram ? `<span><i class="ram"></i>${c.t("ram")}</span>` : ""}<span class="k">${homelabEsc(c.t("last_24h"))}</span></div><div class="rs-plot"><span>100 %</span><span>50</span><span>0</span><svg viewBox="0 0 100 100" preserveAspectRatio="none" role="img" aria-label="${homelabEsc(`${c.t("cpu")}, ${c.t("ram")}, ${c.t("last_24h")}`)}"><path d="M0 0H100M0 50H100M0 100H100"/>${area}${cpu ? `<polyline points="${cpu}"/>` : ""}${ram ? `<polyline class="ram" points="${ram}"/>` : ""}</svg></div><div class="rs-hours"><span>${hour(start)}</span><span>${hour(start + 43200000)}</span><span>${hour(c.now)}</span></div></div>`;
};

const homelabServerWhy = (s, c) => [
  ...s.fs.filter((f) => f.level).map((f) => [`${f.name} ${homelabServerPct(f.pct, c.lang)}`, f.level]),
  ...(s.ramLevel ? [[`${c.t("ram")} ${homelabServerPct(s.ram, c.lang)}`, s.ramLevel]] : []),
  ...(s.cpuLevel ? [[`${c.t("cpu")} ${homelabServerPct(s.cpu, c.lang)}`, s.cpuLevel]] : []),
  ...(s.temp?.level ? [[homelabServerTemp(s.temp.temperature, c.lang), s.temp.level]] : []),
];

const homelabServerDetail = (s, stats, c, title) => {
  const { t, lang } = c;
  const pic = homelabUid(homelabNasSvg(null, "glances"), "rs-pic").replace(/^<svg\b/, '<svg height="50" aria-hidden="true" focusable="false"');
  const chips = homelabServerWhy(s, c).map(([text, level]) => `<span class="chip ${level}">${homelabEsc(text)}</span>`);
  if (s.uptime !== null) chips.push(`<span class="chip">${homelabEsc(t("up_for", { time: homelabDuration(s.uptime, c.strings) }))}</span>`);
  const status = !s.up ? [t("offline"), "crit"] : s.level === "ok" ? [t("healthy"), "ok"] : [t("attention"), s.level];
  const head = `<div class="rs-head"><span class="rs-pic">${pic}</span><div class="rs-title">${title ? `<h3>${homelabEsc(s.name)}</h3>` : ""}<div class="chips">${homelabPill(...status)}${s.up ? chips.join("") : ""}</div></div>${s.up ? `<button class="btn accent rs-term" data-term="${homelabEsc(s.id)}"><span aria-hidden="true">&gt;_</span> ${homelabEsc(t("rs_terminal"))}</button>` : ""}</div>`;
  if (!s.up) return `${head}<div class="k">${homelabEsc(t("rs_no_answer"))}</div>`;
  const meter = (label, v, limits, note = "") => (v === null ? "" : `<div class="meter"><span>${homelabEsc(label)}</span>${homelabBar(v, ...limits)}<b class="${homelabLevelOf(v, limits)}">${homelabServerPct(v, lang)}</b></div>${note ? `<div class="k rs-of">${homelabEsc(note)}</div>` : ""}`);
  const quick = `<div class="rs-sec rs-quick">${meter(t("cpu"), s.cpu, HOMELAB_LEVELS.cpu)}${meter(t("ram"), s.ram, HOMELAB_LEVELS.ram, homelabServerOf(s.ramUsed, s.ramTotal, lang))}${s.swapTotal === 0 ? "" : meter("Swap", s.swap, HOMELAB_LEVELS.ram)}${s.load === null ? "" : homelabServerKv(t("load"), homelabFmt(s.load, lang, 2))}</div>`;
  const cards = [];
  if (s.fs.length)
    cards.push(homelabServerCard(t("rs_fs"), s.fs.slice(0, 8).map((f) => `<div class="rs-fs"><span title="${homelabEsc(f.name)}">${homelabEsc(f.name)}</span>${homelabBar(f.pct, ...(f.level ? HOMELAB_LEVELS.disk : [101, 101]))}<b class="${f.level}">${homelabServerPct(f.pct, lang)}</b></div>${homelabServerNote(homelabServerOf(f.used, f.total, lang))}`).join("") + homelabServerNote(s.fs.length > 8 ? t("more_n", { n: s.fs.length - 8 }) : "")));
  if (s.net.length || s.netMore) cards.push(homelabServerCard(t("tab_network"), homelabServerRates(s.net, ["down", "up"], [t("net_down"), t("net_up")], s.netMore, c)));
  if (s.io.length || s.ioMore) cards.push(homelabServerCard(t("rs_io"), homelabServerRates(s.io, ["read", "write"], [t("rs_read"), t("rs_write")], s.ioMore, c)));
  // The cores say no more than the package they are in
  const sensors = s.sensors.filter((x) => (x.temperature !== null && !(HOMELAB_CORE.test(x.name) && s.temp && !HOMELAB_CORE.test(s.temp.name))) || x.fan !== null);
  const readings = [
    ...sensors.slice(0, 8).map((x) => homelabServerKv(x.name, x.fan !== null ? t("rpm", { n: homelabFmt(x.fan, lang) }) : homelabServerTemp(x.temperature, lang), x.level)),
    ...s.gpu.map((g) => homelabServerKv(g.name, [g.proc !== null && homelabServerPct(g.proc, lang), g.mem !== null && `${t("ram")} ${homelabServerPct(g.mem, lang)}`, g.temperature !== null && homelabServerTemp(g.temperature, lang)].filter(Boolean).join(" · ") || "—")),
    ...s.raid.map((r) => homelabServerKv(`RAID ${r.name}`, `${homelabFmt(r.used, lang)} / ${homelabFmt(r.available, lang)}`, r.used !== null && r.available !== null && r.used < r.available ? "crit" : "")),
  ];
  if (readings.length) cards.push(homelabServerCard(t("rs_sensors"), readings.join("") + homelabServerNote(sensors.length > 8 ? t("more_n", { n: sensors.length - 8 }) : "")));
  if (s.containers !== null)
    cards.push(homelabServerCard(t("k_containers"), homelabServerKv(t("st_running"), homelabFmt(s.containers, lang), "", true) + (s.containersCpu === null ? "" : homelabServerKv(t("cpu"), homelabServerPct(s.containersCpu, lang))) + (s.containersRam === null ? "" : homelabServerKv(t("ram"), homelabBytes(s.containersRam, lang)))));
  if (s.tasks !== null)
    cards.push(homelabServerCard(t("rs_tasks"), [["rs_total", s.tasks], ["st_running", s.running], ["rs_sleeping", s.sleeping], ["rs_threads", s.threads]].filter(([, v]) => v !== null).map(([k, v]) => homelabServerKv(t(k), homelabFmt(v, lang), "", true)).join("")));
  const chart = homelabServerChart(s, stats, c);
  return `${head}<div class="rs-top${chart ? "" : " alone"}">${quick}${chart}</div><div class="rs-secs">${cards.join("")}</div>`;
};

/** The tab: `ui` is { sort, open }, `stats` the curves read so far ({ entity id: points }). */
export const homelabServersTab = (list, ui, stats, c) => {
  const { t, lang } = c;
  const shown = homelabOpenServer(list, ui.open);
  if (list.length === 1) return `<div class="card rs-one">${homelabServerDetail(list[0], stats, c, true)}</div>`;
  const sorts = [["watch", t("needs_attention")], ["name", t("sort_name")], ["cpu", t("cpu")], ["ram", t("ram")], ["disk", t("disk")]]
    .map(([k, label]) => `<button data-rssort="${k}" class="${(ui.sort || "watch") === k ? "on" : ""}" aria-pressed="${(ui.sort || "watch") === k}">${homelabEsc(label)}</button>`)
    .join("");
  const rows = list.map((s) => {
    const open = s === shown;
    const sub = [s.uptime !== null && homelabDuration(s.uptime, c.strings), s.containers !== null && t("containers_n", { n: homelabFmt(s.containers, lang) })].filter(Boolean).join(" · ");
    const name = (text) => `<span class="rs-name"><span class="dot ${s.level}"></span><span><b>${homelabEsc(s.name)}</b><span class="k">${homelabEsc(text)}</span></span></span>`;
    if (!s.up) return `<div class="rs-it" data-key="${homelabEsc(s.id)}"><div class="rs-row off">${name(s.since === null ? t("offline") : homelabAgo(s.since, c.strings))}<span class="crit rs-gone">${homelabEsc(t("rs_no_answer"))}</span></div></div>`;
    const fs = s.fs[0];
    const net = s.net[0];
    return `<div class="rs-it" data-key="${homelabEsc(s.id)}"><button class="rs-row ${s.level === "ok" ? "" : "mid"}" data-rs="${homelabEsc(s.id)}" aria-expanded="${open}">${name(sub)}${homelabServerCell(t("cpu"), s.cpu, s.cpuLevel, HOMELAB_LEVELS.cpu, lang)}${homelabServerCell(t("ram"), s.ram, s.ramLevel, HOMELAB_LEVELS.ram, lang)}${homelabServerCell(t("disk"), fs?.pct ?? null, fs?.level ?? "", fs?.level ? HOMELAB_LEVELS.disk : [101, 101], lang, fs ? ` <span class="k rs-mount">${homelabEsc(fs.name)}</span>` : "")}<span class="rs-num rs-wide ${s.temp?.level ?? ""}">${s.temp ? homelabServerTemp(s.temp.temperature, lang) : "—"}</span><span class="rs-num rs-wide">${homelabFmt(s.load, lang, 2)}</span><span class="rs-num rs-wide rs-net">${net ? `<span class="rs-in">↓ ${homelabEsc(homelabRate(net.down, lang))}</span><span class="rs-out">↑ ${homelabEsc(homelabRate(net.up, lang))}</span>` : "—"}</span><span class="rs-chev" aria-hidden="true">${open ? "⌄" : "›"}</span></button>${open ? `<div class="rs-open">${homelabServerDetail(s, stats, c, false)}</div>` : ""}</div>`;
  });
  const heads = [t("col_name"), t("cpu"), t("ram"), t("rs_fullest"), t("temp"), t("load"), t("tab_network"), ""];
  return `<div class="filters">${sorts}</div><div class="card rs-fleet"><div class="rs-row rs-heads" aria-hidden="true">${heads.map((h, i) => `<span class="${i > 3 && i < 7 ? "rs-wide" : ""}">${homelabEsc(h)}</span>`).join("")}</div>${rows.join("")}</div>`;
};

export const HOMELAB_SERVERS_CSS = `
.rs-fleet { padding:10px; container-type:inline-size; }
.rs-it { margin-top:6px; }
.rs-row { width:100%; box-sizing:border-box; display:grid; grid-template-columns:minmax(150px,1.2fr) minmax(0,1fr) minmax(0,1fr) minmax(0,1.6fr) 62px 48px 172px 16px; gap:16px; align-items:center; padding:10px 12px; border:0; border-radius:10px; background:var(--hl-tile); color:inherit; font:inherit; font-size:13px; text-align:left; }
button.rs-row:hover { background:var(--hl-accent-soft); }
.rs-row.mid { background:var(--hl-warn-soft); }
.rs-row.off { background:var(--hl-crit-soft); }
.rs-row.rs-heads { background:transparent; padding:2px 12px; font-size:12px; font-weight:600; color:var(--hl-muted); }
.rs-name { display:flex; align-items:center; gap:10px; min-width:0; }
.rs-name > span:last-child { min-width:0; }
.rs-name b, .rs-name .k { display:block; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
.rs-cell { display:grid; gap:5px; min-width:0; }
.rs-cell b { overflow:hidden; text-overflow:ellipsis; white-space:nowrap; font-variant-numeric:tabular-nums; }
.rs-cell .k { font-weight:400; }
.rs-lab { display:none; font-weight:400; font-size:12px; color:var(--hl-muted); }
.rs-num { font-weight:600; font-variant-numeric:tabular-nums; white-space:nowrap; }
.rs-net { display:flex; gap:10px; font-size:12px; }
.rs-in { color:var(--hl-ok); }
.rs-out { color:#2f5fd0; }
.night .rs-out { color:#8fb8ff; }
.rs-gone { grid-column:2 / -1; font-weight:600; }
.rs-chev { font-size:18px; line-height:1; color:var(--hl-muted); }
.rs-open { border:2px solid var(--hl-line); border-top:0; border-radius:0 0 10px 10px; margin-top:-4px; padding:16px 12px 12px; }
.rs-head { display:flex; align-items:center; flex-wrap:wrap; gap:12px 14px; margin-bottom:12px; }
.rs-pic { width:92px; height:62px; flex:none; border-radius:14px; background:var(--hl-tile); display:flex; align-items:flex-end; justify-content:center; padding-bottom:6px; box-sizing:border-box; }
.rs-title { flex:1 1 180px; min-width:0; }
.rs-title h3 { margin:0 0 6px; }
.rs-term span { font-family:ui-monospace,Menlo,Consolas,monospace; font-weight:700; }
.rs-top { display:grid; grid-template-columns:minmax(0,1fr) minmax(0,2fr); gap:12px; }
.rs-top.alone { grid-template-columns:minmax(0,1fr); }
.rs-sec, .rs-chart { background:var(--hl-tile); border-radius:10px; padding:12px 14px; min-width:0; }
.rs-sec h4 { margin:0 0 8px; font-size:13px; }
.rs-quick { display:flex; flex-direction:column; justify-content:center; gap:10px; }
.rs-quick .meter { grid-template-columns:44px minmax(0,1fr) 48px; font-size:13px; }
.rs-quick .meter b { text-align:right; font-variant-numeric:tabular-nums; }
.rs-of { margin:-6px 0 0 52px; }
.rs-secs { display:grid; grid-template-columns:repeat(auto-fit,minmax(min(100%,280px),1fr)); gap:12px; margin-top:12px; }
.rs-fs { display:grid; grid-template-columns:minmax(0,1fr) 80px 44px; align-items:center; gap:10px; font-size:13px; margin-top:6px; }
.rs-fs span:first-child { overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
.rs-fs b { text-align:right; font-variant-numeric:tabular-nums; }
.rs-kv { display:flex; justify-content:space-between; gap:10px; padding:3px 0; font-size:13px; }
.rs-kv span { min-width:0; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
.rs-kv.word span::first-letter { text-transform:uppercase; }
.rs-title .pill.ok { color:var(--hl-ok); } .rs-title .pill.warn { color:var(--hl-warn); } .rs-title .pill.crit { color:var(--hl-crit); }
.rs-kv b { white-space:nowrap; font-variant-numeric:tabular-nums; }
.rs-tr { display:grid; grid-template-columns:minmax(0,1fr) 84px 84px; gap:8px; padding:3px 0; font-size:13px; font-variant-numeric:tabular-nums; }
.rs-tr b { overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
.rs-tr span { text-align:right; white-space:nowrap; }
.rs-th { font-size:12px; color:var(--hl-muted); }
.rs-lg { display:flex; gap:14px; font-size:12px; font-weight:600; }
.rs-lg i { display:inline-block; width:14px; height:3px; border-radius:2px; margin-right:6px; vertical-align:middle; background:var(--hl-accent); }
.rs-lg i.ram { background:#2f5fd0; }
.night .rs-lg i.ram { background:#8fb8ff; }
.rs-lg .k { margin-left:auto; font-weight:400; }
.rs-plot { position:relative; height:120px; margin:12px 0 4px 40px; }
.rs-plot > span { position:absolute; right:calc(100% + 6px); font-size:11px; line-height:1; color:var(--hl-muted); white-space:nowrap; transform:translateY(-50%); }
.rs-plot > span:nth-child(2) { top:50%; }
.rs-plot > span:nth-child(3) { top:100%; }
.rs-plot svg { display:block; width:100%; height:100%; overflow:visible; }
.rs-plot path { stroke:var(--hl-line); stroke-width:1; vector-effect:non-scaling-stroke; }
.rs-plot polyline { fill:none; stroke:var(--hl-accent); stroke-width:2; stroke-linejoin:round; vector-effect:non-scaling-stroke; }
.rs-plot polyline.ram { stroke:#2f5fd0; }
.night .rs-plot polyline.ram { stroke:#8fb8ff; }
.rs-plot polygon { fill:var(--hl-accent); opacity:.1; }
.rs-hours { display:flex; justify-content:space-between; margin-left:40px; padding-top:4px; font-size:11px; color:var(--hl-muted); }
.rs-one { container-type:inline-size; }
@container (max-width:940px) { .rs-wide { display:none; } .rs-row { grid-template-columns:minmax(150px,1.2fr) minmax(0,1fr) minmax(0,1fr) minmax(0,1.6fr) 16px; } }
@container (max-width:640px) {
  .rs-row { position:relative; grid-template-columns:repeat(3,minmax(0,1fr)); gap:10px 14px; }
  .rs-row.off { grid-template-columns:minmax(0,1fr); gap:4px; }
  .rs-gone { grid-column:1 / -1; padding-left:18px; }
  .rs-heads, .rs-mount { display:none; }
  .rs-lab { display:inline; }
  .rs-name { grid-column:1 / -1; padding-right:24px; }
  .rs-chev { position:absolute; right:14px; top:16px; }
  .rs-top { grid-template-columns:minmax(0,1fr); }
  .rs-term { flex:1 1 100%; min-height:40px; }
}
`;
