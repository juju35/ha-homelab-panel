// The Storage and Containers tabs at the level of ha-nas-card and ha-docker-card: per NAS its system facts, CPU,
// memory, temperatures and network with their last 24 hours, volumes (RAID level, file system, state, usage), disks
// (model, temperature, state, hours) and fans, with its restart and shutdown buttons; per Docker host its CPU and
// memory over 24 hours, containers running, counters, stacks and containers (search, sort, attention only) with
// their start / stop, restart and image update buttons. Every value read from a state is escaped (homelabEsc).
import { homelabSsoAlerts, homelabSsoTarget } from "./sso.js";
import { HOMELAB_PLATFORM_NAMES, homelabAgo, homelabBar, homelabBinaryHealthy, homelabBytes, homelabDuration, homelabEsc, homelabFmt, homelabNum, homelabPctNum, homelabState, homelabValue } from "./core.js";
import { HOMELAB_BK_MAX_AGE, homelabBackupState } from "./backup.js";
import { homelabContainerStats, homelabDockerClass, homelabDockerStats, homelabKomodoOnline, homelabNasDetail, homelabSpark, homelabStackServices } from "./detail.js";
import { homelabNasSvg, homelabUid } from "./drawings.js";
import { homelabRouterArt, homelabRouterDetail } from "./router.js";
import { homelabAlertKey, homelabDistinctVolumes } from "./model.js";

const homelabRichPct = (v, lang) => (v === null || v === undefined ? "—" : `${homelabFmt(v, lang, v < 10 ? 1 : 0)} %`);
// Portainer can report container usage without an endpoint capacity for the percentage.
const homelabDockerRam = (st, lang) => (st.mem === null ? homelabBytes(st.used, lang) : homelabRichPct(st.mem, lang));
const homelabRichLevel = (v, warn, crit) => (v === null ? "" : v >= crit ? "crit" : v >= warn ? "warn" : "ok");

// A rate sensor in bytes per second, from its unit (B/s, kB/s, MiB/s, bit/s, Mbit/s…)
const HOMELAB_RATE = { "b/s": 1, "kb/s": 1e3, "mb/s": 1e6, "gb/s": 1e9, "kib/s": 1024, "mib/s": 1024 ** 2, "bit/s": 1 / 8, "kbit/s": 125, "mbit/s": 125e3, "gbit/s": 125e6 };
export const homelabRateOf = (hass, id) => {
  const n = homelabNum(hass, id);
  if (n === null) return null;
  const u = String(homelabState(hass, id)?.attributes?.unit_of_measurement || "B/s").toLowerCase();
  return n * (HOMELAB_RATE[u] ?? 1);
};
export const homelabRate = (bps, lang) => (bps === null ? "—" : `${homelabBytes(bps, lang)}/s`);
// A size sensor in bytes (UGREEN's *_raw sizes are plain bytes)
const homelabSizeOf = (hass, id) => {
  const n = homelabNum(hass, id);
  if (n === null) return null;
  const u = String(homelabState(hass, id)?.attributes?.unit_of_measurement || "B").toUpperCase();
  return n * ({ B: 1, KB: 1e3, MB: 1e6, GB: 1e9, TB: 1e12, KIB: 1024, MIB: 1024 ** 2, GIB: 1024 ** 3, TIB: 1024 ** 4 }[u] ?? 1);
};
// A health word: ok (normal, healthy…), warn (a background task: syncing, rebuilding, checking…), crit (anything else)
const homelabHealth = (v) => {
  if (v === null) return "";
  if (/^(normal|healthy|good|ok|safe|passed|idle|on|false|0)$/i.test(v)) return "ok";
  if (/sync|rebuild|repair|check|scrub|verif|expand|migrat|initial/i.test(v)) return "warn";
  return "crit";
};
/** A NAS's status: the server status of its detail when it has a state, else the inventory's status; a binary sensor
 * reads by its class (Synology DSM's security status: off is safe) and says healthy / needs attention (#32). */
const homelabNasStatus = (c, s, n) => {
  const id = homelabValue(c.hass, s.server_status) !== null ? s.server_status : n.entities?.status;
  const value = homelabValue(c.hass, id);
  if (value === null) return { text: null, cls: "" };
  const healthy = homelabBinaryHealthy(c.hass, id);
  if (healthy !== null) return { text: c.t(healthy ? "healthy" : "attention"), cls: healthy ? "ok" : "crit" };
  return { text: value, cls: homelabHealth(value) };
};
const homelabChip = (text, cls = "") => (text ? `<span class="chip ${cls}">${homelabEsc(text)}</span>` : "");

/** A tile with its value, label and the last 24 hours behind it (data-more opens the entity's more-info). */
const homelabGauge = (c, id, label, value, cls, max = 100, sub = "") =>
  `<button class="gauge ${cls}" data-more="${homelabEsc(id || "")}"${id ? "" : " disabled"}>${homelabSpark(c.hist?.[id], max, c.now)}<span class="gl">${homelabEsc(label)}</span><b>${homelabEsc(value)}</b>${sub ? `<span class="gs">${homelabEsc(sub)}</span>` : ""}</button>`;

/** A button pressing a button entity, toggling a switch or installing an update, confirmed by the panel. */
const homelabRichBtn = (c, act, entity, name, op, label, cls = "") =>
  entity ? `<button class="btn ${cls}" data-act="${act}" data-op="${op}" data-entity="${homelabEsc(entity)}" data-name="${homelabEsc(name)}" data-label="${homelabEsc(label)}">${homelabEsc(label)}</button>` : "";

// ── Storage ──────────────────────────────────────────────────────────────────────────────────────────────────────
const homelabNasPicture = (n, uid, h = 64) => {
  const svg = homelabUid(homelabNasSvg(n.model, n.brand), uid);
  const vb = svg.match(/viewBox="0 0 ([\d.]+) ([\d.]+)"/);
  const ratio = vb ? +vb[1] / +vb[2] : 1.4;
  const hh = ratio > 2.2 ? Math.round(h * 0.6) : h;
  return svg.replace(/^<svg\b/, `<svg height="${hh}" width="${Math.round(hh * ratio)}" aria-hidden="true" focusable="false"`);
};

