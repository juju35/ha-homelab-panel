"""Sidebar panel and its WebSocket commands.

The panel (``frontend/homelab-panel.js``) shows a tab per source, plus Resources with Glances and Sign-ins once a
single sign-on provider is set up. It reads the states of the entities of the
sources it shows, so it only needs:

- ``homelab_panel/inventory``: the devices of each source, their kind and their entities by role;
- ``homelab_panel/settings`` / ``homelab_panel/update_settings``: the settings (options of the entry);
- ``homelab_panel/sso``: the sign-ins of the single sign-on provider over 24 hours (sso.py);
- ``homelab_panel/glances``: the last answer of a machine's Glances, for the terminal (glances.py);
- ``homelab_panel/update_device`` / ``homelab_panel/add_device``: the devices chosen by hand in the Settings tab.

The panel and its commands are for administrators only.
"""

from __future__ import annotations

from collections.abc import Mapping
from typing import Any

import voluptuous as vol
from homeassistant.components import panel_custom, websocket_api
from homeassistant.config_entries import ConfigEntry
from homeassistant.core import Event, HomeAssistant, callback
from homeassistant.helpers import config_validation as cv
from homeassistant.helpers import device_registry as dr
from homeassistant.helpers import entity_registry as er

from .const import (
    CONF_CERT_DAYS,
    CONF_CONFIRM_ACTIONS,
    CONF_DEVICES,
    CONF_DISK_TEMP,
    CONF_DISMISSED,
    CONF_PHONE_HEADER,
    CONF_SHOW_STOPPED,
    CONF_SOURCES,
    DEFAULTS,
    DOMAIN,
    INVENTORY_KEY,
    PANEL_ICON,
    PANEL_PATH,
    PANEL_TITLE,
    PANEL_URL,
    PHONE_HEADERS,
    SOURCES,
    VERSION,
)
from .discovery import async_inventory
from .glances import GLANCES, async_terminal
from .overrides import ADDABLE_KINDS, apply_overrides
from .sso import SSO_KEY, configured


def settings(entry: ConfigEntry | None) -> dict[str, Any]:
    """The settings, defaults filled in, unknown sources dropped (an option no longer offered is left out)."""
    options = entry.options if entry else {}
    current = {key: options.get(key, default) for key, default in DEFAULTS.items()}
    current[CONF_SOURCES] = [s for s in current[CONF_SOURCES] if s in SOURCES]
    return current


def inventory_options(options: Mapping[str, Any]) -> dict[str, Any]:
    """The options the inventory depends on: all of them but the dismissed alerts and the header's size."""
    return {key: value for key, value in options.items() if key not in (CONF_DISMISSED, CONF_PHONE_HEADER)}


def _entry(hass: HomeAssistant) -> ConfigEntry | None:
    entries = hass.config_entries.async_entries(DOMAIN)
    return entries[0] if entries else None


async def async_register_panel(hass: HomeAssistant) -> None:
    """Add Homelab to the sidebar, for administrators only."""
    await panel_custom.async_register_panel(
        hass,
        frontend_url_path=PANEL_PATH,
        webcomponent_name="homelab-panel",
        sidebar_title=PANEL_TITLE,
        sidebar_icon=PANEL_ICON,
        module_url=f"{PANEL_URL}?v={VERSION}",
        require_admin=True,
        config={"version": VERSION},
    )


# The last inventory, kept until the device or entity registry changes, an entry of a source changes state or the
# sources shown change
INVENTORY_CACHE = INVENTORY_KEY


def _entries_key(hass: HomeAssistant, sources: list[str]) -> tuple:
    return (
        tuple(sources),
        tuple(
            (entry.entry_id, entry.state.value, entry.title, entry.data.get("host"))
            # Glances' machines are shown whatever the sources (the Resources tab)
            for domain in dict.fromkeys((*(d for source in sources for d in SOURCES[source]), GLANCES))
            for entry in hass.config_entries.async_entries(domain)
        ),
    )


@callback
def cached_inventory(hass: HomeAssistant) -> dict[str, Any]:
    """The inventory, scanned again only when something it reads may have changed (not on every panel call)."""
    sources = settings(_entry(hass))[CONF_SOURCES]
    key = _entries_key(hass, sources)
    cache = hass.data.get(INVENTORY_CACHE)
    if cache is None or cache[0] != key:
        cache = hass.data[INVENTORY_CACHE] = (key, async_inventory(hass, sources).as_dict())
    return cache[1]


