// The Sign-ins tab: the last 24 hours of the single sign-on provider, as homelab_panel/sso sums them up on the server
// (Authentik: sign-ins, failures by account and address, sessions, applications; Authelia: its counters only), and the
// login screen it adds to the top bar. Read only.
import { homelabAgo, homelabBar, homelabEsc, homelabFmt } from "./core.js";
import { homelabAlertKey } from "./model.js";

export const HOMELAB_SSO_NAMES = { authentik: "Authentik", authelia: "Authelia" };
const HOMELAB_SSO_COLORS = ["#1277a8", "#a63a50", "#b5520a", "#6b4fa0", "#0f6db3", "#2f7d4f", "#8a5a00", "#5b646d"];
export const homelabSsoColor = (name) => HOMELAB_SSO_COLORS[[...String(name)].reduce((n, c) => (n * 31 + c.charCodeAt(0)) % 9973, 7) % HOMELAB_SSO_COLORS.length];
const HOMELAB_SSO_ICONS = {
  key: "M12 15.5a4 4 0 1 1-8 0 4 4 0 0 1 8 0zM10.8 12.7 19.5 4M15.5 8l3 3",
  warn: "M12 4 3 19.500h18zM12 10v4M12 17h.01",
  screen: "M4 5h16v11H4zM9 20h6M12 16v4",
  phone: "M8 3h8v18H8zM11 18h2",
  users: "M8 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM2.5 19a5.5 5.5 0 0 1 11 0M16 11a2.5 2.5 0 1 0 0-5M17 14.500a4.5 4.5 0 0 1 4.5 4.5",
  lock: "M6 11h12v9H6zM8.5 11V8a3.5 3.5 0 0 1 7 0v3",
};
const homelabSsoIcon = (name) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${HOMELAB_SSO_ICONS[name]}"/></svg>`;
const homelabSsoAvatar = (name, size = 28) => `<span class="ssoav" style="width:${size}px;height:${size}px;background:${homelabSsoColor(name)}" title="${homelabEsc(name)}">${homelabEsc((String(name).trim()[0] || "?").toUpperCase())}</span>`;

/** Repeated failures from one address, as alerts of the overview: a new day's attack comes back once dismissed. */
export const homelabSsoAlerts = (sso) =>
  (sso?.attacks || []).map((a) => ({ ...a, key: homelabAlertKey("sso", `${a.ip}|${new Date(a.last).toISOString().slice(0, 10)}`) }));

/** Who an attack was on: the account when there is one, else how many. */
export const homelabSsoTarget = (a, t) => (a.name ? `“${a.name}”` : t("sso_accounts", { n: a.accounts }));

const homelabSsoKpi = (icon, value, label, level = "") =>
  `<div class="card ssokpi"><span class="ssoic ${level}">${homelabSsoIcon(icon)}</span><span><b class="big ${level}">${homelabEsc(value)}</b><span class="k">${homelabEsc(label)}</span></span></div>`;

