"""The inventory read from the device and entity registries."""

import inspect
import re

from homeassistant.config_entries import ConfigEntryDisabler
from homeassistant.core import HomeAssistant
from homeassistant.helpers import device_registry as dr
from homeassistant.helpers import entity_registry as er
from pytest_homeassistant_custom_component.common import MockConfigEntry

from custom_components.homelab_panel.config_flow import detected
from custom_components.homelab_panel.discovery import async_inventory
from custom_components.homelab_panel.overrides import apply_overrides

# Recent Home Assistant takes the parent's id (via_device_id), older releases its identifier (via_device)
VIA_ID = "via_device_id" in inspect.signature(dr.DeviceRegistry.async_get_or_create).parameters


def _entry(hass: HomeAssistant, domain: str) -> MockConfigEntry:
    entry = MockConfigEntry(domain=domain, title=domain, data={})
    entry.add_to_hass(hass)
    return entry


def _device(hass, entry, key, name, model, via: dr.DeviceEntry | None = None) -> dr.DeviceEntry:
    parent = {}
    if via is not None:
        parent = {"via_device_id": via.id} if VIA_ID else {"via_device": next(iter(via.identifiers))}
    return dr.async_get(hass).async_get_or_create(
        config_entry_id=entry.entry_id, identifiers={(entry.domain, key)}, name=name, model=model, **parent
    )


def _entity(hass, entry, domain, unique_id, device=None, key=None) -> str:
    return (
        er.async_get(hass)
        .async_get_or_create(
            domain,
            entry.domain,
            unique_id,
            config_entry=entry,
            device_id=device.id if device else None,
            translation_key=key,
            suggested_object_id=unique_id,
        )
        .entity_id
    )


def _by_name(inv):
    return {item.name: item for item in inv.items}


async def test_empty(hass: HomeAssistant):
    inv = async_inventory(hass)
    assert inv.configured is False
    assert inv.items == []
    assert inv.as_dict()["sources"]["proxmox"]["entries"] == 0


async def test_proxmox_host_and_guests(hass: HomeAssistant):
    entry = _entry(hass, "proxmoxve")
    node = _device(hass, entry, "node_pve", "pve-1", "Node")
    vm = _device(hass, entry, "qemu_101", "web", "QEMU", via=node)
    lxc = _device(hass, entry, "lxc_201", "dns", "LXC", via=node)
    cpu = _entity(hass, entry, "sensor", "pve_cpu_usage", node, "cpu_usage")
    status = _entity(hass, entry, "binary_sensor", "pve_status", node, "status")
    start = _entity(hass, entry, "button", "web_start", vm, "start")
    reboot = _entity(hass, entry, "button", "web_reboot", vm, "reboot")
    _entity(hass, entry, "sensor", "dns_cpu", lxc, "cpu")
    extra = _entry(hass, "proxmox_sensors")
    sensors = _device(hass, extra, "pve-1", "pve-1", "Node")
    temp = _entity(hass, extra, "sensor", "pve1_cpu_temperature", sensors, "temperature")

    inv = async_inventory(hass, ["proxmox"])
    items = _by_name(inv)
    assert inv.configured is True
    assert items["pve-1"].kind == "host"
    # Proxmox Extended Sensors joined the host of the same name
    assert items["pve-1"].entities == {"status": status, "cpu": cpu, "temperature": temp}
    assert len([i for i in inv.items if i.name == "pve-1"]) == 1
    assert items["web"].kind == "guest_vm"
    assert items["web"].parent == node.id
    assert items["web"].entities == {"start": start, "restart": reboot}
    assert items["dns"].kind == "guest_lxc"
    assert inv.sources["proxmox"].entities == 6


async def test_proxmox_host_updates(hass: HomeAssistant):
    """Proxmox VE's packages to update: its binary sensor and the count of updates (#20)."""
    entry = _entry(hass, "proxmoxve")
    node = _device(hass, entry, "node_pve", "pve-1", "Node")
    status = _entity(hass, entry, "binary_sensor", "pve_status", node, "status")
    updates = _entity(hass, entry, "binary_sensor", "pve_updates_packages", node, "updates_packages")
    total = _entity(hass, entry, "sensor", "pve_total_updates", node, "total_updates")

    items = _by_name(async_inventory(hass, ["proxmox"]))
    assert items["pve-1"].entities == {"status": status, "update": updates, "updates": total}


