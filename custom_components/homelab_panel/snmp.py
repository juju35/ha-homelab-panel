"""The NAS, the servers and the UPS read by SNMP Device (juju35/ha-snmp-device), among everything that speaks SNMP.

Its unique ids are "<entry id>|<interface, empty for the device>|<key>", the key of a sensor of a maker's profile
starting with "profile_". A switch, an access point or a printer has nothing to do in the panel.
"""

from __future__ import annotations

import re

from homeassistant.core import HomeAssistant
from homeassistant.helpers import device_registry as dr
from homeassistant.helpers import entity_registry as er

from .glances import natural

SNMP = "snmp_device"

UPS_KEYS = {"profile_battery_charge", "profile_ups_load", "profile_output_source"}
NAS_KEYS = {"profile_disk_temperature", "profile_system_status"}
OTHER_KEYS = {"profile_poe_power", "profile_printed_pages"}
NAS_MAKER_RE = re.compile(r"synology|qnap|ugreen|asustor", re.IGNORECASE)
# A machine named by its system: "Linux nas 6.1.0-18-amd64 #1 SMP…"
LINUX_RE = re.compile(r"^Linux\b(?:\s+\S+\s+(\d[^\s#]*))?")
PORT_RE = re.compile(r"^port \d+$", re.IGNORECASE)
PHYSICAL_NET_RE = re.compile(r"^(bond\d+|(ovs_)?eth\d+|en[opsx]\w+|br\d+|wl\w+)$", re.IGNORECASE)
VIRTUAL_NET_RE = re.compile(r"^(lo$|docker|veth|br-|virbr|vnet|vmbr|tap|tun|wg|zt|tailscale|sit|ip6)", re.IGNORECASE)
NAS_ROLES = {
    "cpu": ("cpu", "profile_cpu"),
    "ram": ("memory", "profile_memory"),
    "uptime": ("last_restart",),
    "temperature": ("profile_temperature", "profile_cpu_temperature"),
    "status": ("profile_system_status",),
}
UPS_ROLES = {
    "status": ("profile_output_source",),
    "battery": ("profile_battery_charge",),
    "runtime": ("profile_battery_runtime",),
    "load": ("profile_ups_load",),
    "power": ("profile_ups_power",),
}


def _split(entry: er.RegistryEntry) -> tuple[str, str]:
    """Interface (empty for the device) and key of an entity."""
    interface, _, key = str(entry.unique_id).partition("|")[2].rpartition("|")
    return interface, key


def _own(ents: list[er.RegistryEntry]) -> dict[str, str]:
    return {key: e.entity_id for e in ents for interface, key in (_split(e),) if not interface}


def _pick(own: dict[str, str], roles: dict[str, tuple[str, ...]]) -> dict[str, str]:
    return {role: found for role, keys in roles.items() if (found := next((own[k] for k in keys if k in own), None))}


def snmp_model(model: str) -> str:
    """A Linux server describes itself at length: its kernel is enough."""
    return " ".join(filter(None, ("Linux", m[1]))) if (m := LINUX_RE.match(model)) else model


def _kind(device: dr.DeviceEntry, ents: list[er.RegistryEntry], nas_model: re.Pattern[str]) -> str | None:
    own = _own(ents)
    if own.keys() & UPS_KEYS:
        return "ups"
    ports = [e for e in ents if e.translation_key == "link" and PORT_RE.match(e.original_name or "")]
    if len(ports) > 4 or own.keys() & OTHER_KEYS:
        return None
    model = str(device.model or "")
    if NAS_MAKER_RE.search(str(device.manufacturer or "")) or nas_model.search(model) or own.keys() & NAS_KEYS:
        return "nas"
    return "nas" if LINUX_RE.match(model) and own.keys() & {"cpu", "memory"} else None


def snmp_kinds(hass: HomeAssistant, nas_model: re.Pattern[str]) -> dict[str, str]:
    """The kind ("nas" or "ups") of each config entry of SNMP Device the panel shows: an entry is one device."""
    ent_reg = er.async_get(hass)
    dev_reg = dr.async_get(hass)
    kinds: dict[str, str] = {}
    for entry in hass.config_entries.async_entries(SNMP, include_disabled=False):
        ents = [e for e in er.async_entries_for_config_entry(ent_reg, entry.entry_id) if e.disabled_by is None]
        device = next((d for e in ents if e.device_id and (d := dev_reg.async_get(e.device_id))), None)
        if device and (kind := _kind(device, ents, nas_model)):
            kinds[entry.entry_id] = kind
    return kinds


def snmp_ups(ents: list[er.RegistryEntry]) -> dict[str, str]:
    """The roles of a UPS."""
    return _pick(_own(ents), UPS_ROLES)


def snmp_nas(ents: list[er.RegistryEntry]) -> tuple[dict[str, str], str | None]:
    """The roles of a NAS or a server, and the temperature of its hottest disk."""
    own = _own(ents)
    roles = _pick(own, NAS_ROLES)
    # The rates of the first physical interface, else of the first that is not a container's, a bridge's or a VPN's
    rates = {_split(e): e.entity_id for e in ents if _split(e)[1] in ("received_rate", "sent_rate")}
    nets = sorted({interface for interface, _ in rates}, key=natural)
    net = next((n for n in nets if PHYSICAL_NET_RE.search(n)), None) or next(
        (n for n in nets if not VIRTUAL_NET_RE.search(n)), None
    )
    for key, role in (("received_rate", "lan_down"), ("sent_rate", "lan_up")):
        if net and (net, key) in rates:
            roles[role] = rates[net, key]
    return roles, own.get("profile_disk_temperature")
