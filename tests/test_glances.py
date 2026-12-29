"""The machines watched by Glances: their sensors by part, and the terminal's data."""

import time
from types import SimpleNamespace

import pytest
from homeassistant.config_entries import ConfigEntryState
from homeassistant.core import HomeAssistant
from homeassistant.helpers import device_registry as dr
from homeassistant.helpers import entity_registry as er
from homeassistant.setup import async_setup_component
from pytest_homeassistant_custom_component.common import MockConfigEntry

from custom_components.homelab_panel.const import DEFAULTS, DOMAIN
from custom_components.homelab_panel.discovery import async_inventory
from custom_components.homelab_panel.glances import MAX_PROCESSES, async_terminal, redact, terminal

# Glances 4, as its /api/4/all answers (cut down)
V4 = {
    "now": {"iso": "2026-12-29T17:38:04+01:00", "custom": "2026-12-29 17:38:04 CET"},
    "system": {"hostname": "zimaos", "hr_name": "ZimaOS 64bit / Linux 6.12.25"},
    "ip": {"address": "192.0.2.30", "mask_cidr": 24},
    "uptime": "12 days, 5:43:06",
    "quicklook": {"cpu": 11.0, "cpu_name": "Intel(R) Core(TM) i3-6100", "cpu_hz": 3.7e9, "cpu_hz_current": 2.37e9},
    "cpu": {"total": 11.0, "user": 6.9, "system": 3.8, "idle": 89.0, "ctx_switches_rate_per_sec": 7000},
    "mem": {"percent": 17.0, "total": 25125558681, "used": 4294967296, "free": 20830591385},
    "memswap": {"percent": 0.0, "total": 0, "used": 0, "free": 0},
    "load": {"min1": 0.61, "min5": 0.55, "min15": 0.53, "cpucore": 4},
    "network": [
        {"interface_name": "eth0", "bytes_recv_rate_per_sec": 12500.0, "bytes_sent_rate_per_sec": 175000.0},
        {"interface_name": "veth12ab", "bytes_recv_rate_per_sec": 1.0, "bytes_sent_rate_per_sec": 1.0},
    ],
    "diskio": [
        {"disk_name": "nvme0n1", "read_bytes_rate_per_sec": 0, "write_bytes_rate_per_sec": 50000},
        {"disk_name": "nvme0n1p1", "read_bytes_rate_per_sec": 0, "write_bytes_rate_per_sec": 0},
        {"disk_name": "nbd0", "read_bytes_rate_per_sec": 0, "write_bytes_rate_per_sec": 0},
    ],
    "fs": [{"mnt_point": "/DATA", "used": 100, "size": 400, "percent": 25.0}],
    "raid": {"md0": {"used": 3, "available": 3, "status": "active"}},
    "sensors": [{"label": "Package id 0", "value": 46, "unit": "C", "type": "temperature_core"}],
    "containers": [
        {
            "name": "immich",
            "status": "healthy",
            "uptime": "12 days",
            "cpu": {"total": 0.9},
            "memory": {"usage": 706740224},
            "network_rx": 3375,
            "network_tx": 9500,
            "ports": "2283->2283/tcp",
        },
        {"name": "stopped", "status": "exited", "uptime": None, "cpu": {}, "memory": {}, "ports": ""},
    ],
    "processcount": {"total": 364, "running": 1, "sleeping": 236, "thread": 1014},
    "processlist": [
        {
            "cpu_percent": 3.8,
            "memory_percent": 0.4,
            "memory_info": {"rss": 104647884, "vms": 2877628088},
            "pid": 1900,
            "username": "root",
            "cpu_times": {"user": 500.0, "system": 35.0},
            "num_threads": 50,
            "nice": 0,
            "status": "S",
            "io_counters": [3000, 9000, 1000, 1000, 1],
            "time_since_update": 2,
            "name": "cloudflared",
            "cmdline": ["/usr/bin/cloudflared", "tunnel", "run", "--token", "eyJhIjoi"],
        },
        {"cpu_percent": None, "memory_percent": None, "pid": 97, "name": "cpuhp/0", "cmdline": [], "status": "S"},
    ],
    "alert": [
        {"begin": 1798560000, "end": -1, "state": "WARNING", "type": "MEM", "min": 76.2, "avg": 80.1, "max": 84.0}
    ],
}


def _machine(hass, host="192.0.2.30"):
    entry = MockConfigEntry(domain="glances", title=host, data={"host": host})
    entry.add_to_hass(hass)
    device = dr.async_get(hass).async_get_or_create(
        config_entry_id=entry.entry_id, identifiers={("glances", entry.entry_id)}, name=host
    )

    def add(label, reading):
        return (
            er.async_get(hass)
            .async_get_or_create(
                "sensor",
                "glances",
                f"{entry.entry_id}-{label}-{reading}",
                config_entry=entry,
                device_id=device.id,
            )
            .entity_id
        )

    return entry, device, add


