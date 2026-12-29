// The README screenshots rendered by scripts/screenshots.mjs: one entry per PNG in screenshots/.
// Every screenshot is rendered in both themes from one setup, so a light/dark pair shows exactly the same state.
const pairs = [
  { light: "panel-overview", dark: "panel-overview-dark", tab: "overview" },
  // The UPS's card, opened from its tile of the plan (#43): the card alone
  { light: "panel-ups", dark: "panel-ups-dark", tab: "overview", detail: "ups:dev_ups", clip: ".pdetail" },
  { light: "panel-hosts", dark: "panel-hosts-dark", tab: "hosts" },
  { light: "panel-containers", dark: "panel-containers-dark", tab: "containers" },
  // A Docker host run with Komodo (scripts/mock-komodo.mjs)
  { light: "panel-komodo", dark: "panel-komodo-dark", tab: "containers", komodo: true },
  { light: "panel-confirm", dark: "panel-confirm-dark", tab: "containers", confirm: ["button.jellyfin_restart", "jellyfin"] },
  { light: "panel-storage", dark: "panel-storage-dark", tab: "storage" },
  // The machines watched by Glances (scripts/mock-servers.mjs), then Glances' own screen, always dark
  { light: "panel-resources", dark: "panel-resources-dark", tab: "resources", servers: "all" },
  { light: "panel-services", dark: "panel-services-dark", tab: "services" },
  { light: "panel-backups", dark: "panel-backups-dark", tab: "backups" },
  // The sign-ins of the single sign-on: Authentik, then Authelia and its counters
  { light: "panel-signins", dark: "panel-signins-dark", tab: "signins", sso: "authentik" },
  { light: "panel-signins-authelia", dark: "panel-signins-authelia-dark", tab: "signins", sso: "authelia" },
  { light: "panel-settings", dark: "panel-settings-dark", tab: "settings" },
  // Settings › Devices with nas-main selected, its CPU and memory read from Beszel: the card alone
  { light: "panel-devices", dark: "panel-devices-dark", tab: "settings", dev: "dev_nas1", clip: ".devs" },
  // On a phone, with the normal header and the tall one (Settings › Header on phones)
  { light: "phone", dark: "phone-dark", tab: "overview", width: 390, height: 620 },
  { light: "phone-tall", dark: "phone-tall-dark", tab: "overview", width: 390, height: 620, settings: { phone_header: "tall" } },
];

export const shots = [
  ...pairs.flatMap(({ light, dark, ...setup }) => [
    { file: light, theme: "light", width: 1200, ...setup },
    { file: dark, theme: "dark", width: 1200, ...setup },
  ]),
  { file: "panel-terminal", theme: "dark", width: 1440, height: 860, tab: "resources", servers: "all", terminal: "dev_mini_pc" },
];
