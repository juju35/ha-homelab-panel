// Settings › Devices: the devices the panel shows, chosen by hand (#13). A list on the left (filter pills, the edited
// and hidden ones marked), the selected device on the right: shown or hidden, and each of its readings either found
// automatically or read from another entity (a Beszel or Glances sensor…). "Add" takes any Home Assistant device the
// panel did not find, with the kind it should be shown as. Saved through homelab_panel/update_device and add_device.
import { HOMELAB_PLATFORM_NAMES, homelabEsc } from "./core.js";

// The readings that can be chosen, per kind, in the order they are listed
export const HOMELAB_EDIT_ROLES = {
  host: ["status", "cpu", "ram", "disk", "temperature", "uptime", "update", "updates"],
  nas: ["status", "cpu", "ram", "temperature", "volume", "volume_used", "volume_total", "uptime", "update"],
  docker_host: ["running", "stopped", "total", "cpu", "ram", "version"],
  container: ["status", "cpu", "ram", "image", "update"],
  ups: ["status", "battery", "runtime", "load", "power"],
  service: ["status", "response", "uptime", "cert_days"],
  proxy: ["status", "hosts", "requests", "version"],
  backup: ["last", "last_attempt", "next", "state"],
  certificate: ["expiry"],
};
// Readings named by a string the panel already has
const HOMELAB_ROLE_KEYS = { cpu: "cpu", ram: "ram", disk: "disk", battery: "battery", load: "load", power: "power", runtime: "runtime", last: "last", next: "next" };
// The domains an entity chosen for a reading may come from
const HOMELAB_PICK_DOMAINS = ["sensor", "binary_sensor", "update", "switch", "button"];

export const homelabRoleLabel = (t, role) => t(HOMELAB_ROLE_KEYS[role] || `role_${role}`);

/** The devices of the editor: the top-level ones (a disk or a guest follows its device), sorted by name. */
export const homelabEditorDevices = (inv) =>
  (inv?.devices || []).filter((d) => !d.parent && HOMELAB_EDIT_ROLES[d.kind]).sort((a, b) => a.name.localeCompare(b.name));

const homelabEdited = (d) => Object.keys(d.chosen || {}).length + Number(!!d.collapse_disks);

export const homelabDevicesCard = (inv, ui, c) => {
  const { t } = c;
  const all = homelabEditorDevices(inv);
  const kinds = Object.keys(HOMELAB_EDIT_ROLES).filter((k) => all.some((d) => d.kind === k));
  const filter = ui.filter || "all";
  const match = (d) => filter === "all" || (filter === "edited" ? homelabEdited(d) || d.added : filter === "hidden" ? d.hidden : d.kind === filter);
  const pill = (key, label) => `<button class="chip${filter === key ? " on" : ""}" data-dvfilter="${key}" aria-pressed="${filter === key}">${homelabEsc(label)}</button>`;
  const edited = all.filter((d) => homelabEdited(d) || d.added).length;
  const hidden = all.filter((d) => d.hidden).length;
  const pills = [
    pill("all", t("dev_all", { n: all.length })),
    ...kinds.map((k) => pill(k, `${t(`kind_${k}`)} ${all.filter((d) => d.kind === k).length}`)),
    edited ? pill("edited", t("dev_edited", { n: edited })) : "",
    hidden ? pill("hidden", t("dev_hidden_n", { n: hidden })) : "",
  ].join("");
  const sel = all.find((d) => d.id === ui.sel) || null;
  const rows = all
    .filter(match)
    .map((d) => {
      const n = homelabEdited(d);
      const badge = d.hidden ? `<span class="chip">${homelabEsc(t("dev_hidden"))}</span>` : d.added ? `<span class="chip ok">${homelabEsc(t("dev_added"))}</span>` : n ? `<span class="chip accent">${homelabEsc(t("dev_n_edited", { n }))}</span>` : "";
      const meta = [t(`kind_${d.kind}`), HOMELAB_PLATFORM_NAMES[d.platform] || d.platform].filter(Boolean).join(" · ");
      return `<button class="drow${d.id === ui.sel ? " on" : ""}${d.hidden ? " off" : ""}" data-dvsel="${homelabEsc(d.id)}"><span class="ddot"></span><span class="dname"><b>${homelabEsc(d.name)}</b><span class="k">${homelabEsc(meta)}</span></span>${badge}</button>`;
    })
    .join("");
  const detail = ui.adding ? homelabAddForm(inv, c) : sel ? homelabDeviceDetail(sel, c, ui.more) : `<div class="k dhint">${homelabEsc(t("dev_pick"))}</div>`;
  return `<div class="card devs"><h3>${homelabEsc(t("dev_title"))}<button class="btn accent" data-dvadd>${homelabEsc(`+ ${t("dev_add")}`)}</button></h3>
    <div class="dgrid"><div class="dlist"><div class="chips">${pills}</div><div class="drows">${rows}</div></div><div class="ddetail">${detail}</div></div>${homelabEntityList(c.hass)}</div>`;
};

