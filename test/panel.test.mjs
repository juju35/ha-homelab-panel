// The sidebar panel: languages, formatting, what the model reads from the states, and what each tab renders.
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { test } from "node:test";
import vm from "node:vm";
import * as komodo from "../scripts/mock-komodo.mjs";
import { devices, entities, inventory, NOW, states } from "../scripts/mock-states.mjs";
import { lib } from "./load.mjs";

const i18n = new URL("../custom_components/homelab_panel/frontend/i18n/", import.meta.url);
const placeholders = (s) => (String(s).match(/\{\w+\}/g) || []).sort();
const clone = (o) => JSON.parse(JSON.stringify(o));

test("every language file has one string per English key, with its placeholders", () => {
  const files = readdirSync(i18n).map((f) => f.replace(/\.json$/, ""));
  assert.deepEqual([...files].sort(), lib.HOMELAB_LANGS.filter((l) => l !== "en").sort());
  assert.equal(lib.HOMELAB_LANGS.length, 22);
  for (const lang of files) {
    const strings = JSON.parse(readFileSync(new URL(`${lang}.json`, i18n), "utf8"));
    assert.deepEqual(Object.keys(strings).sort(), Object.keys(lib.HOMELAB_EN).sort(), lang);
    for (const [k, v] of Object.entries(strings)) {
      assert.ok(v.trim(), `${lang}.${k}`);
      assert.deepEqual(placeholders(v), placeholders(lib.HOMELAB_EN[k]), `${lang}.${k}`);
    }
  }
});

test("the language resolves to the full code, then its base, then English", () => {
  for (const [code, lang] of [["fr-FR", "fr"], ["sr-Latn", "sr-Latn"], ["pt-BR", "pt"], ["ja", "en"], [undefined, "en"]]) {
    assert.equal(lib.homelabLang(code), lang);
  }
});

test("sizes in decimal units, durations in their largest unit", () => {
  assert.equal(lib.homelabBytes(14.4e12), "14 TB");
  assert.equal(lib.homelabBytes(2.5e9, "en"), "2.5 GB");
  assert.equal(lib.homelabBytes(512), "512 B");
  assert.equal(lib.homelabBytes(null), "—");
  assert.equal(lib.homelabBytes(2.5e9, "fr"), "2,5 GB");
  assert.equal(lib.homelabDuration(12 * 86400 + 3600, lib.HOMELAB_EN), "12 days");
  assert.equal(lib.homelabDuration(5 * 3600, lib.HOMELAB_EN), "5 h");
  assert.equal(lib.homelabDuration(20, lib.HOMELAB_EN), "1 min");
});

test("text read from states and registries is escaped", () => {
  assert.equal(lib.homelabEsc(`<img src=x onerror="a">&'`), "&lt;img src=x onerror=&quot;a&quot;&gt;&amp;&#39;");
});

test("a guest's problem binary sensor reads the other way round: on means stopped (#17)", () => {
  const inv = clone(inventory);
  const st = clone(states);
  const g = inv.items.find((i) => i.name === "test-debian");
  g.entities.status = "binary_sensor.test_debian_health";
  st["binary_sensor.test_debian_health"] = { entity_id: "binary_sensor.test_debian_health", state: "on", attributes: { device_class: "problem" } };
  const guest = (s) => lib.homelabModel(inv, { states: s }, inv.settings, NOW).guests.find((x) => x.name === "test-debian");
  assert.equal(guest(st).up, false);
  st["binary_sensor.test_debian_health"].state = "off";
  assert.equal(guest(st).up, true);
});

test("the model counts every kind and raises the alerts", () => {
  const m = lib.homelabModel(inventory, { states }, inventory.settings, NOW);
  assert.equal(m.hosts.length, 2);
  assert.equal(m.guests.length, 5);
  assert.equal(m.containers.length, 8);
  assert.equal(m.dockerHosts.length, 1);
  assert.deepEqual(
    m.nas.map((n) => [n.name, n.brand, n.disks.length]),
    [
      ["nas-main", "ugreen", 4],
      ["nas-backup", "synology", 4],
    ],
  );
  assert.equal(m.ups.length, 1);
  assert.equal(m.services.length, 8);
  assert.equal(m.certificates.length, 2);
  // Two stopped containers, a hot drive, a service down, a certificate expiring within 14 days
  assert.deepEqual(m.alerts.map((a) => a.kind).sort(), ["certificate", "container", "container", "nas", "service"]);
  // A higher threshold: the drive at 47 °C is no longer hot
  const cool = lib.homelabModel(inventory, { states }, { ...inventory.settings, disk_warning_temperature: 50 }, NOW);
  assert.equal(cool.alerts.filter((a) => a.kind === "nas").length, 0);
  // Stopped machines and containers left out when asked
  const shown = lib.homelabModel(inventory, { states }, { ...inventory.settings, show_stopped: false }, NOW);
  assert.equal(shown.shownContainers.length, 6);
});

// The mock homelab with pve-1 reporting 3 package updates (#20)
const withUpdates = () => {
  const inv = clone(inventory);
  const s = clone(states);
  const host = inv.items.find((i) => i.kind === "host" && i.name === "pve-1");
  host.entities.updates = "sensor.pve_1_total_updates";
  s["sensor.pve_1_total_updates"] = { entity_id: "sensor.pve_1_total_updates", state: "3", attributes: {} };
  return { inv, s };
};

