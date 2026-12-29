"""The machines watched by Glances, for the Resources tab and its terminal.

The tab reads the sensors of Home Assistant's Glances integration: this module says which one is which, per machine.

The terminal shows what no sensor holds (the processes, the containers one by one, the CPU's detail). Nothing is asked
to the machine for it: the integration downloads Glances' whole answer at each of its updates and its client keeps the
last one, which is read here, cut down to what the terminal draws. That copy is not a documented interface: without
it, the answer is None and the terminal falls back to the sensors.
"""

from __future__ import annotations

import re
from collections.abc import Iterable
from typing import Any

from homeassistant.config_entries import ConfigEntryState
from homeassistant.core import HomeAssistant, callback
from homeassistant.helpers import device_registry as dr
from homeassistant.helpers import entity_registry as er

GLANCES = "glances"

# Readings of the machine itself, by the reading of the unique id ("<entry id>-<what it is about>-<reading>")
SERVER_ROLES = {
    "cpu_use_percent": "cpu",
    "memory_use_percent": "ram",
    "memory_use": "ram_used",
    "memory_free": "ram_free",
    "swap_use_percent": "swap",
    "swap_use": "swap_used",
    "swap_free": "swap_free",
    "processor_load": "load",
    "uptime": "uptime",
    "process_total": "tasks",
    "process_running": "tasks_running",
    "process_sleeping": "tasks_sleeping",
    "process_thread": "threads",
    "docker_active": "containers",
    "docker_cpu_use": "containers_cpu",
    "docker_memory_use": "containers_ram",
}
# Readings of its parts: the list each one goes to, and its role there
PART_ROLES = {
    "disk_use_percent": ("fs", "pct"),
    "disk_use": ("fs", "used"),
    "disk_free": ("fs", "free"),
    "disk_size": ("fs", "total"),
    "rx": ("net", "down"),
    "tx": ("net", "up"),
    "read": ("io", "read"),
    "write": ("io", "write"),
    "temperature_core": ("sensors", "temperature"),
    "temperature_hdd": ("sensors", "drive"),
    "fan_speed": ("sensors", "fan"),
    "used": ("raid", "used"),
    "available": ("raid", "available"),
    "proc": ("gpu", "proc"),
    "mem": ("gpu", "mem"),
    "temperature": ("gpu", "temperature"),
}
# Mounts that are no storage of the machine: the system's own, and files bound into a container (/etc/hosts…). Unlike
# the Storage tab, the root and /var are kept: a full one stops the machine.
HIDDEN_MOUNT = re.compile(
    r"^(/rootfs)?/(boot|dev|etc|nix|overlay|proc|run(?!/media/)|snap|sys|tmp|usr"
    r"|var/(log|run|snap|tmp)|var/lib/(docker|containers|kubelet)/.|mnt/(boot|overlay))(/|$|(?<=/.))"
)
# Counted but not listed: the partitions of a drive already listed, and devices that hold nothing of their own
MINOR_DISK = re.compile(
    r"^(/dev/)?((sd|hd|vd|xvd)[a-z]+\d+|(nvme\d+n\d+|mmcblk\d+)(p\d+|boot\d+|rpmb)|(loop|ram|zram|nbd|sr|fd|dm-)\d+\w*)$"
)
VIRTUAL_NET = re.compile(
    r"^(lo\d*$|hassio$|docker|veth|br-|virbr|vnet|cali|flannel|cni|tap|fwbr|fwln|fwpr)", re.IGNORECASE
)


def natural(text: str) -> list[tuple[int, int, str]]:
    """A sort key reading the numbers of a name as numbers (sda2 before sda10)."""
    return [(0, int(p), "") if p.isdigit() else (1, 0, p.lower()) for p in re.split(r"(\d+)", text) if p]