async def test_proxmox_guest_status_wins_over_health(hass: HomeAssistant):
    """Proxmox VE's health binary sensor (a problem sensor) sorts before the status one: the status is kept (#17)."""
    entry = _entry(hass, "proxmoxve")
    node = _device(hass, entry, "node_pve", "pve-1", "Node")
    vm = _device(hass, entry, "qemu_101", "web", "QEMU", via=node)
    _entity(hass, entry, "binary_sensor", "web_health", vm, "health")
    status = _entity(hass, entry, "binary_sensor", "web_status", vm, "status")

    items = _by_name(async_inventory(hass, ["proxmox"]))
    assert items["web"].entities["status"] == status


async def test_nas_with_disks_and_volumes(hass: HomeAssistant):
    entry = _entry(hass, "synology_dsm")
    nas = _device(hass, entry, "nas", "nas-main", "DS923+")
    disk = _device(hass, entry, "nas_disk1", "Drive 1", "WD Red", via=nas)
    volume = _device(hass, entry, "nas_volume1", "Volume 1", "Volume", via=nas)
    temp = _entity(hass, entry, "sensor", "nas_temperature", nas, "temperature")
    disk_temp = _entity(hass, entry, "sensor", "disk1_disk_temp", disk, "disk_temp")
    disk_status = _entity(hass, entry, "sensor", "disk1_disk_smart_status", disk, "disk_smart_status")
    used = _entity(hass, entry, "sensor", "volume1_volume_percentage_used", volume, "volume_percentage_used")

    items = _by_name(async_inventory(hass, ["nas"]))
    assert items["nas-main"].kind == "nas"
    assert items["nas-main"].model == "DS923+"
    assert items["nas-main"].entities["temperature"] == temp
    assert items["Drive 1"].kind == "disk"
    assert items["Drive 1"].parent == nas.id
    assert items["Drive 1"].entities == {"status": disk_status, "temperature": disk_temp}
    assert items["Volume 1"].kind == "volume"
    assert items["Volume 1"].entities["used_pct"] == used


async def test_synology_cpu_and_memory_in_percent(hass: HomeAssistant):
    """#32: the total CPU utilisation and the real memory usage, not the 15-minute load average or the swap left."""
    entry = _entry(hass, "synology_dsm")
    nas = _device(hass, entry, "nas", "ds918", "DS918+")
    _entity(hass, entry, "sensor", "ds918_cpu_15min_load", nas, "cpu_15min_load")
    _entity(hass, entry, "sensor", "ds918_cpu_user_load", nas, "cpu_user_load")
    cpu = _entity(hass, entry, "sensor", "ds918_cpu_total_load", nas, "cpu_total_load")
    _entity(hass, entry, "sensor", "ds918_memory_available_real", nas, "memory_available_real")
    _entity(hass, entry, "sensor", "ds918_memory_available_swap", nas, "memory_available_swap")
    ram = _entity(hass, entry, "sensor", "ds918_memory_real_usage", nas, "memory_real_usage")
    _entity(hass, entry, "sensor", "ds918_memory_total_real", nas, "memory_total_real")
    status = _entity(hass, entry, "binary_sensor", "ds918_status", nas, "status")

    entities = _by_name(async_inventory(hass, ["nas"]))["ds918"].entities
    assert entities["cpu"] == cpu
    assert entities["ram"] == ram
    assert entities["status"] == status


async def test_nas_without_usage_sensors_skips_load_and_sizes(hass: HomeAssistant):
    """Without a usage in %, a load average or a size of swap / available memory is never the CPU or the memory."""
    entry = _entry(hass, "synology_dsm")
    nas = _device(hass, entry, "nas", "ds918", "DS918+")
    _entity(hass, entry, "sensor", "ds918_cpu_15min_load", nas, "cpu_15min_load")
    _entity(hass, entry, "sensor", "ds918_memory_available_swap", nas, "memory_available_swap")
    _entity(hass, entry, "sensor", "ds918_temperature", nas, "temperature")

    entities = _by_name(async_inventory(hass, ["nas"]))["ds918"].entities
    assert "cpu" not in entities
    assert "ram" not in entities


async def test_docker(hass: HomeAssistant):
    entry = _entry(hass, "portainer")
    host = _device(hass, entry, "env1", "local", "Environment")
    box = _device(hass, entry, "ctr_nginx", "nginx", "Container", via=host)
    running = _entity(hass, entry, "sensor", "env1_containers_running", host, "containers_running")
    switch = _entity(hass, entry, "switch", "nginx_container", box, "container")
    items = _by_name(async_inventory(hass, ["docker"]))
    assert items["local"].kind == "docker_host"
    assert items["local"].entities["running"] == running
    assert items["nginx"].kind == "container"
    assert items["nginx"].entities["switch"] == switch