/** The sign-ins hour by hour, the night shaded, the hour of the largest attack named. */
export const homelabSsoChart = (sso, c) => {
  const { t, lang } = c;
  const W = 1104;
  const base = 196;
  const hours = sso.hours || [];
  const top = Math.max(1, ...hours.map((h) => h.ok + h.ko));
  // At most four lines, on round numbers
  const step = [1, 2, 5, 10, 20, 50, 100, 200, 500, 1000, 5000].find((s) => top / s <= 4) || Math.ceil(top / 4);
  const max = Math.max(2, Math.ceil(top / step)) * step;
  const y = (v) => base - (v / max) * 150;
  const slot = (W - 34) / Math.max(1, hours.length);
  const x = (i) => 34 + i * slot;
  const wide = Math.round(slot * 0.62);
  const at = (h) => new Date(h.at);
  const text = (tx, ty, s, extra = "") => `<text x="${tx.toFixed(1)}" y="${ty.toFixed(1)}" font-size="12" fill="var(--hl-muted)" ${extra}>${homelabEsc(s)}</text>`;
  let o = "";
  // The night, 22:00 to 6:00, in one block or cut by the ends of the chart
  let from = -1;
  hours.concat({ at: null }).forEach((h, i) => {
    const night = h.at !== null && (at(h).getHours() >= 22 || at(h).getHours() < 6);
    if (night && from < 0) from = i;
    if (!night && from >= 0) {
      o += `<rect x="${x(from).toFixed(1)}" y="18" width="${((i - from) * slot).toFixed(1)}" height="${base - 18}" rx="8" fill="var(--hl-accent)" opacity=".08"/>`;
      if (i - from > 1) o += `<path transform="translate(${(x(from) + 8).toFixed(1)} 24)" d="M14 10a7 7 0 1 1-6-10 5.5 5.5 0 0 0 6 10z" fill="var(--hl-accent)" opacity=".55"/>${text(x(from) + 28, 36, t("sso_night"))}`;
      from = -1;
    }
  });
  for (let v = 0; v <= max; v += step) o += `<path d="M30 ${y(v).toFixed(1)}H${W}" stroke="var(--hl-text)" stroke-opacity=".16"${v ? ' stroke-dasharray="3 4"' : ""}/>${text(22, y(v) + 4, homelabFmt(v, lang), 'text-anchor="end"')}`;
  const label = new Intl.DateTimeFormat(lang, { hour: "numeric" });
  hours.forEach((h, i) => {
    const bx = x(i) + (slot - wide) / 2;
    const ok = base - y(h.ok);
    const ko = base - y(h.ko);
    if (h.ok) o += `<rect x="${bx.toFixed(1)}" y="${y(h.ok).toFixed(1)}" width="${wide}" height="${ok.toFixed(1)}" rx="4" fill="var(--hl-accent)"/>`;
    if (h.ko) o += `<rect x="${bx.toFixed(1)}" y="${(base - ok - ko - (h.ok ? 2 : 0)).toFixed(1)}" width="${wide}" height="${ko.toFixed(1)}" rx="4" fill="var(--sso-ko)"/>`;
    if ((hours.length - 1 - i) % 3 === 0) o += text(x(i) + slot / 2, base + 18, label.format(at(h)), 'text-anchor="middle"');
  });
  const attack = sso.attacks?.[0];
  const i = attack ? hours.findIndex((h) => h.at === attack.peak) : -1;
  if (i >= 0) {
    const name = homelabSsoTarget(attack, t);
    const lines = [`${name.length > 22 ? `${name.slice(0, 21)}…` : name} · ${t("sso_tries", { n: homelabFmt(attack.count, lang) })}`, attack.ip];
    const w = Math.max(...lines.map((l) => l.length)) * 6.9 + 22;
    const left = x(i) - w - 6 > 40 ? x(i) - w - 6 : x(i) + slot + 6;
    const ny = Math.min(Math.max(48, y(hours[i].ok + hours[i].ko)), base - 46);
    o += `<rect x="${left.toFixed(1)}" y="${ny.toFixed(1)}" width="${w.toFixed(1)}" height="40" rx="8" fill="var(--hl-card)"/><rect x="${left.toFixed(1)}" y="${ny.toFixed(1)}" width="${w.toFixed(1)}" height="40" rx="8" fill="var(--sso-ko)" opacity=".16"/><text x="${(left + 11).toFixed(1)}" y="${(ny + 17).toFixed(1)}" font-size="12.5" font-weight="700" fill="var(--hl-crit)">${homelabEsc(lines[0])}</text>${text(left + 11, ny + 32, lines[1])}`;
  }
  const said = `${t("last_24h")} · ${t("sso_ok")}: ${sso.logins} · ${t("sso_ko")}: ${sso.failures}`;
  const legend = `<small class="ssoleg"><span><i style="background:var(--hl-accent)"></i>${homelabEsc(t("sso_ok"))}</span><span><i style="background:var(--sso-ko)"></i>${homelabEsc(t("sso_ko"))}</span></small>`;
  return `<div class="card"><h3>${homelabEsc(t("sso_hours"))}${legend}</h3><div class="scroll"><svg class="ssochart" role="img" aria-label="${homelabEsc(said)}" viewBox="0 0 ${W} 220">${o}</svg></div></div>`;
};

