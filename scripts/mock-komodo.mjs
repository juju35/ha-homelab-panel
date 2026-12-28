// A Docker host run with Komodo, for its README screenshot and its tests: the entities of its integration, and what
// homelab_panel/inventory says of them. A stack is a device, its services are entities of that device.
import { inventory as homelab } from "./mock-states.mjs";

export const states = {};
export const entities = {};
export const devices = {
  srv: { id: "srv", name: "atlas", name_by_user: null, model: "Server", via_device_id: null },
};
const komodo = {};
const items = [];
const add = (entity_id, device_id, state, key, service, attributes = {}) => {
  states[entity_id] = { entity_id, state: String(state), attributes };
  entities[entity_id] = { entity_id, device_id, platform: "komodo" };
  komodo[entity_id] = service ? { key, service } : { key };
  return entity_id;
};
const pct = { unit_of_measurement: "%" };
const gb = { unit_of_measurement: "GB" };
const item = (id, kind, name, model, found, parent = null) => items.push({ id, kind, source: "docker", platform: "komodo", name, model, manufacturer: "Komodo", parent, url: null, entities: found });

add("sensor.atlas_server_state", "srv", "OK", "_state");
add("sensor.atlas_stack_count", "srv", 4, "stacks");
add("sensor.atlas_memory_total", "srv", 16, "_memory_total", null, gb);
add("sensor.atlas_memory_free", "srv", 6.7, "_memory_free", null, gb);
add("sensor.atlas_disk_usage", "srv", 61, "_disk", null, pct);
add("sensor.atlas_load_1m", "srv", 0.42, "_load");
add("sensor.atlas_alerts", "srv", "ContainerStateChange", "_alerts");
item("srv", "docker_host", "atlas", "Server", {
  total: add("sensor.atlas_service_count", "srv", 8, "containers"),
  cpu: add("sensor.atlas_cpu_usage", "srv", 12, "cpu_usage", null, pct),
  ram: add("sensor.atlas_memory_usage", "srv", 58, "memory_usage", null, pct),
});
for (const [stack, state, services] of [
  ["auth", "RUNNING", [["authentik-server", true, 3, 671, ["2026.8", "2026.10"]], ["vaultwarden", true, 0.4, 47]]],
  ["docs", "STOPPED", [["paperless", false]]],
  ["immich", "UNHEALTHY", [["immich-server", true, 4, 1330, ["1.122", "1.123"]], ["immich-ml", false], ["uptime-kuma", true, 1, 136]]],
  ["media", "RUNNING", [["jellyfin", true, 2, 860], ["zoraxy", true, 1, 94]]],
]) {
  const id = `stk_${stack}`;
  devices[id] = { id, name: stack, name_by_user: null, model: null, via_device_id: "srv" };
  add(`sensor.${stack}_stack_state`, id, state, "status");
  add(`switch.${stack}_stack`, id, state === "RUNNING" ? "on" : "off", "_switch");
  add(`button.${stack}_deploy`, id, "unknown", "_deploy");
  for (const [name, up, cpu, ram, versions] of services) {
    const k = `${stack}_${name.replace(/-/g, "_")}`;
    const [installed_version, latest_version] = versions ?? ["0", "0"];
    const found = {
      switch: add(`switch.${k}`, id, up ? "on" : "off", "_switch", name),
      update: add(`update.${k}`, id, versions ? "on" : "off", "_update", name, { installed_version, latest_version, supported_features: 1 }),
    };
    if (up) {
      found.cpu = add(`sensor.${k}_cpu`, id, cpu, "_cpu", name, pct);
      found.ram = add(`sensor.${k}_memory`, id, ram, "_memory", name, { unit_of_measurement: "MB" });
    }
    item(`${id}:${name}`, "container", name, "Service", found, "srv");
  }
}

export const inventory = {
  ...homelab,
  sources: { docker: { platforms: ["komodo"], entries: 1, loaded: 1, entities: Object.keys(entities).length } },
  items,
  devices: items.map((i) => ({ id: i.id, name: i.name, kind: i.kind, source: i.source, platform: i.platform, model: i.model, parent: i.parent, hidden: false, added: false, auto: i.entities, chosen: {} })),
  komodo,
};
