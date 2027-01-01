# Synology storage and optional sources

## Scope

Storage uses Homelab Panel's own NAS component. It does not import a Lovelace card, require HACS resources or change an existing dashboard. The native firmware update and the package list are separated by registry metadata. A package sorting first, such as Active Insight, must never stand in for the operating system. With no available packages there is no package list.

In Settings → Devices, select the NAS and use the panel's entity fields. Clear a field to remove that association. All examples below are fictitious. A manually selected entity is the administrator's assertion that the sensor or wake target belongs to that NAS. Check this association after re-pairing a device. No account information, network address, password or token is needed by these options.

## Catalog sensor

Use an existing local source. The panel expects a sensor with a usable state and these **typed attributes**. Lists must be arrays, not JSON strings.

```yaml
checked_at: "2027-01-01T10:00:00+00:00"
packages:
  - entity_id: update.atlas_control
    version: "5.0.2-0"
    minimum: "7.2"
    maximum: ""
```

The example date is deliberately fixed. Supply the timestamp of the last successful observation, never the current time of a dashboard refresh. Future samples and samples at least three hours old are ignored. A sensor can provide offers for multiple packages. Only an unambiguous match for an installed package of this NAS with a compatible DSM range is used. Neither a name nor an offer alone proves installation. Native DSM data wins. The DSM group counts packages without community enrichment, not a guarantee of official authorship. Confirm the architecture and compatibility of community candidates in Package Center. The code does not perform downloads or upgrades.

## Arc

[Arc Loader](https://github.com/AuxXxilium/arc) is a third-party bootloader used on some systems running DSM on other hardware. [Arc Control](https://github.com/AuxXxilium/arc-control) is a distinct DSM package with its own releases. No Arc support is assumed from a Synology model. Configure a sensor only if the machine uses Arc. A sample **state** is `5.0.5`. Example attributes follow.

```yaml
observed_at: "2027-01-01T10:00:00+00:00"
latest_version: "5.0.5"
package_installed: "5.0.1-0"
package_latest: "5.0.2-0"
```

The same three-hour age limit applies. The optional update entity for Arc Control must be a package of the selected NAS. A native package version can remain visible even after the loader sample expires. The links open the projects' release pages. They do not execute commands.

## Power and drives

Wake-on-LAN is opt-in. Configure a registered Wake-on-LAN button or switch. A switch is only turned on. The action appears in place of restart when the NAS is offline and a wake target is usable. If an explicit status reading is absent, the view uses matching Ping and then telemetry. A disconnected Tailscale control channel does not decide local reachability. Keep target associations unique. Changing the NAS, its offline status or wake target before confirmation invalidates the pending action. Do not test this on a running installation without authorization.

Volumes remain visible when disks are collapsed. Alerts reflect available health and temperature sensors. The chevron changes only the current view. The checkbox in Settings controls the next opening.

## Removing the feature

Clear the optional associations and disable the checkbox to restore the previous default disk layout. To roll back the integration, restore the previous release as a complete unit, including its matching language bundles and compressed assets. Do not edit Home Assistant storage files by hand.