const homelabSsoSessions = (sso, c) => {
  const { t } = c;
  const list = sso.sessions;
  const rows = (list || [])
    .slice(0, 8)
    .map((s) => {
      const what = [s.browser, s.system].filter(Boolean).join(" · ") || "—";
      const where = [s.ip, s.local ? t("sso_local") : s.city].filter(Boolean).join(" · ");
      return `<div class="row"><span class="ssoic sm">${homelabSsoIcon(s.mobile ? "phone" : "screen")}</span><span class="grow two"><b>${homelabEsc(what)}</b><span class="k">${homelabEsc(where)}</span></span><span class="end muted">${s.last ? homelabEsc(homelabAgo((c.now - s.last) / 1000, c.strings)) : ""}</span>${homelabSsoAvatar(s.user || "?")}</div>`;
    })
    .join("");
  const more = sso.sessions_total > 8 ? `<div class="k ssomore">${homelabEsc(t("more_n", { n: sso.sessions_total - 8 }))}</div>` : "";
  const none = `<div class="k">${homelabEsc(t(list === null ? "sso_sessions_denied" : "sso_no_sessions"))}</div>`;
  return `<div class="card"><h3>${homelabEsc(t("sso_sessions"))}<small>${list ? homelabEsc(sso.sessions_total) : ""}</small></h3><div class="rows">${rows || none}</div>${more}</div>`;
};

const homelabSsoFailures = (sso, c) => {
  const { t } = c;
  const attacked = new Set((sso.attacks || []).map((a) => a.ip));
  const rows = sso.failed
    .slice(0, 6)
    .map((f) => {
      const bad = attacked.has(f.ip);
      const note = [f.known ? "" : t("sso_unknown"), f.local ? t("sso_local") : f.ip, f.recovered ? t("sso_then_ok") : ""].filter(Boolean).join(" · ");
      const name = f.name || t("sso_no_name");
      return `<div class="row${bad ? " bad" : ""}">${bad ? `<span class="ssoav alert">${homelabSsoIcon("warn")}</span>` : homelabSsoAvatar(name, 32)}<span class="grow two"><b title="${homelabEsc(name)}">${homelabEsc(name)}</b><span class="k" title="${homelabEsc(note)}">${homelabEsc(note)}</span></span><span class="end ${bad ? "crit" : "muted"}"><b>${homelabEsc(t("sso_tries", { n: f.count }))}</b></span></div>`;
    })
    .join("");
  const share = sso.failures
    ? `<div class="ssoshare"><span>${homelabEsc(t("sso_internet"))} <b>${sso.internet}</b></span><span>${homelabEsc(t("sso_local"))} <b>${sso.local}</b></span></div><div class="ssosplit" aria-hidden="true">${sso.internet ? `<i style="flex:${sso.internet}"></i>` : ""}${sso.local ? `<i class="in" style="flex:${sso.local}"></i>` : ""}</div>`
    : "";
  return `<div class="card"><h3>${homelabEsc(t("sso_failed"))}<small>${sso.failures || ""}</small></h3><div class="rows">${rows || `<div class="row"><span class="dot ok"></span><span class="grow">${homelabEsc(t("sso_none"))}</span></div>`}</div>${share}</div>`;
};

