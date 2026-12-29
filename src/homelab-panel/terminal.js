// The terminal of a machine: Glances' own screen, full screen, over Home Assistant. It draws the last answer the Glances
// integration received (homelab_panel/glances), read again every 10 seconds while it is open and nothing otherwise; when
// that answer cannot be read, what the sensors tell. Its words are Glances' own, in English, and so are its levels:
// careful from 50 %, warning from 70 %, critical from 90 %.
import { homelabEsc } from "./core.js";
import { homelabMorph } from "./morph.js";

const homelabTermLevel = (v) => (v === null || v === undefined ? "" : v >= 90 ? "cr" : v >= 70 ? "wn" : v >= 50 ? "cf" : "ok");
/** A figure as Glances writes it: 12.9G, 104M, 7K (powers of 1024, three digits). */
export const homelabTermSize = (v, unit = "") => {
  if (v === null || v === undefined || !Number.isFinite(v)) return "-";
  let i = 0;
  let n = Math.abs(v);
  while (n >= 1000 && i < 5) {
    n /= 1024;
    i++;
  }
  return `${i ? n.toFixed(n < 10 ? 2 : n < 100 ? 1 : 0) : Math.round(n)}${["", "K", "M", "G", "T", "P"][i]}${unit}`;
};
const homelabTermPct = (v) => (v === null || v === undefined ? "-" : `${v.toFixed(1)}%`);
const homelabTermNum = (v, digits = 0) => (v === null || v === undefined ? "-" : v.toFixed(digits));
const homelabTermBits = (v) => homelabTermSize(v === null || v === undefined ? null : v * 8, "b");
const homelabTermPad = (n) => String(n).padStart(2, "0");
const homelabTermTime = (s) => (s === null || s === undefined ? "-" : `${Math.floor(s / 3600)}:${homelabTermPad(Math.floor(s / 60) % 60)}:${homelabTermPad(Math.floor(s) % 60)}`);
const homelabTermDate = (s) => {
  const d = new Date(s * 1000);
  const p = homelabTermPad;
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`;
};

/** What the sensors tell of a machine (homelabServers), in the shape of Glances' answer: no process, no container's name. */
export const homelabTermFromSensors = (s) => {
  const free = (used, total) => (used === null || total === null ? null : total - used);
  return {
    now: "", host: s.name, os: "", ip: "", uptime: s.uptime === null ? "" : `${Math.floor(s.uptime / 86400)} days, ${homelabTermTime(s.uptime % 86400)}`,
    cpu_name: "", hz: null, hz_max: null,
    cpu: { total: s.cpu },
    mem: { percent: s.ram, total: s.ramTotal, used: s.ramUsed, free: free(s.ramUsed, s.ramTotal) },
    swap: { percent: s.swap, total: s.swapTotal, used: s.swapUsed, free: free(s.swapUsed, s.swapTotal) },
    load: { min15: s.load },
    net: s.net, io: s.io,
    fs: s.fs.map((f) => ({ name: f.name, used: f.used, size: f.total, percent: f.pct })),
    raid: s.raid.map((r) => ({ name: r.name, used: homelabTermNum(r.used), available: homelabTermNum(r.available) })),
    sensors: s.sensors.map((x) => ({ name: x.name, value: x.fan ?? x.temperature, unit: x.fan === null ? "C" : "R" })),
    containers: null,
    totals: s.containers === null ? null : { n: s.containers, cpu: s.containersCpu, mem: s.containersRam },
    tasks: { total: s.tasks, thread: s.threads, running: s.running, sleeping: s.sleeping },
    processes: null,
    alerts: null,
  };
};

const homelabTermLine = (label, value, cls = "") => `<div class="l"><span>${label}</span><span class="${cls}">${homelabEsc(value)}</span></div>`;
const homelabTermLines = (rows) => rows.filter(([, v]) => v !== null && v !== undefined).map(([k, v, cls]) => homelabTermLine(`${k}:`, v, cls)).join("");
const homelabTermBlock = (heads, rows) =>
  rows.length
    ? `<div><div class="r3"><b>${heads[0]}</b><span>${heads[1] || ""}</span><span>${heads[2] || ""}</span></div>${rows.map(([name, a, b, ca = "", cb = ""]) => `<div class="r3"><span>${homelabEsc(name)}</span><span class="${ca}">${homelabEsc(a)}</span><span class="${cb}">${homelabEsc(b)}</span></div>`).join("")}</div>`
    : "";
const homelabTermBar = (label, v) =>
  v === null || v === undefined ? "" : `<div class="q"><span>${label}</span><span class="tr"><span class="b-${homelabTermLevel(v)}" style="width:${Math.max(0, Math.min(100, v)).toFixed(1)}%"></span></span><span class="${homelabTermLevel(v)}">${homelabTermPct(v)}</span></div>`;

const HOMELAB_TERM_COLS = [
  ["CPU%", "n", (p) => homelabTermNum(p.cpu, 1), (p) => homelabTermLevel(p.cpu ?? 0)],
  ["MEM%", "n", (p) => homelabTermNum(p.mem, 1), (p) => homelabTermLevel(p.mem ?? 0)],
  ["VIRT", "n w", (p) => homelabTermSize(p.virt)],
  ["RES", "n w", (p) => homelabTermSize(p.res)],
  ["PID", "n", (p) => p.pid ?? "-"],
  ["USER", "u", (p) => p.user],
  ["TIME+", "n w", (p) => homelabTermTime(p.time)],
  ["THR", "n w", (p) => p.threads ?? "-"],
  ["NI", "n w", (p) => p.nice ?? "-"],
  ["S", "", (p) => p.status, (p) => (p.status === "R" ? "ok" : "")],
  ["R/s", "n w", (p) => homelabTermSize(p.read)],
  ["W/s", "n w", (p) => homelabTermSize(p.write)],
];

/** The screen of a machine: `d` from homelab_panel/glances or homelabTermFromSensors; `by`: the processes' order. */
export const homelabTermScreen = (d, by = "cpu") => {
  const e = homelabEsc;
  const cores = d.load.cpucore;
  const load = (v) => (v !== null && v !== undefined && cores ? homelabTermLevel((v / cores) * 100) : "");
  const cpu = d.cpu;
  const pct = (k) => [k, cpu[k] === null || cpu[k] === undefined ? null : homelabTermPct(cpu[k]), k === "idle" || k === "nice" || k === "irq" ? "" : homelabTermLevel(cpu[k])];
  const count = (k) => [k, cpu[k] === null || cpu[k] === undefined ? null : homelabTermSize(cpu[k])];
  const size = (o, keys) => homelabTermLines(keys.map((k) => [k, o[k] === null || o[k] === undefined ? null : homelabTermSize(o[k])]));
  const ghz = (v) => (v / 1e9).toFixed(2);
  const hz = d.hz ? ` ${ghz(d.hz)}${d.hz_max ? `/${ghz(d.hz_max)}` : ""}GHz` : "";
  const col = (html) => (html ? `<div class="w">${html}</div>` : "");
  const top = `<div class="top"><div class="ql"><div class="cn">${e(d.cpu_name)}<span class="w">${hz}</span></div>${homelabTermBar("CPU", cpu.total)}${homelabTermBar("MEM", d.mem.percent)}${homelabTermBar("LOAD", cores && d.load.min15 !== null ? (d.load.min15 / cores) * 100 : null)}</div><div class="c3"><div>${homelabTermLine("<b>CPU</b>", homelabTermPct(cpu.total), homelabTermLevel(cpu.total))}${homelabTermLines(["user", "system", "iowait"].map(pct))}</div>${col(homelabTermLines(["idle", "irq", "nice", "steal"].map(pct)))}${col(homelabTermLines(["ctx_sw", "inter", "sw_int"].map(count)))}</div><div class="c2"><div>${homelabTermLine("<b>MEM</b>", homelabTermPct(d.mem.percent), homelabTermLevel(d.mem.percent))}${size(d.mem, ["total", "used", "free"])}</div>${col(size(d.mem, ["active", "inactive", "buffers", "cached"]))}</div><div>${homelabTermLine("<b>SWAP</b>", homelabTermPct(d.swap.percent), homelabTermLevel(d.swap.percent))}${size(d.swap, ["total", "used", "free"])}</div><div>${homelabTermLine("<b>LOAD</b>", cores ? `${cores}-core` : "")}${homelabTermLines([["1 min", d.load.min1, ""], ["5 min", d.load.min5, load(d.load.min5)], ["15 min", d.load.min15, load(d.load.min15)]].map(([k, v, c]) => [k, v === null || v === undefined ? null : v.toFixed(2), c]))}</div></div>`;
  const heat = (s) => (s.unit !== "C" || s.value === null ? "" : s.value >= 80 ? "cr" : s.value >= 70 ? "wn" : s.value >= 60 ? "cf" : "ok");
  const side = `<aside>${homelabTermBlock(["NETWORK", "Rx/s", "Tx/s"], d.net.map((n) => [n.name, homelabTermBits(n.down), homelabTermBits(n.up)]))}${homelabTermBlock(["DISK I/O", "R/s", "W/s"], d.io.map((x) => [x.name, homelabTermSize(x.read), homelabTermSize(x.write)]))}${homelabTermBlock(["FILE SYS", "Used", "Total"], d.fs.map((f) => [f.name, homelabTermSize(f.used), homelabTermSize(f.size), homelabTermLevel(f.percent)]))}${homelabTermBlock(["RAID disks", "Used", "Avail"], d.raid.map((r) => [r.name, r.used, r.available]))}${homelabTermBlock(["SENSORS"], d.sensors.filter((s) => s.value !== null).map((s) => [s.name, "", `${homelabTermNum(s.value)}${s.unit}`, "", heat(s)]))}</aside>`;
  let main = "";
  if (d.containers?.length) {
    const list = [...d.containers].sort((a, b) => (b.cpu ?? -1) - (a.cpu ?? -1) || a.name.localeCompare(b.name));
    main += `<div><b>CONTAINERS</b> ${list.length} sorted by CPU consumption</div><div class="sc"><table class="ct"><thead><tr><th scope="col">Name</th><th scope="col">Status</th><th scope="col" class="w">Uptime</th><th scope="col" class="n so">CPU%</th><th scope="col" class="n">MEM</th><th scope="col" class="n w">Rx/s</th><th scope="col" class="n w">Tx/s</th><th scope="col" class="w">Ports</th></tr></thead><tbody>${list.map((x) => `<tr><td class="nm">${e(x.name)}</td><td class="${/^(running|healthy)$/.test(x.status) ? "ok" : /unhealthy|exited|dead/.test(x.status) ? "wn" : ""}">${e(x.status)}</td><td class="w">${e(x.uptime)}</td><td class="n ${homelabTermLevel(x.cpu)}">${homelabTermNum(x.cpu, 1)}</td><td class="n">${homelabTermSize(x.mem)}</td><td class="n w">${homelabTermBits(x.down)}</td><td class="n w">${homelabTermBits(x.up)}</td><td class="w">${e(x.ports)}</td></tr>`).join("")}</tbody></table></div>`;
  } else if (d.totals) main += `<div class="tk"><b>CONTAINERS</b> ${homelabTermNum(d.totals.n)} running, CPU ${homelabTermPct(d.totals.cpu)}, MEM ${homelabTermSize(d.totals.mem)}</div>`;
  const k = d.tasks;
  if (k.total !== null && k.total !== undefined) {
    const other = k.total - (k.running ?? 0) - (k.sleeping ?? 0);
    main += `<div class="tk"><b>TASKS</b> ${k.total} (${homelabTermNum(k.thread)} thr), ${homelabTermNum(k.running)} run, ${homelabTermNum(k.sleeping)} slp, ${Math.max(0, other)} oth${d.processes?.length ? `<span class="w"> sorted by ${by === "mem" ? "memory" : "CPU"} consumption</span>` : ""}</div>`;
  }
  if (d.processes?.length) {
    const list = [...d.processes].sort((a, b) => (b[by] ?? 0) - (a[by] ?? 0) || (b.cpu ?? 0) - (a.cpu ?? 0)).slice(0, 50);
    const head = HOMELAB_TERM_COLS.map(([label, cls], i) => `<th scope="col" class="${cls}">${i < 2 ? `<button data-by="${i ? "mem" : "cpu"}" class="${(i ? "mem" : "cpu") === by ? "so" : ""}">${label}</button>` : label}</th>`).join("");
    main += `<table class="pt"><thead><tr>${head}<th scope="col" class="cm">Command</th></tr></thead><tbody>${list.map((p) => `<tr>${HOMELAB_TERM_COLS.map(([, cls, value, level]) => `<td class="${cls} ${level ? level(p) : ""}">${e(value(p))}</td>`).join("")}<td class="cm">${e(p.path)}<b>${e(p.name)}</b> ${e(p.args)}</td></tr>`).join("")}</tbody></table>`;
  }
  if (d.alerts)
    main += d.alerts.length
      ? `<div><b>Warning or critical alerts</b> (last ${d.alerts.length} entries)</div>${d.alerts.map((a) => `<div>${homelabTermDate(a.begin)} (${a.end ? homelabTermTime(a.end - a.begin) : "ongoing"}) - <span class="${/crit/i.test(a.state) ? "cr" : "wn"}">${e(a.state)}</span> on ${e(a.type)} (Min ${homelabTermNum(a.min, 1)} Mean ${homelabTermNum(a.avg, 1)} Max ${homelabTermNum(a.max, 1)})</div>`).join("")}`
      : "<div><b>No warning or critical alert detected</b></div>";
  return `${top}<div class="cols">${side}<section>${main}</section></div>`;
};

/** The whole page: the title line, the screen, and the machines to switch between when there are several. */
export const homelabTermPage = (d, { servers, sel, by, close = "Close" }) => {
  const e = homelabEsc;
  const s = servers.find((x) => x.id === sel);
  const name = s?.name || d?.host || "";
  const title = d
    ? `<span><b>${e(name)}</b> ${e(d.os)}</span>${d.ip ? `<span class="w"><b>IP</b> ${e(d.ip)}</span>` : ""}${d.uptime ? `<span>Uptime: ${e(d.uptime)}</span>` : ""}${d.now ? `<span class="w">${e(d.now)}</span>` : ""}`
    : `<span><b>${e(name)}</b></span>`;
  const body = d ? homelabTermScreen(d, by) : s?.up === false ? '<div><span class="cr">OFFLINE</span> Cannot connect to Glances</div>' : "<div>Loading…</div>";
  const nav = servers.length > 1 ? `<nav>${servers.map((x, i) => `<button data-host="${e(x.id)}" class="${x.id === sel ? "on" : ""}" aria-pressed="${x.id === sel}">${i + 1} ${e(x.name)}</button>`).join("")}<span class="hp">c cpu  m mem  ←/→ host  q quit</span></nav>` : "";
  return `<button class="x" data-quit aria-label="${e(close)}" title="${e(close)}">✕</button><div class="bdy"><header>${title}</header>${body}</div>${nav}`;
};

export const HOMELAB_TERM_CSS = `
dialog { position:fixed; inset:0; width:100%; height:100%; max-width:none; max-height:none; margin:0; border:0; padding:0; background:#000; color:#ccc; overflow:auto; overscroll-behavior:contain; }
.t { position:relative; min-height:100%; box-sizing:border-box; display:flex; flex-direction:column; -webkit-text-size-adjust:100%;
  padding:calc(8px + env(safe-area-inset-top,0px)) calc(12px + env(safe-area-inset-right,0px)) calc(8px + env(safe-area-inset-bottom,0px)) calc(12px + env(safe-area-inset-left,0px));
  font:13px/1.4 Menlo,Consolas,"DejaVu Sans Mono","Liberation Mono",monospace; }
.t * { box-sizing:border-box; }
b { color:#fff; }
button { font:inherit; color:inherit; background:none; border:0; padding:0; cursor:pointer; }
button:focus-visible { outline:1px solid #fff; }
.ok { color:#3ecf3e; } .cf { color:#7aa7ff; } .wn { color:#e879e8; } .cr { background:#d32020; color:#fff; }
.bdy { flex:1; }
header { display:flex; justify-content:space-between; flex-wrap:wrap; gap:4px 24px; min-height:24px; padding-right:60px; margin-bottom:12px; }
.x { position:absolute; z-index:1; right:env(safe-area-inset-right,0px); top:env(safe-area-inset-top,0px); min-width:52px; min-height:44px; color:#9a9a9a; }
.x:hover { color:#fff; }
.top { display:grid; grid-template-columns:minmax(200px,300px) minmax(260px,400px) minmax(200px,260px) minmax(90px,120px) minmax(100px,130px); justify-content:space-between; gap:12px 28px; margin-bottom:14px; }
.l { display:flex; justify-content:space-between; gap:10px; white-space:nowrap; }
.c3 { display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); gap:0 18px; }
.c2 { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:0 18px; }
.cn { overflow:hidden; text-overflow:ellipsis; white-space:nowrap; min-height:1.4em; }
.q { display:grid; grid-template-columns:40px minmax(0,1fr) 56px; gap:8px; }
.q > :last-child { text-align:right; }
.tr { display:block; height:1em; align-self:center; background:#262626; }
.tr span { display:block; height:100%; }
.b-ok { background:#2fa82f; } .b-cf { background:#4d7fe0; } .b-wn { background:#c653c6; } .b-cr { background:#d32020; }
.cols { display:grid; grid-template-columns:270px minmax(0,1fr); gap:16px 28px; }
aside { display:flex; flex-direction:column; gap:12px; }
.r3 { display:grid; grid-template-columns:minmax(0,1fr) 62px 62px; gap:6px; }
.r3 > :first-child { overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
.r3 > :nth-child(n+2) { justify-self:end; }
section { min-width:0; }
.sc { overflow-x:auto; }
table { border-collapse:collapse; }
th { font-weight:400; text-align:left; }
th, td { padding:0 14px 0 0; white-space:nowrap; }
.n { text-align:right; }
.so { color:#fff; font-weight:700; text-decoration:underline; }
.ct { margin-bottom:12px; }
.ct .nm { min-width:200px; }
.tk { margin-bottom:2px; }
.pt { width:100%; margin-bottom:12px; }
.cm { width:100%; max-width:0; overflow:hidden; text-overflow:ellipsis; padding-right:0; }
nav { display:flex; flex-wrap:wrap; gap:0 8px; margin-top:10px; border-top:1px solid #333; color:#9a9a9a; }
nav button { min-height:44px; padding:0 12px; }
nav .on { color:#fff; font-weight:700; text-decoration:underline; text-underline-offset:4px; }
.hp { margin-left:auto; align-self:center; white-space:pre; }
@media (max-width:1240px) { .top { grid-template-columns:repeat(3,minmax(0,1fr)); } }
@media (max-width:760px) {
  .w, .hp { display:none; }
  .t { font-size:12px; }
  .top { grid-template-columns:repeat(2,minmax(0,1fr)); gap:12px 24px; }
  .ql { grid-column:1 / -1; }
  .c3, .c2 { display:block; }
  .cols { grid-template-columns:minmax(0,1fr); }
  section { order:-1; }
  th, td { padding-right:10px; }
  .ct { width:100%; }
  .ct .nm { min-width:0; max-width:150px; overflow:hidden; text-overflow:ellipsis; }
  .u { max-width:62px; overflow:hidden; text-overflow:ellipsis; }
}
`;

/**
 * The full-screen dialog. `host` gives what it needs: servers() (the machines, in the tab's order), read(id) (a promise
 * of the machine's answer or null) and closed() (called once it is gone).
 */
export class HomelabTerminal {
  constructor(host, label) {
    this._host = host;
    this._label = label;
    this._by = "cpu";
    this._el = document.createElement("div");
    const root = this._el.attachShadow({ mode: "open" });
    root.innerHTML = `<style>${HOMELAB_TERM_CSS}</style><dialog aria-label="Glances"><div class="t"></div></dialog>`;
    this._dialog = root.querySelector("dialog");
    this._page = root.querySelector(".t");
    this._dialog.addEventListener("close", () => this.close());
    this._dialog.addEventListener("click", (ev) => this._click(ev));
    // Home Assistant's own shortcuts (c, m…) stay out of it
    this._dialog.addEventListener("keydown", (ev) => this._key(ev));
    document.body.append(this._el);
    this._dialog.showModal();
  }

  show(id) {
    this._sel = id;
    this._data = undefined;
    this._draw();
    this._dialog.scrollTop = 0;
    this._read();
    clearInterval(this._timer);
    this._timer = setInterval(() => !document.hidden && this._read(), 10000);
  }

  async _read() {
    const id = this._sel;
    const answer = await this._host.read(id).catch(() => null);
    if (id !== this._sel || !this._el) return;
    const server = this._host.servers().find((s) => s.id === id);
    this._data = answer || (server?.up ? homelabTermFromSensors(server) : null);
    this._draw();
  }

  _draw() {
    const html = homelabTermPage(this._data, { servers: this._host.servers(), sel: this._sel, by: this._by, close: this._label });
    if (html === this._html) return;
    this._html = html;
    homelabMorph(this._page, html);
  }

  _step(n) {
    const list = this._host.servers();
    if (list.length < 2) return;
    this.show(list[(list.findIndex((s) => s.id === this._sel) + n + list.length) % list.length].id);
  }

  _sort(by) {
    this._by = by;
    this._draw();
  }

  _click(ev) {
    const d = ev.target.closest?.("button")?.dataset;
    if (!d) return;
    if (d.quit !== undefined) this.close();
    else if (d.host) this.show(d.host);
    else if (d.by) this._sort(d.by);
  }

  _key(ev) {
    ev.stopPropagation();
    if (ev.ctrlKey || ev.metaKey || ev.altKey) return;
    const list = this._host.servers();
    if (ev.key === "q") this.close();
    else if (ev.key === "c") this._sort("cpu");
    else if (ev.key === "m") this._sort("mem");
    else if (ev.key === "ArrowLeft") this._step(-1);
    else if (ev.key === "ArrowRight") this._step(1);
    else if (/^[1-9]$/.test(ev.key) && list[ev.key - 1]) this.show(list[ev.key - 1].id);
    else return;
    ev.preventDefault();
  }

  close() {
    if (!this._el) return;
    const el = this._el;
    this._el = null;
    clearInterval(this._timer);
    if (this._dialog.open) this._dialog.close();
    el.remove();
    this._host.closed();
  }
}
