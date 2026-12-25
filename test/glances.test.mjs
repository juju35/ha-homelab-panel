import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import vm from "node:vm";
import { element, lib } from "./load.mjs";

const url = new URL("../custom_components/homelab_panel/frontend/modules/nas.js", import.meta.url);
const source = readFileSync(url, "utf8").split("export const instances")[0];
const { discover, listNas, BRAND_LOGOS } = vm.runInNewContext(source + "\n({ discover, listNas, BRAND_LOGOS })", { HTMLElement: class {} });

// The entities of the core integration (#60): one device, the file system or sensor told by the name
const ROWS = {
  "sensor.zima_cpu": ["cpu_usage", "CPU usage", "12", "%"],
  "sensor.zima_ram": ["memory_usage", "Memory usage", "41", "%"],
  "sensor.zima_uptime": ["uptime", "Uptime", "2026-12-20T08:00:00+00:00"],
  "sensor.zima_data_size": ["disk_size", "/DATA disk size", "400", "GiB"],
  "sensor.zima_data_used": ["disk_used", "/DATA disk used", "100", "GiB"],
  "sensor.zima_hdd_size": ["disk_size", "/media/HDD disk size", "3600", "GiB"],
  "sensor.zima_hdd_used": ["disk_used", "/media/HDD disk used", "900", "GiB"],
  "sensor.zima_package": ["temperature", "Package id 0 temperature", "52", "°C"],
  "sensor.zima_sda": ["temperature", "sda temperature", "34", "°C"],
  "sensor.zima_eth0_rx": ["network_rx", "eth0 RX", "8", "Mbit/s"],
};
const homelab = () => {
  const hass = { states: {}, entities: {}, devices: { zima: { id: "zima", name: "ZimaOS" }, other: { id: "other", name: "Desktop" } } };
  for (const [entity_id, [translation_key, name, state, unit]] of Object.entries(ROWS)) {
    hass.entities[entity_id] = { entity_id, platform: "glances", device_id: "zima", translation_key, name };
    hass.states[entity_id] = { entity_id, state, attributes: { unit_of_measurement: unit } };
  }
  hass.entities["sensor.desktop_cpu"] = { entity_id: "sensor.desktop_cpu", platform: "glances", device_id: "other", translation_key: "cpu_usage" };
  hass.states["sensor.desktop_cpu"] = { state: "3", attributes: { unit_of_measurement: "%" } };
  return hass;
};
const part = (kind, name, entities) => ({ id: `zima:${name}`, kind, source: "nas", platform: "glances", name, parent: "zima", entities });
const inventory = () => ({
  items: [
    part("volume", "/DATA", { used: "sensor.zima_data_used", total: "sensor.zima_data_size" }),
    part("volume", "/media/HDD", { used: "sensor.zima_hdd_used", total: "sensor.zima_hdd_size" }),
    part("disk", "sda", { temperature: "sensor.zima_sda" }),
    {
      id: "zima", kind: "nas", source: "nas", platform: "glances", name: "ZimaOS", parent: null,
      entities: { cpu: "sensor.zima_cpu", ram: "sensor.zima_ram", uptime: "sensor.zima_uptime", temperature: "sensor.zima_package", lan_down: "sensor.zima_eth0_rx" },
    },
  ],
  devices: [],
});

test("Glances: the Storage view reads the server's volumes, drives and readings", () => {
  const nas = discover(homelab(), "ZimaOS");
  assert.equal(nas.brand, "glances");
  assert.match(BRAND_LOGOS.glances, /^data:image\/svg/);
  assert.equal(nas.scalars.cpu_usage, "sensor.zima_cpu");
  assert.equal(nas.scalars.cpu_temp, "sensor.zima_package");
  assert.equal(nas.scalars.lan_down, "sensor.zima_eth0_rx");
  assert.deepEqual(Object.keys(nas.pools[1].volumes), ["/DATA", "/media/HDD"]);
  assert.equal(nas.pools[1].disks.sda.temperature, "sensor.zima_sda");
});

test("Glances: the overview sums the volumes and draws the server", () => {
  const { homelabModel, homelabNasDetail } = lib;
  const hass = homelab();
  const inv = inventory();
  const [nas] = homelabModel(inv, hass).nas;
  assert.equal(nas.brand, "glances");
  assert.equal(nas.cpu, 12);
  assert.equal(nas.temp, 52);
  assert.equal(nas.healthy, true);
  assert.equal(nas.pct, 25);
  assert.equal(nas.total, 4000 * 1024 ** 3);
  const detail = JSON.parse(JSON.stringify(homelabNasDetail(hass, nas, inv.items)));
  assert.deepEqual(detail.scalars, { cpu_usage: "sensor.zima_cpu", ram_usage: "sensor.zima_ram", boot: "sensor.zima_uptime", lan_down: "sensor.zima_eth0_rx" });
  assert.deepEqual(detail.pools[0].volumes.map((v) => v.fallback), ["/DATA", "/media/HDD"]);
  assert.deepEqual(detail.pools[0].disks.map((d) => d.fallback), ["sda"]);
});

test("Glances: a machine the panel does not show as a NAS stays out of the Storage view", () => {
  const HomelabPanel = element("homelab-panel");
  const hass = homelab();
  assert.equal(listNas(hass).length, 2);
  const filter = (inv) => HomelabPanel.prototype._moduleHass.call({ _hass: hass, _inv: inv });
  assert.deepEqual(Array.from(listNas(filter(inventory())), (x) => x.label), ["ZimaOS"]);
  // Hidden in the settings: out of the items
  assert.equal(listNas(filter({ items: [], devices: [{ id: "zima", hidden: true }] })).length, 0);
  assert.equal(filter(null), hass);
});

test("Glances: a file system seen under two paths counts once in the overview", () => {
  const { homelabDistinctVolumes, homelabModel, homelabNasFigures } = lib;
  const hass = homelab();
  const inv = inventory();
  inv.items.push(part("volume", "/mnt/data", { used: "sensor.zima_data_used", total: "sensor.zima_data_size" }));
  const [nas] = homelabModel(inv, hass).nas;
  assert.equal(nas.total, 4000 * 1024 ** 3);
  assert.equal(nas.volumes.length, 3);
  assert.equal(homelabNasFigures({ hass, items: inv.items }, nas).total, 4000 * 1024 ** 3);
  // Two new drives of one model, or another integration's equal volumes: both count
  const drives = (used) => [{ used, total: 4e12 }, { used, total: 4e12 }];
  assert.equal(homelabDistinctVolumes("glances", drives(5e8)).length, 2);
  assert.equal(homelabDistinctVolumes("glances", drives(5e11)).length, 1);
  assert.equal(homelabDistinctVolumes("synology_dsm", drives(5e11)).length, 2);
});
