// The Resources tab and its terminal: the machines watched by Glances (#60).
import assert from "node:assert/strict";
import { mock, test } from "node:test";
import { devices, entities, inventory, NOW, single, states, statistics, terminal } from "../scripts/mock-servers.mjs";
import { lib } from "./load.mjs";

mock.method(Date, "now", () => NOW);
const ids = (list) => list.map((s) => s.name);
const servers = (sort, inv = inventory, hass = { states }) => lib.homelabServers(inv, hass, {}, sort, NOW);
const settle = () => new Promise((done) => setTimeout(done, 5));
const panel = (inv = inventory, extra = {}) => {
  const p = new lib.HomelabPanel();
  const calls = [];
  p._hass = { states, entities, devices, language: "en", themes: { darkMode: false }, callWS: async (m) => (calls.push(m), m.type === "recorder/statistics_during_period" ? statistics : {}), ...extra };
  p._inv = inv;
  p._settings = { ...inv.settings };
  p._route = { path: "/resources" };
  p._render(true);
  return { p, calls, html: () => p.shadowRoot.innerHTML };
};
const click = (p, dataset) => p._onClick({ target: {}, composedPath: () => [{ dataset }] });

test("the machines: those needing attention first, or by a figure, the silent one apart", () => {
  assert.deepEqual(ids(servers("watch")), ["raspberry-pi", "mini-pc", "vps-web", "zimaos"]);
  assert.deepEqual(ids(servers("name")), ["mini-pc", "raspberry-pi", "vps-web", "zimaos"]);
  assert.deepEqual(ids(servers("cpu")), ["mini-pc", "zimaos", "vps-web", "raspberry-pi"]);
  assert.deepEqual(ids(servers("disk")), ["mini-pc", "zimaos", "vps-web", "raspberry-pi"]);
  assert.deepEqual(ids(servers("nonsense")), ids(servers("watch")));
});

test("a machine's figures and levels", () => {
  const [off, pc] = servers("watch");
  assert.deepEqual([off.up, off.level, Math.round(off.since)], [false, "crit", 7200]);
  assert.deepEqual([pc.cpuLevel, pc.ramLevel, pc.temp.name, pc.temp.level, pc.level], ["warn", "warn", "Package id 0", "warn", "warn"]);
  assert.deepEqual(pc.fs.map((f) => [f.name, f.level]), [["/var/lib/docker", "warn"], ["/", ""]]);
  assert.deepEqual([pc.net.length, pc.netMore, pc.io.length, pc.ioMore], [2, 3, 2, 2]);
  assert.equal(pc.ramTotal, (13210 + 2560) * 1024 ** 2);
  assert.equal(pc.sensors.find((s) => s.name === "sda").drive, true);
});

test("a small image mounted read-only, always full, is no alert; without a size the free space gives it", () => {
  const raw = structuredClone(inventory.servers[2]);
  const st = { ...states };
  const set = (id, state, unit) => ((st[id] = { state: String(state), attributes: { unit_of_measurement: unit } }), id);
  raw.fs = [
    { name: "/opt/image", entities: { pct: set("sensor.a", 100, "%"), used: set("sensor.b", 0.1, "GiB"), total: set("sensor.c", 0.1, "GiB") } },
    { name: "/srv", entities: { used: set("sensor.d", 30, "GiB"), free: set("sensor.e", 10, "GiB") } },
  ];
  const [s] = servers("watch", { servers: [raw] }, { states: st });
  assert.equal(s.level, "ok");
  assert.equal(s.fs.find((f) => f.name === "/srv").pct, 75);
});

test("the tab shows with Glances only, one machine open at a time", async () => {
  const none = panel({ ...inventory, servers: [] });
  assert.doesNotMatch(none.html(), /data-tab="resources"/);
  const { p, calls, html } = panel();
  assert.match(html(), /data-tab="resources" class="on"/);
  assert.doesNotMatch(html(), /undefined|NaN|\[object Object\]/);
  // The first one that answers is open, and only it has its sections
  assert.match(html(), /data-rs="dev_mini_pc" aria-expanded="true"/);
  assert.equal([...html().matchAll(/class="rs-open"/g)].length, 1);
  assert.match(html(), /Glances does not answer/);
  assert.match(html(), /\/var\/lib\/docker 91 %/);
  click(p, { rs: "dev_zimaos" });
  assert.match(html(), /data-rs="dev_zimaos" aria-expanded="true"/);
  assert.match(html(), /data-rs="dev_mini_pc" aria-expanded="false"/);
  click(p, { rs: "dev_zimaos" });
  assert.doesNotMatch(html(), /class="rs-open"/);
  click(p, { rssort: "name" });
  assert.match(html(), /data-rssort="name" class="on"/);
  await settle();
  assert.ok(calls.every((m) => m.type === "recorder/statistics_during_period"));
});