async def test_ups_services_and_certificates(hass: HomeAssistant):
    nut = _entry(hass, "nut")
    ups = _device(hass, nut, "ups1", "Office UPS", "Back-UPS")
    charge = _entity(hass, nut, "sensor", "ups1_battery_charge", ups, "battery_charge")
    load = _entity(hass, nut, "sensor", "ups1_load", ups, "load")
    kuma = _entry(hass, "uptime_kuma")
    monitor = _device(hass, kuma, "m1", "Website", None)
    status = _entity(hass, kuma, "sensor", "m1_status", monitor, "status")
    certs = _entry(hass, "cert_expiry")
    expiry = _entity(hass, certs, "sensor", "example_com_443_timestamp", None, "certificate_expiry")
    disabled = er.async_get(hass).async_get_or_create(
        "sensor", "cert_expiry", "old_443", config_entry=certs, disabled_by=er.RegistryEntryDisabler.USER
    )

    inv = async_inventory(hass, ["ups", "services", "certificates"])
    items = _by_name(inv)
    assert items["Office UPS"].kind == "ups"
    assert items["Office UPS"].entities == {"battery": charge, "load": load}
    assert items["Website"].kind == "service"
    assert items["Website"].entities["status"] == status
    certificates = [i for i in inv.items if i.kind == "certificate"]
    assert [c.entities["expiry"] for c in certificates] == [expiry]
    assert disabled.entity_id not in str(inv.as_dict())
    # A source left out is not read
    assert "proxmox" not in inv.sources


async def test_dockhand_keeps_only_environments_and_containers(hass: HomeAssistant):
    entry = _entry(hass, "dockhand")
    env = _device(hass, entry, "env_nas", "Nas", "Environment")
    web = _device(hass, entry, "ctr_web", "Nas – Containers – web", "Container", via=env)
    stack = _device(hass, entry, "stk_media", "Nas – Stacks – media", "Compose Stack", via=env)
    job = _device(hass, entry, "sch_sync", "Nas – Schedules – Git sync: plex", "Schedule", via=env)
    _entity(hass, entry, "sensor", "env_nas_containers", env, "containers")
    _entity(hass, entry, "switch", "ctr_web_switch", web)
    _entity(hass, entry, "switch", "stk_media_switch", stack)
    _entity(hass, entry, "switch", "sch_sync_switch", job)

    items = _by_name(async_inventory(hass, ["docker"]))
    assert items["Nas"].kind == "docker_host"
    assert items["Nas – Containers – web"].kind == "container"
    # Stacks and schedules are not containers: left out
    assert set(items) == {"Nas", "Nas – Containers – web"}


async def test_arcane_keeps_only_environments_and_containers(hass: HomeAssistant):
    entry = _entry(hass, "arcane")
    env = _device(hass, entry, "env_nas", "IDX6011PRO-BFDE", "Environment")
    ctr = _device(hass, entry, "ctr_arcane", "Container arcane", "Container", via=env)
    proj = _device(hass, entry, "prj_traefik", "Project traefik", "Compose project", via=env)
    _entity(hass, entry, "sensor", "idx_containers_total", env, "containers_total")
    _entity(hass, entry, "sensor", "idx_containers_running", env, "containers_running")
    _entity(hass, entry, "sensor", "ctr_arcane_state", ctr, "container_state")
    _entity(hass, entry, "switch", "ctr_arcane", ctr)
    _entity(hass, entry, "sensor", "prj_traefik_status", proj, "project_status")
    _entity(hass, entry, "switch", "prj_traefik", proj)

    items = _by_name(async_inventory(hass, ["docker"]))
    assert items["IDX6011PRO-BFDE"].kind == "docker_host"
    assert items["Container arcane"].kind == "container"
    # Compose projects are handled in the Containers tab as stacks, not as standalone items
    assert set(items) == {"IDX6011PRO-BFDE", "Container arcane"}


