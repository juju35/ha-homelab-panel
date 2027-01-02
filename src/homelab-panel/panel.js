// The <homelab-panel> element: loads the inventory (homelab_panel/inventory), renders the header and the active tab
// from the states, and handles the buttons (tabs, filters, actions with their confirmation, settings).
import { homelabModules, homelabMount } from "./modules.js";
import { homelabMorph } from "./morph.js";
import { HOMELAB_TABS, homelabEsc, homelabLang, homelabLoadStrings, homelabPill, homelabT, HOMELAB_EN } from "./core.js";
import { HOMELAB_SSO_CSS, HOMELAB_SSO_NAMES, homelabSso, homelabSsoAlerts } from "./sso.js";
import { homelabRouter } from "./router.js";
import { homelabAlertKey, homelabModel } from "./model.js";
import { homelabScene, homelabSceneData, homelabSceneTop } from "./scene.js";
import { HOMELAB_SCENE_CSS } from "./scene-kit.js";
import { homelabDockerEnvs, homelabKomodoHass, homelabNasDetail } from "./detail.js";
import { homelabBackupState, homelabSelectBackups, homelabBackupSources } from "./backup.js";
import { homelabBackupsRich, homelabContainersRich, homelabHistoryIds, homelabOverviewHistoryIds, homelabOverviewRich, homelabStorageRich } from "./rich.js";
import { HOMELAB_DOCKER_SVG, HOMELAB_MDI_DOCKER, HOMELAB_MDI_HASS, HOMELAB_PVE_SVG, HOMELAB_UPS_SVG, homelabNasSvg, homelabSized, homelabUid } from "./drawings.js";
import { homelabDevicesCard } from "./devices.js";
import { HOMELAB_SERVERS_CSS, homelabOpenServer, homelabServerWatch, homelabServers, homelabServersTab } from "./servers.js";
import { HomelabTerminal } from "./terminal.js";
import { HOMELAB_STYLE } from "./styles.js";
import { homelabPanelFold } from "./fold.js";
import { HOMELAB_PHONE_CSS, homelabPhone } from "./phone.js";
import { homelabBackups, homelabContainers, homelabHosts, homelabOverview, homelabServices, homelabSettings, homelabStorage } from "./tabs.js";

// Contrast (ha-* charter: soft-shadowed cards): the cards stand out from the page and their rows from the cards, in a
// light theme (deeper soft shadow, rows tinted from the text colour) as in a dark one (cards raised a step with a thin
// edge). An adopted stylesheet, so it survives every render and comes after the panel's own styles.
const HA_PANEL_CONTRAST_CSS = `:host { --ha-card-box-shadow:0 1px 3px rgba(31,35,40,.10), 0 12px 30px rgba(47,111,222,.16); --secondary-background-color:color-mix(in srgb, var(--primary-text-color, #1f2328) 7%, var(--card-background-color, #fff)); --hl-tile:var(--secondary-background-color); --hl-shadow:var(--ha-card-box-shadow); }
:host(.contrast-dark) { --card-background-color:color-mix(in srgb, #fff 12%, var(--primary-background-color, #111)); --ha-card-background:var(--card-background-color); --secondary-background-color:color-mix(in srgb, #fff 19%, var(--primary-background-color, #111)); --ha-card-box-shadow:inset 0 0 0 1px rgba(255,255,255,.08), 0 10px 26px rgba(0,0,0,.45); }
.card { box-shadow:var(--ha-card-box-shadow); }`;

/** Applies the contrast stylesheet once the shadow root exists, and follows Home Assistant's dark mode. */
function haPanelContrast(el, hass) {
  el.classList?.toggle("contrast-dark", Boolean(hass?.themes?.darkMode));
  const root = el.shadowRoot;
  if (el._contrastSheet) return;
  if (!root) {
    // The shadow root comes with the first render: try again right after it
    setTimeout(() => el.shadowRoot && !el._contrastSheet && haPanelContrast(el, hass), 0);
    return;
  }
  try {
    const sheet = new CSSStyleSheet();
    sheet.replaceSync(HA_PANEL_CONTRAST_CSS);
    root.adoptedStyleSheets = [...root.adoptedStyleSheets, sheet];
    el._contrastSheet = sheet;
  } catch (_err) {
    // No constructable stylesheet (tests): the panel keeps its own styles
  }
}

const HOMELAB_ICON = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="3" y="3" width="18" height="7" rx="2"/><rect x="3" y="14" width="18" height="7" rx="2"/><path d="M7 6.5h.01M7 17.5h.01"/></svg>`;
const HOMELAB_REFRESH = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M20 11a8 8 0 1 0-2.3 5.7M20 4v7h-7"/></svg>`;

