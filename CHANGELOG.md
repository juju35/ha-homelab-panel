# Changelog

## 3.2.0 - 2027-01-02

### Features
- Storage lists Synology packages with optional community version offers and optional Arc readings. Each NAS can start with disks folded. Synology devices can use a selected Wake-on-LAN button or switch.

### Fixes
- Keep the DSM firmware separate from package updates, including in the inventory and the overview.
- Recheck the target and offline status on power confirmation.

## 3.1.0 - 2027-01-01

### Features
- **SNMP Device** ([ha-snmp-device](https://github.com/juju35/ha-snmp-device)): its NAS and Linux servers are in the Storage tab, with their CPU, memory, temperature, uptime, network, system status (Synology) and hottest disk, which counts in the alerts; its UPS are in the Power tab, with their state, battery, runtime, load and outages. SNMP gives no volumes. Switches, access points and printers are left out, and so is a machine that its own integration already shows at the same address.

### Fixes
- A UPS testing its battery no longer raises the « on battery » alert of the overview.

## 3.0.2 - 2026-12-30

### Performance
- The JavaScript files of the release are minified: they are about a quarter smaller, so dashboards download and read them faster.
- **Lighter views**: each view (NAS, Docker, router, UPS…) loads only the language shown, instead of carrying the 22 of them: about a third less to download.

## 3.0.1 - 2026-12-29

### Performance
- The panel opens faster the first time after an update, away from home above all: Home Assistant now sends the files of the integration compressed, 130 KB instead of 510 KB

## 3.0.0 - 2026-12-29

### Features
- **Resources**, a new tab for the machines watched by [Glances](https://www.home-assistant.io/integrations/glances/), those also shown through Proxmox VE or a NAS integration included (#60): one line per machine (CPU, RAM, fullest file system, temperature, load, network), those needing attention first, or sorted by name, CPU, RAM or disk. A click opens a machine: why it needs attention, its CPU and RAM over 24 hours, file systems, network, disk I/O, sensors, RAID, GPU, containers and processes. With a single machine, its details are shown straight away.
- **Terminal**: a button opens Glances' own screen, full screen, with the containers and the processes (sorted by CPU or memory), as on the machine. Its data is the last answer Home Assistant's Glances integration received: no request is added to the machine. Secrets given on a command line (tokens, passwords, keys) are masked before they leave Home Assistant.
- A device added, changed or removed in Home Assistant is shown by itself: the inventory is read again, without the Refresh button.

### Fixes
- **Refresh** no longer brings the page back to its top: the page stays while it is read again, and the button turns meanwhile.
- A page left in the background for more than five minutes comes back where it was scrolled, not at its top.
- Another tab opens at its top, instead of at the place the previous one was scrolled to.
- **Detailed sections** stay as they are when something changes in Home Assistant's registry, whatever the device: what was unfolded or opened in them, a question waiting for its answer included, was lost, and their history read again.
- While Home Assistant starts, the entities not back yet are no longer counted as alerts: the page stays as it was until it has started.
- A setting Home Assistant refuses to save goes back to its saved value and the reason is shown; a Refresh that fails says so and leaves the page.
- A backup that could not be started is no longer shown as running for two minutes.
- The containers' values go on changing while the search field is in use.
- **Sign-ins**: when Authelia does not answer, the hours already counted are still shown, with the reason.

### Performance
- A change of value is drawn faster with many entities: the backups, the NAS, the router and the Docker hosts are no longer looked for in the whole registry each time.
- **Storage**: the Ping sensor of a NAS is looked for once per update, instead of several times per NAS among every state.
- The folded top bar and the status pill are written only when they change, and a tab opened from the panel is drawn once instead of twice.
- The 24-hour curves are kept per tab for ten minutes: going back and forth between two tabs no longer asks for them each time.

## 2.8.0 - 2026-12-28

### Features
- **Docker: Komodo** ([dkarv/ha-komodo](https://github.com/dkarv/ha-komodo)) is a new source (#67): its servers are Docker hosts (CPU, memory, disk, load, alerts), their stacks can be deployed and stopped, and their services are listed as containers (start / stop, updates, CPU and memory).

## 2.7.3 - 2026-12-27

### Fixes
- The overview, the summaries and the settings are updated in place when a value changes, instead of being rewritten whole: the hover, the focus and the folded top bar stay as they are.
- **Detailed sections**: Backups, Photos, Media and Speed test are updated in place too.
- **Detailed sections**: on a phone, a page scrolled to its end no longer moves up when a section with a long title is drawn again.

## 2.7.2 - 2026-12-27

### Performance
- The page is no longer drawn again when an update changes nothing it shows, such as a sensor's last decimals.

## 2.7.1 - 2026-12-26

### Fixes
- **Detailed sections**: the page no longer goes back to its top when a tab is drawn again (a button of the panel, the theme, a device added or changed). It was empty while its sections were put back.

## 2.7.0 - 2026-12-25

### Features
- **Storage**: the servers watched by Glances (ZimaOS, CasaOS, any Linux box) are shown as NAS, in the overview too: CPU, RAM, temperature, uptime, network, file systems as volumes, and drive temperatures (#60). A machine already shown through Proxmox VE or its NAS integration (same address) is not shown twice; any other can be hidden in **Settings → Devices**, and a Glances device already added there by hand keeps the kind chosen.

## 2.6.0 - 2026-12-24

### Features
- **Backups**: a **VM backup succeeded** sensor beside the VM backup timestamp, in Settings. When it is not on (backup failed, sensor unavailable), the backup is shown as failed, even a recent one (#59).

## 2.5.1 - 2026-12-23

### Fixes
- Proxmox: the *Settings* sub-tab is no longer empty once something was clicked in the section (`this._dirty is not a function`) (#55).
- Proxmox: the cluster device of the custom integration is no longer counted as a host: one node, one server in the header (#55).
- Storage: the disks of a UGREEN NAS are listed by bay (Disk 1, 2, 3, 4, then the M.2 drives), whatever the order they joined their pool in (#55).
- Storage: the case fan of a UGREEN NAS that has only one (`device_fan`) is shown beside the CPU fan (#55).
- Network: the *Internet speed* section shows with Speedtest Tracker, Ookla Speedtest or iperf3 alone, without Speedtest.net or Fast.com (#55).

## 2.5.0 - 2026-12-22

### Features
- Give each tab its own illustrated header, by day and by night: the house with the devices found (Overview), the server room (Proxmox), the harbour (Docker), the shelves (Storage), the airport (Availability), the toll (Reverse proxy), the gallery (Certificates), the vault (Backups), the power line and the UPS (UPS), the living room (Applications), the street and its fibres (Network), the entrance hall (Sign-ins) and the workshop (Settings).
- Show the state of the tab in its header: a node or a machine that is down, the stopped containers, the usage of each NAS, the services down, the days left on each certificate, the failed backup, the UPS on battery with its runtime, the Internet connection lost, repeated sign-in failures.
- Animate the headers, still where the system asks for less motion.

## 2.4.0 - 2026-12-22

### Features
- Add a **Sign-ins** tab for Authentik: sign-ins and failures over the last 24 hours, hour by hour, the active sessions with their device and address, the failures by account and address (Internet or local network, unknown account), and the applications opened. Five failures or more from one address raise an alert in the overview.
- Show Authelia's counters in the same tab: password and second factor, successful, failed and blocked, kept by hour from its metrics.
- Set the provider up in **Configure → Sign-ins**: read only, administrators only, its address and token never sent to the browser.

## 2.3.0 - 2026-12-22

### Features
- Add **Header on phones** to Settings: Tall gives phones a 118 px header, with the whole skyline under the title and the buttons.
- Draw the header, the tabs and the folded bar up to the edges of the screen on phones with a status bar, a camera or a status capsule, their content staying clear of it.

## 2.2.0 - 2026-12-22

### Features
- Add detail to the homelab skyline in the illustrated header.

## 2.1.0 - 2026-12-21

### Features
- Show OpenMediaVault servers in Storage (#49). Group disks with their server by configuration entry when Home Assistant provides no parent link.

## 2.0.1 - 2026-12-20

### Changes
- Show detailed monitoring data directly in full-width panel sections. Remove embedded Lovelace cards, their editors and repeated illustrated headers.
- Draw every section, the detailed views and Proxmox included, as a block of the panel with its background, and keep the tile backgrounds. Open System Hub from Applications when available.

## 2.0.0 - 2026-12-20

### Features
- Open detailed Proxmox, Docker, NAS, availability and backup views, with a switch back to the original summaries.
- Inspect proxy rules, certificate and domain expiry, and UPS outages on dedicated tabs.
- Discover media servers, Immich, download clients, routers, DNS filtering and internet speed tests. Show the System Hub system card when registered.
- Load each embedded module on demand and save visual editor changes per browser and user.

## 1.6.4 - 2026-12-20

### Fixes
- Ask before starting the UPS's battery test from its card, as for a restart (#43).
- Keep the UPS card's other sensors (input voltage, battery voltage…) up to date while it is open (#43).

## 1.6.3 - 2026-12-20

### Fixes
- Open the UPS's own card from its tile of the Overview plan, instead of the Storage tab that only lists the NAS: battery, load, runtime and power over the last 24 hours, its other sensors and its battery test button when the integration has one (#43).
- Scroll the card of the internet box or the UPS into view when its tile is tapped on a phone, where it opened below every tile, out of sight; the open tile is marked, and ✕ or a second tap closes the card (#44).
- Keep the top bar's drawings clear of the title and the alerts pill on a phone.

## 1.6.2 - 2026-12-17

### Fixes
- Show the sum of available container RAM readings on the Containers and Overview tabs when Portainer reports no endpoint memory capacity (#40).

## 1.6.1 - 2026-12-15

### Fixes
- Show model-specific Freebox, Livebox, SFR Box and Bbox artwork on the network map. Use device-specific illustrations for Starlink and other supported routers (#37).

## 1.6.0 - 2026-12-15

### Features
- Add router monitoring and configurable backup sources for the Home Assistant VM.

## 1.5.1 - 2026-12-15

### Fixes
- **Synology DSM: the NAS is no longer shown in red with "off" nor flagged "needs attention" when it is safe** (#32): a binary sensor is read by its class — for a safety or problem sensor (Synology DSM's *Security status*, a disk's remaining life) off is healthy and on a problem, for a connectivity or running one the reverse, and without such a class both stay healthy as before — and the status pill says *healthy* or *needs attention* instead of the raw on / off.
- **The readings chosen by hand in Settings → Devices come first**: a NAS's status, CPU, memory, temperature, uptime or update picked there now replaces what the registries give in the Storage tab and the overview (they were only used as a fallback).
- **NAS CPU and memory found automatically are usages in %**: Synology DSM's *CPU utilization (total)* and *Memory usage (real)* are preferred; a load average or a size (the swap left, in MB) is never shown as a percentage.

## 1.5.0 - 2026-12-13

### Features
- **Docker: Arcane** ([ProfessorQuantumUniverse/Arcane-HA](https://github.com/ProfessorQuantumUniverse/Arcane-HA)) is a new source: its environments are Docker hosts, their compose projects are listed as stacks (state, services, update, start / stop) and their containers as containers (state, status, image, image update, restart, start / stop). The host's CPU and memory (used / total) come from its host sensors, the pending updates from its counter; a container is flagged unhealthy from its *Healthy* sensor, and its *Running* sensor gives its state when there is no state sensor (#31).

## 1.4.0 - 2026-12-13

### Features
- New icon, in the shared style of the ha-* integrations: a rounded tile in the colour of its family, a white pictogram that says what it does and a round badge for the detail (mdi:server + mdi:docker). The sidebar entry now shows `mdi:server` (was `mdi:server-network`), the same pictogram as the icon.

## 1.3.3 - 2026-12-12

### Fixes
- **The top bar folds on scroll, as on the other ha-\* panels**: past a few pixels of scroll the illustrated bar and the text tabs fold into one sticky bar — icon, title and line, the tabs as round icon pills, the status pill and the refresh button — and unfold back at the top; the content does not jump. On a narrow screen the pills take a row of their own under the bar and the status pill turns into a dot.

## 1.3.2 - 2026-12-12

### Fixes
- Panel buttons: no filled button, like the ha-* cards — an outline at 18 % of the text colour on a see-through face, 18 px radius, 13 px medium text; the main action outlined in the accent colour, risky ones in red, the update review in amber; container sort filters and device filters outlined the same way (the picked one in the accent colour).
- Tabs: grey text without an outline, the active one underlined in the accent colour (was a filled pill).
- Tiles (rows, gauges, counters, disks, volumes, backups, overview nodes): 10 px corner radius.
- The confirmation popup opens at the top of the panel instead of the middle of the screen.

## 1.3.1 - 2026-12-09

### Fixes
- With a theme that paints a page background behind every page (`ha-panel-background`, e.g. the ha-christmas scenery), that background now shows behind the panel: Home Assistant's custom panel wrapper and the panel's own page tint are made transparent while the theme sets one. Unchanged with other themes.

## 1.3.0 - 2026-12-05

### Features
- **Proxmox host updates** in the overview's *Needs attention*: a host whose packages wait to be updated (an `update` entity, Proxmox VE's *Updates packages* binary sensor, or its *Total updates* count, shown as « Updates: 3 ») is listed and counted in the header; the count can be chosen by hand in Settings › Devices (*Updates count*) (#20).
- **Dismiss an alert**: each row of *Needs attention* has a ✕ that dismisses it — a Docker stack only started now and then no longer shows as needing attention, nor counts in the header pill. The dismissed alerts are listed at the foot of the card (*Dismissed: n*), each with **Restore**; they are kept in the integration's settings (`dismissed_alerts`) (#21).

## 1.2.1 - 2026-12-03

### Fixes
- Hosts tab: a stopped Proxmox VM or container no longer shows as running (#17). The guest's *Status* entity is now read before its *Health* binary sensor, a problem sensor (on when the guest is not running) that sorted first and was read as on = running; a status read from a problem binary sensor is now taken the other way round.

## 1.2.0 - 2026-11-30

### Features
- Unraid NAS, through the Unraid and Unraid Management Agent integrations (#13): the server with its CPU, memory, temperature, array usage and state (Started / Online is healthy), and its disks — parity, array disks and pools, each with its temperature and health (a disk health problem turns it red) — read from the entities of the server's single device. Drawn as a dark home-server tower with Unraid's orange strip.
- Settings › Devices (#13): every device the panel shows, in a list (filters by kind, edited and hidden ones marked) beside the selected one. A device can be hidden from the panel, any of its readings read from another entity (a Beszel or Glances sensor for the CPU of a NAS…) or set back to automatic, and a Home Assistant device the panel did not find can be added as a host, NAS, Docker host, container, UPS or service. Kept in the integration's options (WebSocket commands `homelab_panel/update_device` and `homelab_panel/add_device`, administrators only).

## 1.1.4 - 2026-11-29

### Fixes
- Contrast: the panel's cards stand out from the page with a deeper soft shadow (raised cards with a thin edge in a dark theme) and their rows from the cards, as in the other ha-* panels.

## 1.1.3 - 2026-11-28

### Fixes
- After an update, the panel no longer shows English words in another language: the language file is fetched with the version, so the browser never keeps an older one.

## 1.1.2 - 2026-11-28

### Fixes
- The sidebar's menu button is back in the header on a phone (narrow screen) and when the sidebar is hidden.

## 1.1.1 - 2026-11-28

### Fixes
- UGREEN NAS: every state carrying the NAS's UGNAS id is read, whatever device holds it, as ha-nas-card does: its volumes' usage now shows on the overview and the Storage tab.
- A UGREEN disk named after its pool (« UGREEN NAS (Pool 1 | Disk 1) ») is a disk again, not a pool.
- Overview plan: a Docker host is drawn as the machine it runs on when its name says so (Home Assistant's logo, the NAS of that name) with Docker's badge; a NAS shows its CPU and RAM when its usage is unknown, and its network rate.

## 1.1.0 - 2026-11-27

### Features
- **Overview** reworked: the homelab drawn as a plan (Proxmox, each Docker host, each NAS from its model, the UPS) with each one's figures and state, what needs attention with its action (start, back up, review the updates), the resources over 24 hours, the services as a grid, and the backups, the UPS and the certificates; the NAS usage now comes from its volumes, as on the Storage tab.
- **Storage** at the level of ha-nas-card: per NAS its status, OS version and update, uptime and CPU model, restart and shutdown buttons (confirmed first), CPU, memory, temperatures and network rates with their last 24 hours, the volumes with their RAID level, file system and state, the disks with their model, temperature, state, size and power-on hours, and the fans (UGREEN, Synology DSM, QNAP).
- **Containers** at the level of ha-docker-card: per Dockhand environment or Portainer endpoint its CPU and memory with their last 24 hours, containers running, Docker version and platform, the stacks, images, volumes, networks and updates counters, the stacks (state, Git, sync error, update, start / stop) and the containers (state, health, status, image, CPU, memory) with a search field, a sort by name, CPU or memory, a « needing attention » filter and their image update, restart and start / stop buttons, confirmed first.
- **Backups** at the level of ha-backup-card: a summary (worst status, newest backup, failed and late sources, next backup, total size) and every source found — Home Assistant, the Google Drive Backup, Samba Backup and OneDrive Backup add-ons, Proxmox VE, Auto Backup, Duplicati, Backrest, Veeam, any « last backup » sensor — with its age as a ring, status, size, next backup and a « Back up » button.

## 1.0.4 - 2026-11-27

### Fixes
- Entities of a NAS integration without a device (its own settings, such as UGREEN's Lovelace device select and entity filter) are no longer shown as NAS.
- The NAS usage adds up its volumes' used and total sizes; a storage pool is no longer read as a volume (its used size, what it gave its volumes, was always full).

## 1.0.3 - 2026-11-27

### Fixes
- A device that belongs to another integration (a Marketplace repository named after the NAS, for instance) is no longer shown as a NAS, even when entities of the NAS integration sit on it.

## 1.0.2 - 2026-11-27

### Fixes
- Devices of a NAS integration that report nothing a NAS does (no CPU, storage or temperature: a dashboard plugin, an update only) are no longer counted as NAS.
- The NAS usage reads the volume's own used and total sizes before its pool's, which were always full (100 %).
- The NAS rows show the model under the name, cut with an ellipsis instead of wrapping.
- The summary tiles share the whole width; the Proxmox rack is drawn in the top bar only when Proxmox is there.

## 1.0.1 - 2026-11-27

### Fixes
- Containers: Dockhand and Portainer stacks, schedules and groups are no longer counted as containers; only their containers are (and shown by their own name).
- NAS: a NAS whose pools and disks are devices of their own (UGREEN, Synology) now counts once, its parts listed under it.
- Header: the drawings no longer cover the title and the alerts pill on a narrow screen; those that do not fit are left out.
- Tabs: a tab with nothing to show (no Proxmox host, no container, no NAS…) is hidden.
- Services: a monitor listed several times shows once; entities left over by a removed integration entry are ignored.
- Containers: the Docker hosts list, which repeated the counts, is gone.

## 1.0.0 - 2026-11-27

### Features

- Homelab sidebar panel (`/homelab`, administrators only) over the homelab integrations you already have: Proxmox VE (built in or custom, with Proxmox Extended Sensors), Docker (Dockhand, Monitor Docker, Portainer), several NAS side by side (UGREEN, Synology DSM, QNAP), UPS (Network UPS Tools, apcupsd), Uptime Kuma, Reverse Proxy, Home Assistant backups and Certificate Expiry
- Tabs Overview, Hosts, Containers, Storage, Services, Backups and Settings, under an illustrated top bar (the Proxmox rack, one drawing per NAS model, the UPS; day and night with the theme) with a status pill counting the alerts
- Start, restart and stop of virtual machines, LXC containers and Docker containers through the integrations' buttons and switches, with a confirmation before a restart or a stop
- Alerts for a host or a service down, a stopped container, a UPS on battery, a hot NAS drive or a failing one, a late or failed backup, and a certificate about to expire, with their thresholds in the Settings tab
- Sources picked at setup and in the Settings tab, each shown with its state (connected, not loaded, not set up)
- Light and dark themes, phones and desktops, 22 languages