const homelabNasCard = (n, d, c, i) => {
  const { hass, t, lang } = c;
  const s = d.scalars;
  const val = (id) => homelabValue(hass, id);
  const num = (id) => homelabNum(hass, id);
  const pct = (id) => homelabPctNum(hass, id);
  const cpu = pct(s.cpu_usage) ?? n.cpu;
  const ramUsed = homelabSizeOf(hass, s.ram_used);
  const ramTotal = homelabSizeOf(hass, s.ram_total);
  const ramAvail = homelabSizeOf(hass, s.ram_available);
  const ram = pct(s.ram_usage) ?? (ramUsed !== null && ramTotal ? (100 * ramUsed) / ramTotal : ramAvail !== null && ramTotal ? (100 * (ramTotal - ramAvail)) / ramTotal : n.ram);
  const ramPair = ramTotal ? `${homelabBytes(ramUsed ?? (ramAvail !== null ? ramTotal - ramAvail : (ram ?? 0) * ramTotal / 100), lang)} / ${homelabBytes(ramTotal, lang)}` : "";
  const cpuTemp = num(s.cpu_temp);
  const sysTemp = num(s.sys_temp) ?? n.temp;
  const down = homelabRateOf(hass, s.lan_down);
  const up = homelabRateOf(hass, s.lan_up);
  const runtime = s.runtime ? num(s.runtime) : null;
  const runtimeSec = runtime === null ? null : runtime * ({ min: 60, h: 3600, d: 86400 }[homelabState(hass, s.runtime)?.attributes?.unit_of_measurement] ?? 1);
  const boot = s.boot ? Date.parse(val(s.boot) || "") : Number.NaN;
  const uptime = runtimeSec ?? (Number.isFinite(boot) ? (c.now - boot) / 1000 : null);
  const { text: status, cls } = homelabNasStatus(c, s, n);
  const statusCls = cls || (n.healthy ? "ok" : "warn");
  const update = val(s.update);
  const hasUpdate = update !== null && /^(on|true)$/i.test(update);
  const facts = [
    status ? `<span class="pill ${statusCls}"><i></i>${homelabEsc(status)}</span>` : "",
    hasUpdate ? `<button class="chip warn" data-more="${homelabEsc(s.update)}">${homelabEsc(t("update_os"))}</button>` : "",
    homelabChip(val(s.version)),
    uptime !== null ? homelabChip(t("up_for", { time: homelabDuration(uptime, c.strings) })) : "",
    homelabChip(val(s.cpu_model)),
  ].join("");
  const gauges = [
    homelabGauge(c, s.cpu_usage || n.entities.cpu, t("cpu"), homelabRichPct(cpu, lang), homelabRichLevel(cpu, 75, 90)),
    homelabGauge(c, s.ram_usage || s.ram_used || n.entities.ram, t("ram"), homelabRichPct(ram, lang), homelabRichLevel(ram, 80, 92), 100, ramPair),
    cpuTemp !== null ? homelabGauge(c, s.cpu_temp, `${t("temp")} ${t("cpu")}`, `${homelabFmt(cpuTemp, lang)} °C`, homelabRichLevel(cpuTemp, 70, 85), 100) : "",
    sysTemp !== null ? homelabGauge(c, s.sys_temp || n.entities.temperature, `${t("temp")} ${t("system")}`, `${homelabFmt(sysTemp, lang)} °C`, homelabRichLevel(sysTemp, 55, 65), 100) : "",
    down !== null ? homelabGauge(c, s.lan_down, `↓ ${t("net_down")}`, homelabRate(down, lang), "", null) : "",
    up !== null ? homelabGauge(c, s.lan_up, `↑ ${t("net_up")}`, homelabRate(up, lang), "", null) : "",
  ].join("");
  const pools = d.pools
    .map((p) => {
      const level = val(p.level);
      const pstatus = val(p.status);
      const vols = p.volumes
        .map((v) => {
          const used = homelabSizeOf(hass, v.used);
          const total = homelabSizeOf(hass, v.total);
          const pctV = num(v.used_pct) ?? (used !== null && total ? (100 * used) / total : null);
          const vstatus = val(v.status) ?? val(v.health) ?? pstatus;
          const name = val(v.label) || v.fallback;
          return `<div class="vol"><div class="vh"><b>${homelabEsc(name)}</b><span class="chips">${homelabChip(level ? level.toUpperCase() : "")}${homelabChip(val(v.filesystem))}${vstatus ? homelabChip(vstatus, homelabHealth(vstatus)) : ""}</span></div>${homelabBar(pctV, 80, 92)}<div class="vf muted"><span>${homelabEsc(used !== null && total ? `${homelabBytes(used, lang)} / ${homelabBytes(total, lang)}` : "")}</span><b>${homelabRichPct(pctV, lang)}</b></div></div>`;
        })
        .join("");
      const disks = p.disks
        .map((k) => {
          const temp = num(k.temperature);
          const dstatus = val(k.status) ?? val(k.smart);
          const bad = (k.bad_sectors && val(k.bad_sectors) === "on") || (k.low_life && val(k.low_life) === "on");
          const cls = bad ? "crit" : homelabHealth(dstatus) === "crit" ? "crit" : temp !== null && temp > c.diskTemp ? "warn" : dstatus === null && temp === null ? "" : "ok";
          const hours = num(k.power_on_hours);
          const size = homelabSizeOf(hass, k.size);
          const model = val(k.model) || k.modelText || "";
          const facts = [size ? homelabBytes(size, lang) : "", hours !== null ? t("hours_on", { n: homelabFmt(hours, lang) }) : ""].filter(Boolean).join(" · ");
          return `<div class="disk ${cls === "crit" ? "bad" : cls === "warn" ? "mid" : ""}"><div class="dh"><span class="dot ${cls}"></span><b>${homelabEsc(val(k.label) || k.fallback)}</b>${temp !== null ? `<span class="${temp > c.diskTemp ? "warn" : "muted"}">${homelabFmt(temp, lang)} °C</span>` : ""}</div>${model ? `<div class="muted" title="${homelabEsc(model)}">${homelabEsc(model)}</div>` : ""}<div class="df"><span class="muted">${homelabEsc(facts)}</span>${dstatus ? `<span class="sub ${cls}">${homelabEsc(dstatus)}</span>` : ""}</div></div>`;
        })
        .join("");
      const title = val(p.label) || p.fallback;
      return `${title && d.pools.length > 1 ? `<div class="k sect">${homelabEsc(title)}${level ? ` · ${homelabEsc(level.toUpperCase())}` : ""}</div>` : ""}${vols ? `<div class="k sect">${homelabEsc(t("volumes"))}</div><div class="rows">${vols}</div>` : ""}${disks ? `<div class="k sect">${homelabEsc(t("disks_n", { n: p.disks.length }))}</div><div class="disks">${disks}</div>` : ""}`;
    })
    .join("");
  const fans = d.fans.length
    ? `<div class="k sect">${homelabEsc(t("fans"))}</div><div class="chips">${d.fans.map((id, k) => homelabChip(`${homelabState(hass, id)?.attributes?.friendly_name?.replace(/^.*?(fan)/i, "$1") || `Fan ${k + 1}`} · ${t("rpm", { n: homelabFmt(num(id), lang) })}`)).join("")}</div>`
    : "";
  const acts = [homelabRichBtn(c, "press", s.reboot, n.name, "restart", t("restart"), "accent"), homelabRichBtn(c, "press", s.shutdown, n.name, "stop", t("shutdown"), "danger")].join("");
  return `<div class="card nas"><div class="nashead"><div class="naspic">${homelabNasPicture(n, `rn${i}`)}</div><div class="nast"><h3>${homelabEsc(n.name)}<small>${homelabEsc([n.manufacturer, n.model].filter(Boolean).join(" "))}</small></h3><div class="chips">${facts}</div></div>${acts ? `<div class="acts">${acts}</div>` : ""}</div><div class="gauges">${gauges}</div>${pools}${fans}</div>`;
};