@callback
def async_register_commands(hass: HomeAssistant) -> None:
    """The panel's WebSocket commands, and the inventory dropped when the registries change."""
    for command in (
        _ws_inventory,
        _ws_settings,
        _ws_update_settings,
        _ws_update_device,
        _ws_add_device,
        _ws_sso,
        _ws_glances,
    ):
        websocket_api.async_register_command(hass, command)

    @callback
    def _drop(_: Event) -> None:
        hass.data.pop(INVENTORY_CACHE, None)

    hass.bus.async_listen(dr.EVENT_DEVICE_REGISTRY_UPDATED, _drop)
    hass.bus.async_listen(er.EVENT_ENTITY_REGISTRY_UPDATED, _drop)


@websocket_api.websocket_command({vol.Required("type"): f"{DOMAIN}/inventory"})
@websocket_api.require_admin
@callback
def _ws_inventory(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict) -> None:
    connection.send_result(msg["id"], inventory_payload(hass))


def _devices(entry: ConfigEntry | None) -> dict[str, Any]:
    return dict((entry.options if entry else {}).get(CONF_DEVICES) or {})


@callback
def inventory_payload(hass: HomeAssistant) -> dict[str, Any]:
    """The inventory with the devices chosen by hand applied, every item for the Settings editor, and the settings."""
    entry = _entry(hass)
    current = settings(entry)
    inv = cached_inventory(hass)
    # Its name only: the address and the token stay on the server
    provider = configured(entry.options) if entry else None
    items, devices = apply_overrides(hass, inv, _devices(entry), current[CONF_SOURCES])
    hidden = {device_id for device_id, choice in _devices(entry).items() if choice.get("hidden")}
    return {
        **inv,
        "items": items,
        "devices": devices,
        "servers": [s for s in inv["servers"] if s["id"] not in hidden],
        "addable": list(ADDABLE_KINDS),
        "settings": current,
        "sso": provider,
    }


def _save_devices(hass: HomeAssistant, entry: ConfigEntry, devices: dict[str, Any]) -> None:
    """Store the devices chosen by hand beside the settings; an empty choice is dropped."""
    devices = {key: value for key, value in devices.items() if value}
    options = {**entry.options, CONF_DEVICES: devices}
    if not devices:
        options.pop(CONF_DEVICES)
    hass.config_entries.async_update_entry(entry, options=options)


@websocket_api.websocket_command(
    {
        vol.Required("type"): f"{DOMAIN}/update_device",
        vol.Required("item_id"): str,
        vol.Optional("hidden"): bool,
        vol.Optional("collapse_disks"): bool,
        # A role set to None goes back to what the panel found
        vol.Optional("entities"): {vol.Match(r"^[a-z_]+$"): vol.Any(None, cv.entity_id)},
        # A device added by hand: removed from the panel
        vol.Optional("remove"): bool,
    }
)
@websocket_api.require_admin
@callback
def _ws_update_device(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict) -> None:
    if (entry := _entry(hass)) is None:
        connection.send_result(msg["id"], {"ok": False, "error": "not_found"})
        return
    devices = _devices(entry)
    # Only a device the panel knows, or one already chosen (removing a device added by hand that is gone): unknown ids
    # never pile up in the options
    known = {d["id"] for d in inventory_payload(hass)["devices"]}
    if msg["item_id"] not in known and msg["item_id"] not in devices:
        connection.send_result(msg["id"], {"ok": False, "error": "not_found"})
        return
    choice = dict(devices.get(msg["item_id"]) or {})
    if msg.get("remove"):
        choice = {}
    if "hidden" in msg:
        choice["hidden"] = msg["hidden"]
        if not msg["hidden"]:
            choice.pop("hidden")
    if "collapse_disks" in msg:
        if msg["collapse_disks"]:
            choice["collapse_disks"] = True
        else:
            choice.pop("collapse_disks", None)
    if "entities" in msg:
        chosen = {**(choice.get("entities") or {}), **msg["entities"]}
        chosen = {role: entity for role, entity in chosen.items() if entity}
        choice["entities"] = chosen
        if not chosen:
            choice.pop("entities")
    devices[msg["item_id"]] = choice
    _save_devices(hass, entry, devices)
    connection.send_result(msg["id"], {"ok": True, **inventory_payload(hass)})


