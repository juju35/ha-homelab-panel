/*
 * Homelab panel for Home Assistant
 * https://github.com/juju35/ha-homelab-panel
 *
 * A sidebar panel over the homelab integrations: Proxmox VE hosts and machines, Docker containers (Dockhand,
 * Monitor Docker, Portainer), one or several NAS (UGREEN, Synology DSM, QNAP, Unraid, SNMP Device), UPS (NUT, apcupsd, SNMP Device), Uptime Kuma
 * monitors, the reverse proxy, Home Assistant's backups and certificates. It reads the states of their entities and
 * acts by pressing their buttons or turning their switches; the integration's own command (homelab_panel/inventory)
 * only says which entity is which. The cards' illustrated header as its top bar (the Proxmox rack, the NAS and the
 * UPS standing on the floor, night with a dark theme), pill tabs under it, Settings last.
 * The panel is for administrators only (registered with require_admin, its commands too).
 * English is built in; the other languages are loaded on demand from /homelab_panel/i18n/<lang>.json.
 */

export const HOMELAB_PANEL_VERSION = "3.2.0";
export const HOMELAB_TABS = ["overview", "hosts", "containers", "storage", "resources", "services", "proxy", "certificates", "backups", "power", "applications", "network", "signins", "settings"];
export const HOMELAB_SOURCES = ["proxmox", "docker", "nas", "ups", "services", "proxy", "backups", "certificates"];
// The integrations' own names, not translated
export const HOMELAB_PLATFORM_NAMES = {
  proxmoxve: "Proxmox VE",
  proxmoxve_custom: "Proxmox VE",
  proxmox_sensors: "Proxmox Extended Sensors",
  dockhand: "Dockhand",
  monitor_docker: "Monitor Docker",
  portainer: "Portainer",
  arcane: "Arcane",
  komodo: "Komodo",
  ugreen: "UGREEN",
  synology_dsm: "Synology DSM",
  qnap: "QNAP",
  omv: "OpenMediaVault",
  openmediavault: "OpenMediaVault",
  glances: "Glances",
  snmp_device: "SNMP Device",
  unraid: "Unraid",
  unraid_management_agent: "Unraid Management Agent",
  nut: "NUT",
  apcupsd: "apcupsd",
  uptime_kuma: "Uptime Kuma",
  reverse_proxy: "Reverse Proxy",
  backup: "Home Assistant",
  cert_expiry: "Certificate Expiry",
};
export const HOMELAB_LANGS = ["en", "fr", "de", "es", "it", "nl", "pt", "pl", "sr", "sr-Latn", "ro", "da", "sv", "bg", "ru", "uk", "hu", "sk", "cs", "sl", "lv", "el"];