const homelabSsoApps = (sso, c) => {
  const { t } = c;
  const top = Math.max(1, ...sso.apps.map((a) => a.count));
  const total = sso.apps.reduce((n, a) => n + a.count, 0);
  const rows = sso.apps
    .map((a) => `<div class="ssoapp"><span class="ssotile" style="background:${homelabSsoColor(a.name)}" aria-hidden="true">${homelabEsc((a.name.trim()[0] || "?").toUpperCase())}</span><span><span class="df"><span class="appn">${homelabEsc(a.name)}</span><b>${a.count}</b></span>${homelabBar((a.count / top) * 100, 101, 102)}</span></div>`)
    .join("");
  return `<div class="card"><h3>${homelabEsc(t("sso_apps"))}<small>${total ? homelabEsc(t("sso_opened", { n: total })) : ""}</small></h3>${rows ? `<div class="ssoapps">${rows}</div>` : `<div class="k">${homelabEsc(t("sso_no_app"))}</div>`}</div>`;
};

/** Authelia: password and second factor, each with its three counters. */
const homelabSsoFactor = (title, icon, f, t) =>
  `<div class="card"><h3><span class="ssofac"><span class="ssoic sm">${homelabSsoIcon(icon)}</span>${homelabEsc(title)}</span></h3><div class="counts">${[["ok", "sso_ok", ""], ["ko", "sso_ko", f.ko ? "warn" : ""], ["banned", "sso_banned", f.banned ? "crit" : ""]]
    .map(([k, label, level]) => `<div class="tile"><span class="k">${homelabEsc(t(label))}</span><b class="${level}">${f[k]}</b></div>`)
    .join("")}</div></div>`;

/** The tab. */
export const homelabSso = (sso, c) => {
  const { t, lang } = c;
  if (!sso) return `<div class="card empty">${homelabEsc(t("loading"))}</div>`;
  const name = HOMELAB_SSO_NAMES[sso.provider] || "";
  if (sso.error) return `<div class="card empty"><b>${homelabEsc(name)}</b> · ${homelabEsc(t(`sso_err_${sso.error}`))}<br><br>${homelabEsc(t("sso_err_hint"))}</div>`;
  const n = (v) => homelabFmt(v, lang);
  if (sso.factors) {
    const since = new Intl.DateTimeFormat(lang, { day: "numeric", month: "long", hour: "numeric", minute: "2-digit" }).format(new Date(sso.since));
    // Less than a day of counting: said, so that a low total is not read as a quiet day
    const young = c.now - sso.since < 864e5 ? ` ${homelabEsc(t("sso_since", { date: since }))}` : "";
    const stale = sso.stale ? `<div class="row mid"><span class="dot warn"></span><span class="grow">${homelabEsc(name)} · ${homelabEsc(t(`sso_err_${sso.stale}`))}</span></div>` : "";
    return `<div class="grid">${stale}<div class="cols">${homelabSsoFactor(t("sso_first"), "key", sso.factors.first, t)}${homelabSsoFactor(t("sso_second"), "lock", sso.factors.second, t)}</div>${homelabSsoChart(sso, c)}<div class="card"><b>${homelabEsc(t("sso_counts_title"))}</b><div class="k" style="margin-top:4px">${homelabEsc(t("sso_counts_note"))}${young}</div></div></div>`;
  }
  const kpis = [
    homelabSsoKpi("key", n(sso.logins), t("sso_logins")),
    homelabSsoKpi("warn", n(sso.failures), t("sso_failures"), sso.failures ? (sso.attacks?.length ? "crit" : "warn") : ""),
    ...(sso.sessions ? [homelabSsoKpi("screen", n(sso.sessions_total), t("sso_sessions")), homelabSsoKpi("users", n(sso.users), t("sso_users"))] : []),
  ].join("");
  const partial = sso.partial ? `<div class="row mid"><span class="dot warn"></span><span class="grow">${homelabEsc(t("sso_partial"))}</span></div>` : "";
  return `<div class="grid"><div class="kpis ssokpis">${kpis}</div>${partial}${homelabSsoChart(sso, c)}<div class="cols ssocols">${homelabSsoSessions(sso, c)}${homelabSsoFailures(sso, c)}${homelabSsoApps(sso, c)}</div></div>`;
};

