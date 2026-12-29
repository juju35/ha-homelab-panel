"""Setup, the sidebar panel and the WebSocket commands."""

from homeassistant.core import HomeAssistant
from homeassistant.setup import async_setup_component
from pytest_homeassistant_custom_component.common import MockConfigEntry

from custom_components.homelab_panel.const import (
    DEFAULTS,
    DOMAIN,
    I18N_URL,
    INVENTORY_KEY,
    PANEL_ICON,
    PANEL_PATH,
    PANEL_URL,
    SOURCES,
    VERSION,
)


async def _setup(hass: HomeAssistant, options=None) -> MockConfigEntry:
    assert await async_setup_component(hass, "http", {})
    entry = MockConfigEntry(domain=DOMAIN, title="Homelab Panel", data={}, options=options or dict(DEFAULTS))
    entry.add_to_hass(hass)
    assert await hass.config_entries.async_setup(entry.entry_id)
    await hass.async_block_till_done()
    return entry


async def test_config_flow_single_entry(hass: HomeAssistant):
    result = await hass.config_entries.flow.async_init(DOMAIN, context={"source": "user"})
    assert result["type"] == "form"
    result = await hass.config_entries.flow.async_configure(result["flow_id"], {"sources": ["nas", "proxmox"]})
    assert result["type"] == "create_entry"
    # Sources kept in their own order
    assert result["options"] == {**DEFAULTS, "sources": ["proxmox", "nas"]}
    result = await hass.config_entries.flow.async_init(DOMAIN, context={"source": "user"})
    assert result["type"] == "abort"
    assert result["reason"] == "single_instance_allowed"


async def test_options_flow(hass: HomeAssistant):
    entry = await _setup(hass)
    result = await hass.config_entries.options.async_init(entry.entry_id)
    assert result["type"] == "menu"
    result = await hass.config_entries.options.async_configure(result["flow_id"], {"next_step_id": "sources"})
    assert result["type"] == "form"
    result = await hass.config_entries.options.async_configure(result["flow_id"], {"sources": ["ups"]})
    assert result["type"] == "create_entry"
    await hass.async_block_till_done()
    assert entry.options["sources"] == ["ups"]
    assert entry.options["cert_warning_days"] == DEFAULTS["cert_warning_days"]


async def test_panel(hass: HomeAssistant, hass_client):
    entry = await _setup(hass)
    panel = hass.data["frontend_panels"][PANEL_PATH]
    assert panel.sidebar_icon == PANEL_ICON
    assert panel.sidebar_title == "Homelab"
    assert panel.require_admin is True
    assert panel.config["_panel_custom"]["module_url"] == f"{PANEL_URL}?v={VERSION}"
    client = await hass_client()
    resp = await client.get(PANEL_URL)
    assert resp.status == 200
    assert f'HOMELAB_PANEL_VERSION = "{VERSION}"' in await resp.text()
    for module in ("proxmox-panel", "proxmox-common", "docker", "reverse-proxy", "ups", "nas", "uptime"):
        resp = await client.get(f"/homelab_panel/modules/{module}.js")
        assert resp.status == 200 and "javascript" in resp.content_type
    resp = await client.get(f"{I18N_URL}/fr.json")
    assert resp.status == 200
    assert (await resp.json())["tab_hosts"] == "Hôtes"
    await hass.config_entries.async_unload(entry.entry_id)
    assert PANEL_PATH not in hass.data["frontend_panels"]


async def test_inventory_command(hass: HomeAssistant, hass_ws_client):
    await _setup(hass)
    client = await hass_ws_client(hass)
    await client.send_json_auto_id({"type": f"{DOMAIN}/inventory"})
    res = await client.receive_json()
    assert res["success"]
    assert res["result"]["configured"] is False
    assert res["result"]["items"] == []
    assert set(res["result"]["sources"]) == set(SOURCES)
    assert res["result"]["settings"] == DEFAULTS
    assert INVENTORY_KEY in hass.data


async def test_administrators_only(hass: HomeAssistant, hass_ws_client, hass_admin_user):
    await _setup(hass)
    hass_admin_user.groups = []  # no longer an administrator
    client = await hass_ws_client(hass)
    extra = {
        "update_device": {"item_id": "x"},
        "add_device": {"device_id": "x", "kind": "nas"},
        "glances": {"device_id": "x"},
    }
    for command in (
        "inventory",
        "settings",
        "update_settings",
        "update_device",
        "add_device",
        "glances",
        "pve/inventory",
        "pve/update_settings",
    ):
        await client.send_json_auto_id({"type": f"{DOMAIN}/{command}", **extra.get(command, {})})
        res = await client.receive_json()
        assert not res["success"] and res["error"]["code"] == "unauthorized", command