async def test_komodo_servers_and_the_services_of_their_stacks(hass: HomeAssistant):
    """A stack is a device and its services are entities of it, told apart by their unique ids (#67)."""
    entry = _entry(hass, "komodo")
    server = _device(hass, entry, "s1", "atlas", "Server")
    stack = _device(hass, entry, "k1", "media", None, via=server)
    build = _device(hass, entry, "b1", "site", "Build")
    alerts = _device(hass, entry, f"{entry.entry_id}_global", "Komodo Alerts", None)

    def add(domain, rest, device):
        return _entity(hass, entry, domain, f"{entry.entry_id}_{rest}", device)

    cpu = add("sensor", "s1_cpu_usage", server)
    total = add("sensor", "s1_service_count", server)
    state = add("sensor", "s1_server_state", server)
    add("sensor", "s1_disk_free", server)
    add("sensor", "k1_stack_state", stack)
    whole = add("switch", "k1_stack_switch", stack)
    deploy = add("button", "k1_deploy_button", stack)
    switch = add("switch", "k1_my_app_switch", stack)
    update = add("update", "k1_my_app_update", stack)
    usage = add("sensor", "k1_my_app_container_cpu_usage", stack)
    lone = add("switch", "k1_web_switch", stack)
    add("sensor", "k1_web_container_network_rx", stack)
    add("button", "b1_run_button", build)
    add("sensor", "global_alert_list", alerts)

    inv = async_inventory(hass, ["docker"])
    items = _by_name(inv)
    assert set(items) == {"atlas", "my_app", "web"}
    assert items["atlas"].kind == "docker_host"
    assert items["atlas"].entities == {"total": total, "cpu": cpu}
    assert items["my_app"].kind == "container"
    assert items["my_app"].id == f"{stack.id}:my_app"
    assert items["my_app"].parent == server.id
    assert items["my_app"].entities == {"switch": switch, "update": update, "cpu": usage}
    assert items["web"].entities == {"switch": lone}
    told = inv.as_dict()["komodo"]
    assert told[state] == {"key": "_state"}
    assert told[whole] == {"key": "_switch"}
    assert told[deploy] == {"key": "_deploy"}
    assert told[switch] == {"key": "_switch", "service": "my_app"}
    assert len(told) == 10


async def test_ugreen_parts_on_devices_of_their_own(hass: HomeAssistant):
    entry = _entry(hass, "ugreen")
    nas = _device(hass, entry, "nas", "ugreen-nas", "DXP480T Plus")
    pool = _device(hass, entry, "nas_pool1", "Storage pool 1", "Storage pool")
    disk = _device(hass, entry, "nas_disk1", "M.2 drive 1", "Samsung SSD 990 EVO")
    _entity(hass, entry, "sensor", "nas_cpu_usage", nas, "cpu_usage")
    _entity(hass, entry, "sensor", "pool1_usage", pool, "volume_usage")
    _entity(hass, entry, "sensor", "disk1_temperature", disk, "temperature")

    inv = async_inventory(hass, ["nas"])
    items = _by_name(inv)
    assert [i.name for i in inv.items if i.kind == "nas"] == ["ugreen-nas"]
    assert items["Storage pool 1"].kind == "pool"
    assert items["Storage pool 1"].parent == nas.id
    assert items["M.2 drive 1"].kind == "disk"
    assert items["M.2 drive 1"].parent == nas.id


async def test_devices_without_nas_readings_are_not_nas(hass: HomeAssistant):
    """An entry of a NAS integration whose devices only carry an update or a button (no CPU, storage or heat) adds
    no NAS; a volume's own sizes win over its pool's (always full)."""
    entry = _entry(hass, "ugreen")
    nas = _device(hass, entry, "nas", "UGREEN NAS", "UGREEN DXP480T Plus")
    _entity(hass, entry, "sensor", "ugreen_nas_cpu_usage", nas, "cpu_usage")
    _entity(hass, entry, "sensor", "ugreen_nas_pool_1_total_size", nas)
    _entity(hass, entry, "sensor", "ugreen_nas_pool_1_used_size", nas)
    vol_total = _entity(hass, entry, "sensor", "ugreen_nas_pool_1_volume_1_total_size", nas)
    vol_used = _entity(hass, entry, "sensor", "ugreen_nas_pool_1_volume_1_used_size", nas)
    for key in ("device_select", "entity_filter"):
        other = _entry(hass, "ugreen")
        dev = _device(hass, other, key, f"UGREEN NAS Lovelace {key}", "plugin")
        _entity(hass, other, "update", f"{key}_update", dev)

    inv = async_inventory(hass, ["nas"])
    found = [i for i in inv.items if i.kind == "nas"]
    assert [i.name for i in found] == ["UGREEN NAS"]
    assert found[0].entities["volume_used"] == vol_used
    assert found[0].entities["volume_total"] == vol_total
    assert len(inv.items) == 1


