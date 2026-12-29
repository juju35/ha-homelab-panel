// Four machines watched by Glances, for the Resources tab: one needing attention, two fine, one that does not answer;
// their inventory as glances.py gives it, their statistics and what homelab_panel/glances answers. Neutral names and
// documentation addresses only (RFC 5737).
import * as homelab from "./mock-states.mjs";

export const NOW = homelab.NOW;
export const states = { ...homelab.states };
export const { devices, entities } = homelab;
const GIB = 1024 ** 3;
const slug = (s) => s.toLowerCase().replace(/\W+/g, "_").replace(/^_|_$/g, "");

/** A machine from its figures: its sensors in the states, and its entry of the inventory. */
const machine = (name, m) => {
  const base = `sensor.${slug(name)}`;
  const at = new Date(NOW - (m.off ? 7200e3 : 30e3)).toISOString();
  const sensor = (label, value, unit) => {
    const id = `${base}_${slug(label)}`;
    states[id] = { entity_id: id, state: m.off ? "unavailable" : String(value), attributes: unit ? { unit_of_measurement: unit } : {}, last_updated: at, last_changed: at };
    return id;
  };
  const role = (label, value, unit) => (value === undefined ? undefined : sensor(label, value, unit));
  const parts = (list, make) => (list || []).map(([n, ...v]) => ({ name: n, minor: false, entities: make(n, ...v) }));
  const idle = (list) => (list || []).map((n) => ({ name: n, minor: true, entities: { read: sensor(`${n} read`, 0, "MB/s") } }));
  const roles = {
    cpu: role("cpu usage", m.cpu, "%"), ram: role("memory usage", m.ram?.[0], "%"), ram_used: role("memory use", m.ram?.[1], "MiB"), ram_free: role("memory free", m.ram?.[2], "MiB"),
    swap: role("swap usage", m.swap?.[0], "%"), swap_used: role("swap use", m.swap?.[1], "GiB"), swap_free: role("swap free", m.swap?.[2], "GiB"),
    load: role("cpu load", m.load), uptime: role("uptime", m.days && new Date(NOW - m.days * 86400e3).toISOString()),
    tasks: role("total", m.tasks?.[0]), threads: role("threads", m.tasks?.[1]), tasks_running: role("running", m.tasks?.[2]), tasks_sleeping: role("sleeping", m.tasks?.[3]),
    containers: role("containers active", m.ct?.[0]), containers_cpu: role("containers cpu usage", m.ct?.[1], "%"), containers_ram: role("containers memory used", m.ct?.[2], "MiB"),
  };
  return {
    id: `dev_${slug(name)}`,
    name,
    entities: Object.fromEntries(Object.entries(roles).filter(([, v]) => v)),
    fs: parts(m.fs, (n, pct, used, total) => ({ pct: sensor(`root${n} disk usage`, pct, "%"), used: sensor(`root${n} disk used`, used, "GiB"), total: sensor(`root${n} disk size`, total, "GiB") })),
    net: [...parts(m.net, (n, down, up) => ({ down: sensor(`${n} rx`, down, "Mbit/s"), up: sensor(`${n} tx`, up, "Mbit/s") })), ...idle(m.virtual)],
    io: [...parts(m.io, (n, read, write) => ({ read: sensor(`${n} disk read`, read, "MB/s"), write: sensor(`${n} disk write`, write, "MB/s") })), ...idle(m.idle)],
    sensors: parts(m.sensors, (n, value, kind = "temperature") => ({ [kind]: sensor(`${n} ${kind}`, value, kind === "fan" ? "rpm" : "°C") })),
    raid: parts(m.raid, (n, used, available) => ({ used: sensor(`${n} used`, used), available: sensor(`${n} available`, available) })),
    gpu: [],
  };
};
const range = (n, name) => Array.from({ length: n }, (_, i) => name(i));

