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
  if (has("speedtestdotnet speedtest_tracker ookla_speedtest fastdotcom iperf3")) network.push(["speedtest"]);
  return {
    hosts: enabled("proxmox") && (model.hosts.length || has("proxmoxve proxmoxve_custom proxmox_sensors")) && [["proxmox-panel"]],
    containers: enabled("docker") && (model.containers.length || model.dockerHosts.length || has("monitor_docker arcane portainer dockhand")) && [["docker","environment",{show_containers:true,expand_containers:true,expand_stacks:true}]],
    storage: enabled("nas") && (model.nas.length || has("asustor omv openmediavault")) && [["nas","nas"]],
    services: enabled("services") && (model.services.length || has("uptime_kuma ping healthchecksio")) && [["uptime"]],
    proxy: enabled("proxy") && (model.proxies.length || has("reverse_proxy")) && [["reverse-proxy","device"]],
    certificates: enabled("certificates") && (model.certificates.length || has("cert_expiry whois dnsip")) && [["certificate",null,{warning_days:model.certDays,critical_days:Math.min(7,model.certDays)}]],
    power: enabled("ups") && (model.ups.length || has("nut apcupsd")) && [["ups","device",{history_days:30}]],
    backups: enabled("backups") && [["backup",null,{max_age:settings?.backup_hours || 26}]],
    applications: apps,
    network,
  };
};

// The views are drawn as blocks of the panel.
let sectionSheet;
function styleSection(view) {
  const root = view.shadowRoot;
  if (!root || !("adoptedStyleSheets" in root)) return;
  if (!sectionSheet) {
    sectionSheet = new CSSStyleSheet();
    // Each view is a block of the panel, drawn like its .card blocks (background, radius, shadow).
    sectionSheet.replaceSync(`
      article { background:var(--hl-card,var(--card-background-color,#fff)); color:var(--hl-text,var(--primary-text-color));
        border-radius:20px; box-shadow:var(--hl-shadow,none); padding:4px; box-sizing:border-box; }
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
    if (name === "docker") mod.registerSources({ arcane: HOMELAB_DOCKER_SOURCES.arcane, komodo: HOMELAB_DOCKER_SOURCES.komodo });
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