def _server(device: dr.DeviceEntry, ents: Iterable[er.RegistryEntry]) -> dict[str, Any]:
    entities: dict[str, str] = {}
    parts: dict[str, dict[str, dict[str, str]]] = {"fs": {}, "net": {}, "io": {}, "sensors": {}, "raid": {}, "gpu": {}}
    for entry in ents:
        label, _, reading = str(entry.unique_id).removeprefix(f"{entry.config_entry_id}-").rpartition("-")
        if not label:
            if role := SERVER_ROLES.get(reading):
                entities[role] = entry.entity_id
        elif part := PART_ROLES.get(reading):
            parts[part[0]].setdefault(label, {})[part[1]] = entry.entity_id
    # A graphics card's fan has the reading of a case fan: it goes with the card
    for label in parts["gpu"]:
        parts["sensors"].pop(label, None)
    mounts = parts["fs"]
    shown = {m: v for m, v in mounts.items() if not HIDDEN_MOUNT.search(m)}
    # Glances in a container without the host's mounts only sees bound files: one of them still tells the host's disk
    parts["fs"] = shown or dict(sorted(mounts.items())[:1])

    def listed(kind: str, minor: re.Pattern[str] | None = None) -> list[dict[str, Any]]:
        return [
            {"name": name, "minor": bool(minor and minor.search(name)), "entities": parts[kind][name]}
            for name in sorted(parts[kind], key=natural)
        ]

    return {
        "id": device.id,
        "name": str(device.name_by_user or device.name or device.id),
        "entities": entities,
        "fs": listed("fs"),
        "net": listed("net", VIRTUAL_NET),
        "io": listed("io", MINOR_DISK),
        "sensors": listed("sensors"),
        "raid": listed("raid"),
        "gpu": listed("gpu"),
    }


@callback
def async_servers(hass: HomeAssistant) -> list[dict[str, Any]]:
    """Every machine watched by Glances, those the panel also shows through another integration included."""
    ent_reg = er.async_get(hass)
    dev_reg = dr.async_get(hass)
    servers = []
    for entry in hass.config_entries.async_entries(GLANCES, include_disabled=False):
        by_device: dict[str, list[er.RegistryEntry]] = {}
        for ent in er.async_entries_for_config_entry(ent_reg, entry.entry_id):
            if ent.disabled_by is None and ent.device_id:
                by_device.setdefault(ent.device_id, []).append(ent)
        servers += [_server(d, ents) for device_id, ents in by_device.items() if (d := dev_reg.async_get(device_id))]
    return sorted(servers, key=lambda s: natural(s["name"]))


# ── The terminal ──
MAX_PROCESSES = 50
MAX_ROWS = 60
MAX_COMMAND = 300
# A command line is read word by word up to there: a script given inline can be hundreds of kilobytes long
MAX_READ = 2000
# The option or the variable that names a secret (--token, DB_PASSWORD=…, Authorization:)
SECRET_NAME = re.compile(
    r"token|passw|passphrase|passwd|secret|api[-_]?key|access[-_]?key|private[-_]?key|credential|auth(?!or(?!iz))|bearer",
    re.IGNORECASE,
)
SECRET_URL = re.compile(r"^(\w+://[^\s/:@]*:)[^\s@/]+@")
# Programs whose -p takes a password, stuck to it or not
PASSWORD_P = {"mysql", "mysqldump", "mysqladmin", "mariadb", "mariadb-dump", "sshpass"}
# A long run of letters and digits (a key, a container's id): its first characters are enough to tell it
LONG_ID = re.compile(r"^(?=[^\d]*\d)[A-Za-z0-9_.-]{32,}$")


def _names_secret(word: str) -> bool:
    return (word.startswith("-") or word.endswith(":")) and bool(SECRET_NAME.search(word))


def _safe_word(word: str) -> str:
    key, equals, value = word.partition("=")
    if equals and value and SECRET_NAME.search(key):
        return f"{key}=***"
    word = SECRET_URL.sub(r"\1***@", word)
    return f"{word[:8]}…" if LONG_ID.match(word) else word


def redact(args: list[str], program: str = "") -> str:
    """The arguments of a command without the secrets they may carry, cut to a line's length."""
    words: list[str] = []
    length = 0
    hide = False
    for arg in args:
        # What follows the name of a secret is one, whole, unless it is the next option
        if hide and arg and not arg.startswith("-"):
            words.append("***")
            hide = False
            continue
        hide = False
        for word in arg[:MAX_READ].split():
            if hide and not word.startswith("-"):
                # "Authorization: Bearer <token>": the scheme is no secret, what follows it is
                hide = word.lower() in ("bearer", "basic")
                words.append(word if hide else "***")
                continue
            if program in PASSWORD_P and word.startswith("-p"):
                hide = word == "-p"
                words.append(word if hide else "-p***")
                continue
            hide = _names_secret(word) and "=" not in word
            words.append(_safe_word(word))
            length += len(word) + 1
        if length > MAX_COMMAND:
            break
    return " ".join(words)[:MAX_COMMAND]


def _num(value: Any) -> float | int | None:
    return value if isinstance(value, (int, float)) and not isinstance(value, bool) else None