const servers = [
  machine("mini-pc", {
    cpu: 78, ram: [84, 13210, 2560], swap: [22, 1.8, 6.2], load: 3.42, days: 41, tasks: [412, 1688, 6, 290], ct: [9, 61, 10046],
    fs: [["/", 58, 27, 46], ["/var/lib/docker", 91, 420, 461]], net: [["enp1s0", 12.4, 3.1], ["wg0", 0.2, 0.4]], virtual: ["docker0", "lo", "veth1a2b"],
    io: [["nvme0n1", 18.2, 41.7], ["sda", 0.4, 0]], idle: ["nvme0n1p1", "nvme0n1p2"], sensors: [["Package id 0", 76], ["Core 0", 74], ["Core 1", 76], ["Composite", 43], ["sda", 36, "drive"], ["Fan 1", 2340, "fan"]],
  }),
  machine("raspberry-pi", { off: true, cpu: 0, ram: [0, 0, 0], fs: [["/", 0, 0, 0]] }),
  machine("vps-web", { cpu: 6, ram: [38, 1518, 2476], swap: [4, 0.08, 1.92], load: 0.18, days: 128, tasks: [148, 310, 1, 96], ct: [4, 2.1, 922], fs: [["/", 44, 35.2, 80]], net: [["ens3", 0.8, 2.2]], virtual: ["lo"], io: [["vda", 0.1, 0.6]], idle: ["vda1"] }),
  machine("zimaos", {
    cpu: 11, ram: [17, 4096, 19866], swap: [0, 0, 7.8], load: 0.53, days: 12, tasks: [364, 1014, 1, 236], ct: [12, 4.7, 2250],
    fs: [["/DATA", 25, 102, 400], ["/media/HDD", 63, 2268, 3600]], net: [["eth0", 0.1, 1.4]], virtual: ["docker0", "lo"], io: [["md0", 0.3, 0], ["nvme0n1", 0, 0.05], ["sda", 0.3, 0]],
    idle: range(16, (i) => `nbd${i}`), sensors: [["Package id 0", 46], ["Composite", 41], ["sda", 34, "drive"]], raid: [["md0", 3, 3]],
  }),
];
export const inventory = { ...homelab.inventory, servers };
/** The panel with one machine only: no list, its sections straight away. */
export const single = { ...inventory, servers: servers.slice(3) };

/** What recorder/statistics_during_period answers: a wave ending on the current value, a point every five minutes. */
export const statistics = Object.fromEntries(
  servers.flatMap((s, k) =>
    [s.entities.cpu, s.entities.ram].map((id, j) => {
      const last = Number.parseFloat(states[id].state) || 0;
      const wave = (i) => (j ? 0.06 : 0.35) * last * (Math.sin(i / 30 + k) * 0.6 + Math.sin(i / 11 + k * 2) * 0.3);
      const points = Array.from({ length: 288 }, (_, i) => ({ start: NOW - (288 - i) * 300e3, mean: Math.max(0, Math.min(100, last + wave(i) - wave(287))) }));
      return [id, points];
    }),
  ),
);