async def test_devices_of_another_integration_are_not_nas(hass: HomeAssistant):
    """UGREEN entities on devices that belong to another integration (Marketplace repositories named after the NAS)
    add no NAS, whatever they read."""
    entry = _entry(hass, "ugreen")
    nas = _device(hass, entry, "nas", "UGREEN NAS", "UGREEN DXP480T Plus")
    _entity(hass, entry, "sensor", "ugreen_nas_cpu_usage", nas, "cpu_usage")
    store = _entry(hass, "hacs")
    for key in ("device_select", "entity_filter"):
        repo = _device(hass, store, key, f"UGREEN NAS Lovelace {key}", "plugin")
        _entity(hass, entry, "sensor", f"{key}_cpu_usage", repo, "cpu_usage")
        _entity(hass, entry, "sensor", f"{key}_temperature", repo, "temperature")

    inv = async_inventory(hass, ["nas"])
    assert [i.name for i in inv.items] == ["UGREEN NAS"]


async def test_entities_without_device_are_not_nas(hass: HomeAssistant):
    """The NAS integration's own settings entities, without a device (its Lovelace device select, entity filter),
    are no NAS; the volume devices are the NAS's volumes, its pools apart."""
    entry = _entry(hass, "ugreen")
    nas = _device(hass, entry, "nas", "UGREEN NAS", "UGREEN DXP480T Plus")
    _entity(hass, entry, "sensor", "ugreen_nas_cpu_usage", nas, "cpu_usage")
    pool = _device(hass, entry, "pool1", "UGREEN NAS (Pool 1)", "UGREEN RAID1 pool", via=nas)
    vol = _device(hass, entry, "vol1", "UGREEN NAS (Pool 1 | Volume 1)", "UGREEN btrfs volume", via=nas)
    _entity(hass, entry, "sensor", "pool_1_used_size", pool)
    _entity(hass, entry, "sensor", "pool_1_volume_1_used_size", vol)
    _entity(hass, entry, "select", "ugreen_nas_lovelace_device_select")
    _entity(hass, entry, "text", "ugreen_nas_lovelace_entity_filter")

    inv = async_inventory(hass, ["nas"])
    kinds = {i.name: i.kind for i in inv.items}
    assert [n for n, k in kinds.items() if k == "nas"] == ["UGREEN NAS"]
    assert kinds["UGREEN NAS (Pool 1 | Volume 1)"] == "volume"
    assert kinds["UGREEN NAS (Pool 1)"] == "pool"


async def test_ugreen_disk_named_after_its_pool_is_a_disk(hass: HomeAssistant):
    """UGREEN names a disk after its pool, « UGREEN NAS (Pool 1 | Disk 1) »: still a disk, not a pool."""
    entry = _entry(hass, "ugreen")
    nas = _device(hass, entry, "nas", "UGREEN NAS", "UGREEN DXP480T Plus")
    _entity(hass, entry, "sensor", "ugreen_nas_cpu_usage", nas, "cpu_usage")
    disk = _device(hass, entry, "d1", "UGREEN NAS (Pool 1 | Disk 1)", "Samsung SSD 990 EVO Plus 2TB", via=nas)
    _entity(hass, entry, "sensor", "ugreen_nas_pool_1_disk_1_temperature", disk)

    inv = async_inventory(hass, ["nas"])
    assert {i.name: i.kind for i in inv.items}["UGREEN NAS (Pool 1 | Disk 1)"] == "disk"


async def test_unraid_server_with_its_disks(hass: HomeAssistant):
    """#13: Unraid keeps the server on one device; its disks are entities of it, joined on their name."""
    entry = _entry(hass, "unraid")
    server = _device(hass, entry, "tower", "Tower", "Unraid 7.2.0")
    cpu = _entity(hass, entry, "sensor", "tower_cpu_usage", server, "cpu_usage")
    ram = _entity(hass, entry, "sensor", "tower_ram_usage", server, "ram_usage")
    temp = _entity(hass, entry, "sensor", "tower_cpu_temperature", server, "cpu_temperature")
    array = _entity(hass, entry, "sensor", "tower_array_usage", server, "array_usage")
    state = _entity(hass, entry, "sensor", "tower_array_state", server, "array_state")
    d1_temp = _entity(hass, entry, "sensor", "tower_disk_disk1_temperature", server, "disk_temperature")
    d1_health = _entity(hass, entry, "binary_sensor", "tower_disk_disk1_health", server, "disk_health")
    _entity(hass, entry, "sensor", "tower_disk_disk1_usage", server, "disk_usage")
    p_temp = _entity(hass, entry, "sensor", "tower_disk_parity_temperature", server, "disk_temperature")
    _entity(hass, entry, "sensor", "tower_disk_cache_temperature", server, "disk_temperature")
    _entity(hass, entry, "sensor", "tower_disk_disk10_temperature", server, "disk_temperature")
    _entity(hass, entry, "sensor", "tower_disk_disk2_temperature", server, "disk_temperature")

    inv = async_inventory(hass, ["nas"])
    items = _by_name(inv)
    nas = items["Tower"]
    assert nas.kind == "nas"
    assert nas.entities == {"status": state, "volume": array, "temperature": temp, "cpu": cpu, "ram": ram}
    disks = [i for i in inv.items if i.kind == "disk"]
    assert [d.name for d in disks] == ["Parity", "Disk1", "Disk2", "Disk10", "Cache"]
    assert all(d.parent == server.id for d in disks)
    assert items["Disk1"].entities == {"problem": d1_health, "temperature": d1_temp}
    assert items["Parity"].entities == {"temperature": p_temp}