/** The Storage tab: one rich card per NAS, or null when the registries give no detail (the simple view stays). */
export const homelabStorageRich = (m, c) => {
  const cards = m.nas.map((n, i) => {
    const d = homelabNasDetail(c.hass, n, c.items);
    return d && (Object.keys(d.scalars).length || d.pools.length) ? homelabNasCard(n, d, c, i) : null;
  });
  if (!cards.length || cards.some((x) => x === null)) return null;
  return `<div class="grid">${cards.join("")}</div>`;
};

/** The entities whose last 24 hours the Storage and Containers tabs draw. */
export const homelabHistoryIds = (m, c, envs) => {
  const ids = [];
  for (const n of m.nas) {
    const d = homelabNasDetail(c.hass, n, c.items);
    if (!d) continue;
    const s = d.scalars;
    ids.push(s.cpu_usage || n.entities.cpu, s.ram_usage || n.entities.ram, s.cpu_temp, s.sys_temp || n.entities.temperature, s.lan_down, s.lan_up);
  }
  for (const env of envs || []) {
    const st = homelabDockerStats(c.hass, env);
    ids.push(st.cpuId, st.memId);
  }
  return [...new Set(ids.filter((id) => id && c.hass.states[id]))];
};

// ── Containers ───────────────────────────────────────────────────────────────────────────────────────────────────
const homelabCtRow = (c, ct) => {
  const { t, lang } = c;
  const x = homelabContainerStats(c.hass, ct);
  const detail = [c.ct.sort === "cpu" && x.cpu !== null ? homelabRichPct(x.cpu, lang) : c.ct.sort === "ram" && x.mem !== null ? homelabBytes(x.mem, lang) : null, x.status || x.state, x.image].filter(Boolean).join(" · ");
  const usage = x.cls === "crit" && !x.unhealthy ? "" : [x.cpu !== null ? `${t("cpu")} ${homelabRichPct(x.cpu, lang)}` : "", x.mem !== null ? `${t("ram")} ${homelabBytes(x.mem, lang)}` : ""].filter(Boolean).join(" · ");
  const btns = [
    x.update ? homelabRichBtn(c, "install", x.update.entity_id, ct.name, "install", t("install"), "warn") : "",
    x.restart && x.on !== false ? homelabRichBtn(c, "press", x.restart, ct.name, "restart", t("restart"), "accent") : "",
    x.toggle ? homelabRichBtn(c, "toggle", x.toggle, ct.name, x.on ? "stop" : "start", t(x.on ? "stop" : "start"), x.on ? "" : "danger") : "",
  ].join("");
  return `<div class="ctr ${x.cls === "crit" ? "bad" : x.update ? "mid" : ""}"><span class="dot ${x.cls}"></span><div class="grow"><div class="ctn"><b>${homelabEsc(ct.name)}</b>${x.unhealthy ? `<span class="chip crit">${homelabEsc(t("unhealthy"))}</span>` : ""}${x.update ? `<span class="chip warn">${homelabEsc(t("update_available"))}</span>` : ""}</div><div class="muted ctd">${homelabEsc(detail)}</div></div><span class="ctu muted">${homelabEsc(usage)}</span><span class="ctb">${btns}</span></div>`;
};

