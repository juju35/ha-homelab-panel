"""Homelab Panel: a sidebar panel over the homelab integrations (Proxmox VE, Docker, NAS, UPS, Uptime Kuma…)."""

from __future__ import annotations

from pathlib import Path

from homeassistant.components import frontend
from homeassistant.components.http import StaticPathConfig
from homeassistant.config_entries import ConfigEntry
from homeassistant.core import HomeAssistant
from homeassistant.helpers import config_validation as cv
from homeassistant.helpers.typing import ConfigType

from .const import DOMAIN, I18N_URL, INVENTORY_KEY, PANEL_PATH, PANEL_URL
from .panel import async_register_commands, async_register_panel, inventory_options
from .pve.panel import async_register_commands as register_pve
from .sso import STORE_KEY, async_setup_sso, store

CONFIG_SCHEMA = cv.config_entry_only_config_schema(DOMAIN)
# The options the inventory was last read with
OPTIONS_SEEN = f"{DOMAIN}_options_seen"
# The function that stops the single sign-on provider, and the options it was started with
SSO_STOP = f"{DOMAIN}_sso_stop"


async def async_setup(hass: HomeAssistant, config: ConfigType) -> bool:
    """Serve the panel and its language files, and add its commands."""
    base = Path(__file__).parent / "frontend"
    await hass.http.async_register_static_paths(
        [
            StaticPathConfig("/homelab_panel/modules", str(base / "modules"), True),
            StaticPathConfig(PANEL_URL, str(base / "homelab-panel.js"), True),
            StaticPathConfig(I18N_URL, str(base / "i18n"), True),
        ]
    )
    async_register_commands(hass)
    register_pve(hass)
    return True


async def async_setup_entry(hass: HomeAssistant, entry: ConfigEntry) -> bool:
    """Add the panel to the sidebar (administrators only); a change of the sources reloads the inventory."""
    await async_register_panel(hass)
    hass.data[OPTIONS_SEEN] = inventory_options(entry.options)
    _start_sso(hass, entry)
    entry.async_on_unload(entry.add_update_listener(_options_updated))
    return True


def _start_sso(hass: HomeAssistant, entry: ConfigEntry) -> None:
    """The single sign-on provider of the options, started again only when they change."""
    options = {key: value for key, value in entry.options.items() if key.startswith("sso_")}
    stop, seen = hass.data.get(SSO_STOP, (None, None))
    if stop and seen == options:
        return
    if stop:
        stop()
    hass.data[SSO_STOP] = (async_setup_sso(hass, entry), options)


async def _options_updated(hass: HomeAssistant, entry: ConfigEntry) -> None:
    _start_sso(hass, entry)
    # Only a change the inventory reads scans it again (an alert dismissed from the overview is not one)
    seen = inventory_options(entry.options)
    if hass.data.get(OPTIONS_SEEN) != seen:
        hass.data[OPTIONS_SEEN] = seen
        hass.data.pop(INVENTORY_KEY, None)


async def async_unload_entry(hass: HomeAssistant, entry: ConfigEntry) -> bool:
    """Remove the panel from the sidebar."""
    frontend.async_remove_panel(hass, PANEL_PATH)
    if stop := hass.data.pop(SSO_STOP, (None, None))[0]:
        stop()
    return True


async def async_remove_entry(hass: HomeAssistant, entry: ConfigEntry) -> None:
    """Delete the sign-ins counted for Authelia."""
    await store(hass).async_remove()
    # Set up again, it starts from nothing
    hass.data.pop(STORE_KEY, None)