def _dict(value: Any) -> dict[str, Any]:
    return value if isinstance(value, dict) else {}


def _dicts(value: Any) -> list[dict[str, Any]]:
    return [v for v in value if isinstance(v, dict)] if isinstance(value, list) else []


def _pick(data: Any, *keys: str) -> dict[str, Any]:
    data = _dict(data)
    return {key: _num(data.get(key)) for key in keys}


def _rate(data: dict[str, Any], *keys: str) -> float | None:
    """A rate per second: given as such since Glances 4, before that a count since the last update."""
    for key in keys:
        if (rate := _num(data.get(f"{key}_rate_per_sec"))) is not None:
            return rate
    since = _num(data.get("time_since_update"))
    for key in keys:
        if (count := _num(data.get(key))) is not None and since:
            return count / since
    return None


def _member(value: Any, index: int, name: str) -> Any:
    """A field of what psutil gives as a tuple: a list in Glances 3, an object in Glances 4."""
    if isinstance(value, dict):
        return _num(value.get(name))
    return _num(value[index]) if isinstance(value, list) and len(value) > index else None


def _process(p: dict[str, Any]) -> dict[str, Any]:
    cmdline = p.get("cmdline")
    args = [str(a) for a in cmdline] if isinstance(cmdline, list) else str(cmdline or "")[:MAX_READ].split()
    name = str(p.get("name") or "")
    times = p.get("cpu_times")
    spent = [t for t in (_member(times, 0, "user"), _member(times, 1, "system")) if t is not None]
    io = p.get("io_counters")
    since = _num(p.get("time_since_update")) or 1
    read = write = None
    # The bytes read and written, then the same at the update before; the last figure says whether they are known
    if isinstance(io, list) and len(io) >= 5 and all(_num(v) is not None for v in io) and io[4]:
        read, write = max(0, (io[0] - io[2]) / since), max(0, (io[1] - io[3]) / since)
    # A program may write its whole title in its first argument ("nginx: worker process"): its first word is the path
    if len(args) == 1:
        args = args[0].split()
    # A kernel thread has no command line, and a slash in its name is no path (cpuhp/0)
    path, _, program = args[0].rpartition("/") if args else ("", "", name)
    return {
        "cpu": _num(p.get("cpu_percent")),
        "mem": _num(p.get("memory_percent")),
        "virt": _member(p.get("memory_info"), 1, "vms"),
        "res": _member(p.get("memory_info"), 0, "rss"),
        "pid": _num(p.get("pid")),
        "user": str(p.get("username") or "?"),
        "time": sum(spent) if spent else None,
        "threads": _num(p.get("num_threads")),
        "nice": _num(p.get("nice")),
        "status": str(p.get("status") or "?")[:1],
        "read": read,
        "write": write,
        "path": f"{path}/"[:MAX_COMMAND] if args and "/" in args[0] else "",
        "name": (program or name)[:MAX_COMMAND],
        "args": redact(args[1:], program or name),
    }


def _processes(data: Any) -> list[dict[str, Any]]:
    """The processes using the most CPU and those using the most memory: the terminal sorts by either."""
    procs = _dicts(data)
    kept: dict[int, dict[str, Any]] = {}
    for key in ("cpu_percent", "memory_percent"):
        for p in sorted(procs, key=lambda p: _num(p.get(key)) or 0, reverse=True)[:MAX_PROCESSES]:
            kept[id(p)] = p
    return [_process(p) for p in kept.values()]


def _container(c: dict[str, Any]) -> dict[str, Any]:
    network = _dict(c.get("network"))
    down, up = _num(c.get("network_rx")), _num(c.get("network_tx"))
    return {
        "name": str(c.get("name") or ""),
        "status": str(c.get("status") or c.get("Status") or ""),
        "uptime": str(c.get("uptime") or c.get("Uptime") or ""),
        "cpu": _num(_dict(c.get("cpu")).get("total")),
        "mem": _num(_dict(c.get("memory")).get("usage")),
        "down": down if down is not None else _rate(network, "rx"),
        "up": up if up is not None else _rate(network, "tx"),
        "ports": str(c.get("ports") or "")[:120],
    }


