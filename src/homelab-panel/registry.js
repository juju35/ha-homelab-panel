// The entity registry of the frontend, indexed once: several parts of a render look for the entities of a device or of
// an integration, among thousands. `hass.entities` is replaced when the registry changes, never edited: the index is
// kept as long as it is the same object.

const HOMELAB_NONE = [];
const homelabIndexes = new WeakMap();

const homelabGroup = (map, key, e) => {
  const list = map.get(key);
  if (list) list.push(e);
  else map.set(key, [e]);
};

/** { byDevice, byPlatform, sensors }: the registry's entries, each list in the registry's order. */
export const homelabIndex = (entities) => {
  let hit = homelabIndexes.get(entities);
  if (!hit) {
    hit = { byDevice: new Map(), byPlatform: new Map(), sensors: [] };
    for (const e of Object.values(entities)) {
      if (!e) continue;
      if (e.device_id) homelabGroup(hit.byDevice, e.device_id, e);
      homelabGroup(hit.byPlatform, e.platform, e);
      if (e.entity_id?.startsWith("sensor.")) hit.sensors.push(e);
    }
    homelabIndexes.set(entities, hit);
  }
  return hit;
};

/** The entries of a device. */
export const homelabOfDevice = (hass, id) => (id && hass.entities && homelabIndex(hass.entities).byDevice.get(id)) || HOMELAB_NONE;

/** The entries of an integration. */
export const homelabOfPlatform = (hass, platform) => (hass.entities && homelabIndex(hass.entities).byPlatform.get(platform)) || HOMELAB_NONE;