async def test_omv_server_with_sibling_disk(hass: HomeAssistant):
    entry = _entry(hass, "omv")
    server = _device(hass, entry, "server", "Storage", "OpenMediaVault")
    disk = _device(hass, entry, "data", "Data", "Disk")
    cpu = _entity(hass, entry, "sensor", "omv_storage_cpu_utilization", server, "cpu_utilization")
    _entity(hass, entry, "sensor", "data_used", disk, "disk_used_percent")
    items = _by_name(async_inventory(hass, ["nas"]))
    assert items["Storage"].kind == "nas"
    assert items["Storage"].entities["cpu"] == cpu
    assert items["Data"].parent == server.id


async def test_proxmox_cluster_device_is_no_host(hass: HomeAssistant):
    """The custom integration's "Proxmox Cluster" device was a second server in the header (#55)."""
    entry = _entry(hass, "proxmoxve_custom")
    cluster = _device(hass, entry, "e1_cluster", "Proxmox Cluster", "Cluster")
    node = _device(hass, entry, "e1_NODE_cluster-1", "Node cluster-1", "Intel Core i5-1235U")
    _entity(hass, entry, "sensor", "e1_cluster_nodes_online", cluster, "nodes_online")
    _entity(hass, entry, "sensor", "cluster_1_cpu", node, "node_cpu")
    hosts = [i for i in async_inventory(hass, ["proxmox"]).items if i.kind == "host"]
    assert [h.name for h in hosts] == ["Node cluster-1"]


def _glances_server(hass, host="192.168.1.20"):
    """A server of the core integration: every entity on one device, "<entry id>-<label>-<reading>" as unique id."""
    entry = MockConfigEntry(domain="glances", title=host, data={"host": host})
    entry.add_to_hass(hass)
    device = _device(hass, entry, entry.entry_id, host, None)

    def add(label, reading, key):
        slug = re.sub(r"\W+", "_", f"{host}_{label}_{reading}".lower())
        return (
            er.async_get(hass)
            .async_get_or_create(
                "sensor",
                "glances",
                f"{entry.entry_id}-{label}-{reading}",
                config_entry=entry,
                device_id=device.id,
                translation_key=key,
                suggested_object_id=slug,
            )
            .entity_id
        )

    return device, add


async def test_glances_server(hass: HomeAssistant):
    """A ZimaOS NAS watched by Glances (#60): its readings, file systems and drives, all on one device."""
    device, add = _glances_server(hass)
    add("", "docker_cpu_use", "container_cpu_usage")
    cpu = add("", "cpu_use_percent", "cpu_usage")
    ram = add("", "memory_use_percent", "memory_usage")
    uptime = add("", "uptime", "uptime")
    for mount in ("/etc/hosts", "/DATA", "/media/HDD-Storage 1"):
        add(mount, "disk_free", "disk_free")
        add(mount, "disk_size", "disk_size")
        add(mount, "disk_use", "disk_used")
        add(mount, "disk_use_percent", "disk_usage")
    add("Core 0", "temperature_core", "temperature")
    package = add("Package id 0", "temperature_core", "temperature")
    nvme = add("Composite", "temperature_core", "temperature")
    add("/dev/sda", "temperature_hdd", "temperature")
    add("T400 (GPU 0)", "temperature", "temperature")
    nets = {(n, r): add(n, r, f"network_{r}") for n in ("docker0", "eth0", "lo", "veth1-a") for r in ("rx", "tx")}

    items = _by_name(async_inventory(hass, ["nas"]))
    assert set(items) == {"192.168.1.20", "/DATA", "/media/HDD-Storage 1", "/dev/sda", "NVMe"}
    assert items["192.168.1.20"].kind == "nas"
    assert items["192.168.1.20"].entities == {
        "cpu": cpu,
        "ram": ram,
        "uptime": uptime,
        "temperature": package,
        "lan_down": nets["eth0", "rx"],
        "lan_up": nets["eth0", "tx"],
    }
    assert set(items["/DATA"].entities) == {"used_pct", "used", "total"}
    assert (items["/DATA"].kind, items["/DATA"].parent) == ("volume", device.id)
    assert (items["NVMe"].kind, items["NVMe"].entities) == ("disk", {"temperature": nvme})