export class HomelabPanel extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._strings = HOMELAB_EN;
    this._filter = "all";
    this._sig = "";
    // Containers list of the rich view: search, sort (name, cpu, ram), only those needing attention
    this._ct = { query: "", sort: "name", problems: false };
    this._dev = { sel: null, filter: "all", adding: false };
    // Resources: the order of the machines, the one open (undefined: not chosen yet), and their curves
    this._rs = { sort: "watch", open: undefined };
    this._rsStats = {};
    this._rsAt = {};
    // The curves of the tiles, and when each list of entities was asked for
    this._hist = {};
    this._histAt = new Map();
    this._watch = [];
    // Backups started from the panel: running until the source reports a newer one
    this._bkStarted = {};
    this.shadowRoot.addEventListener("click", (ev) => this._onClick(ev));
    this.shadowRoot.addEventListener("change", (ev) => this._onChange(ev));
    this.shadowRoot.addEventListener("input", (ev) => this._onInput(ev));
  }

  set hass(hass) {
    haPanelContrast(this, hass);
    const first = !this._hass;
    this._hass = hass;
    if (this._live) {
      const current = this._moduleHass();
      for (const view of this.shadowRoot.querySelectorAll("[data-live-view]")) view.hass = current;
    }
    const lang = this._lang();
    if (lang !== this._loadedLang) {
      this._loadedLang = lang;
      homelabLoadStrings(lang).then((s) => {
        this._strings = s;
        this._render(true);
      });
    }
    if (first) this._load();
    else {
      if (this._inv && (this._seen.entities !== hass.entities || this._seen.devices !== hass.devices)) this._readAgain();
      this._render();
    }
    this._seen = { entities: hass.entities, devices: hass.devices };
    this._menu();
  }

  /** Home Assistant is starting: its integrations are not all set up, most entities are unavailable. */
  get _starting() {
    return /^(NOT_RUNNING|STARTING)$/.test(this._hass?.config?.state || "");
  }

  /** The registries changed: the inventory is asked for again a moment later, once for several changes. */
  _readAgain(delay = 1500) {
    clearTimeout(this._again);
    this._again = setTimeout(async () => {
      if (this._starting) return this._readAgain(5000);
      for (const view of this.shadowRoot.querySelectorAll('[data-live-view="proxmox-panel"]')) view._load?.();
      try {
        const res = await this._hass.callWS({ type: "homelab_panel/inventory" });
        if (JSON.stringify(res) === JSON.stringify(this._inv)) return;
        this._inv = res;
        this._settings = res.settings || {};
      } catch (_) {
        return; // the last inventory stays
      }
      this._render(true);
    }, delay);
    this._again?.unref?.();
  }

  _moduleHass() {
    const hass = homelabKomodoHass(this._hass, this._inv?.komodo);
    if (!this._inv || !hass?.entities) return hass;
    const devices = this._inv.devices || [];
    if (this._filtered?.inventory !== this._inv || this._filtered?.registry !== hass.entities) {
      const hidden = new Set(devices.filter(d=>d.hidden).map(d=>d.id));
      for (const d of devices) if (hidden.has(d.parent)) hidden.add(d.id);
      // Glances runs on any machine: its devices that the panel does not show as a NAS stay out of the Storage tab
      const nas = new Set((this._inv.items || []).filter(i=>i.kind==="nas").map(i=>i.id));
      // So does SNMP Device, whose UPS are in the Power tab
      const known = new Set((this._inv.items || []).filter(i=>i.platform==="snmp_device").map(i=>i.id));
      const other = e => (e?.platform === "glances" && !nas.has(e.device_id)) || (e?.platform === "snmp_device" && !known.has(e.device_id));
      const skip = new Set(Object.keys(hass.entities).filter(id=>hidden.has("entity:"+id) || hidden.has(hass.entities[id]?.device_id) || other(hass.entities[id])));
      const entities = Object.fromEntries(Object.entries(hass.entities).filter(([id])=>!skip.has(id)));
      // The views find the devices of SNMP Device through the registry only: no need to copy every state at each update
      const gone = [...skip].filter(id=>hass.entities[id]?.platform !== "snmp_device");
      this._filtered = {inventory:this._inv,registry:hass.entities,entities,skip,gone};
    }
    const {entities,skip,gone} = this._filtered;
    if (!skip.size) return hass;
    if (!gone.length) return Object.create(hass,{entities:{value:entities}});
    const states = {...hass.states};
    for (const id of gone) delete states[id];
    return Object.create(hass,{entities:{value:entities},states:{value:states}});
  }

  get hass() {
    return this._hass;
  }

  set route(route) {
    // Home Assistant gives the route of the tab just opened here: already drawn
    const same = this._route && route?.path === this._route.path;
    if (!same) this._term?.close();
    this._route = route;
    if (!same) this._render(true);
  }

  set panel(panel) {
    this._panel = panel;
  }

  set narrow(narrow) {
    this._narrow = narrow;
    this._menu();
  }

  /** Home Assistant's menu button (shown on a narrow screen or with the sidebar hidden) needs hass and narrow. */
  _menu() {
    const menu = this.shadowRoot?.querySelector("ha-menu-button");
    if (!menu) return;
    menu.hass = this._hass;
    menu.narrow = this._narrow;
  }

  /** The language: the full code, then its base, then English. */
  _lang() {
    return homelabLang(this._hass?.locale?.language || this._hass?.language);
  }

  _t(key, vars) {
    return homelabT(this._strings, key, vars);
  }

  get _tab() {
    const tab = String(this._route?.path || "").replace(/^\//, "").split("/")[0];
    return HOMELAB_TABS.includes(tab) ? tab : "overview";
  }

  async _load() {
    this._loading = true;
    try {
      const res = await this._hass.callWS({ type: "homelab_panel/inventory" });
      this._inv = res;
      this._settings = res.settings || {};
      this._error = null;
      this._loadSso();
    } catch (err) {
      // A page already shown stays, with its last inventory
      if (this._inv && err?.code !== "unauthorized") this._toast(err);
      else this._error = err?.code === "unauthorized" ? "denied" : err?.message || String(err);
    }
    this._loading = false;
    // Asked for by hand: the detailed sections are put back too, and read their data again
    this._remount = true;
    this._render(true);
  }

  /** A failure, said the way Home Assistant does. */
  _toast(err) {
    this.dispatchEvent(new CustomEvent("hass-notification", { detail: { message: this._t("error", { error: err?.message || String(err) }) }, bubbles: true, composed: true }));
  }

  /** The sign-ins of the single sign-on provider: no entity changes with them, so they are asked for again. */
  async _loadSso() {
    if (!this._inv?.sso) return;
    try {
      const sso = await this._hass.callWS({ type: "homelab_panel/sso" });
      this._sso = sso?.provider ? sso : null;
    } catch (_) {
      // Home Assistant is restarting: the last answer stays, the next minutes ask again
      return;
    }
    // Detailed sections and a field being typed in are left alone: the next state change draws the pill again
    if (!this._live && this.shadowRoot.activeElement?.tagName !== "INPUT") this._render(true);
  }

  // The entities the panel reads: a render is needed only when one of them changes
  _signature() {
    const s = this._hass?.states || {};
    let sig = `${this._hass?.themes?.darkMode}|`;
    for (const item of this._inv?.items || []) for (const id of Object.values(item.entities || {})) sig += `${s[id]?.last_updated || ""}${s[id]?.state || ""};`;
    // The rich tabs read more entities than the inventory's roles: those of the last render
    for (const id of this._watch) sig += `${s[id]?.last_updated || ""}${s[id]?.state || ""};`;
    return sig;
  }

  _render(force = false) {
    // Under the terminal, the page is not seen: it is drawn again when the terminal closes
    if (!this._hass || this._term) return;
    // Home Assistant is starting: entities not back yet are no failures, the page stays as it was until it has started
    if (!force && this._inv && this._drawnTab && this._starting) return;
    const updateOnly = !force && this._live && this._registry === this._hass.entities && this._dark === this._hass.themes?.darkMode;
    if (this._registry !== this._hass.entities) force = true;
    this._registry = this._hass.entities;
    this._dark = this._hass.themes?.darkMode;
    if (!force) {
      // Never re-render under an input being typed in (Settings); the search keeps its text and its caret
      const typed = this.shadowRoot.activeElement;
      if (typed?.tagName === "INPUT" && !typed.dataset.ct) return;
      const sig = this._signature();
      if (sig === this._sig) return;
      this._sig = sig;
    } else this._sig = this._signature();
    const night = !!this._hass.themes?.darkMode;
    const t = (k, v) => this._t(k, v);
    const lang = this._lang();
    const m = homelabModel(this._inv, this._hass, this._settings);
    const box = homelabRouter(this._hass, this._settings || {});
    const ctx = {
      box, detail: this._detail,
      t,
      lang,
      strings: this._strings,
      filter: this._filter,
      hass: this._hass,
      items: this._inv?.items || [],
      hist: this._hist,
      now: Date.now(),
      diskTemp: this._settings?.disk_warning_temperature ?? 45,
      showStopped: this._settings?.show_stopped ?? true,
      showIgnored: !!this._showIgnored,
      sso: this._inv?.sso ? this._sso : null,
      ct: this._ct,
    };
    // Dockhand environments and Portainer endpoints the inventory keeps (a source left out in the settings is not shown)
    const hostIds = new Set(m.dockerHosts.map((d) => d.id));
    const envs = (homelabDockerEnvs(homelabKomodoHass(this._hass, this._inv?.komodo)) || []).filter((e) => hostIds.has(e.id));
    const bkSources = homelabSelectBackups(this._hass, homelabBackupSources(this._hass), this._settings || {});
    if (bkSources?.length) {
      m.alerts = m.alerts.filter((a) => a.kind !== "backup");
      for (const src of bkSources) {
        const status = homelabBackupState(this._hass, src, ctx.now, this._bkStarted?.[src.key]).status;
        if (["failed", "late"].includes(status) && !m.dismissed.has(homelabAlertKey("backup", src.name))) m.alerts.push({ kind: "backup", item: src });
      }
    }
    for (const alert of box?.alerts || []) if (!m.dismissed.has(homelabAlertKey("router", alert.id))) m.alerts.push({kind: alert.level === "crit" ? "host" : "router", item: alert});
    for (const a of homelabSsoAlerts(ctx.sso)) if (!m.dismissed.has(a.key)) m.alerts.push({ kind: "sso", item: a });
    // A tab with nothing to show is hidden once the inventory is known (overview and settings always stay)
    const has = {
      hosts: m.hosts.length || m.guests.length,
      containers: m.containers.length,
      storage: m.nas.length,
      services: m.services.length || m.proxies.length || m.certificates.length,
      backups: (!this._settings?.sources || this._settings.sources.includes("backups")) && (m.backups.length || m.hosts.some((h) => h.entities.last_backup) || !!bkSources?.length),
    };
    has.resources = this._inv?.servers?.length;
    const views = homelabModules(this._hass,m,this._settings,box);
    for (const [k,v] of Object.entries(views)) if (k !== "backups") has[k] = !!v?.length;
    has.signins = !!this._inv?.sso;
    const shownTabs = HOMELAB_TABS.filter(k => !(k in has) || has[k]);
    const labels = {hosts:"Proxmox", containers:"Docker", services:t("tab_uptime"),proxy:t("src_proxy"),certificates:t("src_certificates"),power:t("src_ups"),applications:t("tab_apps"),network:t("tab_network"),resources:t("resources")};
    const tab = shownTabs.includes(this._tab) ? this._tab : "overview";
    const detailed = views[tab]?.length && this._inv && !this._error && typeof document !== "undefined" && this._hass.entities;
    this._live = !!detailed && this._summary !== tab;
    const choice = detailed && ["hosts","storage","containers","services","backups"].includes(tab);
    const servers = tab === "resources" ? homelabServers(this._inv, this._hass, this._settings || {}, this._rs.sort, ctx.now) : [];
    // The machine opened at first stays open when another one needs attention later
    if (this._rs.open === undefined) this._rs.open = homelabOpenServer(servers, undefined)?.id;
    const server = homelabOpenServer(servers, this._rs.open);
    let body;
    if (this._error === "denied") body = `<div class="card empty">${homelabEsc(t("denied"))}</div>`;
    else if (this._error) body = `<div class="card empty">${homelabEsc(t("error", { error: this._error }))}<br><br><button class="btn accent" data-retry>${t("retry")}</button></div>`;
    else if (!this._inv) body = `<div class="card empty">${t("loading")}</div>`;
    else if (this._live) body = '<div class="hl-modules">'+views[tab].map(()=>'<div class="hl-slot">'+t("loading")+'</div>').join("")+'</div>';
    else if (!this._inv.configured && !box && !bkSources?.length && tab !== "settings") body = `<div class="card empty">${homelabEsc(t("nothing"))}</div>`;
    else
      body = {
        overview: () => (this._hass.entities ? homelabOverviewRich(m, ctx, envs, bkSources, this._bkStarted, this._planArt()) : homelabOverview(m, ctx)),
        hosts: () => homelabHosts(m, ctx),
        containers: () => {
          const rich = homelabContainersRich(ctx, envs);
          if (!rich) return homelabContainers(m, ctx);
          // Containers of Monitor Docker (no environment device) keep the table under the environments
          const rest = m.containers.filter((x) => x.platform === "monitor_docker");
          return rest.length ? `${rich}<div style="height:14px"></div>${homelabContainers({ ...m, containers: rest, shownContainers: m.shownContainers.filter((x) => x.platform === "monitor_docker") }, ctx)}` : rich;
        },
        storage: () => homelabStorageRich(m, ctx) ?? homelabStorage(m, ctx),
        resources: () => homelabServersTab(servers, this._rs, this._rsStats, ctx),
        services: () => homelabServices(m, ctx),
        backups: () => homelabBackupsRich(ctx, bkSources, this._bkStarted) ?? homelabBackups(m, ctx),
        signins: () => homelabSso(this._sso, ctx),
        settings: () => `${homelabSettings(this._inv, this._settings || {}, ctx)}<div style="height:14px"></div>${homelabDevicesCard(this._inv, this._dev, ctx)}`,
      }[tab]?.() || "";
    if (choice) body = `<div class="hl-mode"><button class="btn" data-mode="${tab}">${t(this._live ? "view_summary" : "view_detail")}</button></div>${body}`;
    this._watch = tab === "overview" && this._hass.entities ? [...this._watchIds(m, ctx, envs, "storage"), ...this._watchIds(m, ctx, envs, "containers"), ...(bkSources || []).flatMap((x) => [x.drive, ...Object.values(x.parts || {})]).filter(Boolean)] : tab === "storage" || tab === "containers" ? this._watchIds(m, ctx, envs, tab) : tab === "backups" && bkSources ? bkSources.flatMap((x) => [x.drive, ...Object.values(x.parts || {})]).filter(Boolean) : [];
    // The header's scene follows the players, the downloads and the proxy rules
    const followed = { applications: /^(plex|jellyfin|emby|transmission|qbittorrent|deluge)$/, proxy: /^reverse_proxy$/ }[tab];
    if (tab === "resources") {
      this._watch.push(...homelabServerWatch(this._inv, server?.id));
      if (server) this._loadServer(server);
    }
    if (followed) this._watch.push(...Object.values(this._hass.entities || {}).filter((e) => followed.test(e?.platform)).map((e) => e.entity_id));
    this._watch.push(...(box?.watch || []), ...(bkSources || []).flatMap((src) => src.watch || []));
    // The open UPS card shows its device's other sensors: they render it again too (#43)
    if (tab === "overview" && this._detail?.startsWith("ups:")) {
      const device = this._detail.slice(4);
      this._watch.push(...Object.values(this._hass.entities || {}).filter((e) => e?.device_id === device).map((e) => e.entity_id));
    }
    if (tab === "overview" && this._hass.entities) this._loadHistory(homelabOverviewHistoryIds(m, ctx, envs));
    if (!this._live && (tab === "storage" || tab === "containers")) this._loadHistory(homelabHistoryIds(tab === "storage" ? m : { nas: [] }, ctx, tab === "containers" ? envs : []));
    const alerts = m.alerts.length;
    const pill = this._inv ? homelabPill(alerts ? t("pill_alerts", { n: alerts }) : t("pill_ok"), alerts ? (m.alerts.some((a) => ["host", "service", "ups", "sso"].includes(a.kind)) ? "crit" : "warn") : "ok") : "";
    const phone = homelabPhone(this, this._settings?.phone_header);
    this._phoneWidth = phone.width;
    const drawn = this._inv ? homelabSceneData(tab, m, { hass: this._hass, views, sources: bkSources, started: this._bkStarted, sso: ctx.sso, box, servers, now: ctx.now }) : null;
    // Until the inventory is known, the scene of the settings: it says nothing of the homelab
    const scene = homelabScene({ tab: drawn ? tab : "settings", data: drawn || {}, width: phone.width, edge: phone.right, tall: phone.tall, night });
    if (updateOnly && this._live) {
      const status = this.shadowRoot.querySelector(".htext .htitle + *");
      if (status && pill !== this._pill) status.outerHTML = pill;
      this._pill = pill;
      const old = this.shadowRoot.querySelector(".banner .scene");
      if (old && scene !== this._scene) {
        old.outerHTML = scene;
        this._scene = scene;
        this._sceneTime();
      }
      return;
    }
    const names = [m.hosts.length && "Proxmox", m.containers.length && "Docker", m.nas.length && "NAS", this._inv?.servers?.length && "Glances", m.ups.length && "UPS", m.services.length && "Uptime Kuma", HOMELAB_SSO_NAMES[this._inv?.sso]].filter(Boolean).join(" · ");
    const tabs = shownTabs.map((k) => `<button data-tab="${k}" class="${k === tab ? "on" : ""}" role="tab" aria-selected="${k === tab}" ${k === tab ? 'aria-current="page"' : ""}>${homelabEsc(labels[k] || t(`tab_${k}`))}</button>`).join("");
    const html = `<style>${HOMELAB_STYLE}${HOMELAB_SSO_CSS}${tab === "resources" ? HOMELAB_SERVERS_CSS : ""}${HOMELAB_PHONE_CSS}${HOMELAB_SCENE_CSS}</style><div class="wrap${night ? " night" : ""}"><header class="banner" style="background:${homelabSceneTop(drawn ? tab : "settings", night)}">${scene}<div class="htext"><ha-menu-button></ha-menu-button><div class="hicon">${HOMELAB_ICON}</div><div class="htitle"><div class="n">${t("title")}</div><div class="s">${homelabEsc(names)}</div></div>${pill}</div><button class="hbtn" data-refresh${this._loading ? ' aria-busy="true"' : ""} aria-label="${homelabEsc(t("refresh"))}" title="${homelabEsc(t("refresh"))}">${HOMELAB_REFRESH}</button></header><nav class="tabs" role="tablist" aria-label="${homelabEsc(t("title"))}">${tabs}</nav><main>${body}</main>${this._confirm ? this._confirmHtml() : ""}</div>`;
    // The same page again (a sensor's last decimals, a state only read again): left as it is.
    if (!force && !this._live && html === this._drawn) return;
    this._drawn = html;
    this._pill = pill;
    // The same tab again: in place, the detailed sections left as they are when they are the same ones. Another tab,
    // other sections or data asked for again are written whole.
    const sections = this._live ? JSON.stringify(views[tab]) : "";
    const inPlace = this._drawnTab === tab && this._sections === sections && !(this._live && this._remount) && this.shadowRoot.querySelector(".banner");
    this._sections = sections;
    this._remount = false;
    if (inPlace) {
      this._drawInPlace(html, scene);
      if (this._live) this._mount(views[tab]);
      return;
    }
    const focus = this.shadowRoot.activeElement?.dataset?.ct;
    const caret = focus ? this.shadowRoot.activeElement.selectionStart : null;
    const other = this._drawnTab && this._drawnTab !== tab;
    // Another tab opens at its top, the bar unfolded
    const folded = !other && Boolean(this.hasAttribute?.("pf-folded"));
    if (other) globalThis.scrollTo?.(0, 0);
    // The detailed sections come back a moment after the page is drawn: it keeps its height until then, or the browser
    // would bring it back to its top. Not on another tab, which opens at its own height.
    const draw = (this._draw = {});
    if (this.style) this.style.minHeight = this._live && this._drawnTab === tab ? `${this.offsetHeight}px` : "";
    this._drawnTab = tab;
    this.shadowRoot.innerHTML = html;
    this._scene = scene;
    this._sceneTime();
    if (this._live) {
      void this._mount(views[tab]).then(() =>
        globalThis.requestAnimationFrame?.(() => {
          if (draw === this._draw && this.style) this.style.minHeight = "";
        }),
      );
    }
    const nav = this.shadowRoot.querySelector(".tabs");
    const selected = nav?.querySelector(".on");
    if (selected && nav.scrollWidth > nav.clientWidth) nav.scrollLeft = selected.offsetLeft - (nav.clientWidth-selected.offsetWidth)/2;
    this._attachFold(folded);
    this._menu();
    // The search field keeps its focus and caret across the render its typing asked for
    if (focus) {
      const input = this.shadowRoot.querySelector(`[data-ct="${focus}"]`);
      if (input) {
        input.focus();
        if (caret !== null) input.setSelectionRange(caret, caret);
      }
    }
  }

  /** The detailed sections put in their places, those already there kept. */
  _mount(sections) {
    return Promise.all([...this.shadowRoot.querySelectorAll(".hl-slot")].map((el, i) => homelabMount(el, sections[i], this)));
  }

  /** The page's nodes brought in line with the new markup; the scene is replaced, only when it changed. */
  _drawInPlace(html, scene) {
    const shown = this.shadowRoot.querySelector(".banner .scene");
    const time = shown?.style?.getPropertyValue("--t");
    homelabMorph(this.shadowRoot, html);
    const kept = this.shadowRoot.querySelector(".banner .scene");
    if (kept && scene !== this._scene) {
      kept.outerHTML = scene;
      this._sceneTime();
    } else if (time) kept?.style?.setProperty("--t", time);
    this._scene = scene;
    if (!this._fold) this._attachFold();
    this._menu();
  }

  /** The scene's animations go on from where they were in the one before (HOMELAB_SCENE_CSS). */
  _sceneTime() {
    this.shadowRoot.querySelector(".banner .scene")?.style?.setProperty("--t", `${-((Date.now() / 1000) % 3600).toFixed(2)}s`);
  }

  connectedCallback() {
    this._ssoTimer = setInterval(() => this._loadSso(), 120000);
    this._ssoTimer?.unref?.();
    if (!this._fold && this.shadowRoot?.querySelector?.(".banner")) this._attachFold();
    // A phone turned, a window resized: the header drawn again for its new width
    this._onResize = () => {
      if (this._phoneWidth && homelabPhone(this, this._settings?.phone_header).width !== this._phoneWidth) this._render(true);
    };
    globalThis.addEventListener?.("resize", this._onResize);
    this._onScroll = () => {
      this._y = globalThis.scrollY;
    };
    globalThis.addEventListener?.("scroll", this._onScroll, { passive: true });
    if (this._away) globalThis.scrollTo?.(0, this._away);
    this._away = 0;
  }

  disconnectedCallback() {
    this._term?.close();
    clearInterval(this._ssoTimer);
    globalThis.removeEventListener?.("resize", this._onResize);
    globalThis.removeEventListener?.("scroll", this._onScroll);
    // Home Assistant takes the panel out of a page left in the background for five minutes, then puts it back: back to
    // where it was scrolled
    this._away = globalThis.document?.hidden ? this._y : 0;
    this._fold?.detach();
    this._fold = null;
  }

  /**
   * The top bar folds on scroll into one sticky bar with the tabs as icon pills, as on the other ha-* panels (see
   * homelabPanelFold). Attached again after every render (the page is rewritten), folded straight away if it was.
   */
  _attachFold(folded = false) {
    this._fold?.detach();
    this._fold = homelabPanelFold(this, {
      top: ".banner",
      tabs: ".tabs",
      tab: "button[data-tab]",
      key: (b) => b.dataset.tab,
      icons: {
        overview: "mdi:view-dashboard-outline",
        hosts: "mdi:server",
        containers: "mdi:docker",
        storage: "mdi:nas",
        resources: "mdi:gauge",
        services: "mdi:web-check",
        proxy:"mdi:transit-connection-variant", certificates:"mdi:certificate", power:"mdi:power-plug", applications:"mdi:apps", network:"mdi:lan", signins:"mdi:account-key",
        backups: "mdi:backup-restore",
        settings: "mdi:cog",
      },
      name: ".banner .htitle .n",
      sub: ".banner .htitle .s",
      icon: ".banner .hicon",
      status: ".banner .htext .pill",
      acts: ".banner .hbtn",
      accent: "var(--hl-accent)",
      // The panel's icons are outlined (stroke): no fill in the folded bar
      css: '.pf-ic svg[fill="none"], .pf-acts svg[fill="none"] { fill:none; }',
      folded,
      menu: () => ({ hass: this._hass, narrow: this._narrow, show: true }),
    });
  }

  /** The plan's drawings: the cards' own (Proxmox rack, Docker whale, each NAS from its model, the UPS). */
  _planArt() {
    const fit = (svg, uid, h) => homelabUid(svg, uid).replace(/^<svg\b/, `<svg height="${h}" aria-hidden="true" focusable="false"`);
    const nasArt = (n, uid) => {
      const svg = homelabNasSvg(n.model, n.brand);
      const vb = svg.match(/viewBox="0 0 ([\d.]+) ([\d.]+)"/);
      return fit(svg, uid, vb && +vb[1] / +vb[2] > 2.2 ? 38 : 62);
    };
    return {
      pve: fit(HOMELAB_PVE_SVG, "pl-pve", 66),
      docker: `<span class="pwhale">${homelabSized(homelabUid(HOMELAB_DOCKER_SVG, "pl-dk"), "xMaxYMax slice")}</span>`,
      nas: (n) => nasArt(n, `pl-${String(n.id).replace(/\W/g, "")}`),
      // A Docker host: the machine it runs on when its name says so (Home Assistant, a NAS), with Docker's badge
      env: (env, nasList) => {
        const name = String(env.name || "").toLowerCase();
        const badge = `<span class="pbadge"><svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path fill="#1D63ED" d="${HOMELAB_MDI_DOCKER}"/></svg></span>`;
        if (/home\s*assistant|hass|\bha\b/.test(name))
          return `<span class="penv"><span class="phass"><svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path fill="#18BCF2" d="${HOMELAB_MDI_HASS}"/></svg></span>${badge}</span>`;
        const nas = nasList.find((n) => name && (name.includes(String(n.name).toLowerCase()) || String(n.name).toLowerCase().includes(name))) || (/nas|synology|ugreen|qnap|asustor|terramaster/.test(name) ? nasList[0] : null);
        if (nas) return `<span class="penv">${nasArt(nas, `pl-env-${String(env.id).replace(/\W/g, "")}`)}${badge}</span>`;
        return `<span class="pwhale">${homelabSized(homelabUid(HOMELAB_DOCKER_SVG, `pl-dk-${String(env.id).replace(/\W/g, "")}`), "xMaxYMax slice")}</span>`;
      },
      ups: fit(HOMELAB_UPS_SVG, "pl-ups", 62),
      upsSmall: fit(HOMELAB_UPS_SVG, "pl-ups-s", 34),
    };
  }

  /** Every entity a rich tab reads, so a change of any of them renders it again. */
  _watchIds(m, ctx, envs, tab) {
    const ids = [];
    if (tab === "storage")
      for (const n of m.nas) {
        const d = homelabNasDetail(this._hass, n, ctx.items);
        if (!d) continue;
        ids.push(...Object.values(d.scalars), ...d.fans);
        for (const p of d.pools) {
          for (const [k, v] of Object.entries(p)) if (typeof v === "string" && k !== "fallback") ids.push(v);
          for (const x of [...p.volumes, ...p.disks]) for (const [k, v] of Object.entries(x)) if (typeof v === "string" && k !== "fallback" && k !== "modelText") ids.push(v);
        }
      }
    else
      for (const env of envs) {
        ids.push(...Object.values(env.entities));
        for (const x of [...env.stacks, ...env.containers]) ids.push(...Object.values(x.entities));
      }
    return [...new Set(ids.filter(Boolean))];
  }

  /** The last 24 hours of the tiles' entities, read again every 10 minutes (or when the list changes). */
  async _loadHistory(ids) {
    const key = ids.join(",");
    if (!ids.length || Date.now() - (this._histAt.get(key) || 0) < 600000) return;
    this._histAt.set(key, Date.now());
    try {
      const end = new Date();
      const res = await this._hass.callWS({
        type: "history/history_during_period",
        start_time: new Date(end.getTime() - 86400000).toISOString(),
        end_time: end.toISOString(),
        entity_ids: ids,
        minimal_response: true,
        no_attributes: true,
        significant_changes_only: false,
      });
      const hist = { ...this._hist };
      for (const id of ids)
        hist[id] = (res?.[id] || [])
          .map((p) => ({ t: (p.lu ?? p.last_updated_ts ?? Date.parse(p.last_updated || p.last_changed || "") / 1000) * 1000, v: Number.parseFloat(p.s ?? p.state) }))
          .filter((p) => Number.isFinite(p.t) && Number.isFinite(p.v));
      this._hist = hist;
      if (!this._live) this._render(true);
    } catch (_) {
      // No history (recorder off): the tiles stay without their curve
    }
  }

  /**
   * The open machine's CPU and memory over 24 hours: the recorder's five-minute means, a fifth of what the history
   * holds for sensors read every minute, kept for five minutes.
   */
  async _loadServer(server) {
    const ids = [server.cpuId, server.ramId].filter(Boolean);
    if (!ids.length || !server.up || Date.now() - (this._rsAt[server.id] || 0) < 300000) return;
    this._rsAt[server.id] = Date.now();
    try {
      const res = await this._hass.callWS({
        type: "recorder/statistics_during_period",
        start_time: new Date(Date.now() - 86400000).toISOString(),
        statistic_ids: ids,
        period: "5minute",
        types: ["mean"],
      });
      for (const id of ids) this._rsStats[id] = (res?.[id] || []).map((p) => ({ t: p.start, v: p.mean })).filter((p) => Number.isFinite(p.t) && Number.isFinite(p.v));
      this._render(true);
    } catch (_) {
      // No recorder, or Home Assistant restarting: without their curves, asked for again in a minute
      this._rsAt[server.id] = Date.now() - 240000;
    }
  }

  /** Glances' own screen over the page, for the machine `id` (terminal.js). */
  _openTerminal(id) {
    if (this._term) return;
    this._term = new HomelabTerminal(
      {
        servers: () => homelabServers(this._inv, this._hass, this._settings || {}, this._rs.sort),
        read: async (device_id) => (await this._hass.callWS({ type: "homelab_panel/glances", device_id }))?.data,
        closed: () => {
          this._term = null;
          this._render(true);
          this.shadowRoot.querySelector("[data-term]")?.focus();
        },
      },
      this._t("close"),
    );
    this._term.show(id);
  }

  _confirmHtml() {
    const c = this._confirm;
    return `<div class="modal" data-cancel><div class="card" role="dialog" aria-modal="true"><h3>${homelabEsc(this._t("confirm", { action: c.label, name: c.name }))}</h3><div class="acts"><button class="btn" data-cancel>${homelabEsc(this._t("cancel"))}</button><button class="btn danger" data-confirm>${homelabEsc(c.label)}</button></div></div></div>`;
  }

  /**
   * Scrolls the card just opened under the plan into view, when it isn't already: on a phone it lands below every
   * tile, out of sight (#44). Smooth unless the user asks for reduced motion.
   */
  _revealDetail() {
    const card = this.shadowRoot?.querySelector?.(".pdetail");
    if (!card?.getBoundingClientRect) return;
    const r = card.getBoundingClientRect();
    const h = window.innerHeight || document.documentElement?.clientHeight || 0;
    if (r.top >= 96 && r.bottom <= h) return;
    const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;
    card.scrollIntoView?.({ block: r.height > h - 112 ? "start" : "nearest", behavior: reduce ? "auto" : "smooth" });
  }

  _navigate(tab) {
    const base = this._panel?.url_path || "homelab";
    history.pushState(null, "", `/${base}/${tab}`);
    window.dispatchEvent(new CustomEvent("location-changed", { detail: { replace: false } }));
    this._route = { path: `/${tab}` };
    this._render(true);
  }

  async _act(act, entity) {
    const [domain] = entity.split(".");
    try {
      if (act === "press") await this._hass.callService("button", "press", { entity_id: entity });
      else if (act === "install") await this._hass.callService("update", "install", { entity_id: entity });
      else if (act === "toggle") await this._hass.callService(domain === "switch" ? "switch" : "homeassistant", "toggle", { entity_id: entity });
    } catch (_) {
      // Home Assistant has said it already
    }
  }

  async _save(patch) {
    const before = Object.fromEntries(Object.keys(patch).map((k) => [k, this._settings?.[k]]));
    this._settings = { ...this._settings, ...patch };
    try {
      const res = await this._hass.callWS({ type: "homelab_panel/update_settings", ...patch });
      if (res?.settings) this._settings = res.settings;
    } catch (err) {
      // Not saved: what is saved is shown again, with the reason
      this._settings = { ...this._settings, ...before };
      this._toast(err);
      this._render(true);
      return;
    }
    if ("sources" in patch) await this._load();
    else this._render(true);
  }

  /** A device chosen by hand (Settings › Devices): saved, then the inventory the answer carries is the panel's. */
  async _device(msg, ui = {}) {
    this._dev = { ...this._dev, ...ui };
    try {
      const res = await this._hass.callWS(msg);
      if (res?.ok) {
        this._inv = res;
        this._settings = res.settings || this._settings;
      }
    } catch (err) {
      this._toast(err);
    }
    this._render(true);
  }

  _onClick(ev) {
    if (ev.target?.closest?.(".hl-slot")) return;
    const el = ev.composedPath().find((n) => n?.dataset && Object.keys(n.dataset).length);
    if (!el) return;
    const d = el.dataset;
    if (d.mode) { this._summary = this._live ? d.mode : null; this._render(true); return; }
    if (d.term) return this._openTerminal(d.term);
    if (d.rs || d.rssort) {
      if (d.rssort) this._rs.sort = d.rssort;
      else this._rs.open = this._rs.open === d.rs ? null : d.rs;
      this._render(true);
      return;
    }
    if (d.policy) return this._save({ backup_source: d.policy });
    if (d.phone) return this._save({ phone_header: d.phone });
    if (d.detail !== undefined || d.detailClose !== undefined) {
      // A tile's card under the plan: one at a time, the same tile or ✕ closes it; opened, it is scrolled into view (#44)
      this._detail = d.detail && d.detail !== this._detail ? d.detail : null;
      this._render(true);
      if (this._detail) this._revealDetail();
    } else if (d.tab) this._navigate(d.tab);
    else if (d.more !== undefined) {
      if (d.more) this.dispatchEvent(new CustomEvent("hass-more-info", { detail: { entityId: d.more }, bubbles: true, composed: true }));
    } else if (d.review !== undefined) {
      this._ct = { ...this._ct, problems: true };
      this._navigate("containers");
    } else if (d.dismiss || d.restore) {
      // An alert dismissed from "Needs attention", or brought back (#21): kept in the settings
      const set = new Set(this._settings?.dismissed_alerts || []);
      if (d.dismiss) set.add(d.dismiss);
      else set.delete(d.restore);
      this._save({ dismissed_alerts: [...set] });
    } else if (d.ignored !== undefined) {
      this._showIgnored = !this._showIgnored;
      this._render(true);
    } else if (d.bkrun) {
      this._runBackup(d.bkrun);
    } else if (d.ctsort) {
      this._ct = { ...this._ct, sort: d.ctsort };
      this._render(true);
    } else if (d.ctproblems !== undefined) {
      this._ct = { ...this._ct, problems: !this._ct.problems };
      this._render(true);
    }
    else if (d.dvsel) {
      this._dev = { ...this._dev, sel: d.dvsel, adding: false, more: false };
      this._render(true);
    } else if (d.dvmore !== undefined) {
      this._dev = { ...this._dev, more: !this._dev.more };
      this._render(true);
    } else if (d.dvfilter) {
      this._dev = { ...this._dev, filter: d.dvfilter };
      this._render(true);
    } else if (d.dvadd !== undefined) {
      this._dev = { ...this._dev, adding: !this._dev.adding };
      this._render(true);
    } else if (d.dvcancel !== undefined) {
      this._dev = { ...this._dev, adding: false };
      this._render(true);
    } else if (d.dvaddgo !== undefined) {
      const pick = (k) => this.shadowRoot.querySelector(`[data-dvnew="${k}"]`)?.value;
      const device = pick("device");
      if (device) this._device({ type: "homelab_panel/add_device", device_id: device, kind: pick("kind") }, { sel: device, adding: false });
    } else if (d.dvreset) {
      this._device({ type: "homelab_panel/update_device", item_id: this._dev.sel, entities: { [d.dvreset]: null } });
    } else if (d.dvremove !== undefined) {
      this._device({ type: "homelab_panel/update_device", item_id: this._dev.sel, remove: true }, { sel: null });
    }
    else if (d.filter) {
      this._filter = d.filter;
      this._render(true);
    } else if (d.refresh !== undefined) {
      // The page stays while it is read again: emptied, it would go back to its top
      const reading = this._load();
      this._render(true);
      return reading;
    } else if (d.retry !== undefined) this._load();
    else if (d.act) {
      const ask = d.act === "press" || d.act === "toggle" || d.act === "install";
      if (ask && this._settings?.confirm_actions !== false && ["restart", "stop", "install", "deploy", "test"].includes(d.op)) {
        this._confirm = { act: d.act, entity: d.entity, name: d.name, label: d.label };
        this._render(true);
      } else this._act(d.act, d.entity);
    } else if (d.confirm !== undefined && this._confirm) {
      const c = this._confirm;
      this._confirm = null;
      this._render(true);
      this._act(c.act, c.entity);
    } else if (d.cancel !== undefined && (ev.target === el || el.tagName === "BUTTON")) {
      this._confirm = null;
      this._render(true);
    }
  }

  /** Starts a backup of a source its own way: a service (Home Assistant, Auto Backup) or its device's button. */
  async _runBackup(key) {
    const src = (homelabBackupSources(this._hass) || []).find((x) => x.key === key);
    if (!src) return;
    this._bkStarted = { ...this._bkStarted, [key]: Date.now() };
    this._render(true);
    try {
      if (Array.isArray(src.run)) await this._hass.callService(src.run[0], src.run[1], { ...src.run[2] });
      else if (src.button) await this._hass.callService("button", "press", { entity_id: src.button });
    } catch (_) {
      // Home Assistant has said why: it is not running
      delete this._bkStarted[key];
      this._render(true);
      return;
    }
    // Rendered again once the « running » state started from the panel has expired (the timer never holds a page open)
    setTimeout(() => this._render(true), 121000)?.unref?.();
  }

  _onInput(ev) {
    if (ev.target?.closest?.(".hl-slot")) return;
    const el = ev.target;
    if (el?.dataset?.ct === "query") {
      this._ct = { ...this._ct, query: el.value };
      this._render(true);
    }
  }

  _onChange(ev) {
    if (ev.target?.closest?.(".hl-slot")) return;
    const el = ev.target;
    const d = el?.dataset || {};
    if (d.setting) {
      if (["backup_vm", "backup_vm_status", "router_wan"].includes(d.setting) && el.value && !this._hass.states[el.value]) return;
      this._save({ [d.setting]: el.value.trim() });
    } else if (d.src) {
      const set = new Set(this._settings?.sources || []);
      if (el.checked) set.add(d.src);
      else set.delete(d.src);
      this._save({ sources: [...set] });
    } else if (d.dvhide !== undefined) this._device({ type: "homelab_panel/update_device", item_id: this._dev.sel, hidden: !el.checked });
    else if (d.dvfold !== undefined) this._device({ type: "homelab_panel/update_device", item_id: this._dev.sel, collapse_disks: el.checked });
    else if (d.dvrole) {
      // An entity that exists, or nothing (back to the one found); anything else is marked and not saved
      const value = el.value.trim();
      const entry = this._hass.entities?.[value];
      const invalid = {
        community_packages_entity: !value.startsWith("sensor."),
        arc_loader: !value.startsWith("sensor."),
        arc_control: !value.startsWith("update.") || entry?.device_id !== this._dev.sel || entry?.translation_key !== "package_update",
        wake_entity: !/^(button|switch)\./.test(value) || entry?.platform !== "wake_on_lan",
        online_entity: !value.startsWith("binary_sensor."),
      };
      if (value && (!this._hass.states[value] || invalid[d.dvrole])) {
        el.classList.add("bad");
        return;
      }
      this._device({ type: "homelab_panel/update_device", item_id: this._dev.sel, entities: { [d.dvrole]: value || null } });
    } else if (d.set) this._save({ [d.set]: el.checked });
    else if (d.num) {
      const n = Number.parseInt(el.value, 10);
      if (Number.isFinite(n)) this._save({ [d.num]: n });
    }
  }
}

// Home Assistant paints the custom panel's wrapper (ha-panel-custom) with the page color, as an inline style: make it
// transparent, and drop the panel's own page tint while the theme paints a page background behind every page
// (ha-panel-background), so that background shows behind the panel.
{
  const followThemeBackground = (el) =>
    el.toggleAttribute("theme-background", getComputedStyle(el).getPropertyValue("--ha-panel-background").trim() !== "");
  const connected = HomelabPanel.prototype.connectedCallback;
  HomelabPanel.prototype.connectedCallback = function (...args) {
    const wrapper = this.parentElement;
    if (wrapper?.localName === "ha-panel-custom") wrapper.style.backgroundColor = "transparent";
    followThemeBackground(this);
    return connected?.apply(this, args);
  };
  const hass = Object.getOwnPropertyDescriptor(HomelabPanel.prototype, "hass");
  Object.defineProperty(HomelabPanel.prototype, "hass", {
    ...hass,
    set(value) {
      hass.set.call(this, value);
      if (value?.themes !== this._themesSeen) {
        this._themesSeen = value?.themes;
        followThemeBackground(this);
      }
    },
  });
}
if (!customElements.get("homelab-panel")) customElements.define("homelab-panel", HomelabPanel);