const homelabEnvCard = (c, env, i) => {
  const { t, lang, hass } = c;
  const st = homelabDockerStats(hass, env);
  const running = st.running ?? env.containers.filter((ct) => homelabDockerClass(homelabState(hass, ct.entities.state)?.state) === "ok").length;
  const total = st.containers ?? env.containers.length;
  const gauges = [
    homelabGauge(c, st.cpuId, t("cpu"), homelabRichPct(st.cpu, lang), homelabRichLevel(st.cpu, 75, 90)),
    homelabGauge(c, st.memId, t("ram"), homelabDockerRam(st, lang), homelabRichLevel(st.mem, 80, 92), 100, st.used && st.total ? `${homelabBytes(st.used, lang)} / ${homelabBytes(st.total, lang)}` : ""),
    homelabGauge(c, env.entities.containers || env.entities._running, t("k_containers"), `${homelabFmt(running, lang)} / ${homelabFmt(total, lang)}`, total && running < total ? "warn" : "ok", 100, t("st_running")),
  ].join("");
  const counter = (id, label, value, cls = "") => (id && homelabState(hass, id) ? `<button class="count ${cls}" data-more="${homelabEsc(id)}"><b>${homelabEsc(value)}</b><span>${homelabEsc(label)}</span></button>` : "");
  const alerts = String(homelabValue(hass, env.entities._alerts) || "").split(", ").filter(Boolean);
  const cnt = (id) => homelabFmt(homelabNum(hass, id), lang);
  const counts = [
    counter(st.counts.stacks, t("stacks"), cnt(st.counts.stacks)),
    counter(st.counts.images, t("images"), cnt(st.counts.images)),
    counter(st.counts.volumes, t("volumes"), cnt(st.counts.volumes)),
    counter(st.counts.networks, t("networks"), cnt(st.counts.networks)),
    counter(env.entities._disk, t("disk"), homelabRichPct(homelabNum(hass, env.entities._disk), lang), homelabRichLevel(homelabNum(hass, env.entities._disk), 80, 90)),
    alerts.length ? counter(env.entities._alerts, t("alerts"), alerts.length, "warn") : "",
    st.updates !== null ? `<div class="count ${st.updates ? "warn" : ""}"><b>${homelabFmt(st.updates, lang)}</b><span>${homelabEsc(t("updates"))}</span></div>` : "",
  ].join("");
  const stacks = env.stacks
    .map((sk) => {
      const e = sk.entities;
      const sst = homelabValue(hass, e.status)?.toLowerCase() ?? { on: "running", off: "stopped" }[homelabValue(hass, e._active)] ?? null;
      const cls = homelabDockerClass(sst);
      const services = homelabStackServices(env, sk);
      const count = homelabNum(hass, e.containers_in_stack) ?? (services.length || null);
      const upd = homelabValue(hass, e.stack_updates_available) === "on" || services.some((ct) => homelabContainerStats(hass, ct).update);
      const sync = homelabValue(hass, e.git_stack_sync_error) === "on";
      const sw = homelabState(hass, e._switch);
      // Komodo starts a stack by deploying it: one button for both
      const deploy = homelabState(hass, e._deploy) ? homelabRichBtn(c, "press", e._deploy, sk.name, "deploy", t("deploy"), "warn") : "";
      return `<div class="ctr ${cls === "crit" || sync ? "bad" : upd ? "mid" : ""}"><span class="dot ${cls}"></span><div class="grow"><div class="ctn"><b>${homelabEsc(sk.name)}</b>${/git/i.test(sk.type || "") ? homelabChip("Git") : ""}${sync ? homelabChip(t("sync_error"), "crit") : ""}${upd ? homelabChip(t("update_available"), "warn") : ""}</div><div class="muted ctd">${homelabEsc([sst, count !== null ? t("containers_n", { n: count }) : ""].filter(Boolean).join(" · "))}</div></div><span class="ctb">${deploy}${sw && !(deploy && sw.state !== "on") ? homelabRichBtn(c, "toggle", e._switch, sk.name, sw.state === "on" ? "stop" : "start", t(sw.state === "on" ? "stop" : "start"), sw.state === "on" ? "" : "danger") : ""}</span></div>`;
    })
    .join("");
  const q = c.ct.query.trim().toLowerCase();
  const rows = env.containers
    .map((ct) => ({ ct, x: homelabContainerStats(hass, ct) }))
    .filter(({ ct, x }) => (!q || ct.name.toLowerCase().includes(q)) && (!c.ct.problems || x.cls !== "ok" || x.update || x.unhealthy) && (c.showStopped || x.cls !== "crit" || x.update))
    .sort((a, b) => {
      if (c.ct.sort === "cpu") return (b.x.cpu ?? -1) - (a.x.cpu ?? -1);
      if (c.ct.sort === "ram") return (b.x.mem ?? -1) - (a.x.mem ?? -1);
      return a.ct.name.localeCompare(b.ct.name);
    })
    .map(({ ct }) => homelabCtRow(c, ct))
    .join("");
  const tools = `<div class="cttools"><input type="search" class="search" data-ct="query" placeholder="${homelabEsc(t("search"))}" value="${homelabEsc(c.ct.query)}" aria-label="${homelabEsc(t("search"))}"><div class="filters">${[
    ["name", t("sort_name")],
    ["cpu", t("cpu")],
    ["ram", t("ram")],
  ]
    .map(([k, label]) => `<button data-ctsort="${k}" class="${c.ct.sort === k ? "on" : ""}">${homelabEsc(label)}</button>`)
    .join("")}<button data-ctproblems class="${c.ct.problems ? "on" : ""}">${homelabEsc(t("only_problems"))}</button></div></div>`;
  const online = homelabKomodoOnline(hass, env);
  const facts = [homelabChip(HOMELAB_PLATFORM_NAMES[env.source] || env.source), homelabChip(st.version ? `Docker ${st.version}` : ""), homelabChip(st.platform), online ? homelabChip(t(online === "on" ? "online" : "offline"), online === "on" ? "" : "crit") : "", env.entities._load ? homelabChip(`${t("load")} ${homelabFmt(homelabNum(hass, env.entities._load), lang, 2)}`) : ""].join("");
  return `<div class="card"><h3>${homelabEsc(env.name)}<span class="chips">${facts}</span></h3><div class="gauges">${gauges}</div>${counts ? `<div class="counts">${counts}</div>` : ""}${stacks ? `<div class="k sect">${homelabEsc(t("stacks"))}</div><div class="rows">${stacks}</div>` : ""}${env.containers.length ? `<div class="k sect">${homelabEsc(t("k_containers"))}</div>${tools}<div class="rows">${rows || `<div class="row"><span class="dot ok"></span><span class="grow">${homelabEsc(t("no_problem"))}</span></div>`}</div>` : ""}</div>`;
};

/** The Containers tab: one rich card per Dockhand environment or Portainer endpoint, or null without any. */
export const homelabContainersRich = (c, envs) => (envs && envs.length ? `<div class="grid">${envs.map((env, i) => homelabEnvCard(c, env, i)).join("")}</div>` : null);

// ── Backups ──────────────────────────────────────────────────────────────────────────────────────────────────────
const HOMELAB_BK_RANK = { failed: 0, late: 1, unknown: 2, running: 3, ok: 4 };
const HOMELAB_BK_CLS = { failed: "crit", late: "warn", unknown: "", running: "run", ok: "ok" };
/** A ring that empties as the last good backup gets older (full just after it, empty at its limit). */
const homelabBkRing = (frac, cls) => {
  const r = 18;
  const len = 2 * Math.PI * r;
  const f = Math.max(0, Math.min(1, frac));
  return `<svg class="bkring ${cls}" viewBox="0 0 44 44" aria-hidden="true" focusable="false"><circle cx="22" cy="22" r="${r}" class="bg"/><circle cx="22" cy="22" r="${r}" class="fg" stroke-dasharray="${(f * len).toFixed(1)} ${len.toFixed(1)}" transform="rotate(-90 22 22)"/></svg>`;
};

