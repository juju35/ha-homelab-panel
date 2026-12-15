// Device-scoped detection, using the WAN keys from Network Panel. Never infer
// a missing port from an unused socket. Only the user's expected links alert.
import { homelabEsc } from "./core.js";

export const homelabRouter = (hass, settings = {}) => {
  const states = hass.states || {};
  const registry = Object.values(hass.entities || {}).filter((e) => e && states[e.entity_id]);
  const key = (e) => [e.translation_key, e.entity_id].filter(Boolean).join(" ").toLowerCase();
  const wan = settings.router_wan || registry.find((e) =>
    ["freebox", "livebox", "sfr_box", "sfrbox", "bbox", "starlink", "bouygues"].includes(e.platform) &&
    /^(sensor|binary_sensor)\./.test(e.entity_id) && /connection_state|connection_status|internet_state|internet_status|internet_connectivity|starlink_connected/.test(key(e)))?.entity_id;
  if (!wan) return null;
  const entry = registry.find((e) => e.entity_id === wan);
  const dev = hass.devices?.[entry?.device_id];
  const name = dev?.name_by_user || dev?.name || dev?.model || "WAN";
  const list = registry.filter((e) => entry?.device_id && e.device_id === entry.device_id && e.entity_id !== wan);
  const ids = list.map((e) => e.entity_id);
  const attrs = (id) => states[id]?.attributes || {};
  const display = (id) => states[id] ? hass.formatEntityState?.(states[id]) || [states[id].state, attrs(id).unit_of_measurement].filter(Boolean).join(" ") : "—";
  const find = (re) => list.find((e) => re.test(key(e)))?.entity_id;
  const up = /^(up|on|connected|online|ok)$/i.test(states[wan]?.state || "");
  const download = find(/down_rate|download_speed|download_rate|rx_rate|download_throughput/);
  const upload = find(/up_rate|upload_speed|upload_rate|tx_rate|upload_throughput/);
  const restart = list.find((e) => e.entity_id.startsWith("button.") && (attrs(e.entity_id).device_class === "restart" || /reboot|restart/.test(key(e))))?.entity_id;
  const expected = (settings.router_ports || "").split(",").map((x) => x.trim()).filter(Boolean);
  const alerts = [];
  if (!up) alerts.push({ id: wan, level: "crit", label: "WAN" });
  const readings = [];
  for (const e of list) {
    const id = e.entity_id;
    const a = attrs(id);
    const label = a.friendly_name || id;
    const temp = a.device_class === "temperature";
    const ip = /external_ip|wan_ip|public_ip|ip_address|ipv[46]/.test(key(e));
    if (temp) {
      const n = Number(states[id].state);
      if ((a.unit_of_measurement === "°F" ? (n - 32) / 1.8 : n) > (settings.router_temp ?? 75)) alerts.push({ id, label, level: "warn" });
    }
    if (ip && !settings.router_show_ip) continue;
    if (ip || temp || /port_|ethernet|sfp|wifi|wi_fi|fan_speed|disk|storage|bandwidth|line_rate|link_speed|connection_type/.test(key(e))) readings.push([label, display(id)]);
  }
  for (const id of expected) if (!/^(up|on|connected|active|online)$/i.test(states[id]?.state || "")) alerts.push({ id, label: attrs(id).friendly_name || id, level: "warn" });
  const rates = [download && "↓ " + display(download), upload && "↑ " + display(upload)].filter(Boolean);
  return { name, up, restart, readings, rates, alerts, watch: [wan, ...ids, ...expected], freebox: entry?.platform === "freebox" };
};

export const homelabRouterArt = (box) => `<svg viewBox="0 0 170 95" width="130" height="64" aria-hidden="true"><ellipse cx="85" cy="82" rx="72" ry="6" fill="#222" opacity=".14"/><rect x="10" y="35" rx="23" width="150" height="46" fill="#b9c3cc"/><rect x="10" y="18" rx="28" width="150" height="55" fill="#fafafa" stroke="#c1cbd2"/><rect x="58" y="35" width="54" height="18" rx="9" fill="#202830"/><text x="85" y="48" font-size="12" font-weight="bold" text-anchor="middle" fill="white">${box.freebox ? "free" : "WAN"}</text><circle cx="85" cy="76" r="3" fill="${box.up ? "#1b9960" : "#df4332"}"/></svg>`;

export const homelabRouterDetail = (box, restart) =>
  `<div class="card"><h3>${homelabEsc(box.name)}${restart}</h3><div class="rows">${[["WAN", box.rates.join(" · ") || "—"], ...box.readings].map(([label, value]) => `<div class="row"><span class="grow">${homelabEsc(label)}</span><b>${homelabEsc(value)}</b></div>`).join("")}</div></div>`;