export const HOMELAB_EN = {
  router_wan: "WAN sensor",
  router_ports: "Expected port sensors (comma-separated)",
  router_show_ip: "Show WAN IP",
  router_temp: "Router temperature warning (°C)",
  backup_source: "Backup source",
  backup_vm: "VM backup timestamp",
  backup_vm_status: "VM backup succeeded (optional)",
  backup_hours: "Maximum age (hours)",
  both: "Both",
  auto_mode: "Automatic",
  title: "Homelab",
  tab_overview: "Overview",
  tab_uptime: "Availability",
  tab_apps: "Applications",
  tab_network: "Network",
  view_summary: "Summary",
  view_detail: "Details",
  tab_hosts: "Hosts",
  tab_containers: "Containers",
  tab_storage: "Storage",
  tab_services: "Services",
  tab_backups: "Backups",
  tab_signins: "Sign-ins",
  tab_settings: "Settings",
  refresh: "Refresh",
  loading: "Loading…",
  denied: "This panel is for administrators only.",
  error: "Error: {error}",
  retry: "Retry",
  nothing: "No homelab integration found yet. Add Proxmox VE, a Docker, NAS or UPS integration, Uptime Kuma or Certificate Expiry: this panel shows what they offer.",
  pill_ok: "All good",
  pill_alerts: "Alerts: {n}",
  k_hosts: "Proxmox hosts",
  k_containers: "Containers",
  k_nas: "NAS",
  k_ups: "UPS",
  k_services: "Services",
  k_certs: "Certificates",
  online: "online",
  offline: "offline",
  all_running: "all running",
  stopped_n: "stopped: {n}",
  healthy: "healthy",
  attention: "needs attention",
  on_mains: "on mains",
  on_battery: "on battery",
  up_n: "up: {n}",
  down_n: "down: {n}",
  expiring_n: "expiring soon: {n}",
  none_expiring: "none expiring soon",
  hosts: "Hosts",
  guests_running: "Running VMs: {vms} · LXC: {lxc}",
  cpu: "CPU",
  ram: "RAM",
  disk: "Disk",
  temp: "Temp.",
  up_for: "up {time}",
  watch: "Containers to watch",
  all_fine: "Every container is running.",
  st_running: "running",
  st_stopped: "stopped",
  update_available: "update available",
  updates_n: "Image updates: {n}",
  start: "Start",
  restart: "Restart",
  stop: "Stop",
  confirm: "{action} {name}?",
  cancel: "Cancel",
  storage: "Storage",
  nas_n: "NAS: {n}",
  disks_n: "Disks: {n}",
  volumes: "Volumes",
  smart_ok: "SMART OK",
  smart_warn: "SMART warning",
  hot: "hot",
  ups: "UPS",
  battery: "Battery",
  load: "Load",
  power: "Power",
  runtime: "Runtime",
  battery_test: "Battery test",
  backups: "Backups",
  last: "Last",
  next: "Next",
  never: "never",
  late: "late",
  failed: "failed",
  ok: "OK",
  services: "Services",
  svc_up: "up",
  svc_down: "down",
  svc_pending: "pending",
  svc_maintenance: "maintenance",
  more_up: "+ {n} more up",
  proxy: "Reverse proxy",
  proxy_hosts: "Hosts: {n}",
  certificates: "Certificates",
  in_days: "in {n} days",
  expired: "expired",
  today: "today",
  ago_min: "{n} min ago",
  ago_h: "{n} h ago",
  ago_d: "{n} days ago",
  t_days: "{n} days",
  t_hours: "{n} h",
  t_min: "{n} min",
  vms_lxc: "Virtual machines and LXC containers",
  col_name: "Name",
  col_type: "Type",
  col_host: "Host",
  col_state: "State",
  col_image: "Image",
  vm: "VM",
  lxc: "LXC",
  empty_hosts: "No Proxmox VE host.",
  empty_containers: "No container.",
  empty_storage: "No NAS.",
  empty_services: "No monitored service.",
  empty_backups: "No backup.",
  filter_all: "All: {n}",
  filter_stopped: "Stopped: {n}",
  filter_updates: "Updates: {n}",
  sources: "Sources",
  src_loaded: "connected",
  src_not_loaded: "not loaded",
  src_missing: "not set up",
  src_entities: "entities: {n}",
  src_proxmox: "Proxmox VE",
  src_docker: "Docker",
  src_nas: "NAS",
  src_ups: "UPS",
  src_services: "Uptime Kuma",
  src_proxy: "Reverse proxy",
  src_backups: "Backups",
  src_certificates: "Certificates",
  options: "Options",
  set_confirm: "Confirm before restarting or stopping",
  set_show_stopped: "Show stopped machines and containers",
  set_cert_days: "Warn about certificates expiring within (days)",
  set_disk_temp: "Warn about disks above (°C)",
  phone_header: "Header on phones",
  phone_normal: "Normal",
  phone_tall: "Tall",
  system: "System",
  net_down: "Download",
  net_up: "Upload",
  fans: "Fans",
  rpm: "{n} rpm",
  shutdown: "Shut down",
  update_os: "Update available",
  hours_on: "{n} h on",
  stacks: "Stacks",
  images: "Images",
  networks: "Networks",
  updates: "Updates",
  search: "Search",
  sort_name: "Name",
  only_problems: "Needing attention",
  unhealthy: "unhealthy",
  install: "Update",
  deploy: "Deploy",
  alerts: "Alerts",
  sync_error: "sync error",
  containers_n: "containers: {n}",
  no_problem: "Nothing needs attention.",
  dismiss: "Dismiss",
  close: "Close",
  restore: "Restore",
  ignored_n: "Dismissed: {n}",
  host_updates_n: "Updates: {n}",
  bk_ok: "Up to date",
  bk_late: "Late",
  bk_failed: "Failed",
  bk_running: "Running",
  bk_unknown: "No backup yet",
  back_up: "Back up",
  newest: "Newest backup",
  total_size: "Total size",
  in_time: "in {time}",
  guests_n: "VMs and LXC running: {n}",
  running_of: "{running} / {total} running",
  cert_in: "certificate expires in {n} days",
  review: "Review",
  needs_attention: "Needs attention",
  resources: "Resources",
  last_24h: "last 24 h",
  rs_fullest: "Fullest file system",
  rs_no_answer: "Glances does not answer",
  rs_terminal: "Terminal",
  rs_fs: "File systems",
  rs_io: "Disk I/O",
  rs_read: "Read",
  rs_write: "Write",
  rs_sensors: "Sensors",
  rs_tasks: "Processes",
  rs_total: "total",
  rs_sleeping: "sleeping",
  rs_threads: "threads",
  more_n: "+ {n} more",
  backups_power: "Backups, power and certificates",
  dev_title: "Devices",
  dev_add: "Add",
  dev_all: "All: {n}",
  dev_edited: "Edited: {n}",
  dev_hidden_n: "Hidden: {n}",
  dev_hidden: "hidden",
  dev_added: "added",
  dev_n_edited: "edited: {n}",
  dev_found: "found automatically",
  dev_added_by_hand: "added by hand",
  dev_show: "Show in the panel",
  dev_readings: "Readings",
  dev_auto: "Automatic",
  dev_none: "none found",
  dev_reset: "Reset",
  dev_synology: "Synology options",
  dev_remove: "Remove",
  dev_pick: "Pick a device to choose what the panel shows of it.",
  dev_hint: "An entity typed in replaces the one found; Reset goes back to it.",
  dev_add_title: "Add a device",
  dev_device: "Device",
  dev_kind: "Shown as",
  dev_add_go: "Add",
  kind_host: "Host",
  kind_nas: "NAS",
  kind_docker_host: "Docker host",
  kind_container: "Container",
  kind_ups: "UPS",
  kind_service: "Service",
  kind_proxy: "Reverse proxy",
  kind_backup: "Backup",
  kind_certificate: "Certificate",
  sso_logins: "Sign-ins over 24 h",
  sso_failures: "Failures over 24 h",
  sso_sessions: "Active sessions",
  sso_users: "Users signed in",
  sso_hours: "Last 24 hours",
  sso_ok: "successful",
  sso_ko: "failed",
  sso_banned: "blocked",
  sso_night: "night",
  sso_failed: "Failures",
  sso_none: "No failed sign-in.",
  sso_no_sessions: "No active session.",
  sso_sessions_denied: "The token may not list the sessions.",
  sso_unknown: "unknown account",
  sso_no_name: "no name",
  sso_local: "local network",
  sso_internet: "Internet",
  sso_then_ok: "then signed in",
  sso_tries: "Attempts: {n}",
  sso_accounts: "Accounts: {n}",
  sso_apps: "By application",
  sso_opened: "opened: {n}",
  sso_no_app: "No application opened.",
  sso_alert: "Failed sign-ins: {n}",
  sso_first: "Password",
  sso_second: "Second factor",
  sso_counts_title: "Authelia only publishes counters",
  sso_counts_note: "No user name, IP address or session: only the totals are shown.",
  sso_since: "Counted since {date}.",
  sso_partial: "Too many events to read them all: the counts are a minimum.",
  sso_err_cannot_connect: "no answer from its address.",
  sso_err_invalid_auth: "the token was refused.",
  sso_err_not_authelia: "this address does not give Authelia's metrics.",
  sso_err_hint: "Check it in Settings → Devices & services → Homelab Panel → Configure.",
  role_status: "Status",
  role_temperature: "Temperature",
  role_uptime: "Uptime",
  role_community_packages_entity: "Community catalog sensor",
  role_arc_loader: "Arc Loader",
  role_arc_control: "Arc Control",
  role_wake_entity: "Wake-on-LAN target (button or switch)",
  role_online_entity: "NAS online status (optional)",
  collapse_disks: "Start with disks collapsed",
  role_update: "Update",
  role_updates: "Updates count",
  role_volume: "Volume used (%)",
  role_volume_used: "Volume used",
  role_volume_total: "Volume size",
  role_running: "Running containers",
  role_stopped: "Stopped containers",
  role_total: "All containers",
  role_version: "Version",
  role_image: "Image",
  role_response: "Response time",
  role_cert_days: "Certificate days left",
  role_hosts: "Hosts",
  role_requests: "Requests",
  role_last_attempt: "Last attempt",
  role_state: "State",
  role_expiry: "Expiry",
};

