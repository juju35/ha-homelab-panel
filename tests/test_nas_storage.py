"""DSM firmware discovery and per-NAS display choices, using registry-shaped fixtures."""

from types import SimpleNamespace
from typing import cast

from homeassistant.core import HomeAssistant
from homeassistant.helpers.entity_registry import RegistryEntry

from custom_components.homelab_panel.discovery import _roles
from custom_components.homelab_panel.overrides import apply_overrides


def _update(name: str, key: str, platform: str = "synology_dsm") -> RegistryEntry:
    return cast(
        RegistryEntry,
        SimpleNamespace(
            entity_id=f"update.{name}", translation_key=key, platform=platform, unique_id=name, original_name=name
        ),
    )


def test_dsm_firmware_is_not_a_package() -> None:
    """An early-sorting package, an unrelated update and a renamed firmware."""
    package = _update("active_insight_update", "package_update")
    firmware = _update("z_systeme_2", "update")
    other = _update("aaa_update", "another_update")
    assert _roles("nas", [other, package, firmware])["update"] == firmware.entity_id
    assert "update" not in _roles("nas", [package])
    assert _roles("nas", [_update("system_update", "update", "qnap")])["update"] == "update.system_update"


def test_storage_choices_are_scoped(hass: HomeAssistant) -> None:
    """Saving one NAS does not change the other one or mutate the discovery cache."""
    inventory = {
        "items": [
            {"id": key, "kind": "nas", "platform": "synology_dsm", "source": "nas", "name": key, "entities": {}}
            for key in ("atlas", "orion")
        ]
    }
    options = {
        "atlas": {
            "collapse_disks": True,
            "entities": {"arc_loader": "sensor.atlas_arc", "wake_entity": "button.atlas_wake"},
        }
    }
    shown, editor = apply_overrides(hass, inventory, options, ["nas"])
    assert shown[0]["collapse_disks"] and editor[0]["collapse_disks"]
    assert shown[0]["entities"]["arc_loader"] == "sensor.atlas_arc"
    assert not shown[1].get("collapse_disks") and not shown[1]["entities"]
    restored, _ = apply_overrides(hass, inventory, {}, ["nas"])
    assert not restored[0].get("collapse_disks") and not restored[0]["entities"]