async def test_vm_backup_status_setting(hass: HomeAssistant, hass_ws_client):
    """The sensor of the VM backup's success (#59): a binary sensor, or nothing."""
    entry = await _setup(hass)
    client = await hass_ws_client(hass)
    for value, accepted in (("binary_sensor.vm_backup_ok", True), ("sensor.x", False), ("<b>", False), ("", True)):
        await client.send_json_auto_id({"type": f"{DOMAIN}/update_settings", "backup_vm_status": value})
        assert (await client.receive_json())["success"] is accepted
        await hass.async_block_till_done()
        assert entry.options["backup_vm_status"] == ("" if value == "" else "binary_sensor.vm_backup_ok")


async def test_update_settings(hass: HomeAssistant, hass_ws_client):
    entry = await _setup(hass)
    client = await hass_ws_client(hass)
    await client.send_json_auto_id({"type": f"{DOMAIN}/inventory"})
    await client.receive_json()
    await client.send_json_auto_id(
        {"type": f"{DOMAIN}/update_settings", "show_stopped": False, "sources": ["docker", "proxmox"]}
    )
    res = await client.receive_json()
    assert res["success"] and res["result"]["ok"]
    await hass.async_block_till_done()
    expected = {**DEFAULTS, "show_stopped": False, "sources": ["proxmox", "docker"]}
    assert dict(entry.options) == expected
    assert INVENTORY_KEY not in hass.data

    await client.send_json_auto_id({"type": f"{DOMAIN}/settings"})
    res = await client.receive_json()
    assert res["result"]["settings"] == expected
    assert res["result"]["all_sources"] == list(SOURCES)

    # The alerts dismissed from the overview are kept in the settings (#21)
    await client.send_json_auto_id({"type": f"{DOMAIN}/update_settings", "dismissed_alerts": ["container:watchtower"]})
    res = await client.receive_json()
    assert res["success"] and res["result"]["settings"]["dismissed_alerts"] == ["container:watchtower"]
    await hass.async_block_till_done()
    assert entry.options["dismissed_alerts"] == ["container:watchtower"]

    # The header on phones: one of its two sizes, and the inventory is not scanned again for it
    hass.data[INVENTORY_KEY] = ("key", {})
    await client.send_json_auto_id({"type": f"{DOMAIN}/update_settings", "phone_header": "tall"})
    res = await client.receive_json()
    assert res["success"] and res["result"]["settings"]["phone_header"] == "tall"
    await hass.async_block_till_done()
    assert entry.options["phone_header"] == "tall"
    assert INVENTORY_KEY in hass.data
    await client.send_json_auto_id({"type": f"{DOMAIN}/update_settings", "phone_header": "huge"})
    assert not (await client.receive_json())["success"]
    # A dismissed alert does not scan the inventory again
    await client.send_json_auto_id({"type": f"{DOMAIN}/inventory"})
    await client.receive_json()
    assert INVENTORY_KEY in hass.data
    await client.send_json_auto_id({"type": f"{DOMAIN}/update_settings", "dismissed_alerts": []})
    await client.receive_json()
    await hass.async_block_till_done()
    assert INVENTORY_KEY in hass.data

    for bad in (
        {"dismissed_alerts": [""]},
        {"dismissed_alerts": "container:x"},
        {"sources": ["unknown"]},
        {"cert_warning_days": 0},
        {"disk_warning_temperature": 99},
        {"admin_only": False},
    ):
        await client.send_json_auto_id({"type": f"{DOMAIN}/update_settings", **bad})
        res = await client.receive_json()
        assert not res["success"], bad