/** The login screen and its shield, standing on the floor of the top bar at `x` (150 wide). */
export const homelabSsoScene = (x) =>
  `<g transform="translate(${x} 18)"><path d="M36 50h16l3 11H33z" fill="#5b646d"/><rect x="24" y="60" width="40" height="3" rx="1.5" fill="#3b444c"/><rect width="88" height="52" rx="4" fill="#1b232b"/><rect x="3" y="3" width="82" height="44" rx="1.5" fill="#f4fbfc"/><rect x="24" y="7" width="40" height="36" rx="4" fill="#fff" stroke="#b9d9de"/><circle cx="44" cy="15" r="4.5" fill="#0E9AA7"/><path d="M37 25q0-5 7-5t7 5z" fill="#0E9AA7"/><rect x="30" y="28" width="28" height="4" rx="2" fill="#dbe7ea"/><path d="M33 30h.1M36 30h.1M39 30h.1M42 30h.1" stroke="#33434f" stroke-width="2" stroke-linecap="round"/><rect x="30" y="35" width="28" height="5" rx="2.5" fill="#fd7e14"/><g transform="translate(90 18)"><path d="M22 0l20 7v13c0 13-9 21-20 25C11 41 2 33 2 20V7z" fill="#0b7c87"/><path d="M22 4l16 5.500V20c0 10-7 17-16 20.500z" fill="#13a3b0"/><path d="M16 20v-4a6 6 0 0 1 12 0v4" stroke="#fff" stroke-width="3" fill="none"/><rect x="12.5" y="19" width="19" height="14" rx="2.5" fill="#fff"/><circle cx="22" cy="25" r="2" fill="#0b7c87"/><path d="M22 26v4" stroke="#0b7c87" stroke-width="2"/></g></g>`;

export const HOMELAB_SSO_CSS = `
.wrap { --sso-ko:#e8590c; }
.wrap.night { --sso-ko:#ff8a4c; }
.ssokpis { margin-bottom:0; }
.ssokpi { display:flex; align-items:center; gap:14px; }
.ssokpi .big, .ssokpi .k { display:block; }
.ssoic { width:44px; height:44px; flex:none; border-radius:50%; display:grid; place-items:center; background:var(--hl-tile); color:var(--hl-muted); }
.ssoic svg { width:22px; height:22px; }
.ssoic.sm { width:34px; height:34px; border-radius:10px; background:var(--hl-accent-soft); color:var(--hl-accent); }
.ssoic.sm svg { width:19px; height:19px; }
.ssoic.warn { background:var(--hl-warn-soft); color:var(--hl-warn); } .ssoic.crit { background:var(--hl-crit-soft); color:var(--hl-crit); }
.ssoleg { display:inline-flex; gap:14px; flex-wrap:wrap; } .ssoleg span { display:inline-flex; align-items:center; gap:6px; }
.ssoleg i { width:9px; height:9px; border-radius:3px; }
.ssochart { display:block; width:100%; min-width:680px; height:auto; font-family:inherit; }
.row .two { display:flex; flex-direction:column; } .two > * { overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
.ssoav { flex:none; border-radius:50%; display:grid; place-items:center; color:#fff; font-size:13px; font-weight:700; }
.ssoav.alert { width:32px; height:32px; background:#c02626; } .ssoav svg { width:18px; height:18px; }
.ssomore { margin-top:8px; }
.ssoshare { display:flex; justify-content:space-between; gap:10px; font-size:13px; margin:14px 0 6px; }
.ssosplit { display:flex; gap:3px; height:9px; border-radius:9px; overflow:hidden; } .ssosplit i { background:var(--sso-ko); } .ssosplit i.in { opacity:.5; }
.ssoapps { display:grid; gap:14px; }
.ssoapp { display:grid; grid-template-columns:32px minmax(0,1fr); gap:10px; align-items:center; }
.ssoapp .df { margin-bottom:5px; font-size:13.5px; } .appn { overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
.ssotile { width:32px; height:32px; border-radius:9px; display:grid; place-items:center; color:#fff; font-size:14px; font-weight:800; }
.ssofac { display:inline-flex; align-items:center; gap:10px; }
`;