/** The Backups tab as in ha-backup-card: a summary, then one row per source with its age, size, next and its button. */
export const homelabBackupsRich = (c, sources, started = {}) => {
  if (!sources || !sources.length) return null;
  const { t, lang } = c;
  const items = sources
    .map((src) => ({ src, s: homelabBackupState(c.hass, src, c.now, started[src.key] || 0) }))
    .sort((a, b) => HOMELAB_BK_RANK[a.s.status] - HOMELAB_BK_RANK[b.s.status] || a.src.name.localeCompare(b.src.name));
  const worst = items[0].s.status;
  const newest = Math.max(...items.map((x) => x.s.last ?? 0));
  const nexts = items.map((x) => x.s.next).filter((n) => n !== null && n > c.now);
  const total = items.reduce((a, x) => a + (x.s.size ?? 0), 0);
  const failed = items.filter((x) => x.s.status === "failed").length;
  const late = items.filter((x) => x.s.status === "late").length;
  const ago = (ms) => homelabAgo(ms / 1000, c.strings);
  const kpi = (label, value, cls = "") => `<div class="tile"><span class="k">${homelabEsc(label)}</span><b class="${cls}">${homelabEsc(value)}</b></div>`;
  const summary = `<div class="card"><h3>${homelabEsc(t("backups"))}<span class="pill ${HOMELAB_BK_CLS[worst] === "run" ? "ok" : HOMELAB_BK_CLS[worst] || "na"}"><i></i>${homelabEsc(t(`bk_${worst}`))}</span></h3><div class="pair bkk">${[
    kpi(t("newest"), newest ? ago(c.now - newest) : t("never"), newest && c.now - newest > (items[0].s.limit || HOMELAB_BK_MAX_AGE) ? "warn" : ""),
    kpi(t("bk_failed"), String(failed), failed ? "crit" : ""),
    kpi(t("bk_late"), String(late), late ? "warn" : ""),
    kpi(t("next"), nexts.length ? t("in_time", { time: homelabDuration((Math.min(...nexts) - c.now) / 1000, c.strings) }) : "—"),
    total ? kpi(t("total_size"), homelabBytes(total, lang)) : "",
  ].join("")}</div></div>`;
  const rows = items
    .map(({ src, s }) => {
      const cls = HOMELAB_BK_CLS[s.status];
      const frac = s.status === "failed" || s.status === "late" ? 1 : s.age === null ? 0 : 1 - s.age / s.limit;
      const line = [
        src.dates,
        s.last !== null ? `${t("last")} ${ago(c.now - s.last)}` : t("never"),
        s.size !== null ? homelabBytes(s.size, lang) : "",
        s.next !== null && s.next > c.now ? `${t("next")} ${t("in_time", { time: homelabDuration((s.next - c.now) / 1000, c.strings) })}` : "",
        s.failed && s.failedAt ? `${t("bk_failed")} ${ago(c.now - s.failedAt)}` : "",
      ].filter(Boolean);
      const canRun = Array.isArray(src.run) || (src.button && homelabState(c.hass, src.button));
      const btn = canRun ? `<button class="btn accent" data-bkrun="${homelabEsc(src.key)}"${s.running ? " disabled" : ""}>${homelabEsc(s.running ? t("bk_running") : t("back_up"))}</button>` : "";
      const more = src.drive || src.parts.last || src.parts.status || "";
      return `<div class="bkr ${cls === "crit" ? "bad" : cls === "warn" ? "mid" : ""}"><button class="bkring-b" data-more="${homelabEsc(more)}"${more ? "" : " disabled"} aria-label="${homelabEsc(src.name)}">${s.running ? '<span class="bkspin"></span>' : homelabBkRing(frac, cls)}</button><div class="grow"><div class="ctn"><b>${homelabEsc(src.name)}</b>${src.sub ? `<span class="muted">${homelabEsc(src.sub)}</span>` : ""}<span class="chip ${cls === "run" ? "ok" : cls}">${homelabEsc(t(`bk_${s.status}`))}</span></div><div class="muted ctd">${homelabEsc(line.join(" · "))}</div></div>${btn}</div>`;
    })
    .join("");
  return `${summary}<div style="height:14px"></div><div class="card"><div class="rows">${rows}</div></div>`;
};

// ── Overview ─────────────────────────────────────────────────────────────────────────────────────────────────────
/** A NAS's headline figures from its detail (volumes added up, as the Storage tab does), else from the inventory. */
export const homelabNasFigures = (c, n) => {
  const d = homelabNasDetail(c.hass, n, c.items);
  const s = d?.scalars || {};
  let used = null;
  let total = null;
  let pct = null;
  const sized = [];
  for (const p of d?.pools || [])
    for (const v of p.volumes) {
      const u = homelabSizeOf(c.hass, v.used);
      const t = homelabSizeOf(c.hass, v.total);
      if (u !== null && t) sized.push({ used: u, total: t });
      else if (pct === null) pct = homelabNum(c.hass, v.used_pct);
    }
  for (const v of homelabDistinctVolumes(n.platform, sized)) {
    used = (used ?? 0) + v.used;
    total = (total ?? 0) + v.total;
  }
  if (used !== null && total) pct = (100 * used) / total;
  // The detail's server status (or the one chosen by hand), else the inventory's health and the disks'
  const status = homelabValue(c.hass, s.server_status) !== null ? homelabNasStatus(c, s, n) : { text: null };
  return {
    pct: pct ?? n.pct,
    used: used ?? n.used,
    total: total ?? n.total,
    temp: homelabNum(c.hass, s.sys_temp) ?? homelabNum(c.hass, s.cpu_temp) ?? n.temp,
    cpu: homelabPctNum(c.hass, s.cpu_usage) ?? n.cpu,
    ram: homelabPctNum(c.hass, s.ram_usage) ?? n.ram,
    cpuId: s.cpu_usage || n.entities.cpu,
    downId: s.lan_down,
    down: homelabRateOf(c.hass, s.lan_down),
    healthy: status.text === null ? n.healthy && !n.disks.some((k) => !k.ok || k.hot) : status.cls !== "crit",
  };
};

// ── UPS card (#43) ──────────────────────────────────────────────────────────────────────────────────────────────
/** The key of a UPS's card in the overview (its inventory id). */
const homelabUpsKey = (u) => `ups:${u.id}`;

/** The UPS's other entities on its device (input voltage, battery voltage, last transfer…), not its five roles. */
const homelabUpsExtra = (hass, u) => {
  const own = new Set(Object.values(u.entities || {}));
  return Object.values(hass.entities || {})
    .filter((e) => e && e.device_id === u.id && !e.hidden && !own.has(e.entity_id) && /^(sensor|binary_sensor)\./.test(e.entity_id))
    .map((e) => homelabState(hass, e.entity_id))
    .filter((st) => st && !["unavailable", "unknown"].includes(st.state));
};

/** The UPS's battery test button, when its integration has one (NUT's quick test first). */
const homelabUpsTest = (hass, u) => {
  const ids = Object.values(hass.entities || {})
    .filter((e) => e && e.device_id === u.id && e.entity_id.startsWith("button."))
    .map((e) => [e.entity_id, `${e.translation_key || ""} ${e.entity_id}`.toLowerCase()])
    .filter(([, k]) => /test_battery|battery_test|test\.battery|selftest|self_test/.test(k));
  return (ids.find(([, k]) => /quick/.test(k)) || ids[0])?.[0] || null;
};