test("a Proxmox host with packages to update raises an alert (#20); a dismissed alert is not counted (#21)", () => {
  const { inv, s } = withUpdates();
  const m = lib.homelabModel(inv, { states: s }, inv.settings, NOW);
  const host = m.hosts.find((h) => h.name === "pve-1");
  assert.equal(host.update, true);
  assert.equal(host.updates, 3);
  // A long name (every container with an image update) gives a short key, accepted by the settings (300 at most)
  assert.match(lib.homelabAlertKey("updates", "x".repeat(2000)), /^updates:#[0-9a-z]+$/);
  assert.equal(lib.homelabAlertKey("updates", "x".repeat(2000)), lib.homelabAlertKey("updates", "x".repeat(2000)));
  const up = m.alerts.find((a) => a.kind === "host_update");
  assert.equal(up?.key, "host_update:pve-1");
  // A binary sensor (Proxmox VE's "Updates packages") on is enough
  const b = clone(states);
  const inv2 = clone(inventory);
  inv2.items.find((i) => i.name === "pve-2").entities.update = "binary_sensor.pve_2_updates_packages";
  b["binary_sensor.pve_2_updates_packages"] = { entity_id: "binary_sensor.pve_2_updates_packages", state: "on", attributes: {} };
  assert.ok(lib.homelabModel(inv2, { states: b }, inv2.settings, NOW).alerts.some((a) => a.key === "host_update:pve-2"));
  // Dismissed: out of the alerts the header counts
  const quiet = lib.homelabModel(inv, { states: s }, { ...inv.settings, dismissed_alerts: ["host_update:pve-1", "container:watchtower"] }, NOW);
  assert.ok(!quiet.alerts.some((a) => a.key === "host_update:pve-1"));
  assert.equal(quiet.alerts.length, m.alerts.length - 1 - (m.alerts.some((a) => a.key === "container:watchtower") ? 1 : 0));
});

test("Needs attention: each alert can be dismissed, and restored from the dismissed ones (#20, #21)", async () => {
  const { inv, s } = withUpdates();
  const Panel = lib.HomelabPanel;
  const p = new Panel();
  const ws = [];
  p._hass = { states: s, entities, devices, language: "en", themes: { darkMode: false }, callService: async () => {}, callWS: async (msg) => (ws.push(msg), { settings: { ...p._settings, ...msg, type: undefined } }) };
  p._inv = inv;
  p._settings = { ...inv.settings };
  p._route = { path: "/overview" };
  p._render(true);
  const html = () => p.shadowRoot.innerHTML;
  assert.match(html(), /<b>pve-1<\/b> · Updates: 3/);
  assert.match(html(), /data-dismiss="host_update:pve-1"/);
  const click = (dataset) => p._onClick({ composedPath: () => [{ dataset, tagName: "BUTTON" }], target: null });
  click({ dismiss: "host_update:pve-1" });
  await new Promise((r) => setTimeout(r));
  assert.deepEqual([...ws.at(-1).dismissed_alerts], ["host_update:pve-1"]);
  assert.equal(ws.at(-1).type, "homelab_panel/update_settings");
  assert.doesNotMatch(html(), /<b>pve-1<\/b> · Updates: 3/);
  assert.match(html(), /Dismissed: 1/);
  click({ ignored: "" });
  assert.match(html(), /class="row ignored"[\s\S]*pve-1[\s\S]*data-restore="host_update:pve-1"/);
  click({ restore: "host_update:pve-1" });
  await new Promise((r) => setTimeout(r));
  assert.deepEqual([...ws.at(-1).dismissed_alerts], []);
  assert.match(html(), /<b>pve-1<\/b> · Updates: 3/);
});

test("an unavailable host is down", () => {
  const s = clone(states);
  const host = inventory.items.find((i) => i.kind === "host");
  s[host.entities.status].state = "unavailable";
  for (const id of Object.values(host.entities)) s[id].state = "unavailable";
  const m = lib.homelabModel(inventory, { states: s }, inventory.settings, NOW);
  assert.ok(m.alerts.some((a) => a.kind === "host"));
});

test("each NAS model has its own drawing", () => {
  const ugreen = lib.homelabNasSvg("DXP480T Plus", "ugreen");
  const synology = lib.homelabNasSvg("DS923+", "synology");
  const qnap = lib.homelabNasSvg("TS-464", "qnap");
  for (const svg of [ugreen, synology, qnap]) assert.match(svg, /^<svg/);
  assert.notEqual(ugreen, synology);
  assert.notEqual(synology, qnap);
});

const TABS = ["overview", "hosts", "containers", "storage", "resources", "services", "proxy", "certificates", "backups", "power", "applications", "network", "signins", "settings"];
const sceneOf = (tab, extra = {}, o = {}) => {
  const m = lib.homelabModel(inventory, { states }, inventory.settings);
  return lib.homelabScene({ tab, data: { ...lib.homelabSceneData(tab, m, { hass: { states, entities: {} } }), ...extra }, ...o });
};

test("each tab has its own header scene, by day and by night, at any width", () => {
  const seen = new Set();
  for (const tab of TABS)
    for (const o of [{ width: 1216 }, { width: 1900 }, { width: 800 }, { width: 390 }, { width: 466, edge: 84 }, { width: 466, edge: 84, tall: true }])
      for (const night of [false, true]) {
        const svg = sceneOf(tab, {}, { ...o, night });
        assert.match(svg, /^<svg class="scene" viewBox="0 0 \d+ 90"/);
        assert.doesNotMatch(svg, /NaN|undefined|null|Infinity/, `${tab} ${JSON.stringify(o)}`);
        const ids = [...svg.matchAll(/ id="([^"]+)"/g)].map((x) => x[1]);
        assert.equal(new Set(ids).size, ids.length, `${tab}: ids of its own`);
        for (const [, ref] of svg.matchAll(/(?:url\(#|href="#)([^)"]+)/g)) assert.ok(ids.includes(ref), `${tab}: ${ref}`);
        seen.add(svg);
      }
  assert.equal(seen.size, TABS.length * 12);
});

test("the header scene shows the state of its tab", () => {
  const count = (svg, re) => [...svg.matchAll(re)].length;
  const RED = /#e5383b" class="bl"/g;
  assert.equal(count(sceneOf("hosts", { hosts: [{ up: true, cpu: 20 }, { up: true, cpu: 5 }], guests: [] }), RED), 0);
  assert.equal(count(sceneOf("hosts", { hosts: [{ up: false, cpu: null }], guests: [] }), RED), 1);
  assert.equal(count(sceneOf("containers", { stopped: 0 }), RED), 0);
  assert.equal(count(sceneOf("containers", { stopped: 1 }), RED), 1);
  assert.equal(count(sceneOf("containers", { stopped: 7 }), RED), 2);
  assert.match(sceneOf("storage", { nas: [{ model: "DS923+", brand: "synology", pct: 71.4, ok: true }] }), />71 %</);
  assert.equal(count(sceneOf("services", { services: ["up", "down", "pending", null] }), /#ff5252/g), 1);
  assert.match(sceneOf("proxy", { up: true, names: [] }), /rotate\(-52\)/);
  assert.match(sceneOf("proxy", { up: false, names: [] }), /rotate\(0\)/);
  assert.match(sceneOf("power", { onBattery: true, minutes: 48, battery: 80 }), /#ffd43b/);
  assert.doesNotMatch(sceneOf("power", { onBattery: false, minutes: 48, battery: 80 }), /#ffd43b/);
  assert.equal(count(sceneOf("network", { up: false, busy: false }), RED), 1);
  assert.match(sceneOf("signins", { tries: 5, apps: [] }), /× 5/);
  assert.doesNotMatch(sceneOf("signins", { tries: 0, apps: [] }), /×/);
  // Names come from the states: escaped, and cut to their sign
  const evil = sceneOf("certificates", { certificates: [{ name: "<img src=x>", days: 3, level: "warn" }] }) + sceneOf("proxy", { up: true, names: ["<b>x</b>"] }) + sceneOf("signins", { tries: 0, apps: [{ name: "<i>", color: "#123456" }] });
  assert.doesNotMatch(evil, /<img|<b>|<i>/);
});

test("the header scene reads the panel's model", () => {
  const m = lib.homelabModel(inventory, { states }, inventory.settings);
  const entities = { "sensor.rules": { entity_id: "sensor.rules", platform: "reverse_proxy" }, "sensor.dl_download_speed": { entity_id: "sensor.dl_download_speed", platform: "qbittorrent" } };
  const hass = { entities, states: { ...states, "sensor.rules": { state: "3", attributes: { rules: [{ domain: "photos.example.org", enabled: true }, { domain: "off.example.org", enabled: false }, { domain: "*.example.org", enabled: true }] } }, "sensor.dl_download_speed": { state: "3.2", attributes: {} } } };
  assert.deepEqual(lib.homelabSceneData("proxy", m, { hass }).names, ["photos"]);
  assert.deepEqual(lib.homelabSceneData("applications", m, { hass, views: { applications: [["immich"], ["seedbox"]] } }), { photos: true, media: false, downloads: true, playing: false, downloading: true });
  assert.equal(lib.homelabSceneData("containers", m, { hass }).stopped, m.containers.filter((c) => !c.up).length);
  const services = lib.homelabSceneData("services", m, { hass }).services;
  assert.equal(services.at(-1), "down", "what is wrong at the end in sight on any width");
  const certs = lib.homelabSceneData("certificates", m, { hass }).certificates;
  assert.ok(certs[0].days <= certs.at(-1).days);
  assert.deepEqual(lib.homelabSceneData("network", m, { hass, box: { up: true, rates: ["↓ 0 kB/s", "↑ 0 kB/s"] } }), { up: true, busy: false });
  assert.deepEqual(lib.homelabSceneData("settings", m, { hass }), {});
});

const panel = (path = "/overview", { inventory: inv = inventory, ...extra } = {}) => {
  const Panel = lib.HomelabPanel;
  const p = new Panel();
  const calls = [];
  p._hass = { states, language: "en", themes: { darkMode: false }, callService: async (...a) => calls.push(a), callWS: async () => ({}), ...extra };
  p._inv = clone(inv);
  p._settings = { ...inventory.settings };
  p._route = { path };
  p._render(true);
  return { p, calls, html: () => p.shadowRoot.innerHTML };
};

test("every tab renders, the active one marked", () => {
  for (const tab of ["overview", "hosts", "containers", "storage", "services", "backups", "settings"]) {
    const { html } = panel(`/${tab}`);
    assert.match(html(), new RegExp(`data-tab="${tab}" class="on"`), tab);
    assert.doesNotMatch(html(), /undefined|NaN|\[object Object\]/, tab);
  }
  assert.match(panel("/hosts").html(), /pve-1/);
  assert.match(panel("/storage").html(), /nas-backup/);
  assert.match(panel("/services").html(), /Paperless/);
  assert.match(panel("/unknown").html(), /data-tab="overview" class="on"/);
});

test("a tab with nothing to show is hidden, its address falls back to the overview", () => {
  const Panel = lib.HomelabPanel;
  const p = new Panel();
  p._hass = { states, language: "en", themes: { darkMode: false }, callService: async () => {}, callWS: async () => ({}) };
  p._inv = clone(inventory);
  p._inv.items = p._inv.items.filter((i) => !["host", "guest_vm", "guest_lxc"].includes(i.kind));
  p._settings = { ...inventory.settings };
  p._route = { path: "/hosts" };
  p._render(true);
  const html = p.shadowRoot.innerHTML;
  assert.doesNotMatch(html, /data-tab="hosts"/);
  assert.match(html, /data-tab="overview" class="on"/);
  assert.match(html, /data-tab="settings"/);
});

test("a service listed twice shows once, the containers tab has no Docker hosts list", () => {
  const inv = clone(inventory);
  const svc = inv.items.find((i) => i.kind === "service");
  inv.items.push({ ...clone(svc), id: `${svc.id}-again`, entities: {} });
  const m = lib.homelabModel(inv, { states }, inv.settings, NOW);
  assert.equal(m.services.filter((s) => s.name === svc.name).length, 1);
  assert.ok(m.services.find((s) => s.name === svc.name).status, "the copy with a status is kept");
  assert.doesNotMatch(panel("/containers").html(), /Docker hosts/);
});

test("names are escaped in the render", () => {
  const { p, html } = panel("/hosts");
  p._inv.items.find((i) => i.kind === "host").name = "<b>evil</b>";
  p._render(true);
  assert.doesNotMatch(html(), /<b>evil<\/b>/);
  assert.match(html(), /&lt;b&gt;evil&lt;\/b&gt;/);
});

test("a restart asks first, then presses the button", async () => {
  const { p, calls, html } = panel("/hosts");
  const click = (dataset) => p._onClick({ composedPath: () => [{ dataset, tagName: "BUTTON" }], target: null });
  const guest = inventory.items.find((i) => i.kind.startsWith("guest") && i.entities.restart);
  click({ act: "press", op: "restart", entity: guest.entities.restart, name: guest.name, label: "Restart" });
  assert.match(html(), /role="dialog"/);
  assert.equal(calls.length, 0);
  click({ confirm: "" });
  await new Promise((r) => setTimeout(r));
  assert.deepEqual(calls, [["button", "press", { entity_id: guest.entities.restart }]]);
  // Without confirmation
  p._settings.confirm_actions = false;
  click({ act: "press", op: "restart", entity: guest.entities.restart, name: guest.name, label: "Restart" });
  await new Promise((r) => setTimeout(r));
  assert.equal(calls.length, 2);
});

test("night follows the theme", () => {
  assert.match(panel("/overview", { themes: { darkMode: true } }).html(), /class="wrap night"/);
  assert.doesNotMatch(panel("/overview").html(), /class="wrap night"/);
});

test("nothing found: the panel says what to add, except in Settings", () => {
  const { p, html } = panel("/overview");
  p._inv = { configured: false, sources: {}, items: [] };
  p._render(true);
  assert.match(html(), /No homelab integration/);
  p._route = { path: "/settings" };
  p._render(true);
  assert.doesNotMatch(html(), /No homelab integration/);
});

test("the version is the package's", () => {
  const pkg = JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8"));
  assert.equal(lib.HOMELAB_PANEL_VERSION, pkg.version);
});

test("NAS detail: UGREEN's entity ids and Synology DSM's translation keys", () => {
  const hass = { states, entities, devices };
  const items = inventory.items;
  const ug = lib.homelabNasDetail(hass, items.find((i) => i.id === "dev_nas1"), items);
  assert.equal(ug.scalars.cpu_usage, "sensor.nas_main_cpu_usage");
  assert.equal(ug.scalars.reboot, "button.nas_main_power_action_reboot");
  assert.equal(ug.pools.length, 1);
  assert.equal(ug.pools[0].level, "sensor.nas_main_pool_1_level");
  assert.equal(ug.pools[0].volumes[0].used, "sensor.nas_main_pool_1_volume_1_used_size_raw");
  assert.equal(ug.pools[0].disks.length, 4);
  assert.deepEqual(ug.fans, ["sensor.nas_main_device_fan_1"]);
  const syn = lib.homelabNasDetail(hass, items.find((i) => i.id === "dev_nas2"), items);
  assert.equal(syn.scalars.cpu_usage, "sensor.nas_backup_cpu_utilization_total");
  assert.equal(syn.scalars.lan_down, "sensor.nas_backup_download_throughput");
  assert.equal(syn.scalars.sys_temp, "sensor.nas_backup_temperature");
  assert.equal(syn.pools[0].volumes[0].used_pct, "sensor.nas_backup_volume_1_volume_used");
  assert.equal(syn.pools[0].disks.length, 4);
  assert.equal(lib.homelabNasDetail({ states }, items[0], items), null, "no registries, no detail");
});

test("Docker environments: Dockhand's stacks and containers, their figures", () => {
  const hass = { states, entities, devices };
  const [env] = lib.homelabDockerEnvs(hass);
  assert.equal(env.name, "docker-host");
  assert.equal(env.stacks.length, 4);
  assert.equal(env.containers.length, 8);
  const st = lib.homelabDockerStats(hass, env);
  assert.deepEqual([st.cpu, st.mem, st.running, st.containers, st.updates], [12, 58, 6, 8, 3]);
  const ml = lib.homelabContainerStats(hass, env.containers.find((c) => c.name === "immich-ml"));
  assert.equal(ml.cls, "crit");
  assert.equal(ml.on, false);
  const kuma = lib.homelabContainerStats(hass, env.containers.find((c) => c.name === "uptime-kuma"));
  assert.equal(kuma.update.entity_id, "update.uptime_kuma");
  assert.equal(kuma.cls, "ok");
});

test("Docker environments: Arcane's compose projects as stacks, host memory, health and running sensors", () => {
  const st = {};
  const en = {};
  const dv = {};
  const dev = (id, name, model, via = null) => (dv[id] = { id, name, model, via_device_id: via });
  const ent = (entity_id, device_id, translation_key, state, attributes = {}) => {
    en[entity_id] = { entity_id, device_id, platform: "arcane", translation_key };
    st[entity_id] = { entity_id, state: String(state), attributes };
  };
  dev("env", "Lab", "Environment");
  dev("prj", "Project web", "Compose project", "env");
  dev("app", "Container app", "Container", "prj");
  dev("db", "Container db", "Container", "env");
  ent("sensor.lab_host_cpu", "env", "host_cpu", 21, { unit_of_measurement: "%" });
  ent("sensor.lab_host_memory", "env", "host_memory_percent", 40, { unit_of_measurement: "%" });
  ent("sensor.lab_host_memory_used", "env", "host_memory_used", 6.4, { unit_of_measurement: "GB" });
  ent("sensor.lab_host_memory_total", "env", "host_memory_total", 16, { unit_of_measurement: "GB" });
  ent("sensor.lab_containers", "env", "containers_total", 2);
  ent("sensor.lab_containers_running", "env", "containers_running", 1);
  ent("sensor.lab_containers_update_available", "env", "containers_update_available", 1);
  ent("sensor.lab_docker_version", "env", "docker_version", "28.1.1");
  ent("sensor.lab_arcane_version", "env", "arcane_version", "1.9.0");
  ent("sensor.web_status", "prj", "project_status", "running");
  ent("switch.web", "prj", null, "on");
  ent("sensor.app_state", "app", "container_state", "running");
  ent("binary_sensor.app_healthy", "app", "container_healthy", "off");
  ent("switch.app", "app", null, "on");
  ent("binary_sensor.db_running", "db", "container_running", "off");
  const hass = { states: st, entities: en, devices: dv };
  const [env] = lib.homelabDockerEnvs(hass);
  assert.equal(env.source, "arcane");
  assert.deepEqual(env.stacks.map((s) => [s.name, s.entities._switch]), [["Project web", "switch.web"]]);
  assert.deepEqual(env.containers.map((c) => c.name), ["Container app", "Container db"]);
  assert.equal(env.entities._switch, undefined, "no switch on the environment");
  const s = lib.homelabDockerStats(hass, env);
  assert.deepEqual([s.cpu, s.mem, s.used, s.total, s.containers, s.running, s.updates, s.version], [21, 40, 6.4e9, 16e9, 2, 1, 1, "28.1.1"]);
  const app = lib.homelabContainerStats(hass, env.containers[0]);
  assert.deepEqual([app.state, app.unhealthy, app.cls, app.toggle], ["running", true, "crit", "switch.app"]);
  const db = lib.homelabContainerStats(hass, env.containers[1]);
  assert.deepEqual([db.state, db.cls], ["exited", "crit"]);
});

test("Komodo: a server, its stacks and their services as containers (#67)", async () => {
  const hass = { states: komodo.states, entities: komodo.entities, devices: komodo.devices };
  const seen = lib.homelabKomodoHass(hass, komodo.inventory.komodo);
  assert.equal(lib.homelabKomodoHass(hass, komodo.inventory.komodo).entities, seen.entities, "the registries are not rebuilt at every state");
  assert.equal(hass.devices.stk_auth.model, null, "Home Assistant's own registries are left alone");
  assert.equal(lib.homelabKomodoHass(hass, {}), hass);
  assert.equal(lib.homelabKomodoHass(hass, undefined), hass, "an older inventory");
  const [env] = lib.homelabDockerEnvs(seen);
  assert.deepEqual([env.source, env.name, env.stacks.length, env.containers.length], ["komodo", "atlas", 4, 8]);
  const s = lib.homelabDockerStats(seen, env);
  assert.deepEqual([s.cpu, s.mem, s.total, s.containers, s.running, s.updates], [12, 58, 16e9, 8, 6, 2]);
  assert.equal(Math.round(s.used / 1e8), 93, "the used memory, from the free one");
  const stats = (name) => lib.homelabContainerStats(seen, env.containers.find((ct) => ct.name === name));
  assert.deepEqual([stats("jellyfin").state, stats("jellyfin").image], ["running", null], "no version « 0 »");
  assert.deepEqual([stats("paperless").cls, stats("paperless").toggle], ["crit", "switch.docs_paperless"]);
  assert.equal(stats("immich-server").image, "1.122");

  const el = panel("/containers", { ...hass, inventory: komodo.inventory });
  const html = el.html();
  assert.match(html, /6 \/ 8/);
  assert.match(html, /Load 0\.42/);
  const row = (name) => html.split('<div class="ctr').find((r) => r.includes(`<b>${name}</b>`));
  assert.match(row("auth"), /data-op="deploy"[^>]*data-entity="button\.auth_deploy"/);
  assert.match(row("auth"), /data-op="stop"[^>]*data-entity="switch\.auth_stack"/);
  assert.match(row("docs"), /data-op="deploy"/);
  assert.doesNotMatch(row("docs"), /data-op="start"/, "deploying starts it: one button");
});

test("the rich Storage and Containers tabs, the image update asked first", async () => {
  const extra = { entities, devices };
  const storage = panel("/storage", extra).html();
  assert.match(storage, /RAID5/);
  assert.match(storage, /M\.2 slot 4/);
  assert.match(storage, /data-entity="button\.nas_main_power_action_shutdown"/);
  assert.doesNotMatch(storage, /undefined|NaN|\[object Object\]/);
  const { p, calls, html } = panel("/containers", extra);
  assert.match(html(), /data-act="install"/);
  assert.match(html(), /Needing attention/);
  assert.doesNotMatch(html(), /undefined|NaN|\[object Object\]/);
  p._onClick({ composedPath: () => [{ dataset: { ctproblems: "" } }], target: null });
  assert.doesNotMatch(html(), />vaultwarden</, "only containers needing attention");
  const click = (dataset) => p._onClick({ composedPath: () => [{ dataset, tagName: "BUTTON" }], target: null });
  click({ act: "install", op: "install", entity: "update.uptime_kuma", name: "uptime-kuma", label: "Update" });
  assert.match(html(), /role="dialog"/);
  click({ confirm: "" });
  await new Promise((r) => setTimeout(r));
  assert.deepEqual(calls, [["update", "install", { entity_id: "update.uptime_kuma" }]]);
});

test("backups: every source with its state, a backup started its own way", async () => {
  const hass = { states, entities, devices };
  const sources = lib.homelabBackupSources(hass);
  assert.deepEqual(sources.map((x) => x.platform).sort(), ["backup", "duplicati", "proxmoxve", "proxmoxve"]);
  const dup = sources.find((x) => x.platform === "duplicati");
  assert.equal(lib.homelabBackupState(hass, dup, NOW).status, "failed");
  assert.equal(lib.homelabBackupState(hass, sources.find((x) => x.platform === "backup"), NOW).status, "ok");
  const { p, calls, html } = panel("/backups", { entities, devices });
  assert.match(html(), /Photos to cloud/);
  assert.match(html(), /data-bkrun=/);
  assert.doesNotMatch(html(), /undefined|NaN|\[object Object\]/);
  p._onClick({ composedPath: () => [{ dataset: { bkrun: dup.key } }], target: null });
  await new Promise((r) => setTimeout(r));
  assert.deepEqual(calls, [["button", "press", { entity_id: "button.photos_to_cloud_create_backup" }]]);
});

test("the overview: the plan, what needs attention with its action, resources, services, backups", () => {
  const html = panel("/overview", { entities, devices }).html();
  assert.match(html, /class="card plan"/);
  assert.match(html, /data-tab="storage"/);
  assert.match(html, /71 % · 10 TB \/ 14 TB/, "the NAS figures come from its volumes");
  assert.match(html, /Needs attention/);
  assert.match(html, /data-act="toggle"[^>]*data-entity="switch\.paperless"/);
  assert.match(html, /data-bkrun=/);
  assert.match(html, /data-review/);
  assert.match(html, /Backups, power and certificates/);
  assert.doesNotMatch(html, /undefined|NaN|\[object Object\]/);
});

// A click on a plan tile, as the panel receives it (the first element of the path with data-* attributes)
const tap = (p, dataset) => p._onClick({ composedPath: () => [{ dataset }] });

test("the UPS tile opens its card under the plan, not the Storage tab (#43)", () => {
  const { p, html } = panel("/overview", { entities, devices });
  assert.match(html(), /class="pnode" data-detail="ups:dev_ups" aria-expanded="false"/);
  assert.doesNotMatch(html(), /class="card pdetail"/);
  tap(p, { detail: "ups:dev_ups" });
  const h = html();
  assert.equal(p._tab, "overview");
  assert.match(h, /class="pnode on" data-detail="ups:dev_ups" aria-expanded="true"/);
  assert.match(h, /class="card pdetail"/);
  for (const label of ["Battery", "Load", "Runtime", "Power"]) assert.match(h, new RegExp(`<span class="gl">${label}</span>`), label);
  assert.match(h, /data-more="sensor\.office_ups_input_voltage"><span class="grow">Input voltage<\/span><b>231 V<\/b>/);
  assert.match(h, /data-act="press" data-op="test" data-entity="button\.office_ups_start_a_quick_battery_test"[^>]*>Battery test</);
  // Its other sensors render it again when they change
  assert.ok(p._watch.includes("sensor.office_ups_input_voltage"));
  // The battery test asks first
  tap(p, { act: "press", op: "test", entity: "button.office_ups_start_a_quick_battery_test", name: "Office UPS", label: "Battery test" });
  assert.equal(p._confirm?.entity, "button.office_ups_start_a_quick_battery_test");
  p._confirm = null;
  assert.match(h, /data-detail-close/);
  assert.doesNotMatch(h, /undefined|NaN|\[object Object\]/);
  // ✕, or the tile again, closes it
  tap(p, { detailClose: "" });
  assert.doesNotMatch(html(), /class="card pdetail"/);
  tap(p, { detail: "ups:dev_ups" });
  tap(p, { detail: "ups:dev_ups" });
  assert.doesNotMatch(html(), /class="card pdetail"/);
});

test("a UPS without a battery test button or other sensors shows its four readings only", () => {
  const ents = Object.fromEntries(Object.entries(clone(entities)).filter(([id, e]) => e.device_id !== "dev_ups" || !/voltage|battery_test/.test(id)));
  const { p, html } = panel("/overview", { entities: ents, devices });
  tap(p, { detail: "ups:dev_ups" });
  assert.match(html(), /class="card pdetail"/);
  assert.doesNotMatch(html(), /Battery test/);
  assert.match(html(), /<span class="grow">Status<\/span><b>Online<\/b>/);
});

test("the router tile toggles its card, one card at a time (#44)", () => {
  const wan = "sensor.box_connection_state";
  const st = { ...clone(states), [wan]: { entity_id: wan, state: "up", attributes: {} } };
  const ents = { ...clone(entities), [wan]: { entity_id: wan, device_id: "box", platform: "freebox", translation_key: "connection_state" } };
  const { p, html } = panel("/overview", { states: st, entities: ents, devices: { ...clone(devices), box: { id: "box", name: "Freebox" } } });
  assert.match(html(), /data-detail="router" aria-expanded="false"/);
  tap(p, { detail: "router" });
  assert.match(html(), /class="pnode on" data-detail="router"/);
  assert.match(html(), /class="card pdetail"><h3>Freebox/);
  tap(p, { detail: "ups:dev_ups" });
  assert.doesNotMatch(html(), /class="pnode on" data-detail="router"/);
  assert.match(html(), /class="pnode on" data-detail="ups:dev_ups"/);
});

test("on a phone the scene draws nothing under the title (#44)", () => {
  for (const tab of TABS) {
    const svg = sceneOf(tab, {}, { width: 390 });
    assert.match(svg, /viewBox="0 0 390 90"/);
    // What stands in the scene starts where the title ends
    const shift = +svg.match(/<g transform="translate\((-?[\d.]+) 0\)">/)[1];
    const fades = [...svg.matchAll(/gradientUnits="userSpaceOnUse" x1="(-?[\d.]+)"/g)].map((x) => +x[1] + shift);
    assert.ok(fades.some((x) => Math.abs(x - 234) < 1), `${tab}: ${fades}`);
  }
});

// Synology DSM's NAS as the reporter of #32 has it: the security status a safety binary sensor (off is safe), the swap
// available in MB and the 15-minute load average besides the CPU and memory usage in %
const homelabSynology32 = (status = "off") => {
  const inv = clone(inventory);
  const st = clone(states);
  const ents = clone(entities);
  const add = (id, key, state, attributes = {}) => {
    st[id] = { entity_id: id, state, attributes, last_updated: st["sensor.nas_backup_temperature"].last_updated };
    ents[id] = { entity_id: id, device_id: "dev_nas2", platform: "synology_dsm", translation_key: key };
  };
  add("binary_sensor.nas_backup_security_status", "status", status, { device_class: "safety" });
  add("sensor.nas_backup_memory_available_swap", "memory_available_swap", "6958", { unit_of_measurement: "MB" });
  add("sensor.nas_backup_cpu_load_average_15_min", "cpu_15min_load", "1.2", { unit_of_measurement: "load" });
  const nas = inv.items.find((i) => i.id === "dev_nas2");
  nas.entities = { ...nas.entities, status: "binary_sensor.nas_backup_security_status", ram: "sensor.nas_backup_memory_available_swap", cpu: "sensor.nas_backup_cpu_load_average_15_min" };
  return { inv, nas, hass: { states: st, entities: ents, devices, language: "en", themes: { darkMode: false } } };
};
const homelabTabOf = (inv, hass, tab) => {
  const p = new lib.HomelabPanel();
  p._hass = { ...hass, callService: async () => {}, callWS: async () => ({}) };
  p._inv = inv;
  p._settings = { ...inventory.settings };
  p._route = { path: `/${tab}` };
  p._render(true);
  return p.shadowRoot.innerHTML;
};
const homelabStorageOf = (inv, hass) => {
  const html = homelabTabOf(inv, hass, "storage");
  return html.slice(html.indexOf("nas-backup"));
};
const homelabNasAttention = (inv, hass) => /<b>nas-backup<\/b> · needs attention/.test(homelabTabOf(inv, hass, "overview"));

test("a Synology DSM security status off is healthy, on needs attention (#32)", () => {
  const { inv, hass } = homelabSynology32("off");
  const nas = (h) => lib.homelabModel(inv, h, inv.settings, NOW).nas.find((n) => n.id === "dev_nas2");
  assert.equal(nas(hass).healthy, true);
  assert.equal(lib.homelabModel(inv, hass, inv.settings, NOW).alerts.some((a) => a.kind === "nas" && a.item.id === "dev_nas2"), false);
  assert.equal(lib.homelabNasDetail(hass, inv.items.find((i) => i.id === "dev_nas2"), inv.items).scalars.server_status, "binary_sensor.nas_backup_security_status");
  const ok = homelabStorageOf(inv, hass);
  assert.match(ok, /<span class="pill ok"><i><\/i>healthy<\/span>/);
  assert.doesNotMatch(ok, /<span class="pill [a-z]+"><i><\/i>off</);
  assert.equal(homelabNasAttention(inv, hass), false, "the overview does not ask to check it");
  hass.states["binary_sensor.nas_backup_security_status"].state = "on";
  assert.equal(homelabNasAttention(inv, hass), true);
  assert.equal(nas(hass).healthy, false);
  assert.match(homelabStorageOf(inv, hass), /<span class="pill crit"><i><\/i>needs attention<\/span>/);
});

test("a binary sensor's health follows its class: on is a problem for safety and problem sensors", () => {
  const { inv, hass } = homelabSynology32("on");
  const nas = () => lib.homelabModel(inv, hass, inv.settings, NOW).nas.find((n) => n.id === "dev_nas2");
  hass.states["binary_sensor.nas_backup_security_status"].attributes.device_class = "problem";
  assert.equal(nas().healthy, false);
  hass.states["binary_sensor.nas_backup_security_status"].attributes.device_class = "connectivity";
  assert.equal(nas().healthy, true);
  hass.states["binary_sensor.nas_backup_security_status"].state = "off";
  assert.equal(nas().healthy, false);
  // Without a class that tells, on and off are both healthy, as before
  delete hass.states["binary_sensor.nas_backup_security_status"].attributes.device_class;
  assert.equal(nas().healthy, true);
  hass.states["binary_sensor.nas_backup_security_status"].state = "on";
  assert.equal(nas().healthy, true);
});

test("a NAS's CPU without a unit is a percentage, unless it is a load average", () => {
  const { inv, hass } = homelabSynology32();
  const nas = () => lib.homelabModel(inv, hass, inv.settings, NOW).nas.find((n) => n.id === "dev_nas2");
  const load = hass.states["sensor.nas_backup_cpu_load_average_15_min"];
  delete load.attributes.unit_of_measurement;
  assert.equal(nas().cpu, null, "a load average without a unit is still no CPU usage");
  hass.states["sensor.nas_backup_cpu"] = { entity_id: "sensor.nas_backup_cpu", state: "42", attributes: {} };
  inv.items.find((i) => i.id === "dev_nas2").entities.cpu = "sensor.nas_backup_cpu";
  assert.equal(nas().cpu, 42);
});

test("a NAS's CPU and memory are percentages only, never a size or a load average (#32)", () => {
  const { inv, hass } = homelabSynology32();
  const nas = lib.homelabModel(inv, hass, inv.settings, NOW).nas.find((n) => n.id === "dev_nas2");
  assert.equal(nas.ram, null, "6958 MB of swap is no memory usage");
  assert.equal(nas.cpu, null, "a load average is no CPU usage");
  const html = homelabStorageOf(inv, hass);
  assert.doesNotMatch(html, /6[ ,.]?958 %/);
  assert.match(html, /<span class="gl">RAM<\/span><b>31 %<\/b>/, "the real memory usage in %");
});

test("a reading chosen by hand comes before the registries' one in the Storage tab and the overview (#32)", () => {
  const { inv, hass, nas } = homelabSynology32("on");
  hass.states["sensor.nas_backup_volume_1_status"].state = "normal";
  hass.states["sensor.beszel_nas_backup_cpu"] = { entity_id: "sensor.beszel_nas_backup_cpu", state: "64", attributes: { unit_of_measurement: "%" } };
  nas.entities.status = "sensor.nas_backup_volume_1_status";
  nas.entities.cpu = "sensor.beszel_nas_backup_cpu";
  nas.manual = ["cpu", "status"];
  const d = lib.homelabNasDetail(hass, nas, inv.items);
  assert.equal(d.scalars.server_status, "sensor.nas_backup_volume_1_status");
  assert.equal(d.scalars.cpu_usage, "sensor.beszel_nas_backup_cpu");
  assert.equal(d.scalars.ram_usage, "sensor.nas_backup_memory_usage_real", "a reading not chosen stays the registries'");
  const html = homelabStorageOf(inv, hass);
  assert.match(html, /<span class="pill ok"><i><\/i>normal<\/span>/);
  assert.match(html, /<span class="gl">CPU<\/span><b>64 %<\/b>/);
  assert.equal(homelabNasAttention(inv, hass), false, "the overview reads the status chosen by hand too");
  // Without the choice, the security status (on: a problem) is read again
  nas.manual = [];
  assert.match(homelabStorageOf(inv, hass), /<span class="pill crit">/);
});

test("NAS detail: UGREEN's states found by their UGNAS id, whatever device holds them", () => {
  // The volume's entities on no device the inventory knows: still read, as ha-nas-card does
  const ents = Object.fromEntries(Object.entries(entities).filter(([, e]) => e.device_id !== "dev_nas1_v1"));
  const d = lib.homelabNasDetail({ states, entities: ents, devices }, inventory.items.find((i) => i.id === "dev_nas1"), inventory.items);
  assert.equal(d.pools[0].volumes[0].used, "sensor.nas_main_pool_1_volume_1_used_size_raw");
});

test("the plan draws a Docker host as the machine it runs on", () => {
  const { p } = panel("/overview", { entities, devices });
  const art = p._planArt();
  assert.match(art.env({ id: "a", name: "Home Assistant" }, []), /#18BCF2/);
  const nas = inventory.items.find((i) => i.id === "dev_nas1");
  assert.match(art.env({ id: "b", name: "Nas" }, [{ ...nas, brand: "ugreen" }]), /pbadge/);
  assert.match(art.env({ id: "c", name: "docker-host" }, []), /pwhale/);
});

test("a language file is fetched with the version, so an update never shows a cached older one", async () => {
  const urls = [];
  const saved = globalThis.fetch;
  globalThis.fetch = async (url) => {
    urls.push(url);
    return { ok: true, json: async () => ({ title: "Homelab" }) };
  };
  try {
    assert.equal((await lib.homelabLoadStrings("sv")).title, "Homelab");
  } finally {
    globalThis.fetch = saved;
  }
  assert.deepEqual(urls, [`/homelab_panel/i18n/sv.json?v=${lib.HOMELAB_PANEL_VERSION}`]);
});

test("settings › devices: the list, the selected device's readings, chosen ones marked (#13)", () => {
  const c = { t: (k, v) => String(lib.HOMELAB_EN[k] ?? k).replace(/\{(\w+)\}/g, (_, n) => v?.[n] ?? ""), hass: { states, devices } };
  const html = lib.homelabDevicesCard(inventory, { sel: "dev_nas1", filter: "all" }, c);
  assert.match(html, /<button class="drow on" data-dvsel="dev_nas1">/);
  assert.match(html, /edited: 2/);
  // The chosen reading in its field, the automatic one as the placeholder, with its Reset button
  assert.match(html, /class="chosen" list="hl-ents" data-dvrole="cpu" value="sensor.beszel_nas_main_cpu"/);
  assert.match(html, /data-dvreset="cpu"/);
  assert.match(html, /data-dvrole="temperature" value="" placeholder="Automatic — sensor.nas_main_cpu_temperature"/);
  assert.match(html, /<datalist id="hl-ents">/);
  // A guest follows its host: only the top-level devices are listed
  assert.ok(!html.includes('data-dvsel="dev_101"'));
  assert.equal(lib.homelabEditorDevices(inventory).every((d) => !d.parent), true);
  // The Edited filter, and the form adding a device
  assert.doesNotMatch(lib.homelabDevicesCard(inventory, { filter: "edited" }, c), /data-dvsel="dev_pve_1"/);
  const add = lib.homelabDevicesCard(inventory, { adding: true }, c);
  assert.match(add, /data-dvnew="device"/);
  assert.match(add, /<option value="nas">NAS<\/option>/);
});

test("charter: no filled button, tabs underlined, 10 px tiles, the confirmation at the top", () => {
  const css = lib.HOMELAB_STYLE;
  // Every rule that styles a button (outside of hover) leaves its face see-through; the banner's round button keeps
  // its frosted face, the tiles that are buttons (gauges, counters, nodes) their tile background.
  for (const [, sel, body] of css.matchAll(/([^{}]*(?:button|\.btn|\.chip)[^{}]*)\{([^}]*)\}/g)) {
    if (/:hover|\.hbtn|\.gauge|\.count|\.pnode|\.drow|\.bkring/.test(sel)) continue;
    const bg = body.match(/background(?:-color)?:\s*([^;]+)/);
    if (bg) assert.match(bg[1].trim(), /^(none|transparent)$/, `${sel.trim()} is filled: ${bg[1]}`);
  }
  const rule = (sel) => css.match(new RegExp(`(?:^|\\n)${sel.replace(/[.]/g, "\\.")} \\{([^}]*)\\}`))?.[1] ?? "";
  assert.match(rule(".btn"), /border:1px solid color-mix\(in srgb, var\(--hl-text\) 18%, transparent\)/);
  assert.match(rule(".btn"), /border-radius:18px/);
  assert.match(rule(".btn.accent"), /border-color:color-mix\(in srgb, var\(--hl-accent\) 60%, transparent\)/);
  assert.match(rule(".tabs button.on"), /border-bottom-color:var\(--hl-accent\)/);
  for (const sel of [".row", ".tile", ".gauge", ".count", ".pnode"]) assert.match(rule(sel), /border-radius:10px/, sel);
  assert.match(rule(".modal"), /place-items:start center/);
});

test("#34: Freebox ports are monitored only on request, and the address stays private", () => {
  const ids = ["sensor.freebox_connection_state","sensor.external_ip","binary_sensor.port_2","button.reboot"];
  const h = { entities:{},states:{} };
  ids.forEach((entity_id,i) => {
    h.entities[entity_id] = {entity_id,device_id:"box",platform:"freebox"};
    h.states[entity_id] = {state:["up","192.0.2.1","off","unknown"][i],attributes:{}};
  });
  const box = lib.homelabRouter(h);
  assert.equal(box.restart,"button.reboot");
  assert.equal(box.alerts.length,0);
  assert.doesNotMatch(JSON.stringify(box.readings),/192\.0/);
  assert.equal(lib.homelabRouter(h,{router_ports:ids[2]}).alerts.length,1);
  h.states[ids[0]].state="down";
  assert.equal(lib.homelabRouter(h).alerts[0].level,"crit");
});

test("#35: a recent VM can cover a missing HA backup, but a node timestamp alone cannot", () => {
  const id = "sensor.node_pve_last_backup";
  const h = { states:{[id]:{state:new Date(NOW-3600000).toISOString()}} };
  const src = [{platform:"backup",parts:{last:"sensor.ha"}},{platform:"proxmoxve",parts:{last:id},name:"pve"}];
  assert.equal(lib.homelabSelectBackups(h,src,{backup_source:"auto"},NOW).length,2);
  const chosen = lib.homelabSelectBackups(h,src,{backup_source:"both",backup_vm:id},NOW);
  assert.equal(chosen.length,1);
  assert.equal(lib.homelabBackupState(h,chosen[0],NOW).status,"ok");
});

test("#59: the sensor of the VM backup's success, chosen by hand", () => {
  const id = "sensor.vm_backup";
  const ok = "binary_sensor.vm_backup_ok";
  const at = (ms) => new Date(NOW - ms).toISOString();
  const h = { states: { [id]: { state: at(36e5) }, [ok]: { state: "on" }, "sensor.ha": { state: at(72e5) } } };
  const src = [{ platform: "backup", name: "Home Assistant", parts: { last: "sensor.ha" } }];
  const set = { backup_source: "proxmox", backup_vm: id, backup_vm_status: ok };
  const read = (settings) => {
    const [first] = lib.homelabSelectBackups(h, src, settings, NOW);
    return [first, lib.homelabBackupState(h, first, NOW).status];
  };
  assert.equal(read(set)[1], "ok");
  assert.ok(read(set)[0].watch.includes(ok));
  // Failed, or not known: a problem, though the timestamp is recent
  for (const state of ["off", "unavailable"]) {
    h.states[ok] = { state, last_changed: at(6e4) };
    assert.equal(read(set)[1], "failed", state);
  }
  delete h.states[ok];
  assert.equal(read(set)[1], "failed");
  // Both: Home Assistant's own good backup is kept; automatic: back to the original list
  assert.equal(read({ ...set, backup_source: "both" })[1], "ok");
  assert.equal(read({ ...set, backup_source: "auto" })[0].name, "Home Assistant");
  // Without the sensor, the timestamp alone, as before
  assert.equal(read({ ...set, backup_vm_status: "" })[1], "ok");
});

test("Freebox artwork follows the hardware even when renamed", () => {
  const wan = "sensor.router_connection_state";
  const device = { name_by_user: "Salon" };
  const h = {
    entities: { [wan]: { entity_id: wan, device_id: "router", platform: "freebox" } },
    states: { [wan]: { state: "up" } },
    devices: { router: device },
  };
  const drawings = new Set();
  for (const [model, id] of Object.entries({
    "fbxgw9-r1": "ultra", "Freebox v8 (r1)": "pop", "Freebox Delta": "delta",
    "Freebox Révolution": "revolution", "fbxgw2": "mini-4k",
  })) {
    device.model = model;
    const box = lib.homelabRouter(h);
    assert.equal(box.picture, "freebox-" + id);
    const art = lib.homelabRouterArt(box);
    assert.match(art, /^<svg .*aria-hidden="true"/);
    drawings.add(art);
  }
  assert.equal(drawings.size, 5);
});

test("router artwork uses the provider and model with a safe WAN fallback", () => {
  const wan = "sensor.router_connection_state";
  const device = {};
  const entry = { entity_id: wan, device_id: "router" };
  const h = { entities: { [wan]: entry }, states: { [wan]: { state: "down" } }, devices: { router: device } };
  for (const [platform, model, expected] of [
    ["livebox", "Livebox 6", "livebox-6"], ["livebox", "Livebox S", "livebox-s"],
    ["livebox", "KPN Box 12", "generic-hub"], ["sfrbox", "NB8", "sfr-box-8"],
    ["sfr_box_plus", "NB6VAC", "sfr-nb6vac"], ["sfr_box", "Box 7", "sfr-box-7"],
    ["bouygues", "Bbox Ultym", "bbox-ultym"], ["bbox", "Bbox Miami", "bbox-miami"],
    ["bbox", "Bbox Fibre", "bbox-fibre"], ["starlink", "Dish", "generic-dish"],
    ["fritz", "FRITZ!Box 6660", "generic-tower"], ["huawei_lte", "B525", "generic-mobile"],
    ["sagemcom_fast", "F@st 4360", "generic-router"], ["upnp", "Livebox 5", "livebox-5"],
  ]) {
    entry.platform = platform;
    device.model = model;
    const box = lib.homelabRouter(h, { router_wan: wan });
    assert.equal(box.picture, expected);
    assert.match(lib.homelabRouterArt(box), /^<svg width="140"/);
    assert.equal(box.alerts[0].level, "crit");
  }
  device.model = "Unknown";
  entry.platform = "upnp";
  assert.match(lib.homelabRouterArt(lib.homelabRouter(h, { router_wan: wan })), />WAN</);
});

test("Portainer RAM shows container bytes without endpoint capacity and a percentage when known", () => {
  const hass = { devices: { dev_docker: { id: "dev_docker", model: "Endpoint", name: "Local" } }, entities: {}, states: {} };
  const sensor = (device_id, translation_key, state, unit) => {
    const entity_id = `sensor.${device_id}_${translation_key}`;
    // New objects, as Home Assistant's frontend gives them
    hass.entities = { ...hass.entities, [entity_id]: { entity_id, device_id, platform: "portainer", translation_key } };
    hass.states = { ...hass.states, [entity_id]: { entity_id, state, attributes: { unit_of_measurement: unit } } };
  };
  sensor("dev_docker", "containers_count", "3");
  for (const id of ["app", "db", "other"]) hass.devices[id] = { id, name: id, model: "Container", via_device_id: "dev_docker" };
  sensor("app", "memory_usage", "195", "MB");
  sensor("db", "memory_usage", "5000", "KB");
  sensor("other", "memory_usage", "unavailable", "MB");
  const tile = () => panel("/containers", hass).html();
  assert.match(tile(), />RAM<\/span><b>200 MB<\/b>/);
  assert.match(panel("/overview", hass).html(), />Local · RAM<\/span><b>200 MB<\/b>/);
  sensor("app", "memory_usage", "0", "MB");
  sensor("db", "memory_usage", "unknown", "KB");
  assert.match(tile(), />RAM<\/span><b>0 B<\/b>/);
  sensor("app", "memory_usage", "unavailable", "MB");
  assert.match(tile(), />RAM<\/span><b>—<\/b>/);
  sensor("app", "memory_usage", "200", "MB");
  sensor("dev_docker", "memory_total", "400", "MB");
  assert.match(tile(), />RAM<\/span><b>50 %<\/b>/);
});

test("phones: the header goes up to the screen's edges, its content clear of them, taller when chosen", () => {
  const set = {};
  const host = (width) => ({ clientWidth: width, parentElement: {}, style: { setProperty: (k, v) => { set[k] = v; } }, toggleAttribute: (k, v) => { set[k] = v; } });
  const before = globalThis.getComputedStyle;
  globalThis.getComputedStyle = () => ({ paddingTop: "47px", paddingRight: "84px", paddingLeft: "0px" });
  try {
    assert.deepEqual(lib.homelabPhone(host(382), "tall"), { left: 0, right: 84, top: 47, width: 466, tall: true });
    assert.deepEqual([set["--ph-t"], set["--ph-r"], set["--ph-l"], set["ph-tall"]], ["47px", "84px", "0px", true]);
    assert.equal(lib.homelabPhone(host(382), "normal").tall, false);
    assert.equal(lib.homelabPhone(host(1200), "tall").tall, false);
  } finally {
    globalThis.getComputedStyle = before;
  }
  assert.deepEqual(lib.homelabPhone(host(0), "tall"), { left: 0, right: 0, top: 0, width: 1216, tall: false });
  // The tall scene has the whole width: nothing of it fades beside the title, its right end clear of the strip
  const tall = sceneOf("overview", {}, { width: 466, edge: 84, tall: true });
  assert.doesNotMatch(tall, /<mask/);
  assert.match(tall, /viewBox="0 0 723 90"/);
});

test("a method of an embedded view is never overwritten by a field of the same name (#55)", () => {
  // The Proxmox section's _dirty() was replaced by the « draw pending » flag of proxmoxHoldUnderPress: its Settings
  // sub-tab stayed empty from the first press on.
  const dir = new URL("../custom_components/homelab_panel/frontend/modules/", import.meta.url);
  const read = (f) => readFileSync(new URL(f, dir), "utf8");
  for (const file of readdirSync(dir).filter((f) => f.endsWith(".js"))) {
    const source = read(file);
    const shared = file === "proxmox-panel.js" ? read("proxmox-common.js") : "";
    const methods = new Set([...source.matchAll(/^ {2}(?:async )?(_\w+)\([^)]*\) \{$/gm)].map((m) => m[1]));
    const fields = new Set([...`${source}\n${shared}`.matchAll(/\b(?:this|host|card)\.(_\w+)(?:\s*(?:\?\?|\|\||&&)?=)(?![=>])/g)].map((m) => m[1]));
    assert.deepEqual([...methods].filter((m) => fields.has(m)), [], file);
  }
});

test("a UGREEN NAS: its disks by bay, its single case fan without a number (#55)", () => {
  const ents = {};
  const sts = {};
  const add = (key, state) => {
    const id = `sensor.ugreen_nas_${key}`;
    ents[id] = { entity_id: id, device_id: "nas", platform: "ugreen" };
    sts[id] = { entity_id: id, state: String(state), attributes: { UGNAS_device_id: "u1" } };
  };
  add("cpu_fan", 0);
  add("device_fan", 700);
  for (const [i, label] of ["Disk 1", "Disk 3", "Disk 2", "Disk 4"].entries()) add(`pool_1_disk_${i + 1}_label`, label);
  add("pool_2_disk_1_label", "M.2 SSD 1");
  const hass = { states: sts, entities: ents, devices: {} };
  const nas = { id: "nas", kind: "nas", platform: "ugreen", name: "NAS", entities: {} };
  const d = lib.homelabNasDetail(hass, nas, [nas]);
  assert.deepEqual([...d.fans], ["sensor.ugreen_nas_device_fan"]);
  assert.deepEqual(d.pools[0].disks.map((k) => sts[k.label].state), ["Disk 1", "Disk 2", "Disk 3", "Disk 4"]);
  // The Storage tab's own view
  const source = readFileSync(new URL("../custom_components/homelab_panel/frontend/modules/nas.js", import.meta.url), "utf8").split("export const instances")[0];
  const { discover, NasView } = vm.runInNewContext(`${source}\n({ discover, NasView })`, { HTMLElement: class {}, Intl });
  const view = Object.create(NasView.prototype);
  Object.assign(view, { _hass: hass, _config: {}, _t: (k) => ({ disk_n: "Disk {n}", cpu_fan: "CPU fan", device_fan: "Fan", rpm: "rpm" })[k] || k, _loc: () => "en", _level: () => "" });
  const found = discover(hass, "u1");
  const disks = [...view._disks(found).matchAll(/<span>((?:Disk|M\.2)[^<]*)</g)].map((m) => m[1]);
  assert.deepEqual(disks, ["Disk 1", "Disk 2", "Disk 3", "Disk 4", "M.2 SSD 1"]);
  assert.match(view._fans(found), />CPU fan<\/div><div class="v">0 rpm<[\s\S]*>Fan<\/div><div class="v">700 rpm</);
});

test("the Internet speed section shows with any speed test integration, Speedtest.net or not (#55)", () => {
  const model = lib.homelabModel({ items: [] }, { states: {} });
  const network = (platform) => lib.homelabModules({ entities: { "sensor.a": { platform } }, states: {} }, model, {}, null).network.map((v) => v[0]);
  for (const platform of ["speedtestdotnet", "speedtest_tracker", "ookla_speedtest", "fastdotcom", "iperf3"]) assert.deepEqual([...network(platform)], ["speedtest"], platform);
  assert.deepEqual([...network("sun")], []);
});
