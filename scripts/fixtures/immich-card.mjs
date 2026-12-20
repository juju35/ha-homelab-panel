// Mock Home Assistant registries and states for the screenshots and the tests: one Immich server, as the Immich
// integration registers it (a device with its sensors and its update entity, every entity told by its
// translation_key). Entity ids are in French on purpose (the cards never rely on them); the names shown are neutral
// English ones. `mockData(variant)` returns everything a card needs for one capture.
export const NOW = Date.parse("2026-11-16T10:00:00Z");
const iso = (ms) => new Date(ms).toISOString();

const base = () => {
  const states = {};
  const entities = {};
  const devices = {
    immich: { id: "immich", name: "Family photos", name_by_user: null, configuration_url: "https://photos.example.com", sw_version: "v3.4.2" },
  };
  const entity = (entity_id, state, attributes, translation_key) => {
    entities[entity_id] = { entity_id, device_id: "immich", platform: "immich", translation_key };
    states[entity_id] = { entity_id, state: String(state), attributes, last_changed: iso(NOW), last_updated: iso(NOW) };
  };
  const gib = (name) => ({ friendly_name: `Family photos ${name}`, unit_of_measurement: "GiB", device_class: "data_size", state_class: "measurement" });
  entity("sensor.photos_taille_du_disque", "3725.29", gib("Disk size"), "disk_size");
  entity("sensor.photos_disque_disponible", "2140.6", gib("Disk available"), "disk_avail");
  entity("sensor.photos_disque_utilise", "1584.69", gib("Disk used"), "disk_use");
  entity("sensor.photos_utilisation_du_disque", "42.54", { friendly_name: "Family photos Disk usage", unit_of_measurement: "%", state_class: "measurement" }, "disk_usage");
  entity("sensor.photos_nombre_de_photos", "48213", { friendly_name: "Family photos Photos count", unit_of_measurement: "photos" }, "photos_count");
  entity("sensor.photos_nombre_de_videos", "3127", { friendly_name: "Family photos Videos count", unit_of_measurement: "videos" }, "videos_count");
  entity("sensor.photos_disque_photos", "612.4", gib("Disk used by photos"), "usage_by_photos");
  entity("sensor.photos_disque_videos", "921.8", gib("Disk used by videos"), "usage_by_videos");
  entity(
    "update.photos_version",
    "off",
    { friendly_name: "Family photos Version", installed_version: "v3.4.2", latest_version: "v3.4.2", in_progress: false, supported_features: 0, release_url: "https://github.com/immich-app/immich/releases/tag/v3.4.2" },
    "update",
  );
  return { states, entities, devices, areas: {}, api: {}, ws: {}, subs: {} };
};

// The variants of the captures:
//   default — online, up to date, 43 % of the disk used
//   update  — a new version waits
//   full    — the disk 93 % full
//   offline — the server does not answer
export const mockData = (variant = "default") => {
  const d = base();
  const set = (id, state) => {
    d.states[id].state = String(state);
  };
  if (variant === "update") Object.assign(d.states["update.photos_version"], { state: "on", attributes: { ...d.states["update.photos_version"].attributes, latest_version: "v3.5.0", release_url: "https://github.com/immich-app/immich/releases/tag/v3.5.0" } });
  if (variant === "full") {
    set("sensor.photos_disque_disponible", "260.8");
    set("sensor.photos_disque_utilise", "3464.49");
    set("sensor.photos_utilisation_du_disque", "93");
    set("sensor.photos_disque_videos", "2790.1");
  }
  if (variant === "offline") for (const id of Object.keys(d.states)) set(id, "unavailable");
  return d;
};
