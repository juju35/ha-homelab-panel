// Device-scoped detection, using the WAN keys from Network Panel. Never infer
// a missing port from an unused socket. Only the user's expected links alert.
import { homelabEsc } from "./core.js";
import { homelabOfDevice, homelabOfPlatform } from "./registry.js";
import { homelabRouterImages } from "./router-images.js";

// Match hardware identifiers before display names. Keep ambiguous names scoped to the provider.
const routerModels = {
  freebox: [
    [/fbxgw9|v9\b|ultra/i, "freebox-ultra"],
    [/fbxgw8|v8\b|pop/i, "freebox-pop"],
    [/fbxgw7|v7\b|delta/i, "freebox-delta"],
    [/fbxgw2|mini/i, "freebox-mini-4k"],
    [/fbxgw-r|v6\b|r[eé]volution/i, "freebox-revolution"],
  ],
  livebox: [
    [/kpn|box\s*12\b|^v12\./i, "generic-hub"],
    [/livebox\s*7|lb7/i, "livebox-7"],
    [/livebox\s*6|lb6/i, "livebox-6"],
    [/livebox\s*5|lb5|arcadyanlbfibre|fast\s*5656/i, "livebox-5"],
    [/livebox\s*4|lb4/i, "livebox-4"],
    [/livebox\s*s\b|lbs\b/i, "livebox-s"],
  ],
  sfr_box: [
    [/box\s*8|nb8|fast\s*5[0-9]/i, "sfr-box-8"],
    [/box\s*7|nb7/i, "sfr-box-7"],
    [/nb6vac|box\s*(plus|power|fibre|thd)/i, "sfr-nb6vac"],
  ],
  bbox: [
    [/wi-?fi\s*7|5696/i, "generic-router"],
    [/ultym/i, "bbox-ultym"],
    [/miami/i, "bbox-miami"],
    [/fibre|fiber/i, "bbox-fibre"],
  ],
  fritz: [[/fritz!?\s*box\s*6\d{3}/i, "generic-tower"]],
  vodafone_station: [[/rhg3006|cga6444|wi-?fi\s*6\s*station|thg3000|vox|h300s/i, "generic-hub"]],
  sagemcom_fast: [[/3865|5359|experia|3890|speedport|5364|smart hub|5688|fibrebox|5689|5566|home hub/i, "generic-tower"]],
};

const routerDefaults = {
  freebox: "freebox-ultra", livebox: "livebox-7", sfr_box: "sfr-nb6vac", bbox: "bbox-fibre",
  starlink: "generic-dish", swisscom: "generic-hub", vodafone_station: "generic-tower",
  huawei_lte: "generic-mobile", zte_hyperbox: "generic-mobile", cable_modem_monitor: "generic-tower",
  fritz: "generic-router", sagemcom_fast: "generic-router",
};

const routerPicture = (platform, device, wan) => {
  const values = [device?.model_id, device?.model, device?.name, device?.name_by_user, wan]
    .filter(Boolean).map((value) => String(value).replaceAll("_", " "));
  const aliases = { sfrbox: "sfr_box", sfr_box_plus: "sfr_box", bouygues: "bbox" };
  let provider = aliases[platform] || platform;
  if (!Object.hasOwn(routerDefaults, provider)) {
    const hint = values.join(" ");
    if (/freebox|fbxgw/i.test(hint)) provider = "freebox";
    else if (/livebox/i.test(hint)) provider = "livebox";
    else if (/sfr\s*box/i.test(hint)) provider = "sfr_box";
    else if (/bbox|bouygues/i.test(hint)) provider = "bbox";
    else if (/starlink/i.test(hint)) provider = "starlink";
    else return null;
  }
  for (const value of values) {
    const match = routerModels[provider]?.find(([pattern]) => pattern.test(value));
    if (match) return match[1];
  }
  return routerDefaults[provider];
};

const HOMELAB_BOX_PLATFORMS = ["freebox", "livebox", "sfr_box", "sfrbox", "sfr_box_plus", "bbox", "starlink", "bouygues"];

export const homelabRouter = (hass, settings = {}) => {
  const states = hass.states || {};
  const known = (e) => states[e.entity_id];
  const key = (e) => [e.translation_key, e.entity_id].filter(Boolean).join(" ").toLowerCase();
  const wan = settings.router_wan || HOMELAB_BOX_PLATFORMS.flatMap((p) => homelabOfPlatform(hass, p)).find((e) => known(e) &&
    /^(sensor|binary_sensor)\./.test(e.entity_id) && /connection_state|connection_status|internet_state|internet_status|internet_connectivity|starlink_connected/.test(key(e)))?.entity_id;
  if (!wan) return null;
  const entry = states[wan] ? hass.entities?.[wan] : undefined;
  const dev = hass.devices?.[entry?.device_id];
  const name = dev?.name_by_user || dev?.name || dev?.model || "WAN";
  const list = homelabOfDevice(hass, entry?.device_id).filter((e) => known(e) && e.entity_id !== wan);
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
  return { name, up, restart, readings, rates, alerts, watch: [wan, ...ids, ...expected], picture: routerPicture(entry?.platform, dev, wan) };
};

export const homelabRouterArt = (box) => homelabRouterImages[box.picture] || `<svg viewBox="0 0 170 95" width="130" height="64" aria-hidden="true"><ellipse cx="85" cy="82" rx="72" ry="6" fill="#222" opacity=".14"/><rect x="10" y="35" rx="23" width="150" height="46" fill="#b9c3cc"/><rect x="10" y="18" rx="28" width="150" height="55" fill="#fafafa" stroke="#c1cbd2"/><rect x="58" y="35" width="54" height="18" rx="9" fill="#202830"/><text x="85" y="48" font-size="12" font-weight="bold" text-anchor="middle" fill="white">WAN</text><circle cx="85" cy="76" r="3" fill="${box.up ? "#1b9960" : "#df4332"}"/></svg>`;

export const homelabRouterDetail = (box, acts) =>
  `<div class="card pdetail"><h3>${homelabEsc(box.name)}<span class="pdacts">${acts}</span></h3><div class="rows">${[["WAN", box.rates.join(" · ") || "—"], ...box.readings].map(([label, value]) => `<div class="row"><span class="grow">${homelabEsc(label)}</span><b>${homelabEsc(value)}</b></div>`).join("")}</div></div>`;