async def test_server_parts(hass: HomeAssistant):
    """Each sensor goes to its part; partitions, idle devices and virtual interfaces are marked."""
    _, device, add = _machine(hass)
    cpu, load = add("", "cpu_use_percent"), add("", "processor_load")
    used, pct = add("/media/HDD-Storage 1", "disk_use"), add("/media/HDD-Storage 1", "disk_use_percent")
    for mount in ("/", "/var/lib/docker", "/etc/hosts", "/boot/efi", "/var/lib/docker/overlay2/ab/merged"):
        add(mount, "disk_use_percent")
    for disk in ("sda", "sda1", "nvme0n1", "nvme0n1p8", "nbd10", "md0", "loop3", "mmcblk0", "mmcblk0p1"):
        add(disk, "read")
    for net in ("eth0", "docker0", "br-12ab", "wg0", "lo"):
        add(net, "rx")
    add("Package id 0", "temperature_core")
    add("sda", "temperature_hdd")
    add("Fan 1", "fan_speed")
    add("md0", "used")
    gpu, gpu_fan = add("T400 (GPU 0)", "proc"), add("T400 (GPU 0)", "fan_speed")

    (server,) = async_inventory(hass, []).as_dict()["servers"]
    assert server["id"] == device.id
    assert server["entities"] == {"cpu": cpu, "load": load}
    assert [f["name"] for f in server["fs"]] == ["/", "/media/HDD-Storage 1", "/var/lib/docker"]
    assert server["fs"][1]["entities"] == {"used": used, "pct": pct}
    assert [d["name"] for d in server["io"] if not d["minor"]] == ["md0", "mmcblk0", "nvme0n1", "sda"]
    assert [n["name"] for n in server["net"] if not n["minor"]] == ["eth0", "wg0"]
    assert [(s["name"], *s["entities"]) for s in server["sensors"]] == [
        ("Fan 1", "fan"),
        ("Package id 0", "temperature"),
        ("sda", "drive"),
    ]
    assert [r["name"] for r in server["raid"]] == ["md0"]
    assert [g["entities"] for g in server["gpu"]] == [{"proc": gpu}]
    assert gpu_fan not in str(server)


async def test_servers_whatever_shows_them(hass: HomeAssistant):
    """A machine shown through Proxmox VE too is there, and with every source left out."""
    _, _, add = _machine(hass, "pve.local")
    add("", "cpu_use_percent")
    MockConfigEntry(domain="proxmoxve", data={"host": "pve.local"}).add_to_hass(hass)
    inv = async_inventory(hass, ["proxmox", "nas"])
    assert inv.items == []
    assert [s["name"] for s in inv.servers] == ["pve.local"]
    assert async_inventory(hass, []).configured


async def test_bound_files_only(hass: HomeAssistant):
    _, _, add = _machine(hass)
    for mount in ("/etc/hosts", "/etc/hostname"):
        add(mount, "disk_use_percent")
    assert [f["name"] for f in async_inventory(hass, []).servers[0]["fs"]] == ["/etc/hostname"]


def test_terminal_glances_4():
    view = terminal(V4)
    assert (view["host"], view["ip"], view["now"]) == ("zimaos", "192.0.2.30/24", "2026-12-29 17:38:04 CET")
    assert view["cpu"]["ctx_sw"] == 7000 and view["cpu"]["steal"] is None
    assert view["net"] == [{"name": "eth0", "down": 12500.0, "up": 175000.0}]
    assert [d["name"] for d in view["io"]] == ["nvme0n1"]
    assert view["raid"] == [{"name": "md0", "used": "3", "available": "3"}]
    assert view["containers"][0]["mem"] == 706740224 and view["containers"][0]["up"] == 9500
    assert view["containers"][1]["cpu"] is None and view["containers"][1]["uptime"] == ""
    first, kernel = view["processes"]
    assert (first["path"], first["name"], first["args"]) == ("/usr/bin/", "cloudflared", "tunnel run --token ***")
    assert (first["res"], first["virt"], first["time"]) == (104647884, 2877628088, 535.0)
    assert (first["read"], first["write"]) == (1000, 4000)
    assert (kernel["name"], kernel["args"], kernel["read"]) == ("cpuhp/0", "", None)
    assert view["alerts"] == [
        {"begin": 1798560000, "end": None, "state": "WARNING", "type": "MEM", "min": 76.2, "avg": 80.1, "max": 84.0}
    ]


