// Entry point: the modules in their order. scripts/build-frontend.mjs (scripts/bundle.mjs) concatenates them in this
// order into the single module the integration serves (custom_components/homelab_panel/frontend/homelab-panel.js).
import "./core.js";
import "./drawings.js";
import "./router-images.js";
import "./router.js";
import "./model.js";
import "./detail.js";
import "./backup.js";
import "./sso.js";
import "./scene-kit.js";
import "./scenes-outdoors.js";
import "./scenes-rooms.js";
import "./scene.js";
import "./styles.js";
import "./tabs.js";
import "./devices.js";
import "./rich.js";
import "./fold-css.js";
import "./fold.js";
import "./phone.js";
import "./modules.js";
import "./morph.js";
import "./panel.js";
// The assembled module's own exports (the other `export`s only join the modules)
export { HOMELAB_EN, HOMELAB_LANGS, HOMELAB_PANEL_VERSION, homelabAgo, homelabBytes, homelabDuration, homelabEsc, homelabLang, homelabLoadStrings } from "./core.js";
export { homelabNasSvg } from "./drawings.js";
export { homelabAlertKey, homelabDistinctVolumes, homelabModel } from "./model.js";
export { homelabModules } from "./modules.js";
export { homelabContainerStats, homelabDockerEnvs, homelabKomodoHass, homelabDockerStats, homelabNasDetail, homelabSpark } from "./detail.js";
export { homelabRouter, homelabRouterArt } from "./router.js";
export { homelabSelectBackups, homelabBackupSources, homelabBackupState } from "./backup.js";
export { homelabBackupsRich, homelabContainersRich, homelabNasFigures, homelabStorageRich } from "./rich.js";
export { homelabScene, homelabSceneData } from "./scene.js";
export { homelabSso, homelabSsoAlerts, homelabSsoChart } from "./sso.js";
export { HOMELAB_STYLE } from "./styles.js";
export { homelabPhone } from "./phone.js";
export { HOMELAB_EDIT_ROLES, homelabDevicesCard, homelabEditorDevices } from "./devices.js";
export { HomelabPanel } from "./panel.js";
