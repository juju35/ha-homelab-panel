# ha-homelab-panel

<!-- ha-marketplace:exclude-start -->
[![Marketplace](https://img.shields.io/badge/Marketplace-Custom-41BDF5.svg)](https://www.home-assistant.io/integrations/marketplace/)
[![HACS Validation](https://github.com/juju35/ha-homelab-panel/actions/workflows/hacs.yml/badge.svg)](https://github.com/juju35/ha-homelab-panel/actions/workflows/hacs.yml)
[![Validate](https://github.com/juju35/ha-homelab-panel/actions/workflows/validate.yml/badge.svg)](https://github.com/juju35/ha-homelab-panel/actions/workflows/validate.yml)
[![Lint](https://github.com/juju35/ha-homelab-panel/actions/workflows/lint.yml/badge.svg)](https://github.com/juju35/ha-homelab-panel/actions/workflows/lint.yml)
[![Release](https://img.shields.io/github/v/release/juju35/ha-homelab-panel)](https://github.com/juju35/ha-homelab-panel/releases/latest)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://github.com/juju35/ha-homelab-panel/blob/main/LICENSE)
[![Buy Me a Coffee](https://img.shields.io/badge/Buy%20Me%20a%20Coffee-FFDD00?logo=buymeacoffee&logoColor=black)](https://buymeacoffee.com/julienstep9)
<!-- ha-marketplace:exclude-end -->

<p align="center"><img src="https://raw.githubusercontent.com/juju35/ha-homelab-panel/main/images/icon.svg" alt="Homelab Panel" width="120"></p>

<p align="center">💛 <b>Free and open source.</b> Support my work with a coffee or a <a href="https://github.com/juju35/ha-homelab-panel">star on GitHub ⭐</a><br>
<a href="https://buymeacoffee.com/julienstep9"><img src="https://cdn.buymeacoffee.com/buttons/v2/default-yellow.png" alt="Buy Me a Coffee" height="36"></a></p>

<p align="center">
  <a href="https://www.proxmox.com"><img src="https://raw.githubusercontent.com/juju35/ha-homelab-panel/main/images/proxmox.png" alt="Proxmox" height="40"></a>&nbsp;&nbsp;
  <a href="https://www.docker.com"><img src="https://raw.githubusercontent.com/juju35/ha-homelab-panel/main/images/docker.png" alt="Docker" height="40"></a>&nbsp;&nbsp;
  <a href="https://www.portainer.io"><img src="https://raw.githubusercontent.com/juju35/ha-homelab-panel/main/images/portainer.svg" alt="Portainer" height="40"></a>&nbsp;&nbsp;
  <a href="https://getarcane.app"><img src="https://raw.githubusercontent.com/juju35/ha-homelab-panel/main/images/arcane.png" alt="Arcane" height="40"></a>&nbsp;&nbsp;
  <a href="https://komo.do"><img src="https://raw.githubusercontent.com/juju35/ha-homelab-panel/main/images/komodo.png" alt="Komodo" height="40"></a>&nbsp;&nbsp;
  <a href="https://nas.ugreen.com"><img src="https://raw.githubusercontent.com/juju35/ha-homelab-panel/main/images/ugreen.svg" alt="UGREEN" height="40"></a>&nbsp;&nbsp;
  <a href="https://www.synology.com"><img src="https://raw.githubusercontent.com/juju35/ha-homelab-panel/main/images/synology.png" alt="Synology" height="40"></a>&nbsp;&nbsp;
  <a href="https://github.com/juju35/ha-snmp-device"><img src="https://raw.githubusercontent.com/juju35/ha-homelab-panel/main/images/snmp_device.svg" alt="SNMP Device" height="40"></a>&nbsp;&nbsp;
  <a href="https://www.qnap.com"><img src="https://raw.githubusercontent.com/juju35/ha-homelab-panel/main/images/qnap.png" alt="QNAP" height="40"></a>&nbsp;&nbsp;
  <a href="https://www.openmediavault.org"><img src="https://raw.githubusercontent.com/juju35/ha-homelab-panel/main/images/openmediavault.svg" alt="OpenMediaVault" height="40"></a>&nbsp;&nbsp;
  <a href="https://nicolargo.github.io/glances/"><img src="https://raw.githubusercontent.com/juju35/ha-homelab-panel/main/images/glances.svg" alt="Glances" height="40"></a>&nbsp;&nbsp;
  <a href="https://unraid.net"><img src="https://raw.githubusercontent.com/juju35/ha-homelab-panel/main/images/unraid.svg" alt="Unraid" height="40"></a>&nbsp;&nbsp;
  <a href="https://networkupstools.org"><img src="https://raw.githubusercontent.com/juju35/ha-homelab-panel/main/images/nut.png" alt="Network UPS Tools" height="40"></a>&nbsp;&nbsp;
  <a href="http://www.apcupsd.org"><img src="https://raw.githubusercontent.com/juju35/ha-homelab-panel/main/images/apcupsd.png" alt="apcupsd" height="40"></a>&nbsp;&nbsp;
  <a href="https://uptime.kuma.pet"><img src="https://raw.githubusercontent.com/juju35/ha-homelab-panel/main/images/uptime_kuma.png" alt="Uptime Kuma" height="40"></a>&nbsp;&nbsp;
  <a href="https://goauthentik.io"><img src="https://raw.githubusercontent.com/juju35/ha-homelab-panel/main/images/authentik.svg" alt="Authentik" height="40"></a>&nbsp;&nbsp;
  <a href="https://www.authelia.com"><img src="https://raw.githubusercontent.com/juju35/ha-homelab-panel/main/images/authelia.svg" alt="Authelia" height="40"></a>
</p>

Home Assistant integration that adds a **Homelab** panel to the sidebar: your Proxmox VE hosts and machines, Docker containers, NAS (several side by side), UPS, monitored services, reverse proxy, backups and certificates on one page, read from the integrations you already have — and the restart, start and stop of a machine or a container one click away.

<p align="center"><img src="https://raw.githubusercontent.com/juju35/ha-homelab-panel/main/screenshots/panel-overview.png" alt="Overview tab" width="600"></p>

[![Open your Home Assistant instance and open a repository inside the Marketplace.](https://my.home-assistant.io/badges/hacs_repository.svg)](https://my.home-assistant.io/redirect/marketplace_repository/?owner=juju35&repository=ha-homelab-panel&category=integration)

## Version 2.1.0

**Storage** now discovers OpenMediaVault servers and groups their volumes by configuration entry.

Each tab loads its own full-width sections. Measurements, histories and controls appear directly in the panel. No Lovelace cards or card editors are loaded. The old browser-specific card preferences are left untouched and no longer applied. **Summary** returns to the compact panel layout on supported tabs.

Use Settings to choose sources, device mappings and warning thresholds for the overview. The detailed sections discover readings separately. Proxmox has its own settings and requires an administrator. Applications links to System Hub when installed.

For a manual upgrade, back up your installation, unpack the release archive inside `config/custom_components/homelab_panel/`, restart Home Assistant and reload the browser. Existing options are preserved. No additional Lovelace resource is needed for the bundled modules. See `frontend/modules/NOTICE.txt` for their pinned versions. These are local snapshots and do not update when a standalone dashboard card is upgraded.

Run `npm ci`, `npm test` and `npm run previews` with Chromium available to generate the French desktop and phone examples in `report/v2`. Set `CHROMIUM_PATH` to use an installed Chromium. The mock data comes from separate card projects and represents different example systems.

## Features

- **Illustrated top bar**: a 90 px picture per tab, by day with a light theme, by night with a dark one, showing the state of what the tab is about — the house with the devices found (Overview), the server room and its nodes, VMs and LXCs (Proxmox), the harbour with the stopped containers set apart (Docker), the shelves with each NAS drawn from its model and its usage (Storage), a control room with a screen per machine (Resources), an airport with one beacon per service (Availability), a toll with the first proxied names (Reverse proxy), a gallery of certificates with their days left (Certificates), a vault where the backups go (Backups), the power line and the UPS with its runtime (UPS), a living room (Applications), a street and its fibres (Network), an entrance hall (Sign-ins) and a workshop (Settings); the title with a status pill (All good, or how many alerts), the sources found, and a round **Refresh** button; pill tabs under it
- **Overview**: the homelab drawn as a plan — the Proxmox rack, each Docker host, each NAS from its model and the UPS, linked, each with its figures and state (a click opens its tab; the internet box and each UPS show their details right under the plan instead, scrolled into view on a phone, the tile marked until ✕ or a second click closes it — [#43](https://github.com/juju35/ha-homelab-panel/issues/43), [#44](https://github.com/juju35/ha-homelab-panel/issues/44)) — then what needs attention, the worst first, with its action (start a stopped container, back up again, review the image updates) — Proxmox hosts with packages to update included ([#20](https://github.com/juju35/ha-homelab-panel/issues/20)); each alert can be **dismissed** (✕: a stack you only start now and then), no longer listed nor counted in the header, and **restored** from the *Dismissed* list at the foot of the card ([#21](https://github.com/juju35/ha-homelab-panel/issues/21)), the resources over the last 24 hours (CPU and memory of the hosts, the Docker hosts and the NAS, the NAS network), the services as a grid, the down ones first, and the backups with their age ring, the UPS and the certificates
- **Hosts**: each Proxmox VE host with its gauges and uptime, then every virtual machine and LXC container with its status, host, CPU and RAM, and its start, restart or stop button
- **Containers**: as in ha-docker-card, per Dockhand or Arcane environment, Portainer endpoint or Komodo server its CPU and memory with their last 24 hours, containers running, Docker version and platform, the stacks, images, volumes, networks and pending updates counters, the stacks (state, Git, sync error, update, start / stop) and the containers (state, health, status, image, CPU, memory, a search field, a sort by name, CPU or memory, a « needing attention » filter, and their image update, restart and start / stop buttons, confirmed first); Monitor Docker's containers keep their table with filters for all, stopped and updates. If Portainer provides no endpoint memory capacity, the RAM tile shows the sum of available container readings. This excludes host overhead. For Komodo, the stacks have a **Deploy** button (also what starts a stopped stack), and the server shows its disk, its load and its open alerts.
- **Storage**: as in ha-nas-card, one section per NAS with its drawing, status, OS version and update, uptime and CPU model, its restart and shutdown buttons (confirmed first), CPU, memory, temperatures and network rates with their last 24 hours, the volumes (RAID level, file system, state, used space), the disks (model, temperature, state, size, power-on hours, hot drives flagged) and the fans — UGREEN, Synology DSM, QNAP and Unraid
- **Resources**: the machines watched by Glances, one line each — CPU, RAM, fullest file system, temperature, load, network —, those needing attention first (or sorted by name, CPU, RAM or disk). A click opens a machine: why it needs attention, CPU and RAM over the last 24 hours, file systems, network, disk I/O (partitions and idle devices are only counted), sensors, RAID, GPU, containers and processes; a machine alone is open straight away. The machines already shown as a Proxmox VE host or a NAS are there too. Its **Terminal** button opens Glances' own screen, full screen, with the containers and the processes: `c` and `m` sort them by CPU or memory, `←` `→` or a digit change machine, `Esc` or `q` close it
- **Services**: the Uptime Kuma monitors (up first collapsed, down and pending listed), the reverse proxy and its hosts, and the certificates with their days left
- **Backups**: as in ha-backup-card, a summary (worst status, newest backup, failed and late sources, next backup, total size), then each source — Home Assistant's own backups, the Google Drive Backup, Samba Backup and OneDrive Backup add-ons, Proxmox VE, Auto Backup, Duplicati, Backrest, Veeam or any « last backup » sensor — with a ring that empties as its last good backup gets older, its status (up to date, late, failed, running), size, next backup and a « Back up » button
- **Sign-ins** (once Authentik or Authelia is set up): with **Authentik**, the sign-ins and failures of the last 24 hours, hour by hour with the night shaded, the active sessions (browser, device, address, last use), the failures by account and address — unknown account, Internet or local network, followed by a sign-in or not — and the applications opened; five failures or more from one address raise an alert in the overview. **Authelia** only publishes counters: password and second factor, successful, failed and blocked, by hour
- **Confirmation** before a restart or a stop, in a dialog
- **Settings**: the sources shown (with their state: connected, not loaded, not set up, entities found), the confirmation, stopped machines shown or not, and the warning thresholds of certificates (days) and drives (°C); a **Devices** card to hide a device, read any of its readings from another entity (Beszel, Glances…) or add a device the panel did not find
- **Administrators only**: the panel and its commands are kept for administrators
- Light and dark themes, phones and desktops, 22 languages
- The terminal reads the last answer kept by the Glances integration, once a minute at most: nothing more is asked to the machine. If that answer cannot be read, the terminal shows what the sensors tell. Tokens, passwords and keys on the command lines are masked on the server
- No connection of its own but the optional sign-ins: the panel reads the entities of the integrations below and presses their buttons

## Supported integrations

| | Integration | What it is used for |
|---|---|---|
| <img src="https://raw.githubusercontent.com/juju35/ha-homelab-panel/main/images/proxmox.png" alt="Proxmox" height="32"> | [Proxmox VE](https://www.home-assistant.io/integrations/proxmoxve/) (built in), or [Proxmox VE Custom](https://github.com/dougiteixeira/proxmoxve) | Hosts, virtual machines, LXC containers: status, CPU, RAM, disk, uptime, last backup, and their start / restart / stop buttons |
| <img src="https://raw.githubusercontent.com/juju35/ha-homelab-panel/main/images/proxmox.png" alt="Proxmox" height="32"> | [Proxmox Extended Sensors](https://github.com/Javisen/proxmox_sensors) | The hosts' temperature, joined to the Proxmox VE host of the same name |
| <img src="https://raw.githubusercontent.com/juju35/ha-homelab-panel/main/images/docker.png" alt="Docker" height="32"> | [Dockhand](https://github.com/raetha/ha-dockhand) | Docker environments and containers: status, image, CPU, RAM, updates, start / stop and restart |
| <img src="https://raw.githubusercontent.com/juju35/ha-homelab-panel/main/images/docker.png" alt="Docker" height="32"> | [Monitor Docker](https://github.com/ualex73/monitor_docker) | Docker hosts and containers (entities without devices, grouped by container) |
| <img src="https://raw.githubusercontent.com/juju35/ha-homelab-panel/main/images/portainer.svg" alt="Portainer" height="32"> | [Portainer](https://www.home-assistant.io/integrations/portainer/) (built in) | Portainer endpoints and their containers |
| <img src="https://raw.githubusercontent.com/juju35/ha-homelab-panel/main/images/arcane.png" alt="Arcane" height="32"> | [Arcane](https://github.com/ProfessorQuantumUniverse/Arcane-HA) | Arcane environments, their compose projects (as stacks) and containers: host CPU and memory, health, updates, start / stop and restart |
| <img src="https://raw.githubusercontent.com/juju35/ha-homelab-panel/main/images/komodo.png" alt="Komodo" height="32"> | [Komodo](https://github.com/dkarv/ha-komodo) | Komodo servers (CPU, memory, disk, load, alerts), their stacks (state, deploy / stop) and their services as containers: start / stop, updates, and CPU and memory once their sensors are enabled in the options of the integration |
| <img src="https://raw.githubusercontent.com/juju35/ha-homelab-panel/main/images/ugreen.svg" alt="UGREEN" height="32"> | [UGREEN NAS](https://github.com/Tom-Bom-badil/home-assistant_ugreen-nas) | The NAS, its volumes and drives |
| <img src="https://raw.githubusercontent.com/juju35/ha-homelab-panel/main/images/synology.png" alt="Synology" height="32"> | [Synology DSM](https://www.home-assistant.io/integrations/synology_dsm/) (built in) | The NAS, its volumes and drives (SMART state, temperature) |
| <img src="https://raw.githubusercontent.com/juju35/ha-homelab-panel/main/images/qnap.png" alt="QNAP" height="32"> | [QNAP](https://www.home-assistant.io/integrations/qnap/) (built in) | The NAS, its volumes and drives |
| <img src="https://raw.githubusercontent.com/juju35/ha-homelab-panel/main/images/openmediavault.svg" alt="OpenMediaVault" height="32"> | [OpenMediaVault](https://github.com/tomaae/homeassistant-openmediavault) (`omv` or `openmediavault`) | One Storage card per server. Disks sharing its configuration entry appear as volumes, even without a parent device. |
| <img src="https://raw.githubusercontent.com/juju35/ha-homelab-panel/main/images/glances.svg" alt="Glances" height="32"> | [Glances](https://www.home-assistant.io/integrations/glances/) (built in) | A server without an integration of its own (ZimaOS, CasaOS, a Linux box…), shown as a NAS: CPU, RAM, temperature, uptime, network, its file systems as volumes and its drives' temperatures. A machine already shown through Proxmox VE or its NAS integration (same address) is not shown twice; hide any other in **Settings → Devices**. Every machine is in the **Resources** tab, with its terminal |
| <img src="https://raw.githubusercontent.com/juju35/ha-homelab-panel/main/images/snmp_device.svg" alt="SNMP Device" height="32"> | [SNMP Device](https://github.com/juju35/ha-snmp-device) (custom) | What it reads over SNMP that belongs here: NAS and Linux servers (CPU, RAM, temperature, uptime, network, a Synology's status, the hottest disk; no volumes) and UPS (status, battery, runtime, load, power). Its switches are left out, as is a machine already shown through its own integration (same address) |
| <img src="https://raw.githubusercontent.com/juju35/ha-homelab-panel/main/images/unraid.svg" alt="Unraid" height="32"> | [Unraid](https://github.com/ruaan-deysel/ha-unraid) and [Unraid Management Agent](https://github.com/ruaan-deysel/ha-unraid-management-agent) (custom) | The server (CPU, RAM, temperature, array usage and state) and its disks (parity, array disks, pools: temperature and health) |
| <img src="https://raw.githubusercontent.com/juju35/ha-homelab-panel/main/images/nut.png" alt="Network UPS Tools" height="32"> | [Network UPS Tools](https://www.home-assistant.io/integrations/nut/) (built in) | The UPS: status, battery, runtime, load, power |
| <img src="https://raw.githubusercontent.com/juju35/ha-homelab-panel/main/images/apcupsd.png" alt="apcupsd" height="32"> | [APC UPS Daemon](https://www.home-assistant.io/integrations/apcupsd/) (built in) | The same, for APC UPS |
| <img src="https://raw.githubusercontent.com/juju35/ha-homelab-panel/main/images/uptime_kuma.png" alt="Uptime Kuma" height="32"> | [Uptime Kuma](https://www.home-assistant.io/integrations/uptime_kuma/) (built in) | The monitored services: status, response time, certificate days |
| <img src="https://raw.githubusercontent.com/juju35/ha-homelab-panel/main/images/reverse_proxy.png" alt="Reverse Proxy" height="32"> | [Reverse Proxy](https://github.com/juju35/ha-reverse-proxy) | The reverse proxy (Zoraxy, Traefik, Nginx Proxy Manager): state and hosts |
| <img src="https://raw.githubusercontent.com/juju35/ha-homelab-panel/main/images/home_assistant.png" alt="Home Assistant" height="32"> | [Backup](https://www.home-assistant.io/integrations/backup/) (built in) | Home Assistant's last and next automatic backup |
| <img src="https://raw.githubusercontent.com/juju35/ha-homelab-panel/main/images/cert_expiry.svg" alt="Certificate Expiry" height="32"> | [Certificate Expiry](https://www.home-assistant.io/integrations/cert_expiry/) (built in) | The certificates and their expiry |

And, without an integration of their own, read by the panel itself once set up ([Sign-ins](#sign-ins)):

| | Service | What it is used for |
|---|---|---|
| <img src="https://raw.githubusercontent.com/juju35/ha-homelab-panel/main/images/authentik.svg" alt="Authentik" height="32"> | [Authentik](https://goauthentik.io) | Sign-ins, failures, active sessions and applications, from its API |
| <img src="https://raw.githubusercontent.com/juju35/ha-homelab-panel/main/images/authelia.svg" alt="Authelia" height="32"> | [Authelia](https://www.authelia.com) | Sign-ins and failures counted, from its metrics |

None is required: the panel shows the sources it finds, and says what to add when it finds none.

## Prerequisites

Home Assistant 2026.11 or later, and at least one of the integrations above. The actions are the integrations' own buttons and switches: they are offered only where the integration creates them (the Proxmox VE user or token needs `VM.PowerMgmt` for the machines' buttons).

## Installation

<!-- ha-marketplace:exclude-start -->
### Via the Marketplace (recommended)

Click the button below to add the repository directly:

[![Add to the Marketplace](https://my.home-assistant.io/badges/hacs_repository.svg)](https://my.home-assistant.io/redirect/marketplace_repository/?owner=juju35&repository=ha-homelab-panel&category=integration)

Then click **Install** and restart Home Assistant.

Or manually:

1. Open **Settings → Marketplace → Add from link** (top right; this needs a GitHub account connected)
2. Add `https://github.com/juju35/ha-homelab-panel` — Type: **Integration**
3. Open **Homelab Panel** and click **Install**, then restart Home Assistant
<!-- ha-marketplace:exclude-end -->

Then **Settings → Devices & services → Add integration → Homelab Panel**: pick the sources to show (the ones already set up are selected), and the **Homelab** entry appears in the sidebar.

<!-- ha-marketplace:exclude-start -->
The panel is an integration, not a dashboard card: it adds no resource under `/local/community/`, and Home Assistant serves its files itself.

### Manual

1. Download `homelab_panel.zip` from the [latest release](https://github.com/juju35/ha-homelab-panel/releases/latest)
2. Extract it to `/config/custom_components/homelab_panel/`
3. Restart Home Assistant and add the **Homelab Panel** integration
<!-- ha-marketplace:exclude-end -->

## Panel

The **Homelab** entry of the sidebar, at `/homelab` (each tab has its own address: `/homelab/hosts`, `/homelab/containers`, `/homelab/storage`, `/homelab/services`, `/homelab/backups`, `/homelab/signins`, `/homelab/settings`). It is for administrators only: other users do not see it in the sidebar, and its commands refuse them.

| Light | Dark |
|---|---|
| <img src="https://raw.githubusercontent.com/juju35/ha-homelab-panel/main/screenshots/panel-overview.png" alt="Overview tab" width="400"> | <img src="https://raw.githubusercontent.com/juju35/ha-homelab-panel/main/screenshots/panel-overview-dark.png" alt="Overview tab dark" width="400"> |
| <img src="https://raw.githubusercontent.com/juju35/ha-homelab-panel/main/screenshots/panel-ups.png" alt="The UPS card, opened from the plan" width="400"> | <img src="https://raw.githubusercontent.com/juju35/ha-homelab-panel/main/screenshots/panel-ups-dark.png" alt="The UPS card dark" width="400"> |
| <img src="https://raw.githubusercontent.com/juju35/ha-homelab-panel/main/screenshots/panel-hosts.png" alt="Hosts tab" width="400"> | <img src="https://raw.githubusercontent.com/juju35/ha-homelab-panel/main/screenshots/panel-hosts-dark.png" alt="Hosts tab dark" width="400"> |
| <img src="https://raw.githubusercontent.com/juju35/ha-homelab-panel/main/screenshots/panel-containers.png" alt="Containers tab" width="400"> | <img src="https://raw.githubusercontent.com/juju35/ha-homelab-panel/main/screenshots/panel-containers-dark.png" alt="Containers tab dark" width="400"> |
| <img src="https://raw.githubusercontent.com/juju35/ha-homelab-panel/main/screenshots/panel-komodo.png" alt="Containers tab with Komodo" width="400"> | <img src="https://raw.githubusercontent.com/juju35/ha-homelab-panel/main/screenshots/panel-komodo-dark.png" alt="Containers tab with Komodo, dark" width="400"> |
| <img src="https://raw.githubusercontent.com/juju35/ha-homelab-panel/main/screenshots/panel-confirm.png" alt="Confirmation of a restart" width="400"> | <img src="https://raw.githubusercontent.com/juju35/ha-homelab-panel/main/screenshots/panel-confirm-dark.png" alt="Confirmation of a restart dark" width="400"> |
| <img src="https://raw.githubusercontent.com/juju35/ha-homelab-panel/main/screenshots/panel-storage.png" alt="Storage tab" width="400"> | <img src="https://raw.githubusercontent.com/juju35/ha-homelab-panel/main/screenshots/panel-storage-dark.png" alt="Storage tab dark" width="400"> |
| <img src="https://raw.githubusercontent.com/juju35/ha-homelab-panel/main/screenshots/panel-resources.png" alt="Resources tab" width="400"> | <img src="https://raw.githubusercontent.com/juju35/ha-homelab-panel/main/screenshots/panel-resources-dark.png" alt="Resources tab dark" width="400"> |
| <img src="https://raw.githubusercontent.com/juju35/ha-homelab-panel/main/screenshots/panel-services.png" alt="Services tab" width="400"> | <img src="https://raw.githubusercontent.com/juju35/ha-homelab-panel/main/screenshots/panel-services-dark.png" alt="Services tab dark" width="400"> |
| <img src="https://raw.githubusercontent.com/juju35/ha-homelab-panel/main/screenshots/panel-backups.png" alt="Backups tab" width="400"> | <img src="https://raw.githubusercontent.com/juju35/ha-homelab-panel/main/screenshots/panel-backups-dark.png" alt="Backups tab dark" width="400"> |
| <img src="https://raw.githubusercontent.com/juju35/ha-homelab-panel/main/screenshots/panel-signins.png" alt="Sign-ins tab, Authentik" width="400"> | <img src="https://raw.githubusercontent.com/juju35/ha-homelab-panel/main/screenshots/panel-signins-dark.png" alt="Sign-ins tab, Authentik dark" width="400"> |
| <img src="https://raw.githubusercontent.com/juju35/ha-homelab-panel/main/screenshots/panel-signins-authelia.png" alt="Sign-ins tab, Authelia" width="400"> | <img src="https://raw.githubusercontent.com/juju35/ha-homelab-panel/main/screenshots/panel-signins-authelia-dark.png" alt="Sign-ins tab, Authelia dark" width="400"> |
| <img src="https://raw.githubusercontent.com/juju35/ha-homelab-panel/main/screenshots/panel-settings.png" alt="Settings tab" width="400"> | <img src="https://raw.githubusercontent.com/juju35/ha-homelab-panel/main/screenshots/panel-settings-dark.png" alt="Settings tab dark" width="400"> |
| <img src="https://raw.githubusercontent.com/juju35/ha-homelab-panel/main/screenshots/phone.png" alt="On a phone" width="260"> | <img src="https://raw.githubusercontent.com/juju35/ha-homelab-panel/main/screenshots/phone-dark.png" alt="On a phone dark" width="260"> |
| <img src="https://raw.githubusercontent.com/juju35/ha-homelab-panel/main/screenshots/phone-tall.png" alt="On a phone, tall header" width="260"> | <img src="https://raw.githubusercontent.com/juju35/ha-homelab-panel/main/screenshots/phone-tall-dark.png" alt="On a phone, tall header dark" width="260"> |

### Settings

The **Settings** tab, also reached from the integration's **Configure** button (**Sources shown** only):

| Setting | Default | What it does |
|---|---|---|
| Sources | every source | The integrations the panel reads; a source left out is not scanned |
| Ask before a restart or a stop | on | Restart and stop wait for a confirmation |
| Show stopped machines and containers | on | Off: the Hosts and Containers tabs list the running ones only |
| Warn about certificates expiring within (days) | 14 | A certificate expiring sooner raises an alert (1–90) |
| Warn about drives above (°C) | 45 | A hotter NAS drive raises an alert (30–80) |
| Header on phones | Normal | Tall: a 118 px header on phones, with the picture under the title and the buttons |

**Devices**: every device the panel shows, filtered by kind, the edited and hidden ones marked. The selected device is shown or hidden from the panel, and each of its readings (status, CPU, memory, temperature, volume, uptime, update… depending on its kind) is either **Automatic** — the entity the panel found, written in the empty field — or any entity you type in (with suggestions), which replaces it; **Reset** goes back to automatic. **+ Add** takes a Home Assistant device the panel did not find, shown as a host, NAS, Docker host, container, UPS or service: its readings are guessed from its entities, then fixed the same way. The choices are kept in the integration's options.

| Light | Dark |
|---|---|
| <img src="https://raw.githubusercontent.com/juju35/ha-homelab-panel/main/screenshots/panel-devices.png" alt="Devices card, a NAS whose CPU and memory come from Beszel" width="400"> | <img src="https://raw.githubusercontent.com/juju35/ha-homelab-panel/main/screenshots/panel-devices-dark.png" alt="Devices card dark" width="400"> |

The terminal of the Resources tab, dark whatever the theme:

<p align="center"><img src="https://raw.githubusercontent.com/juju35/ha-homelab-panel/main/screenshots/panel-terminal.png" alt="Glances' screen, full screen" width="800"></p>

### Sign-ins

**Settings → Devices & services → Homelab Panel → Configure → Sign-ins**. The address and the token are checked before they are saved, stay in Home Assistant and are never sent to the browser; the panel only reads, and only for administrators.

- **Authentik**: its address (`https://auth.example.com`) and an API token (**Directory → Tokens and App passwords**, intent *API Token*) of a user allowed to view the events and the authenticated sessions. Without the second permission, the sessions are left out. Its sessions do not say which application they opened: the applications are counted apart, from its authorization events.
- **Authelia**: the address of its metrics (`http://192.168.1.10:9959/metrics`), which it only opens with `telemetry.metrics.enabled: true`. It gives no user name, address or session. Home Assistant reads the counters every five minutes and keeps what they gained by hour: the first day fills up as it goes. After more than an hour without reading them (Home Assistant stopped), it counts again from then, rather than putting everything on one hour.

The panel asks again every two minutes. A failure followed by a sign-in from the same address of the local network is taken for a typing error and raises no alert.

### Synology in Storage

Open **Information** to see a NAS's package updates. DSM firmware and packages are separate. A missing version stays unknown. Expand **Packages** for individual versions, and **Disks** to inspect the drives without hiding the volumes. Disk health and temperature warnings are counted while collapsed.

In **Settings → Devices**, select a detected Synology NAS. Each of the following is optional; all but the last are under **Synology options**.

| Field | What to select |
| --- | --- |
| Community catalog | A sensor with a recent `checked_at` and an array of version offers linked to the package entities of this NAS. |
| Arc Loader | A sensor reporting the loader version, its observation time and optional release versions. Only enable this for an installation using Arc. |
| Arc Control | The DSM package update entity belonging to this NAS. Used with the loader sensor. |
| Wake-on-LAN | An existing Home Assistant Wake-on-LAN button or switch for this machine. Confirm the target before saving. |
| NAS online status | An optional binary sensor monitoring LAN reachability. |
| Start with disks collapsed | Off by default. Each device remembers its own preference. |

Firmware and native packages work without a catalog. The panel does not install packages or contact repositories. Verify community candidates in DSM. See [field formats, examples and checks](https://github.com/juju35/ha-homelab-panel/blob/main/docs/NAS-STORAGE.md).

## How it works

The integration reads the device and entity registries and tells the panel which entity is which. For each source, it gathers the entities of the source's integrations by device, gives each device a kind (a Proxmox host, a virtual machine, an LXC container, a Docker host or container, a NAS, one of its drives or volumes — the NAS's child devices —, a UPS, a monitored service…) and each entity a role (status, CPU, temperature, battery, restart button…) from its translation key, unique ID and entity ID, so renamed entities and entities in another language are supported. Disabled entities are left out.

The inventory is scanned again only when the device or entity registry changes, an entry of a source changes state or title, or the sources shown change. The panel then reads the states as Home Assistant updates them, and redraws only when one of the entities it shows changes. An action is a press of the matching button entity (`button.press`) or a toggle of the container's switch.

Sizes are shown in decimal units (KB, MB, GB, TB), as the NAS integrations report them, and percentages as whole numbers.

## Development

```bash
pip install -r requirements_test.txt && pytest   # integration tests (Home Assistant test harness)
npm ci && npm test                               # assembles the panel (npm run build), then its tests
npm run screenshots                              # renders the panel with mock data into screenshots/
```

The panel (`homelab-panel.js`) is a plain JavaScript module served by the integration from `custom_components/homelab_panel/frontend/`, with its language files (`frontend/i18n/`). Its source is split into ES modules under `src/homelab-panel/` (entry `index.js`); `npm run build` (`scripts/build-frontend.mjs`) assembles them into `frontend/homelab-panel.js`, which is not committed (the release builds it into the zip). The modules share one scope, so top-level names stay unique across them, and a new module must be listed in `index.js`.

### Releasing

1. Bump the version in `custom_components/homelab_panel/manifest.json`, `const.py` (`VERSION`), `src/homelab-panel/core.js` (`HOMELAB_PANEL_VERSION`) and `package.json` (`npm install` updates `package-lock.json`)
2. Add a `## <version>` section at the top of [CHANGELOG.md](https://github.com/juju35/ha-homelab-panel/blob/main/CHANGELOG.md)
3. Merge to `main`, then run the **Release** workflow by hand (`gh workflow run release.yml`): it checks that the versions agree, creates the tag and the GitHub release with the changelog section as notes, and attaches `homelab_panel.zip`

## Translations

The panel auto-detects the language from your Home Assistant settings. English is built in; the other languages are loaded on demand. Currently supported:

| Language | Code |
|---|---|
| English | `en` |
| Français | `fr` |
| Deutsch | `de` |
| Español | `es` |
| Српски | `sr` |
| Srpski (latinica) | `sr-Latn` |
| Italiano | `it` |
| Nederlands | `nl` |
| Português (Portugal) | `pt` |
| Polski | `pl` |
| Română | `ro` |
| Dansk | `da` |
| Svenska | `sv` |
| Български | `bg` |
| Русский | `ru` |
| Українська | `uk` |
| Magyar | `hu` |
| Slovenčina | `sk` |
| Čeština | `cs` |
| Slovenščina | `sl` |
| Latviešu | `lv` |
| Ελληνικά | `el` |

Regional variants fall back to the base language (`it-IT` → `it`, `nl-BE` → `nl`); Brazilian Portuguese (`pt-BR`) uses the European Portuguese translation. Counts read "label: {n}" in every language (`Disks: 4`), so that no plural form is ever wrong.

Contributions for additional languages are welcome!

## Trademark

Proxmox®, Docker®, Portainer, Arcane, Komodo, UGREEN, Synology®, QNAP®, OpenMediaVault, Glances, Unraid®, APC, Uptime Kuma, Authentik and Authelia are trademarks of their respective owners. This project is not affiliated with or endorsed by any of them; their logos are used only to identify the integrations it works with.

The Authentik and Authelia logos come from the same [Dashboard Icons](https://github.com/homarr-labs/dashboard-icons). So do the OpenMediaVault and Glances logos.

## License

MIT — see [LICENSE](https://github.com/juju35/ha-homelab-panel/blob/main/LICENSE).

## Support

If this project is useful to you, you can [buy me a coffee](https://buymeacoffee.com/julienstep9) ☕

### Home Assistant backups and the internet gateway

In Settings, select the backup source and the maximum age in hours. Home Assistant keeps the original list. For Proxmox VE or Both, enter the last-success timestamp entity of the **guest running Home Assistant**. You can add the binary sensor that is on when this backup succeeded: when it is not on, or unavailable, the backup is shown as failed. Both accepts either recent successful source and lists both dates. Automatic uses an explicitly associated timestamp or one uniquely named HAOS or Home Assistant VM. An entire node's backup timestamp is insufficient to identify a guest.

On Overview, click the router to see its readings and restart button when available; click a UPS to see its battery, load, runtime and power over the last 24 hours, its other sensors (input and battery voltage…) and its battery test button when the integration has one (Network UPS Tools). Settings accepts a WAN state sensor to identify the router by device if discovery misses it. Enter only the port link sensors expected to be up, separated by commas. The public IP stays hidden unless enabled. Temperature warnings default to 75 °C. Available readings depend on the integration.
