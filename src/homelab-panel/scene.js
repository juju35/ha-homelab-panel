// The illustrated header, 90 px high, as on the cards: one scene per tab (scenes-rooms.js, scenes-outdoors.js), by day
// or, with a dark theme, by night, showing the state of what the tab is about. This module reads that state from the
// panel's model and frames the scene in the width there is.
import { HOMELAB_BK_PROXMOX, homelabBackupState } from "./backup.js";
import { homelabNum } from "./core.js";
import { homelabSsoColor } from "./sso.js";
import { homelabSceneKit } from "./scene-kit.js";
import { homelabSceneContainers, homelabSceneNetwork, homelabSceneProxy, homelabSceneServices } from "./scenes-outdoors.js";
import {
  homelabSceneApplications,
  homelabSceneBackups,
  homelabSceneCertificates,
  homelabSceneHosts,
  homelabSceneOverview,
  homelabScenePower,
  homelabSceneResources,
  homelabSceneSettings,
  homelabSceneSignins,
  homelabSceneStorage,
} from "./scenes-rooms.js";

// Each tab's scene, the right edge of what a phone's normal header keeps of it, and the colour at its top by day and by
// night (carried on above it where the header goes under a status bar), then where a phone starts to show it, 0.6 of
// its width unless given
const HOMELAB_SCENES = {
  overview: [homelabSceneOverview, 872, "#a9dcf5", "#0f1c33"],
  hosts: [homelabSceneHosts, 768, "#c3cfdd", "#2a3647"],
  containers: [homelabSceneContainers, 780, "#9ed7f4", "#0f1c33"],
  storage: [homelabSceneStorage, 846, "#f6f1e4", "#2a2520"],
  resources: [homelabSceneResources, 1000, "#e9f6f4", "#0e1c2b", 0.58],
  services: [homelabSceneServices, 1110, "#bcdcf3", "#101a30"],
  proxy: [homelabSceneProxy, 868, "#a5dbec", "#0f2030"],
  certificates: [homelabSceneCertificates, 918, "#eef4ee", "#17231f"],
  backups: [homelabSceneBackups, 930, "#eff1f5", "#1a1f2b"],
  power: [homelabScenePower, 938, "#c9dce8", "#131b2b"],
  applications: [homelabSceneApplications, 890, "#fdf0e8", "#2a1f2e"],
  network: [homelabSceneNetwork, 1026, "#b5d9f7", "#111a36"],
  signins: [homelabSceneSignins, 1002, "#a9cdd1", "#365660"],
  settings: [homelabSceneSettings, 792, "#dfe4df", "#2b3338"],
};

/** The colour at the top of a tab's scene. */
export const homelabSceneTop = (tab, night) => (HOMELAB_SCENES[tab] || HOMELAB_SCENES.overview)[night ? 3 : 2];

const HOMELAB_DOWNLOADERS = new Set(["transmission", "qbittorrent", "deluge"]);
const HOMELAB_PLAYERS = new Set(["plex", "jellyfin", "emby"]);

