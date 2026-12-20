import { HOMELAB_DOCKER_SOURCES } from "./detail.js";

// Each module registers its own private card and editor on first use.
export const homelabModules = (hass, model, settings, box) => {
  const sources = settings?.sources;
  const enabled = key => !sources || sources.includes(key);
  const platforms = new Set(Object.values(hass.entities || {}).map(e => e?.platform));
  const has = names => names.split(" ").some(name => platforms.has(name));
  const apps = [];
  if (globalThis.customElements?.get("system-hub-card")) apps.push(["system-hub",null,{module:"system"}]);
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

export const homelabMount = async (target, spec, panel) => {
  const [name, field, defaults] = spec;

  try {
    const native = name==="system-hub";
    const mod = native ? null : await import(`/homelab_panel/modules/${name}.js?v=2.0.0`);
    if (!target.isConnected) return;
    if (name === "docker") mod.registerArcane(HOMELAB_DOCKER_SOURCES.arcane);
    const hass = panel._moduleHass();
    const pve = name === "proxmox-panel";
    const tag = (native ? "" : "hl2-") + name + (pve ? "" : "-card");
    if (!customElements.get(tag)) throw Error(tag);
    const ids = name === "reverse-proxy"
      ? [...new Set(Object.values(hass.entities || {}).filter(e=>e?.platform==="reverse_proxy").map(e=>e.device_id).filter(Boolean))]
      : field ? mod.instances(hass).map(x=>x.value) : [];
    target.replaceChildren();
    for (const id of ids.length ? ids : [null]) {
      const row = document.createElement("section");
      const card = document.createElement(tag);
      row.append(card);
      if (!pve) {
        const key = JSON.stringify(["homelab-v2",hass.user?.id,tag,id]);
        const base = {type:"custom:"+name+"-card", ...defaults, ...(id ? {[field]:id} : {})};
        let config = base;
        try { config = {...base,...JSON.parse(localStorage.getItem(key))}; card.setConfig(config); }
        catch { config = base; card.setConfig(base); }
        if (customElements.get(tag+"-editor")) {
          const prefs = document.createElement("details");
          const title = document.createElement("summary");
          title.textContent = panel._t("card_customize");
          prefs.append(title);
          prefs.ontoggle = () => {
            if (!prefs.open || prefs.children.length>1) return;
            const form = document.createElement(tag+"-editor");
            const reset = document.createElement("button");
            reset.className = "btn";
            reset.textContent = panel._t("card_reset");
            form.hass = panel._moduleHass();
            form.setConfig(config);
            form.addEventListener("config-changed", event=>{
              event.stopPropagation();
              const next = {...event.detail.config, ...(id ? {[field]:id} : {})};
              card.setConfig(next);
              form.setConfig(next);
              localStorage.setItem(key,JSON.stringify(next));
            });
            reset.onclick = () => {
              localStorage.removeItem(key);
              card.setConfig(base);
              form.setConfig(base);
            };
            prefs.append(form,reset);
          };
          row.append(prefs);
        }
      }
      card.dataset.liveCard = "";
      target.append(row);
      card.hass = hass;
    }
  } catch (error) {
    target.textContent = name+" · "+error.message;
    target.classList.add("card","module-error");
  }
};