// One datalist of the entities a reading can come from, shared by every field. Built again only when the entity
// registry changes (a new hass.entities object), not on every render of the Settings tab.
let homelabEntityListCache = { key: null, html: "" };
const homelabEntityList = (hass) => {
  const key = hass?.entities || hass?.states;
  if (key && homelabEntityListCache.key === key) return homelabEntityListCache.html;
  const ids = Object.keys(hass?.states || {})
    .filter((id) => HOMELAB_PICK_DOMAINS.includes(id.split(".")[0]))
    .sort();
  const html = `<datalist id="hl-ents">${ids.map((id) => `<option value="${homelabEsc(id)}">${homelabEsc(hass.states[id]?.attributes?.friendly_name || "")}</option>`).join("")}</datalist>`;
  homelabEntityListCache = { key, html };
  return html;
};

// What only a Synology NAS can be given beside its readings: folded, most need none of it
const HOMELAB_SYNOLOGY_ROLES = ["community_packages_entity", "arc_loader", "arc_control", "wake_entity", "online_entity"];

const homelabDeviceDetail = (d, c, more) => {
  const { t } = c;
  const synology = d.kind === "nas" && d.platform === "synology_dsm";
  const fold = d.kind === "nas"
    ? `<label class="set"><span>${homelabEsc(t("collapse_disks"))}</span><input type="checkbox" data-dvfold ${d.collapse_disks ? "checked" : ""}></label>`
    : "";
  const fields = (roles) => roles
    .map((role) => {
      const chosen = d.chosen?.[role] || "";
      const auto = d.auto?.[role];
      const label = homelabRoleLabel(t, role);
      const ph = `${t("dev_auto")} — ${auto || t("dev_none")}`;
      const reset = chosen ? `<button class="btn" data-dvreset="${role}">${homelabEsc(t("dev_reset"))}</button>` : "";
      return `<label class="dfield"><span class="k">${homelabEsc(label)}</span><input class="${chosen ? "chosen" : ""}" list="hl-ents" data-dvrole="${role}" value="${homelabEsc(chosen)}" placeholder="${homelabEsc(ph)}" aria-label="${homelabEsc(label)}" spellcheck="false" autocomplete="off"></label>${reset || "<span></span>"}`;
    })
    .join("");
  const set = HOMELAB_SYNOLOGY_ROLES.filter((role) => d.chosen?.[role]).length;
  const options = synology
    ? `<button class="dmore" data-dvmore aria-expanded="${!!more}"><span class="dchev"></span><span class="dsub">${homelabEsc(t("dev_synology"))}</span>${set ? `<span class="chip accent">${homelabEsc(t("dev_n_edited", { n: set }))}</span>` : ""}</button>${more ? `<div class="dfields">${fields(HOMELAB_SYNOLOGY_ROLES)}</div>` : ""}`
    : "";
  const how = d.added ? t("dev_added_by_hand") : t("dev_found");
  const remove = d.added ? `<button class="btn danger" data-dvremove>${homelabEsc(t("dev_remove"))}</button>` : "";
  return `<div class="dhead"><div><b class="dtitle">${homelabEsc(d.name)}</b><div class="k">${homelabEsc(`${t(`kind_${d.kind}`)} · ${how}`)}</div></div>
    <label class="set dshow"><span>${homelabEsc(t("dev_show"))}</span><input type="checkbox" data-dvhide ${d.hidden ? "" : "checked"}></label></div>
    ${fold}<div class="dsub">${homelabEsc(t("dev_readings"))}</div><div class="dfields">${fields(HOMELAB_EDIT_ROLES[d.kind] || [])}</div>${options}
    <div class="dfoot"><span class="k">${homelabEsc(t("dev_hint"))}</span>${remove}</div>`;
};

const homelabAddForm = (inv, c) => {
  const { t, hass } = c;
  const taken = new Set((inv?.devices || []).map((d) => d.id));
  const devices = Object.entries(hass?.devices || {})
    .filter(([id, dev]) => !taken.has(id) && dev?.entry_type !== "service")
    .map(([id, dev]) => [id, dev.name_by_user || dev.name || id])
    .sort((a, b) => String(a[1]).localeCompare(String(b[1])));
  const kinds = (inv?.addable || []).map((k) => `<option value="${k}">${homelabEsc(t(`kind_${k}`))}</option>`).join("");
  return `<div class="dhead"><b class="dtitle">${homelabEsc(t("dev_add_title"))}</b></div>
    <div class="dfields add"><label class="dfield"><span class="k">${homelabEsc(t("dev_device"))}</span><select data-dvnew="device">${devices.map(([id, name]) => `<option value="${homelabEsc(id)}">${homelabEsc(name)}</option>`).join("")}</select></label><span></span>
    <label class="dfield"><span class="k">${homelabEsc(t("dev_kind"))}</span><select data-dvnew="kind">${kinds}</select></label><span></span></div>
    <div class="dfoot"><button class="btn" data-dvcancel>${homelabEsc(t("cancel"))}</button><button class="btn accent" data-dvaddgo ${devices.length ? "" : "disabled"}>${homelabEsc(t("dev_add_go"))}</button></div>`;
};