def _alert(a: Any) -> dict[str, Any] | None:
    # Glances 3 gives a list (begin, end, state, type, max, avg, min…), Glances 4 an object
    if isinstance(a, list) and len(a) >= 7:
        a = dict(zip(("begin", "end", "state", "type", "max", "avg", "min"), a, strict=False))
    if not isinstance(a, dict) or _num(a.get("begin")) is None:
        return None
    end = _num(a.get("end"))
    return {
        **_pick(a, "begin", "min", "avg", "max"),
        "end": end if end and end > 0 else None,
        "state": str(a.get("state") or ""),
        "type": str(a.get("type") or ""),
    }


def terminal(data: dict[str, Any]) -> dict[str, Any]:
    """What the terminal draws, from Glances' whole answer (versions 3 and 4 of its API)."""
    system, ip, quick, cpu = (_dict(data.get(k)) for k in ("system", "ip", "quicklook", "cpu"))
    containers = data.get("containers") or data.get("dockers")
    if isinstance(containers, dict):
        containers = containers.get("containers")
    now = data.get("now")
    prefix = ip.get("mask_cidr")
    return {
        "now": str((now.get("custom") or now.get("iso") or "") if isinstance(now, dict) else now or ""),
        "host": str(system.get("hostname") or ""),
        "os": str(system.get("hr_name") or ""),
        "ip": f"{ip['address']}/{prefix}" if ip.get("address") and prefix else str(ip.get("address") or ""),
        "uptime": str(data.get("uptime") or "").strip('"'),
        "cpu_name": str(quick.get("cpu_name") or ""),
        "hz": _num(quick.get("cpu_hz_current")),
        "hz_max": _num(quick.get("cpu_hz")),
        "cpu": {
            **_pick(cpu, "total", "user", "system", "iowait", "idle", "irq", "nice", "steal"),
            "ctx_sw": _rate(cpu, "ctx_switches"),
            "inter": _rate(cpu, "interrupts"),
            "sw_int": _rate(cpu, "soft_interrupts"),
        },
        "mem": _pick(data.get("mem"), "percent", "total", "used", "free", "active", "inactive", "buffers", "cached"),
        "swap": _pick(data.get("memswap"), "percent", "total", "used", "free"),
        "load": _pick(data.get("load"), "min1", "min5", "min15", "cpucore"),
        "net": [
            {
                "name": str(n.get("interface_name") or ""),
                "down": _rate(n, "bytes_recv", "rx"),
                "up": _rate(n, "bytes_sent", "tx"),
            }
            for n in _dicts(data.get("network"))[:MAX_ROWS]
            if not VIRTUAL_NET.search(str(n.get("interface_name") or ""))
        ],
        "io": [
            {
                "name": str(d.get("disk_name") or ""),
                "read": _rate(d, "read_bytes"),
                "write": _rate(d, "write_bytes"),
            }
            for d in _dicts(data.get("diskio"))
            if not MINOR_DISK.search(str(d.get("disk_name") or ""))
        ][:MAX_ROWS],
        "fs": [
            {"name": str(f.get("mnt_point") or ""), **_pick(f, "used", "size", "percent")}
            for f in _dicts(data.get("fs"))[:MAX_ROWS]
        ],
        "raid": [
            {"name": str(name), "used": str(r.get("used") or "-"), "available": str(r.get("available") or "-")}
            for name, r in _dict(data.get("raid")).items()
            if isinstance(r, dict)
        ],
        "sensors": [
            {"name": str(s.get("label") or ""), "value": _num(s.get("value")), "unit": str(s.get("unit") or "")}
            for s in _dicts(data.get("sensors"))[:MAX_ROWS]
        ],
        "containers": [_container(c) for c in _dicts(containers)],
        "tasks": _pick(data.get("processcount"), "total", "thread", "running", "sleeping"),
        "processes": _processes(data.get("processlist")),
        "alerts": [found for a in (data.get("alert") or [])[:10] if (found := _alert(a))]
        if isinstance(data.get("alert"), list)
        else [],
    }


@callback
def async_terminal(hass: HomeAssistant, device_id: str) -> dict[str, Any] | None:
    """The last answer of a machine's Glances, or None: no such machine, not answering, or no copy kept."""
    device = dr.async_get(hass).async_get(device_id)
    entry = hass.config_entries.async_get_entry(device.config_entry_id) if device and device.config_entry_id else None
    if entry is None or entry.domain != GLANCES or entry.state is not ConfigEntryState.LOADED:
        return None
    coordinator = getattr(entry, "runtime_data", None)
    data = getattr(getattr(coordinator, "api", None), "data", None)
    answered = getattr(coordinator, "last_update_success", False)
    return terminal(data) if answered and isinstance(data, dict) and data else None