/** HTML-escaped text: every value read from a state or a registry goes through it. */
export const homelabEsc = (v) =>
  String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

/** The language: the full code if a file exists for it, else its base, else English. */
export const homelabLang = (code) => {
  const c = String(code || "en");
  if (HOMELAB_LANGS.includes(c)) return c;
  const base = c.split("-")[0];
  return HOMELAB_LANGS.includes(base) ? base : "en";
};

const homelabStringCache = new Map();
/**
 * The strings of a language (English filled in for a missing key), loaded once from /homelab_panel/i18n/ with the
 * version: the files are cached for long, so an update must not show an older one.
 */
export const homelabLoadStrings = async (lang) => {
  if (lang === "en") return HOMELAB_EN;
  if (!homelabStringCache.has(lang))
    homelabStringCache.set(
      lang,
      fetch(`/homelab_panel/i18n/${lang}.json?v=${HOMELAB_PANEL_VERSION}`)
        .then((r) => (r.ok ? r.json() : {}))
        .catch(() => ({}))
        .then((s) => ({ ...HOMELAB_EN, ...s })),
    );
  return homelabStringCache.get(lang);
};

/** A string with its {placeholders} filled in. */
export const homelabT = (strings, key, vars = {}) =>
  String((strings || HOMELAB_EN)[key] ?? HOMELAB_EN[key] ?? key).replace(/\{(\w+)\}/g, (m, k) => (k in vars ? vars[k] : m));