@websocket_api.websocket_command(
    {
        vol.Required("type"): f"{DOMAIN}/add_device",
        vol.Required("device_id"): str,
        vol.Required("kind"): vol.In(ADDABLE_KINDS),
    }
)
@websocket_api.require_admin
@callback
def _ws_add_device(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict) -> None:
    if (entry := _entry(hass)) is None or dr.async_get(hass).async_get(msg["device_id"]) is None:
        connection.send_result(msg["id"], {"ok": False, "error": "not_found"})
        return
    devices = _devices(entry)
    devices[msg["device_id"]] = {**(devices.get(msg["device_id"]) or {}), "added": True, "kind": msg["kind"]}
    _save_devices(hass, entry, devices)
    connection.send_result(msg["id"], {"ok": True, **inventory_payload(hass)})


@websocket_api.websocket_command({vol.Required("type"): f"{DOMAIN}/sso"})
@websocket_api.require_admin
@websocket_api.async_response
async def _ws_sso(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict) -> None:
    sso = hass.data.get(SSO_KEY)
    connection.send_result(msg["id"], await sso.summary() if sso else {"provider": None})


@websocket_api.websocket_command({vol.Required("type"): f"{DOMAIN}/glances", vol.Required("device_id"): str})
@websocket_api.require_admin
@callback
def _ws_glances(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict) -> None:
    connection.send_result(msg["id"], {"data": async_terminal(hass, msg["device_id"])})


@websocket_api.websocket_command({vol.Required("type"): f"{DOMAIN}/settings"})
@websocket_api.require_admin
@callback
def _ws_settings(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict) -> None:
    connection.send_result(msg["id"], {"settings": settings(_entry(hass)), "all_sources": list(SOURCES)})


@websocket_api.websocket_command(
    {
        vol.Required("type"): f"{DOMAIN}/update_settings",
        vol.Optional(CONF_SOURCES): [vol.In(list(SOURCES))],
        vol.Optional(CONF_CONFIRM_ACTIONS): bool,
        vol.Optional(CONF_SHOW_STOPPED): bool,
        vol.Optional("router_wan"): vol.Match(r"^(?:(?:binary_)?sensor\.[a-z0-9_]+)?$"),
        vol.Optional("router_ports"): vol.All(str, vol.Length(max=1024)),
        vol.Optional("router_show_ip"): bool,
        vol.Optional("router_temp"): vol.All(int, vol.Range(min=30, max=110)),
        vol.Optional("backup_source"): vol.In(["ha", "proxmox", "both", "auto"]),
        vol.Optional("backup_vm"): vol.Match(r"^(?:sensor\.[a-z0-9_]+)?$"),
        vol.Optional("backup_vm_status"): vol.Match(r"^(?:binary_sensor\.[a-z0-9_]+)?$"),
        vol.Optional("backup_hours"): vol.All(int, vol.Range(min=1, max=1440)),
        vol.Optional(CONF_CERT_DAYS): vol.All(int, vol.Range(min=1, max=90)),
        vol.Optional(CONF_DISK_TEMP): vol.All(int, vol.Range(min=30, max=80)),
        vol.Optional(CONF_PHONE_HEADER): vol.In(PHONE_HEADERS),
        vol.Optional(CONF_DISMISSED): vol.All([vol.All(str, vol.Length(min=1, max=300))], vol.Length(max=500)),
    }
)
@websocket_api.require_admin
@callback
def _ws_update_settings(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict) -> None:
    if (entry := _entry(hass)) is None:
        connection.send_result(msg["id"], {"ok": False, "error": "not_found"})
        return
    current = settings(entry)
    updated = {**current, **{key: msg[key] for key in DEFAULTS if key in msg}}
    if CONF_SOURCES in msg:
        updated[CONF_SOURCES] = [s for s in SOURCES if s in msg[CONF_SOURCES]]
    if updated != current:
        # The devices chosen by hand stay beside the settings
        hass.config_entries.async_update_entry(entry, options={**entry.options, **updated})
        # An alert dismissed or restored changes nothing the inventory reads: it is not scanned again for it
        if inventory_options(updated) != inventory_options(current):
            hass.data.pop(INVENTORY_CACHE, None)
    connection.send_result(msg["id"], {"ok": True, "settings": updated})
