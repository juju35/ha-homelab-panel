// SNMP Device (juju35/ha-snmp-device): its NAS and servers in the Storage tab, its UPS in the Power tab.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import vm from "node:vm";
import { element, lib } from "./load.mjs";

const view = (name, names) => {
  const source = readFileSync(new URL(`../custom_components/homelab_panel/frontend/modules/${name}.js`, import.meta.url), "utf8").split("export const instances")[0];
  return vm.runInNewContext(`${source}\n({ ${names} })`, { HTMLElement: class {}, Intl });
};
const plain = (x) => JSON.parse(JSON.stringify(x));
const device = (info, rows) => {
  const hass = { language: "en", states: {}, entities: {}, devices: { dev: { id: "dev", name: "rack", ...info } } };
  for (const [object, translation_key, name, state, attributes = {}] of rows) {
    const entity_id = `${translation_key === "online" ? "binary_sensor" : "sensor"}.${object}`;
    hass.entities[entity_id] = { entity_id, platform: "snmp_device", device_id: "dev", name, ...(translation_key ? { translation_key } : {}) };
    hass.states[entity_id] = { entity_id, state: String(state), attributes };
  }
  return hass;
};
const NAS = [
  ["online", "online", "Online", "on"],
  ["boot", "last_restart", "Last restart", "2026-12-20T08:00:00+00:00", { device_class: "timestamp" }],
  ["cpu", "cpu", "CPU usage", 9, { unit_of_measurement: "%" }],
  ["hot", null, "Hottest disk", 61, { unit_of_measurement: "°C" }],
  ["sys", null, "System status", "normal"],
  ["eth0_rx", "received_rate", "eth0 receive rate", 800, { unit_of_measurement: "kB/s" }],
];
const nasItem = { id: "dev", kind: "nas", source: "nas", platform: "snmp_device", name: "rack", model: "DS923+", manufacturer: "Synology", entities: { cpu: "sensor.cpu", uptime: "sensor.boot", status: "sensor.sys", lan_down: "sensor.eth0_rx" } };
const diskItem = { id: "dev:hottest", kind: "disk", source: "nas", platform: "snmp_device", name: "Hottest disk", parent: "dev", entities: { temperature: "sensor.hot" } };

test("SNMP Device NAS: model, hot disk, detail and drawing", () => {
  const hass = device({ manufacturer: "Synology", model: "DS923+" }, NAS);
  const items = [nasItem, diskItem];
  const m = lib.homelabModel({ items }, hass);
  assert.equal(m.nas[0].up, true);
  assert.equal(m.nas[0].healthy, true);
  assert.equal(m.nas[0].cpu, 9);
  assert.deepEqual(m.alerts.map((a) => a.kind), ["nas"], "a disk too hot is told");
  const d = lib.homelabNasDetail(hass, nasItem, items);
  assert.deepEqual(plain(d.scalars), { cpu_usage: "sensor.cpu", boot: "sensor.boot", lan_down: "sensor.eth0_rx", server_status: "sensor.sys" });
  assert.equal(d.pools[0].disks[0].fallback, "Hottest disk");
  assert.match(lib.homelabNasSvg("Linux 6.1", "snmp"), /#6e8bff/);
});

test("SNMP Device NAS: the Storage tab's own view", () => {
  const { discover, listNas, BRAND_LOGOS } = view("nas", "discover, listNas, BRAND_LOGOS");
  const hass = device({ manufacturer: "Synology", model: "DS923+" }, NAS);
  const nas = discover(hass, "rack");
  assert.equal(nas.maker, "synology");
  assert.equal(nas.scalars.server_status, "sensor.sys");
  assert.equal(nas.pools[1].disks.hottest.temperature, "sensor.hot");
  assert.match(BRAND_LOGOS.snmp, /^data:image\/svg/);
  assert.equal(listNas(device({ manufacturer: "Netgear", model: "GS308T" }, NAS.slice(0, 3))).length, 0);
});

test("SNMP Device UPS: the Power tab's own view, and the alert on battery", () => {
  const rows = (source) => [["src", null, "Output source", source], ["bat", null, "Battery charge", 100, { unit_of_measurement: "%" }], ["load", null, "Load", 20, { unit_of_measurement: "%" }], ["temp", null, "Temperature", 30]];
  const { listDevices, findDevice, parseStatus, statusOnBattery } = view("ups", "listDevices, findDevice, parseStatus, statusOnBattery");
  const hass = device({ manufacturer: "APC", model: "Smart-UPS" }, rows("normal"));
  assert.deepEqual(plain(listDevices(hass)), [{ value: "dev", label: "rack (SNMP Device)" }]);
  assert.deepEqual(plain(findDevice(hass, { device: "dev" }).dev.entities), { status: "sensor.src", battery: "sensor.bat", load: "sensor.load" });
  assert.equal(listDevices(device({ model: "GS308T" }, NAS.slice(0, 3))).length, 0);
  for (const [state, key] of [["normal", "online"], ["online", "online"], ["boost", "online"], ["buck", "online"], ["battery", "on_battery"], ["battery test", "test"], ["bypass", "bypass"], ["off", "offline"], ["overload", "overload"]]) assert.equal(parseStatus(state).key, key, state);
  assert.equal(statusOnBattery("battery"), true);
  assert.equal(statusOnBattery("battery test"), false);
  const ups = { id: "dev", kind: "ups", platform: "snmp_device", name: "rack", entities: { status: "sensor.src", battery: "sensor.bat" } };
  const onBattery = (source) => lib.homelabModel({ items: [ups] }, device({}, rows(source))).ups[0].onBattery;
  assert.deepEqual(["normal", "battery", "battery test"].map(onBattery), [false, true, false]);
});

test("a switch read by SNMP Device stays out of the views, without a copy of every state", () => {
  const Panel = element("homelab-panel");
  const hassOf = (platform) => ({ devices: {}, entities: { "sensor.sw": { entity_id: "sensor.sw", platform, device_id: "sw" }, "sensor.x": { entity_id: "sensor.x", platform: "mqtt" } }, states: { "sensor.sw": { state: "1" }, "sensor.x": { state: "1" } } });
  const shown = (hass) => Panel.prototype._moduleHass.call({ _hass: hass, _inv: { items: [], devices: [] } });
  const snmp = hassOf("snmp_device");
  assert.deepEqual(Object.keys(shown(snmp).entities), ["sensor.x"]);
  assert.equal(shown(snmp).states, snmp.states);
  // Another integration's device left out: its states too, some views read them by themselves
  assert.deepEqual(Object.keys(shown(hassOf("glances")).states), ["sensor.x"]);
});