const HOMELAB_NO_VALUE = new Set(["unknown", "unavailable", "", "none", "None"]);
/** The state object of an entity, or null. */
export const homelabState = (hass, id) => (id && hass?.states?.[id]) || null;
/** The state of an entity when it has one (not unknown / unavailable), else null. */
export const homelabValue = (hass, id) => {
  const s = homelabState(hass, id);
  return s && !HOMELAB_NO_VALUE.has(s.state) ? s.state : null;
};
/** The numeric state of an entity, or null. */
export const homelabNum = (hass, id) => {
  const v = homelabValue(hass, id);
  const n = v === null ? Number.NaN : Number.parseFloat(v);
  return Number.isFinite(n) ? n : null;
};
/** A state read as on / off: binary sensors and switches, and the usual words of status sensors. */
export const homelabOn = (hass, id) => {
  const v = homelabValue(hass, id);
  if (v === null) return null;
  const s = v.toLowerCase();
  if (/^(on|online|running|up|healthy|ok|normal|good|true|1|active|started|home)$/.test(s)) return true;
  if (/^(off|offline|stopped|down|exited|dead|paused|false|0|inactive|error|failed|crashed|unhealthy)$/.test(s)) return false;
  return null;
};

// The binary sensor classes whose on state is the problem (Synology DSM's security status is a safety sensor): off is
// the healthy state (#32); and those whose on state is the healthy one (connected, running, powered)
const HOMELAB_ON_IS_PROBLEM = new Set(["problem", "safety", "battery", "carbon_monoxide", "cold", "gas", "heat", "moisture", "smoke", "tamper", "update"]);
const HOMELAB_ON_IS_HEALTHY = new Set(["connectivity", "running", "power", "plug"]);
/** A binary sensor read as health: true (healthy), false (a problem), null when it is no binary sensor or has no state.
 * Without a class that tells, on and off are both healthy, as the panel always read them. */
export const homelabBinaryHealthy = (hass, id) => {
  if (!id?.startsWith("binary_sensor.")) return null;
  const on = homelabOn(hass, id);
  if (on === null) return null;
  const cls = homelabState(hass, id)?.attributes?.device_class;
  if (HOMELAB_ON_IS_PROBLEM.has(cls)) return !on;
  return HOMELAB_ON_IS_HEALTHY.has(cls) ? on : true;
};
/** A percentage: the numeric state of a sensor in %, or without a unit unless it is a load average; never a size (#32). */
export const homelabPctNum = (hass, id) => {
  const n = homelabNum(hass, id);
  if (n === null) return null;
  const unit = homelabState(hass, id)?.attributes?.unit_of_measurement;
  return unit === "%" || ((unit === undefined || unit === null || unit === "") && !/load/i.test(id)) ? n : null;
};