async def test_glances_bound_files_only(hass: HomeAssistant):
    """Glances in a container that only sees files bound into it: one of them stands for the host's disk."""
    _, add = _glances_server(hass)
    add("", "cpu_use_percent", "cpu_usage")
    for mount in ("/etc/hosts", "/etc/hostname"):
        add(mount, "disk_use_percent", "disk_usage")
    assert [i.name for i in async_inventory(hass, ["nas"]).items if i.kind == "volume"] == ["/etc/hostname"]


async def test_glances_on_a_machine_already_shown(hass: HomeAssistant):
    """Glances running on a Proxmox VE host the panel shows is not a NAS beside it."""
    _, add = _glances_server(hass, "PVE.local")
    add("", "cpu_use_percent", "cpu_usage")
    MockConfigEntry(domain="proxmoxve", data={"host": "pve.local"}).add_to_hass(hass)
    inv = async_inventory(hass, ["proxmox", "nas"])
    assert inv.items == []
    assert inv.sources["nas"].entities == 0
    assert [i.kind for i in async_inventory(hass, ["nas"]).items] == ["nas"]


async def test_glances_added_by_hand(hass: HomeAssistant):
    """A Glances device already added as a host keeps that kind; one added as a NAS has its volumes."""
    device, add = _glances_server(hass)
    add("", "cpu_use_percent", "cpu_usage")
    add("/DATA", "disk_use_percent", "disk_usage")
    inv = async_inventory(hass).as_dict()
    sources = ["proxmox", "nas"]
    shown, _ = apply_overrides(hass, inv, {device.id: {"added": True, "kind": "host"}}, sources)
    assert [(i["id"], i["kind"], i["source"]) for i in shown] == [(device.id, "host", "proxmox")]
    shown, _ = apply_overrides(hass, {"items": []}, {device.id: {"added": True, "kind": "nas"}}, sources)
    assert [i["kind"] for i in shown] == ["nas", "volume"]


async def test_glances_beside_a_disabled_integration(hass: HomeAssistant):
    """A disabled NAS integration shows nothing: Glances on the same address stays."""
    _, add = _glances_server(hass, "nas.local")
    add("", "cpu_use_percent", "cpu_usage")
    MockConfigEntry(
        domain="synology_dsm", data={"host": "nas.local"}, disabled_by=ConfigEntryDisabler.USER
    ).add_to_hass(hass)
    assert [i.kind for i in async_inventory(hass, ["nas"]).items] == ["nas"]


async def test_glances_as_a_host_reads_the_machine(hass: HomeAssistant):
    """Added by hand as a host: the machine's CPU and memory, not its containers'."""
    device, add = _glances_server(hass)
    add("", "a_containers", "container_cpu_usage")
    cpu = add("", "cpu_use_percent", "cpu_usage")
    ram = add("", "memory_use_percent", "memory_usage")
    shown, _ = apply_overrides(hass, {"items": []}, {device.id: {"added": True, "kind": "host"}}, ["proxmox"])
    assert [i["entities"] for i in shown] == [{"cpu": cpu, "ram": ram}]


async def test_glances_removable_drives(hass: HomeAssistant):
    """Drives mounted under /run/media or /var/mnt are volumes, the system's mounts are not."""
    _, add = _glances_server(hass)
    add("", "cpu_use_percent", "cpu_usage")
    for mount in ("/run/lock", "/run/media/me/USB", "/var/lib/docker", "/var/mnt/data"):
        add(mount, "disk_use_percent", "disk_usage")
    volumes = [i.name for i in async_inventory(hass, ["nas"]).items if i.kind == "volume"]
    assert volumes == ["/run/media/me/USB", "/var/mnt/data"]