/** The card of a UPS: battery, load, runtime and power with their last 24 hours, then its other sensors. */
const homelabUpsDetail = (u, c, art, acts) => {
  const { t, lang, hass } = c;
  const battery = u.battery === null ? "" : u.battery <= 20 ? "crit" : u.battery <= 50 ? "warn" : "ok";
  const tiles = [
    homelabGauge(c, u.entities.battery, t("battery"), homelabRichPct(u.battery, lang), battery),
    homelabGauge(c, u.entities.load, t("load"), homelabRichPct(u.load, lang), homelabRichLevel(u.load, 70, 90)),
    homelabGauge(c, u.entities.runtime, t("runtime"), homelabDuration(u.runtime, c.strings), u.onBattery ? "warn" : ""),
    u.entities.power ? homelabGauge(c, u.entities.power, t("power"), u.power !== null ? `${homelabFmt(u.power, lang)} W` : "—", "", null) : "",
  ].join("");
  const name = String(u.name || "").toLowerCase();
  const label = (st) => {
    const full = String(st.attributes?.friendly_name || st.entity_id);
    return full.toLowerCase().startsWith(`${name} `) ? full.slice(name.length + 1) : full;
  };
  const value = (st) => hass.formatEntityState?.(st) || [st.state, st.attributes?.unit_of_measurement].filter(Boolean).join(" ");
  const rows = [
    ...(u.entities.status ? [[t("role_status"), homelabValue(hass, u.entities.status) || "—", u.entities.status]] : []),
    ...homelabUpsExtra(hass, u).map((st) => [label(st), value(st), st.entity_id]).sort((a, b) => a[0].localeCompare(b[0])).slice(0, 8),
  ];
  const chip = `<span class="chip ${u.onBattery ? "warn" : "ok"}">${homelabEsc(u.onBattery ? t("on_battery") : t("on_mains"))}</span>`;
  return `<div class="card pdetail"><h3><span class="pdpic">${art.upsSmall}</span>${homelabEsc(u.name)}${chip}<span class="pdacts">${acts}</span></h3><div class="gauges">${tiles}</div>${
    rows.length ? `<div class="rows">${rows.map(([l, v, id]) => `<button class="row more" data-more="${homelabEsc(id)}"><span class="grow">${homelabEsc(l)}</span><b>${homelabEsc(v)}</b></button>`).join("")}</div>` : ""
  }</div>`;
};

// A tile of the plan: it opens a tab, or (`detail`, the router and each UPS) its card under the plan (#43, #44)
const homelabPlanNode = (pic, name, lines, cls, label, tab, detail = null, open = false) =>
  `<button class="pnode${open ? " on" : ""}" ${detail ? `data-detail="${homelabEsc(detail)}" aria-expanded="${open}"` : `data-tab="${tab}"`}><span class="ppic">${pic}</span><b>${homelabEsc(name)}</b>${lines
    .filter(Boolean)
    .map((l) => `<span class="pl">${homelabEsc(l)}</span>`)
    .join("")}<span class="chip ${cls}">${homelabEsc(label)}</span></button>`;

/**
 * The overview: the homelab drawn as a plan (each machine with its figures and state), then what needs attention with
 * its action, the resources over 24 hours, the services, and the backups, the UPS and the certificates.
 */
