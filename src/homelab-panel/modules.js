import { HOMELAB_PANEL_VERSION } from "./core.js";
import { HOMELAB_DOCKER_SOURCES } from "./detail.js";

// Tab contents are loaded on demand, using the Home Assistant registries.
export const homelabModules = (hass, model, settings, box) => {
  const sources = settings?.sources;
  const enabled = key => !sources || sources.includes(key);
  const platforms = new Set(Object.values(hass.entities || {}).map(e => e?.platform));
  const has = names => names.split(" ").some(name => platforms.has(name));
  const apps = [];
  if (hass.panels?.["system-hub"]) apps.push(["system"]);
  if (has("immich")) apps.push(["immich", "server"]);
  if (has("plex jellyfin emby sonarr radarr lidarr overseerr jellyseerr seerr tautulli sabnzbd")) apps.push(["media-server"]);
  if (has("transmission qbittorrent deluge")) apps.push(["seedbox", "client"]);
  const network = [];
  if (box || has("freebox livebox fritz bbox sfr_box sfr_box_plus vodafone_station swisscom sagemcom_fast huawei_lte zte_hyperbox starlink cable_modem_monitor")) network.push(["internet-box","box"]);
  if (has("firewalla_local opnsense pfsense unifi tplink_omada tplink_deco tplink_router mikrotik_router mikrotik_extended mikrotik asuswrt asusrouter netgear openwrt openwrt_ubus luci glinet glinet_router miwifi cudy_router eero linksys_velop ruckus_unleashed")) network.push(["router","device"]);
  if (has("adguard pi_hole technitiumdns")) network.push(["dns-filter","device"]);
  if (has("speedtestdotnet fastdotcom")) network.push(["speedtest"]);
  return {
    hosts: enabled("proxmox") && (model.hosts.length || has("proxmoxve proxmoxve_custom proxmox_sensors")) && [["proxmox-panel"]],
    containers: enabled("docker") && (model.containers.length || model.dockerHosts.length || has("monitor_docker arcane portainer dockhand")) && [["docker","environment",{show_containers:true,expand_containers:true,expand_stacks:true}]],
    storage: enabled("nas") && (model.nas.length || has("asustor")) && [["nas","nas"]],
    services: enabled("services") && (model.services.length || has("uptime_kuma ping healthchecksio")) && [["uptime"]],
    proxy: enabled("proxy") && (model.proxies.length || has("reverse_proxy")) && [["reverse-proxy","device"]],
    certificates: enabled("certificates") && (model.certificates.length || has("cert_expiry whois dnsip")) && [["certificate",null,{warning_days:model.certDays,critical_days:Math.min(7,model.certDays)}]],
    power: enabled("ups") && (model.ups.length || has("nut apcupsd")) && [["ups","device",{history_days:30}]],
    backups: enabled("backups") && [["backup",null,{max_age:settings?.backup_hours || 26}]],
    applications: apps,
    network,
  };
};

// Shared typography and separators within the isolated views.
let sectionSheet;
function styleSection(view) {
  const root = view.shadowRoot;
  if (!root || !("adoptedStyleSheets" in root)) return;
  if (!sectionSheet) {
    sectionSheet = new CSSStyleSheet();
    sectionSheet.replaceSync(`
      article { color:var(--hl-text); }
      article .header { padding-inline:0; }
      article .content { padding-inline:0; }
      article :is(.item,.tile,.count-tile,.dtile,.stat,.ctrl,.disk,.speed,.cn,.ps,.box,.node) {
        background:transparent; box-shadow:none; border-radius:0; border-block-end:1px solid var(--hl-line);
      }
      article :is(.item,.disk,.ps,.ctrl,.cn,.tile,.count-tile)[role=button]:hover {
        background:var(--hl-accent-soft);
      }
      article :is(.header .name,.header .title) { font-size:18px; font-weight:650; }
    `);
  }
  root.adoptedStyleSheets = [...root.adoptedStyleSheets, sectionSheet];
}

// Each view owns its event handlers and history subscriptions. No Lovelace resource or editor is needed.
export const homelabMount = async (target, spec, panel) => {
  const [name, field, defaults] = spec;
  try {
    if (name === "system") {
      const link = document.createElement("a");
      link.href = "/system-hub";
      link.textContent = "Home Assistant · System Hub ↗";
      target.replaceChildren(link);
      return;
    }
    const mod = await import(`/homelab_panel/modules/${name}.js?v=${HOMELAB_PANEL_VERSION}`);
    if (!target.isConnected) return;
    if (name === "docker") mod.registerArcane(HOMELAB_DOCKER_SOURCES.arcane);
    const hass = panel._moduleHass();
    const pve = name === "proxmox-panel";
    const tag = pve ? "hl2-proxmox-panel" : `homelab-${name}-view`;
    if (!customElements.get(tag)) customElements.define(tag, mod.View);
    const ids = name === "reverse-proxy"
      ? [...new Set(Object.values(hass.entities || {}).filter(e=>e?.platform==="reverse_proxy").map(e=>e.device_id).filter(Boolean))]
      : field ? mod.instances(hass).map(x=>x.value) : [];
    const fragment = document.createDocumentFragment();
    for (const id of ids.length ? ids : [null]) {
      const view = document.createElement(tag);
      if (!pve) view.configure({ ...defaults, ...(id ? {[field]:id} : {}), illustration:false });
      if (!pve) styleSection(view);
      view.dataset.liveView = name;
      fragment.append(view);
    }
    target.replaceChildren(fragment);
    for (const view of target.children) view.hass = hass;
  } catch (error) {
    target.textContent = `${name} · ${error.message}`;
    target.classList.add("module-error");
  }
};