def _snmp(hass, name, model="", manufacturer="", *, profile=(), links=(), host="10.0.0.2"):
    """A device as SNMP Device makes it: unique ids "<entry>|<interface>|<key>", names in English."""
    entry = MockConfigEntry(domain="snmp_device", title=name, data={"host": host})
    entry.add_to_hass(hass)
    device = dr.async_get(hass).async_get_or_create(
        config_entry_id=entry.entry_id,
        identifiers={("snmp_device", entry.entry_id)},
        name=name,
        model=model,
        manufacturer=manufacturer,
    )
    ids = {}

    def add(key, interface="", translation_key=None, label=None):
        entity = er.async_get(hass).async_get_or_create(
            "binary_sensor" if key in ("online", "link") else "sensor",
            "snmp_device",
            f"{entry.entry_id}|{interface}|{key}",
            config_entry=entry,
            device_id=device.id,
            translation_key=translation_key,
            original_name=label,
        )
        ids[interface + key] = entity.entity_id

    for key in ("online", "last_restart", "cpu", "memory"):
        add(key, translation_key=key)
    for key in profile:
        add(f"profile_{key}")
    for interface, label in links:
        add("link", interface, "link", label)
        add("received_rate", interface, "received_rate")
        add("sent_rate", interface, "sent_rate")
    return device, ids


async def test_snmp_device_nas(hass: HomeAssistant):
    links = [(n, n) for n in ("docker0", "eth0", "lo")]
    profile = ("cpu_temperature", "disk_temperature", "fan_status", "system_status", "temperature")
    device, ids = _snmp(hass, "rack", "DS923+", "Synology", profile=profile, links=links)
    _snmp(hass, "server", "Linux server 6.1.0-18-amd64 #1 SMP Debian", host="10.0.0.3")
    # Nothing for the panel
    _snmp(hass, "office", "GS308T", "Netgear", links=[(f"g{n}", f"Port {n}") for n in range(1, 9)], host="10.0.0.4")

    inv = async_inventory(hass, ["nas", "ups"])
    items = _by_name(inv)
    assert set(items) == {"rack", "Hottest disk", "server"}
    assert items["rack"].kind == "nas"
    assert items["rack"].entities == {
        "cpu": ids["cpu"],
        "ram": ids["memory"],
        "uptime": ids["last_restart"],
        "temperature": ids["profile_temperature"],
        "status": ids["profile_system_status"],
        "lan_down": ids["eth0received_rate"],
        "lan_up": ids["eth0sent_rate"],
    }
    disk = items["Hottest disk"]
    assert (disk.kind, disk.parent, disk.entities) == (
        "disk",
        device.id,
        {"temperature": ids["profile_disk_temperature"]},
    )
    assert items["server"].model == "Linux 6.1.0-18-amd64"
    assert (inv.sources["nas"].entries, inv.sources["ups"].entries, inv.sources["ups"].entities) == (2, 0, 0)
    assert detected(hass) == ["nas"]


async def test_snmp_device_ups(hass: HomeAssistant):
    keys = ("battery_charge", "battery_runtime", "output_source", "ups_load", "ups_power")
    _, ids = _snmp(hass, "rack-ups", "Smart-UPS 1500", "APC", profile=keys)
    inv = async_inventory(hass)
    assert [(i.kind, i.source, i.entities) for i in inv.items] == [
        (
            "ups",
            "ups",
            {
                "status": ids["profile_output_source"],
                "battery": ids["profile_battery_charge"],
                "runtime": ids["profile_battery_runtime"],
                "load": ids["profile_ups_load"],
                "power": ids["profile_ups_power"],
            },
        )
    ]


async def test_snmp_device_beside_another_integration(hass: HomeAssistant):
    """A machine its own integration shows (same address) is not shown twice."""
    _snmp(hass, "rack", "DS923+", "Synology", host="NAS.local")
    _snmp(hass, "ups", profile=("battery_charge",), host="ups.local")
    assert {i.kind for i in async_inventory(hass).items} == {"nas", "ups"}
    MockConfigEntry(domain="synology_dsm", data={"host": "nas.local"}).add_to_hass(hass)
    MockConfigEntry(domain="nut", data={"host": "ups.local"}).add_to_hass(hass)
    assert async_inventory(hass).items == []


async def test_snmp_device_added_by_hand(hass: HomeAssistant):
    device, ids = _snmp(hass, "box", "Some appliance")
    assert async_inventory(hass).items == []
    shown, _ = apply_overrides(hass, {"items": []}, {device.id: {"added": True, "kind": "host"}}, ["proxmox"])
    assert [i["entities"] for i in shown] == [{"cpu": ids["cpu"], "ram": ids["memory"], "uptime": ids["last_restart"]}]