export const homelabOverviewRich = (m, c, envs, sources, started, art) => {
  const { t, lang, hass } = c;
  const nodes = [];
  const box = c.box;
  if (box) nodes.push(homelabPlanNode(homelabRouterArt(box), box.name, box.rates, box.up ? "ok" : "crit", "WAN · " + t(box.up ? "online" : "offline"), "", "router", c.detail === "router"));
  if (m.hosts.length) {
    const up = m.hosts.filter((h) => h.up).length;
    const guests = m.guests.filter((g) => g.up).length;
    nodes.push(homelabPlanNode(art.pve, m.hosts.length > 1 ? `Proxmox · ${m.hosts.length}` : m.hosts[0].name, [`${t("cpu")} ${m.hosts.map((h) => homelabRichPct(h.cpu, lang)).join(" · ")}`, t("guests_n", { n: guests })], up === m.hosts.length ? "ok" : "crit", up === m.hosts.length ? t("online") : t("offline"), "hosts"));
  }
  const ctStats = envs.map((env) => ({ env, st: homelabDockerStats(hass, env) }));
  if (ctStats.length)
    for (const { env, st } of ctStats) {
      const total = st.containers ?? env.containers.length;
      const running = st.running ?? env.containers.filter((ct) => homelabContainerStats(hass, ct).cls === "ok").length;
      const stopped = total - running;
      nodes.push(homelabPlanNode(art.env(env, m.nas), env.name, [t("running_of", { running, total }), st.updates ? t("updates_n", { n: st.updates }) : `${t("cpu")} ${homelabRichPct(st.cpu, lang)}`], stopped ? "crit" : st.updates ? "warn" : "ok", stopped ? t("stopped_n", { n: stopped }) : t("all_running"), "containers"));
    }
  else if (m.containers.length) {
    const stopped = m.containers.filter((x) => !x.up).length;
    nodes.push(homelabPlanNode(art.docker, "Docker", [t("running_of", { running: m.containers.length - stopped, total: m.containers.length })], stopped ? "crit" : "ok", stopped ? t("stopped_n", { n: stopped }) : t("all_running"), "containers"));
  }
  const nasFig = m.nas.map((n) => ({ n, f: homelabNasFigures(c, n) }));
  for (const { n, f } of nasFig)
    nodes.push(homelabPlanNode(art.nas(n), n.name, [
      f.used !== null && f.total ? `${homelabRichPct(f.pct, lang)} · ${homelabBytes(f.used, lang)} / ${homelabBytes(f.total, lang)}` : f.pct !== null ? homelabRichPct(f.pct, lang) : `${t("cpu")} ${homelabRichPct(f.cpu, lang)} · ${t("ram")} ${homelabRichPct(f.ram, lang)}`,
      [f.temp !== null ? `${homelabFmt(f.temp, lang)} °C` : "", f.pct !== null && f.cpu !== null ? `${t("cpu")} ${homelabRichPct(f.cpu, lang)}` : "", f.down !== null ? `↓ ${homelabRate(f.down, lang)}` : ""].filter(Boolean).join(" · "),
    ], f.healthy ? (f.pct !== null && f.pct >= 90 ? "warn" : "ok") : "warn", f.healthy ? t("healthy") : t("attention"), "storage"));
  for (const u of m.ups)
    nodes.push(homelabPlanNode(art.ups, u.name, [`${homelabRichPct(u.battery, lang)} · ${homelabDuration(u.runtime, c.strings)}`, u.power !== null ? `${homelabFmt(u.power, lang)} W` : ""], u.onBattery ? "warn" : "ok", u.onBattery ? t("on_battery") : t("on_mains"), "", homelabUpsKey(u), c.detail === homelabUpsKey(u)));
  const plan = nodes.length ? `<div class="card plan"><div class="pnodes">${nodes.join('<span class="plink" aria-hidden="true"></span>')}</div></div>` : "";

  // What needs attention, the worst first, each with its action
  const act = (op, entity, name, label, cls, a = "press") => homelabRichBtn(c, a, entity, name, op, label, cls);
  const att = [];
  // Each row: [level, text, action, key] — the key names the alert for dismissing it (#21)
  const key = homelabAlertKey;
  for (const a of box?.alerts || []) att.push([a.level, `<b>${homelabEsc(box.name)}</b> · ${homelabEsc(a.label)} · ${homelabEsc(t(a.level === "crit" ? "offline" : "attention"))}`, "", key("router", a.id)]);
  for (const a of homelabSsoAlerts(c.sso)) att.push(["crit", `<b>${homelabEsc(t("sso_alert", { n: a.count }))}</b> · ${homelabEsc(homelabSsoTarget(a, t))} · ${homelabEsc(a.ip)}`, `<button class="btn" data-tab="signins">${homelabEsc(t("review"))}</button>`, a.key]);
  for (const h of m.hosts.filter((x) => !x.up)) att.push(["crit", `<b>${homelabEsc(h.name)}</b> · ${homelabEsc(t("offline"))}`, "", key("host", h.name)]);
  for (const env of envs)
    for (const ct of env.containers) {
      const x = homelabContainerStats(hass, ct);
      if (x.cls === "crit" && (c.showStopped || x.unhealthy)) att.push(["crit", `<b>${homelabEsc(ct.name)}</b> · ${homelabEsc(x.unhealthy ? t("unhealthy") : t("st_stopped"))}`, x.toggle && !x.on ? act("start", x.toggle, ct.name, t("start"), "danger", "toggle") : "", key("container", ct.name)]);
    }
  if (!envs.length) for (const x of m.containers.filter((y) => !y.up)) att.push(["crit", `<b>${homelabEsc(x.name)}</b> · ${homelabEsc(t("st_stopped"))}`, act("start", x.entities.start || x.entities.switch, x.name, t("start"), "danger", x.entities.start ? "press" : "toggle"), key("container", x.name)]);
  for (const s of m.services.filter((x) => x.status === "down")) att.push(["crit", `<b>${homelabEsc(s.name)}</b> · ${homelabEsc(t("svc_down"))}`, "", key("service", s.name)]);
  const bk = (sources || []).map((src) => ({ src, s: homelabBackupState(hass, src, c.now, started[src.key] || 0) }));
  for (const { src, s } of bk.filter((x) => x.s.status === "failed" || x.s.status === "late"))
    att.push([s.status === "failed" ? "crit" : "warn", `<b>${homelabEsc(src.name)}</b> · ${homelabEsc(s.status === "failed" ? t("bk_failed") : t("bk_late"))}${s.last !== null ? ` · ${homelabEsc(homelabAgo((c.now - s.last) / 1000, c.strings))}` : ""}`, Array.isArray(src.run) || src.button ? `<button class="btn accent" data-bkrun="${homelabEsc(src.key)}">${homelabEsc(t("back_up"))}</button>` : "", key("backup", src.name)]);
  for (const { n, f } of nasFig.filter((x) => !x.f.healthy)) att.push(["warn", `<b>${homelabEsc(n.name)}</b> · ${homelabEsc(t("attention"))}`, "", key("nas", n.name)]);
  for (const u of m.ups.filter((x) => x.onBattery)) att.push(["warn", `<b>${homelabEsc(u.name)}</b> · ${homelabEsc(t("on_battery"))} · ${homelabEsc(homelabDuration(u.runtime, c.strings))}`, "", key("ups", u.name)]);
  for (const x of m.certificates.filter((y) => y.days !== null && y.days <= m.certDays)) att.push([x.days < 0 ? "crit" : "warn", `<b>${homelabEsc(x.name)}</b> · ${homelabEsc(x.days < 0 ? t("expired") : t("cert_in", { n: x.days }))}`, "", key("certificate", x.name)]);
  // A Proxmox host with packages to update (#20), with the count when the integration gives it
  for (const h of m.hosts.filter((x) => x.up && x.update))
    att.push(["warn", `<b>${homelabEsc(h.name)}</b> · ${homelabEsc(h.updates > 0 ? t("host_updates_n", { n: h.updates }) : t("update_os"))}`, "", key("host_update", h.name)]);
  const upd = envs.flatMap((env) => env.containers.filter((ct) => homelabContainerStats(hass, ct).update).map((ct) => ct.name));
  const updNames = upd.length ? upd : m.containers.filter((x) => x.update).map((x) => x.name);
  if (updNames.length) att.push(["warn", `<b>${homelabEsc(t("updates_n", { n: updNames.length }))}</b> · ${homelabEsc(updNames.slice(0, 4).join(", "))}${updNames.length > 4 ? "…" : ""}`, `<button class="btn warn" data-review>${homelabEsc(t("review"))}</button>`, key("updates", [...updNames].sort().join(","))]);
  att.sort((a, b) => (a[0] === b[0] ? 0 : a[0] === "crit" ? -1 : 1));
  // Dismissed alerts (#21) leave the list and the count; a button at the foot shows them, each with Restore
  const dismissed = m.dismissed || new Set();
  const live = att.filter((a) => !dismissed.has(a[3]));
  const ignored = att.filter((a) => dismissed.has(a[3]));
  const hide = (k) => `<button class="btn ghost xs" data-dismiss="${homelabEsc(k)}" aria-label="${homelabEsc(t("dismiss"))}" title="${homelabEsc(t("dismiss"))}">✕</button>`;
  const row = ([cls, text, btn, k]) => `<div class="row ${cls === "crit" ? "bad" : "mid"}"><span class="dot ${cls}"></span><span class="grow">${text}</span>${btn}${hide(k)}</div>`;
  const ignoredRow = ([cls, text, , k]) => `<div class="row ignored"><span class="dot ${cls}"></span><span class="grow">${text}</span><button class="btn xs" data-restore="${homelabEsc(k)}">${homelabEsc(t("restore"))}</button></div>`;
  const foot = ignored.length
    ? `<div class="row ignfoot"><button class="btn ghost xs" data-ignored aria-expanded="${!!c.showIgnored}">${homelabEsc(t("ignored_n", { n: ignored.length }))}</button></div>${c.showIgnored ? ignored.map(ignoredRow).join("") : ""}`
    : "";
  const attention = `<div class="card"><h3>${homelabEsc(t("needs_attention"))}<small>${live.length || ""}</small></h3><div class="rows">${
    live.length ? live.map(row).join("") : `<div class="row"><span class="dot ok"></span><span class="grow">${homelabEsc(t("no_problem"))}</span></div>`
  }${foot}</div></div>`;

  // Resources over 24 hours
  const tiles = [];
  for (const h of m.hosts) {
    tiles.push(homelabGauge(c, h.entities.cpu, `${h.name} · ${t("cpu")}`, homelabRichPct(h.cpu, lang), homelabRichLevel(h.cpu, 75, 90)));
    tiles.push(homelabGauge(c, h.entities.ram, `${h.name} · ${t("ram")}`, homelabRichPct(h.ram, lang), homelabRichLevel(h.ram, 80, 92)));
  }
  for (const { env, st } of ctStats) {
    tiles.push(homelabGauge(c, st.cpuId, `${env.name} · ${t("cpu")}`, homelabRichPct(st.cpu, lang), homelabRichLevel(st.cpu, 75, 90)));
    tiles.push(homelabGauge(c, st.memId, `${env.name} · ${t("ram")}`, homelabDockerRam(st, lang), homelabRichLevel(st.mem, 80, 92)));
  }
  for (const { n, f } of nasFig) {
    if (f.cpuId) tiles.push(homelabGauge(c, f.cpuId, `${n.name} · ${t("cpu")}`, homelabRichPct(f.cpu, lang), homelabRichLevel(f.cpu, 75, 90)));
    if (f.downId) tiles.push(homelabGauge(c, f.downId, `${n.name} · ↓`, homelabRate(f.down, lang), "", null));
  }
  const resources = tiles.length ? `<div class="card"><h3>${homelabEsc(t("resources"))}<small>${homelabEsc(t("last_24h"))}</small></h3><div class="gauges">${tiles.join("")}</div></div>` : "";

  // Services, the down ones first
  const order = { down: 0, pending: 1, maintenance: 2, up: 3 };
  const svcs = [...m.services].sort((a, b) => (order[a.status] ?? 4) - (order[b.status] ?? 4) || a.name.localeCompare(b.name));
  const upN = svcs.filter((s) => s.status === "up").length;
  const services = svcs.length
    ? `<div class="card"><h3>${homelabEsc(t("services"))}<small>${homelabEsc(`Uptime Kuma · ${upN} / ${svcs.length}`)}</small></h3><div class="svcs">${svcs
        .slice(0, 16)
        .map((s) => {
          const cls = s.status === "up" ? "ok" : s.status === "down" ? "crit" : "warn";
          return `<div class="svc ${cls === "crit" ? "bad" : ""}" title="${homelabEsc(s.response !== null && s.status === "up" ? `${homelabFmt(s.response, lang)} ms` : t(`svc_${s.status || "pending"}`))}"><span class="dot ${cls}"></span><span>${homelabEsc(s.name)}</span></div>`;
        })
        .join("")}</div>${svcs.length > 16 ? `<div class="k" style="margin-top:8px">${homelabEsc(t("more_n", { n: svcs.length - 16 }))}</div>` : ""}</div>`
    : "";

  // Backups, UPS and certificates
  const rows = [];
  for (const { src, s } of bk.sort((a, b) => a.src.name.localeCompare(b.src.name))) {
    const cls = { failed: "crit", late: "warn", running: "", unknown: "", ok: "" }[s.status];
    const frac = s.status === "failed" || s.status === "late" ? 1 : s.age === null ? 0 : 1 - s.age / s.limit;
    const line = [src.dates, s.last !== null ? homelabAgo((c.now - s.last) / 1000, c.strings) : t("never"), s.size !== null ? homelabBytes(s.size, lang) : "", s.next !== null && s.next > c.now ? `${t("next")} ${t("in_time", { time: homelabDuration((s.next - c.now) / 1000, c.strings) })}` : ""].filter(Boolean).join(" · ");
    rows.push(`<div class="bkr ${cls === "crit" ? "bad" : cls === "warn" ? "mid" : ""}"><span class="bkring-b">${s.running ? '<span class="bkspin"></span>' : homelabBkRing(frac, cls)}</span><div class="grow"><div class="ctn"><b>${homelabEsc(src.name)}</b></div><div class="muted ctd">${homelabEsc(line)}</div></div><span class="chip ${cls || "ok"}">${homelabEsc(t(`bk_${s.status}`))}</span></div>`);
  }
  if (!bk.length)
    for (const b of m.backups) rows.push(`<div class="row ${b.failed ? "bad" : b.late ? "mid" : ""}"><span class="grow">${homelabEsc(b.name)}</span><span class="end ${b.failed ? "crit" : b.late ? "warn" : "ok"}">${homelabEsc(b.failed ? t("failed") : homelabAgo(b.last, c.strings))}</span></div>`);
  for (const u of m.ups)
    rows.push(`<div class="bkr"><span class="bkring-b">${art.upsSmall}</span><div class="grow"><div class="ctn"><b>${homelabEsc(u.name)}</b></div><div class="muted ctd">${homelabEsc([homelabRichPct(u.battery, lang), `${t("load")} ${homelabRichPct(u.load, lang)}`, u.power !== null ? `${homelabFmt(u.power, lang)} W` : "", homelabDuration(u.runtime, c.strings)].filter(Boolean).join(" · "))}</div></div><span class="chip ${u.onBattery ? "warn" : "ok"}">${homelabEsc(u.onBattery ? t("on_battery") : t("on_mains"))}</span></div>`);
  for (const x of [...m.certificates].sort((a, b) => (a.days ?? 1e9) - (b.days ?? 1e9))) {
    const cls = x.days === null ? "" : x.days < 0 ? "crit" : x.days <= m.certDays ? "warn" : "ok";
    rows.push(`<div class="row ${cls === "crit" ? "bad" : cls === "warn" ? "mid" : ""}"><span class="grow">${homelabEsc(x.name)}</span><span class="end ${cls}">${homelabEsc(x.days === null ? "—" : x.days < 0 ? t("expired") : t("in_days", { n: x.days }))}</span></div>`);
  }
  const health = rows.length ? `<div class="card"><h3>${homelabEsc(t("backups_power"))}</h3><div class="rows">${rows.join("")}</div></div>` : "";
  // The card of the tile opened (one at a time), right under the plan; the panel scrolls it into view
  const close = `<button class="btn ghost xs" data-detail-close aria-label="${homelabEsc(t("close"))}" title="${homelabEsc(t("close"))}">✕</button>`;
  const openUps = m.ups.find((u) => c.detail === homelabUpsKey(u));
  const detail =
    box && c.detail === "router"
      ? homelabRouterDetail(box, act("restart", box.restart, box.name, t("restart"), "danger") + close)
      : openUps
        ? homelabUpsDetail(openUps, c, art, act("test", homelabUpsTest(hass, openUps), openUps.name, t("battery_test")) + close)
        : "";
  return `${plan}${detail}<div class="ovgrid"><div class="ovcol">${attention}${resources}</div><div class="ovcol">${services}${health}</div></div>`;
};

/** The entities whose last 24 hours the overview draws. */
export const homelabOverviewHistoryIds = (m, c, envs) => {
  const ids = [];
  for (const h of m.hosts) ids.push(h.entities.cpu, h.entities.ram);
  for (const env of envs) {
    const st = homelabDockerStats(c.hass, env);
    ids.push(st.cpuId, st.memId);
  }
  for (const n of m.nas) {
    const f = homelabNasFigures(c, n);
    ids.push(f.cpuId, f.downId);
  }
  for (const u of m.ups) ids.push(u.entities.battery, u.entities.load, u.entities.power);
  return [...new Set(ids.filter((id) => id && c.hass.states[id]))];
};