async def test_devices_chosen_by_hand(hass: HomeAssistant, hass_ws_client):
    """#13: hide a device, read one of its roles from another entity, add a device the discovery did not take."""
    from homeassistant.helpers import device_registry as dr
    from homeassistant.helpers import entity_registry as er

    nas_entry = MockConfigEntry(domain="unraid", title="Unraid", data={})
    nas_entry.add_to_hass(hass)
    devices, entities = dr.async_get(hass), er.async_get(hass)
    tower = devices.async_get_or_create(config_entry_id=nas_entry.entry_id, identifiers={("unraid", "t")}, name="Tower")
    cpu = entities.async_get_or_create(
        "sensor", "unraid", "t_cpu", config_entry=nas_entry, device_id=tower.id, translation_key="cpu_usage"
    ).entity_id
    other = MockConfigEntry(domain="beszel", title="Beszel", data={})
    other.add_to_hass(hass)
    box = devices.async_get_or_create(config_entry_id=other.entry_id, identifiers={("beszel", "b")}, name="Box")
    entities.async_get_or_create(
        "sensor", "beszel", "b_cpu", config_entry=other, device_id=box.id, suggested_object_id="box_cpu"
    )
    entry = await _setup(hass)
    client = await hass_ws_client(hass)

    async def call(payload):
        await client.send_json_auto_id(payload)
        res = await client.receive_json()
        assert res["success"], res
        await hass.async_block_till_done()
        return res["result"]

    res = await call({"type": f"{DOMAIN}/inventory"})
    assert [i["entities"] for i in res["items"] if i["id"] == tower.id] == [{"cpu": cpu}]
    assert [i["manual"] for i in res["items"] if i["id"] == tower.id] == [[]]
    # The CPU from another sensor: shown in the panel, the automatic one kept for the editor
    res = await call({"type": f"{DOMAIN}/update_device", "item_id": tower.id, "entities": {"cpu": "sensor.box_cpu"}})
    item = next(i for i in res["items"] if i["id"] == tower.id)
    assert item["entities"]["cpu"] == "sensor.box_cpu"
    # The roles chosen by hand are named on the item: the panel reads them first (#32)
    assert item["manual"] == ["cpu"]
    editor = next(d for d in res["devices"] if d["id"] == tower.id)
    assert editor["auto"] == {"cpu": cpu} and editor["chosen"] == {"cpu": "sensor.box_cpu"}
    assert entry.options["devices"] == {tower.id: {"entities": {"cpu": "sensor.box_cpu"}}}
    assert entry.options["sources"] == DEFAULTS["sources"]
    # Hidden: out of the panel, still in the editor
    res = await call({"type": f"{DOMAIN}/update_device", "item_id": tower.id, "hidden": True})
    assert tower.id not in [i["id"] for i in res["items"]]
    assert next(d for d in res["devices"] if d["id"] == tower.id)["hidden"] is True
    # Back to automatic and shown: nothing kept
    await call({"type": f"{DOMAIN}/update_device", "item_id": tower.id, "hidden": False, "entities": {"cpu": None}})
    assert "devices" not in entry.options
    # A device added by hand, its roles guessed from its entities
    res = await call({"type": f"{DOMAIN}/add_device", "device_id": box.id, "kind": "nas"})
    added = next(i for i in res["items"] if i["id"] == box.id)
    assert added["kind"] == "nas" and added["source"] == "nas" and added["entities"]["cpu"] == "sensor.box_cpu"
    assert next(d for d in res["devices"] if d["id"] == box.id)["added"] is True
    res = await call({"type": f"{DOMAIN}/update_device", "item_id": box.id, "remove": True})
    assert box.id not in [i["id"] for i in res["items"]]
    # An id the panel does not know is refused, nothing is stored
    await client.send_json_auto_id({"type": f"{DOMAIN}/update_device", "item_id": "nope", "hidden": True})
    assert (await client.receive_json())["result"] == {"ok": False, "error": "not_found"}
    # The settings saved afterwards keep the devices chosen by hand
    await call({"type": f"{DOMAIN}/update_device", "item_id": tower.id, "hidden": True})
    await call({"type": f"{DOMAIN}/update_settings", "show_stopped": False})
    assert entry.options["devices"] == {tower.id: {"hidden": True}}


async def test_proxmox_settings_are_isolated(hass: HomeAssistant, hass_ws_client):
    entry = await _setup(hass)
    client = await hass_ws_client(hass)
    await client.send_json_auto_id({"type": f"{DOMAIN}/pve/inventory"})
    result = await client.receive_json()
    assert result["success"] and result["result"]["node"] == []
    await client.send_json_auto_id({"type": f"{DOMAIN}/pve/update_settings", "show_stopped": False})
    assert (await client.receive_json())["success"]
    assert entry.options["pve"]["show_stopped"] is False
    assert entry.options["sources"] == DEFAULTS["sources"]
    await client.send_json_auto_id({"type": f"{DOMAIN}/update_settings", "cert_warning_days": 21})
    assert (await client.receive_json())["success"]
    assert entry.options["pve"]["show_stopped"] is False