const process = (cpu, mem, virt, res, pid, user, time, threads, nice, status, read, write, path, name, args = "") => ({ cpu, mem, virt: virt * 1024 ** 2, res: res * 1024 ** 2, pid, user, time, threads, nice, status, read: read * 1024, write: write * 1024, path, name, args });
const container = (name, status, uptime, cpu, mem, down, up, ports) => ({ name, status, uptime, cpu, mem: mem * 1024 ** 2, down: down * 128, up: up * 128, ports });
const seconds = (y, mo, d, h, mi, s) => new Date(y, mo - 1, d, h, mi, s).getTime() / 1000;
/** What homelab_panel/glances answers for mini-pc; the others keep their sensors. */
export const terminal = {
  now: "2026-11-27 18:30:00 UTC", host: "mini-pc", os: "Debian GNU/Linux 13 64bit / Linux 6.12.57", ip: "192.0.2.21/24", uptime: "41 days, 3:12:08",
  cpu_name: "Intel(R) N100", hz: 3.32e9, hz_max: 3.4e9,
  cpu: { total: 78, user: 61.2, system: 12.4, iowait: 3.9, idle: 22, irq: 0, nice: 0.5, steal: null, ctx_sw: 21400, inter: 14100, sw_int: 9200 },
  mem: { percent: 84, total: 15.4 * GIB, used: 12.9 * GIB, free: 2.5 * GIB, active: 9.84 * GIB, inactive: 3.02 * GIB, buffers: 0.4 * GIB, cached: 4.18 * GIB },
  swap: { percent: 22, total: 8 * GIB, used: 1.76 * GIB, free: 6.24 * GIB },
  load: { min1: 4.12, min5: 3.77, min15: 3.42, cpucore: 4 },
  net: [{ name: "enp1s0", down: 1.55e6, up: 387e3 }, { name: "wg0", down: 25e3, up: 50e3 }],
  io: [{ name: "nvme0n1", read: 18.2e6, write: 41.7e6 }, { name: "sda", read: 4e5, write: 0 }],
  fs: [{ name: "/", used: 27 * GIB, size: 46 * GIB, percent: 58 }, { name: "/var/lib/docker", used: 420 * GIB, size: 461 * GIB, percent: 91 }],
  raid: [],
  sensors: [["Package id 0", 76, "C"], ["Composite", 43, "C"], ["sda", 36, "C"], ["Fan 1", 2340, "R"]].map(([name, value, unit]) => ({ name, value, unit })),
  containers: [
    container("immich-machine-learning", "healthy", "41 days", 24.1, 3174, 12, 9, "3003/tcp"),
    container("jellyfin", "healthy", "9 days", 18.6, 2253, 88, 2400, "8096->8096/tcp"),
    container("immich-server", "healthy", "41 days", 7.9, 1126, 310, 420, "2283->2283/tcp"),
    container("immich-postgres", "healthy", "41 days", 4.6, 1454, 96, 128, "5432/tcp"),
    container("mariadb", "running", "41 days", 2.7, 812, 4, 6, "3306/tcp"),
    container("uptime-kuma", "healthy", "41 days", 1.2, 219, 9, 4, "3001->3001/tcp"),
    container("immich-redis", "healthy", "41 days", 0.9, 96, 75, 26, "6379/tcp"),
    container("vaultwarden", "healthy", "41 days", 0.6, 52, 0, 0, "10380->80/tcp"),
    container("paperless", "running", "41 days", 0.4, 860, 0, 0, "8000->8000/tcp"),
  ],
  tasks: { total: 412, thread: 1688, running: 6, sleeping: 290 },
  processes: [
    process(186.2, 8.9, 3195, 1403, 48211, "root", 9667, 14, 10, "R", 18022, 1229, "/usr/bin/", "restic", "backup /srv --exclude-caches"),
    process(38.5, 0.7, 412, 108, 48230, "root", 1998, 6, 10, "R", 0, 39834, "/usr/bin/", "zstd", "-T0 -q"),
    process(24, 19.8, 9636, 3123, 2914, "root", 220364, 38, 0, "S", 0, 0, "", "python3", "-m immich_ml"),
    process(18.4, 13.9, 6164, 2191, 3307, "1000", 43731, 44, 0, "S", 410, 0, "/jellyfin/", "jellyfin", "--datadir /config"),
    process(7.7, 6.9, 2365, 1085, 2871, "root", 71042, 22, 0, "S", 0, 12, "", "immich"),
    process(6.1, 0.6, 2744, 96.4, 901, "root", 80259, 31, 0, "S", 0, 0, "/usr/bin/", "dockerd", "-H fd://"),
    process(4.4, 8.8, 4506, 1393, 2755, "999", 35480, 9, 0, "D", 120, 1434, "", "postgres", "-c shared_buffers=512MB"),
    process(3.8, 0, 0, 0, 48102, "root", 251, 1, 0, "D", 0, 0, "", "kworker/u8:3"),
    process(2.6, 5, 1966, 790, 2690, "999", 25353, 28, 0, "S", 0, 64, "", "mariadbd"),
    process(1.9, 0, 0, 0, 97, "root", 7086, 1, 0, "S", 0, 0, "", "kswapd0"),
    process(1.2, 1.3, 1372, 206, 3122, "root", 16817, 11, 0, "S", 0, 8, "", "node", "server/server.js"),
    process(1.1, 0.3, 1812, 44.1, 877, "root", 24312, 12, 0, "S", 0, 0, "/usr/bin/", "containerd"),
    process(0.9, 0.6, 142, 91, 2702, "999", 12068, 6, 0, "S", 0, 0, "", "redis-server", "*:6379"),
    process(0.7, 0.6, 138, 95.8, 1204, "root", 24115, 16, 0, "S", 0, 0, "", "python3", "-m glances -w"),
    process(0.6, 0.3, 96.2, 48.7, 2822, "root", 3510, 10, 0, "S", 0, 0, "/", "vaultwarden"),
    process(0.4, 5.2, 1741, 812, 3410, "1000", 8029, 17, 0, "S", 0, 0, "", "celery", "worker"),
    process(0.2, 0.1, 168, 13.1, 1, "root", 1269, 1, 0, "S", 0, 0, "/sbin/", "init"),
    process(0.1, 0.1, 17.8, 10.2, 790, "root", 182, 1, 0, "S", 0, 0, "/usr/sbin/", "sshd", "-D"),
  ],
  alerts: [
    { begin: seconds(2026, 11, 27, 17, 5, 12), end: null, state: "WARNING", type: "CPU_USER", min: 70.4, avg: 76, max: 81.3 },
    { begin: seconds(2026, 11, 27, 14, 20, 40), end: null, state: "WARNING", type: "MEM", min: 76.2, avg: 80.1, max: 84 },
    { begin: seconds(2026, 11, 27, 2, 5, 3), end: seconds(2026, 11, 27, 5, 50, 13), state: "CRITICAL", type: "LOAD", min: 3.9, avg: 4.6, max: 6.2 },
  ],
};