/** What the scene of `tab` shows, from the panel's model `m` and what the panel read besides. */
export const homelabSceneData = (tab, m, { hass, views = {}, sources = [], started = {}, sso = null, box = null, servers = [], now = Date.now() } = {}) => {
  const entries = () => Object.values(hass?.entities || {}).filter((e) => e && hass.states?.[e.entity_id]);
  const nas = () => m.nas.map((n) => ({ model: n.model, brand: n.brand, pct: n.pct, ok: n.up && n.healthy && !n.disks.some((d) => !d.ok || d.hot) }));
  // What is wrong comes first where there is not room for all
  const first = (list, bad) => [...list.filter(bad), ...list.filter((x) => !bad(x))];
  const read = {
    overview: () => ({ rack: m.hosts.length > 0, nas: nas(), ups: m.ups.length > 0 }),
    hosts: () => ({
      hosts: first(m.hosts, (h) => !h.up).slice(0, 2).map((h) => ({ up: h.up, cpu: h.cpu })),
      guests: first(m.guests, (g) => !g.up).slice(0, 5).map((g) => ({ type: g.type, up: g.up })),
    }),
    containers: () => ({ stopped: m.containers.length ? m.containers.filter((c) => !c.up).length : m.dockerHosts.reduce((a, d) => a + (d.stopped ?? 0), 0) }),
    storage: () => ({ nas: first(nas(), (n) => !n.ok) }),
    // One screen per machine, four at most, those needing attention kept and at the right end
    resources: () => {
      const rank = (s) => (s.up ? { crit: 1, warn: 2 }[s.level] ?? 3 : 0);
      const list = [...servers].sort((a, b) => rank(a) - rank(b)).slice(0, 4).reverse();
      return {
        servers: list.map((s) => ({ up: s.up, bars: [[s.cpu, s.cpuLevel], [s.ram, s.ramLevel], [s.swap, ""], [s.fs[0]?.pct ?? null, s.fs[0]?.level ?? ""]].filter(([v]) => v !== null).map(([v, level]) => ({ v: Math.max(0, Math.min(100, v)), level })) })),
      };
    },
    // The ones down at the right end, seen on any width
    services: () => ({ services: first(m.services, (s) => s.status !== "up").slice(0, 8).map((s) => s.status).reverse() }),
    proxy: () => {
      // The names of the proxy rules in use, their first label only; a wildcard has none
      const rules = entries().filter((e) => e.platform === "reverse_proxy").flatMap((e) => hass.states[e.entity_id].attributes?.rules || []);
      const names = rules.filter((x) => x?.domain && x.enabled !== false).map((x) => String(x.domain).split(".")[0]).filter((x) => x && !x.includes("*"));
      return { up: m.proxies.every((x) => x.up), names: [...new Set(names)].slice(0, 3) };
    },
    certificates: () => ({
      certificates: [...m.certificates]
        .sort((a, b) => (a.days ?? 1e9) - (b.days ?? 1e9))
        .slice(0, 5)
        .map((c) => ({ name: c.name, days: c.days === null ? null : Math.max(0, Math.floor(c.days)), level: c.days === null ? "none" : c.days <= 0 ? "bad" : c.days <= m.certDays ? "warn" : "ok" })),
    }),
    backups: () => {
      const icon = (p) => (HOMELAB_BK_PROXMOX.has(p) ? "pve" : /^(backup|auto_backup|google_drive_backup|samba_backup|onedrive_backup)$/.test(p) ? "ha" : "other");
      const list = sources?.length
        ? sources.map((s) => ({ icon: icon(s.platform), status: homelabBackupState(hass, s, now, started[s.key]).status }))
        : [
            ...m.backups.map((b) => ({ icon: icon(b.platform), status: b.failed ? "failed" : b.late ? "late" : "ok" })),
            ...m.hosts.filter((h) => h.entities.last_backup).map((h) => ({ icon: "pve", status: h.lastBackup === null || h.lastBackup > 2 * 86400 ? "late" : "ok" })),
          ];
      // A source that says nothing yet is on neither side
      return { backups: first(list.filter((b) => b.status !== "unknown"), (b) => b.status !== "ok") };
    },
    power: () => {
      const u = m.ups.find((x) => x.onBattery) || m.ups[0];
      return { onBattery: !!u?.onBattery, minutes: u?.runtime == null ? null : Math.round(u.runtime / 60), battery: u?.battery ?? null };
    },
    applications: () => {
      const apps = new Set((views.applications || []).map((v) => v[0]));
      const list = entries();
      return {
        photos: apps.has("immich"),
        media: apps.has("media-server"),
        downloads: apps.has("seedbox"),
        playing: list.some((e) => HOMELAB_PLAYERS.has(e.platform) && e.entity_id.startsWith("media_player.") && hass.states[e.entity_id].state === "playing"),
        downloading: list.some((e) => HOMELAB_DOWNLOADERS.has(e.platform) && /download_speed|down_speed/.test(`${e.translation_key || ""} ${e.entity_id}`) && (homelabNum(hass, e.entity_id) ?? 0) > 0),
      };
    },
    // Without the box's own rates, the light runs as long as the connection is up
    network: () => ({ up: box ? box.up : true, busy: box ? box.up && (!box.rates.length || box.rates.some((x) => /[1-9]/.test(x))) : true }),
    signins: () => {
      const banned = sso?.factors ? sso.factors.first.banned + sso.factors.second.banned : 0;
      return { tries: Math.max(0, banned, ...(sso?.attacks || []).map((a) => a.count)), apps: (sso?.apps || []).slice(0, 6).map((a) => ({ name: String(a.name), color: homelabSsoColor(a.name) })) };
    },
  };
  return read[tab]?.() || {};
};

/**
 * The scene's SVG for `tab`, `width` wide (the panel's width less its sidebar), showing `data` (homelabSceneData).
 * It is drawn in a 1216 px wide space and held by its right side; in less room it appears from the end of the
 * title on. `edge`: the strip kept free at the right of the screen; `tall`: the scene of a
 * tall phone header, smaller, under the title and the buttons — the whole width is free.
 */
export const homelabScene = ({ tab = "overview", data = {}, width = 1216, night = false, edge = 0, tall = false } = {}) => {
  const [draw, focus, , , from = 0.6] = HOMELAB_SCENES[tab] || HOMELAB_SCENES.overview;
  const zoom = tall ? 58 / 90 : 1;
  const w = Math.max(320, Math.round(width / zoom));
  const free = Math.round(edge / zoom);
  const room = w - free;
  const phone = !tall && room < 600;
  // In less than the whole width, the main subject slides to the right end and stays in sight
  const slide = Math.max(0, Math.min(1, (1216 - room) / 366));
  const right = (tall ? 1130 : Math.round(1216 - slide * (1216 - focus - 62))) + free;
  const left = right - w;
  const kit = homelabSceneKit(night, left, right);
  kit.phone = phone;
  const [ground, front] = draw(kit, data);
  const shown = tall || room >= 1216 ? front : phone ? kit.fade(front, left + room * from, left + room * (2 * from - 0.48)) : kit.fade(front, left + 440, left + 560);
  return `<svg class="scene" viewBox="0 0 ${w} 90" preserveAspectRatio="xMaxYMax slice" aria-hidden="true" focusable="false"><g transform="translate(${+(-left).toFixed(1)} 0)">${ground}${shown}</g></svg>`;
};
