"""The devices chosen by hand in the Settings tab, applied over the inventory the discovery found.

Per item (a device, or an entity or disk of one): hidden from the panel, and any of its roles read from another entity
(a Beszel or Glances sensor for the CPU of a NAS, say). A device the discovery did not take can be added by hand with
a kind: its roles are guessed from its entities like a found device's, then fixed the same way.
"""

from __future__ import annotations

from dataclasses import asdict
from typing import Any

from homeassistant.core import HomeAssistant, callback
from homeassistant.helpers import device_registry as dr
from homeassistant.helpers import entity_registry as er

from .discovery import Item, device_roles

# The source of each kind, and the kinds a device added by hand can be shown as
KIND_SOURCE = {
    "host": "proxmox",
    "guest_vm": "proxmox",
    "guest_lxc": "proxmox",
    "storage": "proxmox",
    "docker_host": "docker",
    "container": "docker",
    "nas": "nas",
    "disk": "nas",
    "volume": "nas",
    "pool": "nas",
    "ups": "ups",
    "service": "services",
    "proxy": "proxy",
    "backup": "backups",
    "certificate": "certificates",
}
ADDABLE_KINDS = ("host", "nas", "docker_host", "container", "ups", "service")


def _added_items(hass: HomeAssistant, device_id: str, kind: str) -> list[dict[str, Any]]:
    """A device added by hand, as an inventory item: its roles guessed from its own enabled entities, and its parts."""
    device = dr.async_get(hass).async_get(device_id)
    if device is None:
        return []
    ents = [e for e in er.async_entries_for_device(er.async_get(hass), device_id) if e.disabled_by is None]
    roles, parts = device_roles(kind, device_id, ents)
    item = Item(
        id=device_id,
        kind=kind,
        source=KIND_SOURCE.get(kind, "nas"),
        platform=ents[0].platform if ents else "",
        name=str(device.name_by_user or device.name or device_id),
        model=str(device.model or ""),
        manufacturer=str(device.manufacturer or ""),
        url=device.configuration_url,
        entities=roles,
    )
    return [asdict(i) for i in (item, *parts)]


@callback
def apply_overrides(
    hass: HomeAssistant, inventory: dict[str, Any], devices: dict[str, Any], sources: list[str]
) -> tuple[list[dict[str, Any]], list[dict[str, Any]]]:
    """The items the panel shows (hidden ones left out, roles replaced) and every item for the Settings editor."""
    items = [dict(i) for i in inventory.get("items", [])]
    known = {i["id"]: i["kind"] for i in items}
    for device_id, choice in devices.items():
        kind = choice.get("kind") or "host"
        # Added by hand before the panel found it by itself: the kind chosen then stays
        if not choice.get("added") or known.get(device_id) == kind:
            continue
        items = [i for i in items if device_id not in (i["id"], i.get("parent"))]
        if KIND_SOURCE.get(kind) in sources:
            items.extend(_added_items(hass, device_id, kind))
    editor: list[dict[str, Any]] = []
    for item in items:
        choice = devices.get(item["id"]) or {}
        auto = dict(item.get("entities") or {})
        chosen = {role: entity for role, entity in (choice.get("entities") or {}).items() if entity}
        item["entities"] = {**auto, **chosen}
        # The roles chosen by hand: the panel reads them before what the registries give (#32)
        item["manual"] = sorted(chosen)
        if item["kind"] == "nas" and choice.get("collapse_disks"):
            item["collapse_disks"] = True
        editor.append(
            {
                "id": item["id"],
                "name": item["name"],
                "kind": item["kind"],
                "source": item["source"],
                "platform": item["platform"],
                "model": item.get("model") or "",
                "parent": item.get("parent"),
                "hidden": bool(choice.get("hidden")),
                "added": bool(choice.get("added")),
                "auto": {} if choice.get("added") else auto,
                "chosen": chosen,
                **({"collapse_disks": True} if item.get("collapse_disks") else {}),
            }
        )
    hidden = {device_id for device_id, choice in devices.items() if choice.get("hidden")}
    shown = [i for i in items if i["id"] not in hidden and i.get("parent") not in hidden]
    return shown, editor