/** A number in the language's format, with at most `max` decimals. */
export const homelabFmt = (n, lang, max = 0) =>
  n === null || n === undefined || !Number.isFinite(n) ? "—" : new Intl.NumberFormat(lang, { maximumFractionDigits: max }).format(n);

/** A size in bytes as KB / MB / GB / TB (decimal units, as the NAS integrations report them). */
export const homelabBytes = (bytes, lang) => {
  if (bytes === null || bytes === undefined || !Number.isFinite(bytes)) return "—";
  const units = ["B", "KB", "MB", "GB", "TB", "PB"];
  let i = 0;
  let v = bytes;
  while (v >= 1000 && i < units.length - 1) {
    v /= 1000;
    i++;
  }
  return `${homelabFmt(v, lang, v < 10 && i ? 1 : 0)} ${units[i]}`;
};
// Units of a data size sensor, in bytes (decimal and binary prefixes, the way the integrations write them)
const HOMELAB_UNIT_BYTES = { B: 1, KB: 1e3, MB: 1e6, GB: 1e9, TB: 1e12, PB: 1e15, KIB: 1024, MIB: 1024 ** 2, GIB: 1024 ** 3, TIB: 1024 ** 4 };
/** A data size sensor in bytes, from its unit (GB, TiB…), or null. */
export const homelabBytesOf = (hass, id) => {
  const n = homelabNum(hass, id);
  if (n === null) return null;
  const unit = String(homelabState(hass, id)?.attributes?.unit_of_measurement || "B").toUpperCase();
  return n * (HOMELAB_UNIT_BYTES[unit] ?? 1);
};

/** A duration in seconds, in its largest unit ("12 days", "5 h", "3 min"). */
export const homelabDuration = (seconds, strings) => {
  if (seconds === null || !Number.isFinite(seconds)) return "—";
  if (seconds >= 2 * 86400) return homelabT(strings, "t_days", { n: Math.floor(seconds / 86400) });
  if (seconds >= 3600) return homelabT(strings, "t_hours", { n: Math.floor(seconds / 3600) });
  return homelabT(strings, "t_min", { n: Math.max(1, Math.round(seconds / 60)) });
};

/** Seconds since a timestamp state (or an uptime given in seconds), or null. */
export const homelabSince = (hass, id, now = Date.now()) => {
  const v = homelabValue(hass, id);
  if (v === null) return null;
  const unit = homelabState(hass, id)?.attributes?.unit_of_measurement;
  const n = Number.parseFloat(v);
  if (Number.isFinite(n) && /^\d+(\.\d+)?$/.test(v)) {
    const k = { s: 1, min: 60, h: 3600, d: 86400 }[unit] ?? 1;
    return n * k;
  }
  const t = Date.parse(v);
  return Number.isFinite(t) ? Math.max(0, (now - t) / 1000) : null;
};

/** "12 min ago", "3 h ago", "2 days ago" from seconds. */
export const homelabAgo = (seconds, strings) => {
  if (seconds === null) return homelabT(strings, "never");
  if (seconds < 3600) return homelabT(strings, "ago_min", { n: Math.max(1, Math.round(seconds / 60)) });
  if (seconds < 2 * 86400) return homelabT(strings, "ago_h", { n: Math.round(seconds / 3600) });
  return homelabT(strings, "ago_d", { n: Math.floor(seconds / 86400) });
};

/** Whole days until a timestamp state (negative once past), or null. */
export const homelabDaysUntil = (hass, id, now = Date.now()) => {
  const v = homelabValue(hass, id);
  const t = v === null ? Number.NaN : Date.parse(v);
  return Number.isFinite(t) ? Math.floor((t - now) / 86400e3) : null;
};

/** A status pill: the label in full, or only its dot when `dot` (never cut). */
export const homelabPill = (label, level, dot = false) =>
  `<span class="pill ${level}"${dot ? ` title="${homelabEsc(label)}" aria-label="${homelabEsc(label)}"` : ""}><i></i>${dot ? "" : homelabEsc(label)}</span>`;

/** A bar of a percentage, its colour from the thresholds. */
export const homelabBar = (pct, warn = 75, crit = 90) => {
  const p = pct === null || !Number.isFinite(pct) ? 0 : Math.max(0, Math.min(100, pct));
  const lvl = pct === null ? "na" : p >= crit ? "crit" : p >= warn ? "warn" : "ok";
  return `<span class="bar ${lvl}"><i style="width:${p.toFixed(1)}%"></i></span>`;
};