test("two curves are read per machine opened, once in five minutes", async () => {
  const { p, calls, html } = panel();
  assert.doesNotMatch(html(), /class="rs-plot"/);
  await settle();
  assert.match(html(), /class="rs-plot"/);
  for (let i = 0; i < 5; i++) p._render(true);
  assert.equal(calls.length, 1);
  assert.deepEqual(calls[0].statistic_ids, ["sensor.mini_pc_cpu_usage", "sensor.mini_pc_memory_usage"]);
  assert.equal(calls[0].period, "5minute");
  click(p, { rs: "dev_zimaos" });
  click(p, { rs: "dev_mini_pc" });
  assert.equal(calls.length, 2);
});

test("a machine alone has no list", () => {
  const { html } = panel(single);
  assert.doesNotMatch(html(), /data-rssort|data-rs=/);
  assert.match(html(), /<h3>zimaos<\/h3>/);
  assert.match(html(), /RAID md0/);
});

test("only what the tab shows draws it again", () => {
  const watched = lib.homelabServerWatch(inventory, "dev_mini_pc");
  assert.ok(watched.includes("sensor.mini_pc_nvme0n1_disk_read"));
  assert.ok(!watched.includes("sensor.mini_pc_nvme0n1p1_read"), "a partition is only counted");
  assert.ok(!watched.includes("sensor.zimaos_sda_disk_read"), "a closed machine");
});

test("the header: a screen per machine, a red cross on the silent one", () => {
  const m = lib.homelabModel(inventory, { states }, inventory.settings);
  const data = lib.homelabSceneData("resources", m, { hass: { states }, servers: servers("watch") });
  assert.deepEqual(data.servers.map((s) => s.up), [true, true, true, false]);
  assert.equal([...lib.homelabScene({ tab: "resources", data }).matchAll(/#e5383b" class="bl"/g)].length, 1);
});

test("names are escaped, on the page and in the terminal", () => {
  const evil = structuredClone(single);
  evil.servers[0].name = "<img src=x>";
  evil.servers[0].fs[0].name = '"><b>x</b>';
  assert.doesNotMatch(panel(evil).html(), /<img src=x>|"><b>x<\/b>/);
  const d = structuredClone(terminal);
  for (const list of [d.processes, d.containers, d.net, d.io, d.fs, d.sensors]) list[0].name = "<img src=x>";
  Object.assign(d.processes[0], { user: "<i>", args: "<script>", path: "<u>" });
  Object.assign(d, { os: "<img src=x>", ip: "<img src=x>", cpu_name: "<img src=x>" });
  const html = lib.homelabTermPage(d, { servers: servers("watch", evil), sel: "dev_zimaos", by: "cpu" });
  assert.doesNotMatch(html, /<img|<i>|<script|<u>/);
});

test("the terminal: Glances' figures, its levels, the processes in either order", () => {
  const { homelabTermSize: size } = lib;
  assert.deepEqual([size(0), size(999), size(7 * 1024), size(12.9 * 1024 ** 3), size(420 * 1024 ** 3), size(null), size(1.55e6 * 8, "b")], ["0", "999", "7.00K", "12.9G", "420G", "-", "11.8Mb"]);
  const byCpu = lib.homelabTermScreen(terminal, "cpu");
  assert.match(byCpu, /<tbody><tr><td class="n cr">186\.2/);
  assert.match(byCpu, /1 mini-pc|CONTAINERS<\/b> 9 sorted/);
  assert.match(byCpu, /CRITICAL<\/span> on LOAD/);
  assert.doesNotMatch(byCpu, /steal|undefined|NaN/);
  const byMem = lib.homelabTermScreen(terminal, "mem");
  assert.ok(byMem.indexOf("immich_ml") < byMem.indexOf("restic"));
});

test("without Glances' answer, the terminal shows what the sensors tell", () => {
  const s = servers("name").at(-1);
  const html = lib.homelabTermPage(lib.homelabTermFromSensors(s), { servers: servers("name"), sel: s.id, by: "cpu" });
  assert.match(html, /CONTAINERS<\/b> 12 running/);
  assert.match(html, /Uptime: 12 days/);
  assert.doesNotMatch(html, /<table|undefined|NaN|null/);
  const off = servers("watch")[0];
  assert.match(lib.homelabTermPage(null, { servers: servers("watch"), sel: off.id, by: "cpu" }), /OFFLINE/);
  assert.match(lib.homelabTermPage(undefined, { servers: servers("watch"), sel: s.id, by: "cpu" }), /Loading/);
});

test("the header shows one screen per machine, a phone the first to look at only", () => {
  const servers = [{ up: true, bars: [] }, { up: true, bars: [] }, { up: false, bars: [] }];
  const screens = (width) => lib.homelabScene({ tab: "resources", data: { servers }, width }).split('width="80" height="45"').length - 1;
  assert.equal(screens(1216), 3);
  assert.equal(screens(390), 1);
});