def test_terminal_glances_3():
    """Version 3: tuples as lists, counts since the last update, the containers in an object."""
    view = terminal(
        {
            "now": "2026-12-29 17:38:04 CET",
            "uptime": "1 day",
            "network": [{"interface_name": "eth0", "rx": 100, "tx": 50, "time_since_update": 2}],
            "diskio": [{"disk_name": "sda", "read_bytes": 4096, "write_bytes": 0, "time_since_update": 2}],
            "containers": {
                "version": {},
                "containers": [
                    {"name": "web", "Status": "running", "network": {"rx": 8, "tx": 4, "time_since_update": 2}}
                ],
            },
            "processlist": [
                {
                    "name": "nginx",
                    "cmdline": ["nginx: worker process"],
                    "memory_info": [1000, 5000],
                    "cpu_times": [1.0, 2.0],
                    "status": "S",
                }
            ],
            "alert": [[1798560000, 1798563600, "CRITICAL", "LOAD", 6.2, 4.6, 3.9, 0]],
        }
    )
    assert view["net"] == [{"name": "eth0", "down": 50, "up": 25}]
    assert view["io"] == [{"name": "sda", "read": 2048, "write": 0}]
    assert (view["containers"][0]["status"], view["containers"][0]["down"]) == ("running", 4)
    process = view["processes"][0]
    assert (process["name"], process["args"], process["res"], process["time"]) == (
        "nginx:",
        "worker process",
        1000,
        3.0,
    )
    assert (view["alerts"][0]["max"], view["alerts"][0]["end"]) == (6.2, 1798563600)


@pytest.mark.parametrize(
    "data", [{}, {"cpu": None, "processlist": None, "raid": [], "alert": {}, "containers": "x", "fs": [None]}]
)
def test_terminal_anything_missing(data):
    view = terminal(data)
    assert view["processes"] == view["containers"] == view["alerts"] == view["fs"] == []


@pytest.mark.parametrize(
    ("args", "shown"),
    [
        (["run", "--token", "abc", "--x"], "run --token *** --x"),
        (["--db-password=abc", "-u", "root"], "--db-password=*** -u root"),
        (["--secret", "two words", "z"], "--secret *** z"),
        (["-H", "Authorization: Bearer abcdef"], "-H Authorization: Bearer ***"),
        (["-c", "API_KEY=zz exec foo --token a b"], "-c API_KEY=*** exec foo --token *** b"),
        (["postgres://user:pw@db/x"], "postgres://user:***@db/x"),
        (["-id", "10db234a5e0537435f118135def4ec4d6b971dca6d7ea00da55bda2872b12"], "-id 10db234a…"),
        (["--no-auth", "--author", "me", "-T0"], "--no-auth --author me -T0"),
    ],
)
def test_redact(args, shown):
    assert redact(args) == shown


def test_redact_password_option():
    assert redact(["-phunter2", "db"], "mysql") == "-p*** db"
    assert redact(["-p", "hunter2", "ssh"], "sshpass") == "-p *** ssh"
    assert redact(["-p", "8080"], "server") == "-p 8080"


def test_terminal_is_cheap():
    """Read in Home Assistant's event loop: many processes, each with a script inline, take no time."""
    process = {"name": "bash", "cmdline": ["bash", "-c", "a-token_" * 20000], "cpu_percent": 1, "memory_percent": 1}
    start = time.perf_counter()
    view = terminal({"processlist": [dict(process) for _ in range(500)]})
    assert time.perf_counter() - start < 0.5
    assert len(view["processes"]) == MAX_PROCESSES
    assert all(len(p["args"]) <= 300 for p in view["processes"])


async def test_terminal_reads_the_kept_answer(hass: HomeAssistant):
    """The integration's last answer; None when it does not answer any more, is not loaded, or keeps no copy."""
    entry, device, _ = _machine(hass)
    assert async_terminal(hass, device.id) is None
    entry.mock_state(hass, ConfigEntryState.LOADED)
    assert async_terminal(hass, device.id) is None
    entry.runtime_data = SimpleNamespace(api=SimpleNamespace(data=V4), last_update_success=True)
    assert async_terminal(hass, device.id)["host"] == "zimaos"
    entry.runtime_data.last_update_success = False
    assert async_terminal(hass, device.id) is None
    entry.runtime_data = SimpleNamespace(last_update_success=True)
    assert async_terminal(hass, device.id) is None
    assert async_terminal(hass, "unknown") is None
    # Left loaded, it would be unloaded with the real integration, whose library is not installed
    entry.mock_state(hass, ConfigEntryState.NOT_LOADED)


async def test_command_and_hidden_machine(hass: HomeAssistant, hass_ws_client):
    """The terminal's command, and a machine hidden in Settings › Devices left out."""
    assert await async_setup_component(hass, "http", {})
    _, device, add = _machine(hass)
    add("", "cpu_use_percent")
    panel = MockConfigEntry(domain=DOMAIN, data={}, options=dict(DEFAULTS))
    panel.add_to_hass(hass)
    assert await hass.config_entries.async_setup(panel.entry_id)
    await hass.async_block_till_done()
    client = await hass_ws_client(hass)

    async def call(**msg):
        await client.send_json_auto_id(msg)
        return (await client.receive_json())["result"]

    assert await call(type=f"{DOMAIN}/glances", device_id=device.id) == {"data": None}
    assert [s["id"] for s in (await call(type=f"{DOMAIN}/inventory"))["servers"]] == [device.id]
    res = await call(type=f"{DOMAIN}/update_device", item_id=device.id, hidden=True)
    assert res["ok"] and res["servers"] == []
