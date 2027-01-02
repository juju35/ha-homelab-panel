"""What the panel shows, read from the device and entity registries.

The panel reads states itself; this module only says which entity is which. For each source (const.SOURCES) it
gathers the entities of the source's integrations by device, gives the device a kind (a Proxmox host, a virtual
machine, a Docker container, a NAS, one of its disks, a UPS, a monitored service…) and each entity a role (its CPU,
its temperature, its battery…), from the entity's translation key, unique id and entity id. Nothing is polled: the
inventory is rebuilt only when a registry changes (panel.py keeps it until then).
"""

from __future__ import annotations

import re
from collections.abc import Iterable
from dataclasses import asdict, dataclass, field
from typing import Any

from homeassistant.config_entries import ConfigEntry, ConfigEntryState
from homeassistant.core import HomeAssistant, callback
from homeassistant.helpers import device_registry as dr
from homeassistant.helpers import entity_registry as er

from .const import SOURCES
from .glances import GLANCES, async_servers, natural
from .snmp import SNMP, snmp_kinds, snmp_model, snmp_nas, snmp_ups


@dataclass
class Item:
    """A device the panel shows: its kind, its entities by role, the device it hangs from."""

    id: str
    kind: str
    source: str
    platform: str
    name: str
    model: str = ""
    manufacturer: str = ""
    parent: str | None = None
    url: str | None = None
    entities: dict[str, str] = field(default_factory=dict)


@dataclass
class SourceInfo:
    """Whether a source's integrations are set up, and loaded."""

    platforms: list[str] = field(default_factory=list)
    entries: int = 0
    loaded: int = 0
    entities: int = 0


@dataclass
class Inventory:
    """Every item, by source, and the state of each source."""

    sources: dict[str, SourceInfo] = field(default_factory=dict)
    items: list[Item] = field(default_factory=list)
    # Komodo's entities the panel reads: {entity id: {"key": what it tells, "service": the service it belongs to}}
    komodo: dict[str, dict[str, str]] = field(default_factory=dict)
    # The machines watched by Glances, whatever else shows them (glances.py)
    servers: list[dict[str, Any]] = field(default_factory=list)

    @property
    def configured(self) -> bool:
        return bool(self.servers) or any(info.entities for info in self.sources.values())

    def as_dict(self) -> dict[str, Any]:
        return {
            "configured": self.configured,
            "sources": {key: asdict(info) for key, info in self.sources.items()},
            "items": [asdict(item) for item in self.items],
            "komodo": self.komodo,
            "servers": self.servers,
        }


# Roles: the first rule whose pattern matches the entity's key (translation key, unique id and object id joined),
# for one of its domains, gives the role. Patterns are searched, lower case.
Rule = tuple[str, tuple[str, ...], str]
ROLES: dict[str, list[Rule]] = {
    "host": [
        ("status", ("binary_sensor", "sensor"), r"(^|[_ ])status($|[_ ])|node_status|online"),
        ("temperature", ("sensor",), r"temperature|(^|[_ ])temp($|[_ ])"),
        ("cpu", ("sensor",), r"cpu_(usage|used|percent)|cpu_use|(^|[_ ])cpu($|[_ ])"),
        ("ram", ("sensor",), r"memory_(usage_)?percent|mem(ory)?_used_percent|ram_percent"),
        ("disk", ("sensor",), r"disk_(usage_)?percent|disk_used_percent|rootfs_percent"),
        ("uptime", ("sensor",), r"uptime|last_boot"),
        ("last_backup", ("sensor",), r"last_backup"),
        ("update", ("update",), r".*"),
        # Proxmox VE's packages to update (#20): its binary sensor, then the count of updates
        ("update", ("binary_sensor",), r"update"),
        ("updates", ("sensor",), r"total_updates|updates_(total|count|available)|(^|[_ ])updates$"),
    ],
    "guest": [
        # The guest's own status first: Proxmox VE's health binary sensor is a problem sensor (on when the guest is
        # not running) and sorts before it, so it is only a fallback (#17)
        ("status", ("binary_sensor", "sensor"), r"(^|[_ ])status($|[_ ])"),
        ("status", ("binary_sensor", "sensor"), r"(^|[_ ])health"),
        ("cpu", ("sensor",), r"cpu"),
        ("ram", ("sensor",), r"memory_(usage_)?percent|mem(ory)?_used_percent"),
        ("ram_used", ("sensor",), r"memory_usage$|memory_used$|(^|[_ ])memory($|[_ ])"),
        ("ram_max", ("sensor",), r"max_memory"),
        ("start", ("button",), r"(^|[_ ])start($|[_ ])"),
        ("restart", ("button",), r"restart|reboot"),
        ("stop", ("button",), r"(^|[_ ])stop($|[_ ])|shut_?down"),
    ],
    "container": [
        ("switch", ("switch",), r".*"),
        ("status", ("sensor", "binary_sensor"), r"state|status|(^|[_ ])running"),
        ("cpu", ("sensor",), r"cpu"),
        ("ram", ("sensor",), r"memory|(^|[_ ])mem($|[_ ])|ram"),
        ("image", ("sensor",), r"image|version"),
        ("update", ("update", "binary_sensor"), r"update"),
        ("restart", ("button",), r"restart"),
        ("start", ("button",), r"(^|[_ ])start($|[_ ])"),
    ],
    "docker_host": [
        ("running", ("sensor",), r"containers?_running|running"),
        ("stopped", ("sensor",), r"containers?_(stopped|exited)|stopped|exited"),
        ("total", ("sensor",), r"containers?(_total)?$|containers?_count"),
        ("version", ("sensor",), r"version"),
        ("cpu", ("sensor",), r"cpu"),
        ("ram", ("sensor",), r"memory|ram"),
    ],
    "nas": [
        ("status", ("sensor", "binary_sensor"), r"(^|[_ ])status($|[_ ])|health|security|array_state"),
        # Unraid: the array's usage (its sizes are attributes of this sensor)
        ("volume", ("sensor",), r"array_usage"),
        (
            "volume",
            ("sensor",),
            r"(volume|storage|pool).*(percent|usage)|(percent|usage)_(volume|storage|pool)",
        ),
        # A volume's own sizes first: a UGREEN pool's "used" size is the space given to its volumes, so always full
        ("volume_used", ("sensor",), r"volume_\d+_(used_size|size_used)($|_raw)"),
        ("volume_used", ("sensor",), r"(volume|storage|pool).*(size_used|used_size|used$)"),
        ("volume_total", ("sensor",), r"volume_\d+_(total_size|size_total)($|_raw)"),
        ("volume_total", ("sensor",), r"(volume|storage|pool).*(size_total|total_size|total$|capacity)"),
        ("temperature", ("sensor",), r"temperature|(^|[_ ])temp($|[_ ])"),
        # A usage in % first (Synology DSM's total CPU utilisation and real memory usage, #32), then any CPU or memory
        # sensor but a load average, a size of swap or of free / available / cached memory
        ("cpu", ("sensor",), r"cpu_total_load|cpu_(usage|utili[sz]ation|percent)(?!_)"),
        ("cpu", ("sensor",), r"^(?!.*(\d+_?min_load|load_av(era)?ge?|loadavg)).*cpu"),
        (
            "ram",
            ("sensor",),
            r"memory_real_usage|memory_(usage_)?percent|memory_percent_used|mem(ory)?_used_percent|(ram|memory)_usage(?!_)",
        ),
        ("ram", ("sensor",), r"^(?!.*(swap|available|total|size|cached|free|buffer)).*(memory|ram)"),
        ("uptime", ("sensor",), r"uptime|last_boot"),
        ("update", ("update", "binary_sensor"), r"update"),
    ],
    "disk": [
        # Unraid's disk health binary sensor is a problem sensor: on means a problem
        ("problem", ("binary_sensor",), r"disk_health"),
        ("status", ("sensor", "binary_sensor"), r"status|smart|health|exceeded|below_remain"),
        ("temperature", ("sensor",), r"temperature|(^|[_ ])temp($|[_ ])"),
        ("size", ("sensor",), r"size|capacity"),
    ],
    "volume": [
        ("used_pct", ("sensor",), r"percent|usage"),
        ("used", ("sensor",), r"size_used|used"),
        ("total", ("sensor",), r"size_total|total|capacity"),
        ("status", ("sensor", "binary_sensor"), r"status"),
    ],
    "ups": [
        ("status", ("sensor",), r"ups_status_display|status_data|(^|[_ ])status($|[_ ])"),
        ("battery", ("sensor",), r"battery_charge|bcharge|(^|[_ ])battery($|[_ ])"),
        ("runtime", ("sensor",), r"battery_runtime|timeleft|runtime"),
        ("load", ("sensor",), r"(^|[_ ])load|loadpct"),
        ("power", ("sensor",), r"realpower|(^|[_ ])power($|[_ ])|nompower"),
    ],
    "service": [
        ("status", ("binary_sensor", "sensor"), r"(^|[_ ])status($|[_ ])|(^|[_ ])up($|[_ ])|monitor_status"),
        ("response", ("sensor",), r"response"),
        ("uptime", ("sensor",), r"uptime|availability"),
        ("cert_days", ("sensor",), r"cert(ificate)?_days|days_remaining"),
        ("url", ("sensor",), r"url|hostname"),
    ],
    "proxy": [
        ("hosts", ("sensor",), r"hosts|proxies|routes|rules"),
        ("requests", ("sensor",), r"request"),
        ("status", ("binary_sensor", "sensor"), r"status|online|running"),
        ("version", ("sensor", "update"), r"version|update"),
    ],
    "backup": [
        ("last", ("sensor",), r"last_successful|last_backup|last_automatic"),
        ("last_attempt", ("sensor",), r"last_attempted"),
        ("next", ("sensor",), r"next_scheduled|next_backup"),
        ("state", ("sensor",), r"manager_state|(^|[_ ])state($|[_ ])"),
    ],
    "certificate": [
        ("expiry", ("sensor",), r"timestamp|expir|cert"),
    ],
}

# Kinds of the Proxmox VE devices, from their model (Node, QEMU, LXC, Storage) or identifier.
PROXMOX_KINDS = (
    ("guest_lxc", r"lxc|container"),
    ("guest_vm", r"qemu|virtual machine|(^|[_ ])vm($|[_ ])"),
    ("storage", r"storage"),
    ("host", r"node|host|server"),
)


def _key(entry: er.RegistryEntry) -> str:
    parts = (entry.translation_key, entry.unique_id, entry.entity_id.split(".", 1)[1], entry.original_name)
    return " ".join(str(p) for p in parts if p).lower()


def _roles(kind: str, entries: Iterable[er.RegistryEntry]) -> dict[str, str]:
    """Each entity's role for this kind: rules in order (a role listed twice tries its first pattern first), the first
    entity matching a rule keeping its role, one role per entity."""
    found: dict[str, str] = {}
    taken: set[str] = set()
    base = "guest" if kind.startswith("guest") else kind
    ordered = sorted(entries, key=lambda e: e.entity_id)
    if base == "nas":
        # Do not advertise a package as a firmware update, even if the DSM entity is disabled.
        ordered = [e for e in ordered if not (e.platform == "synology_dsm" and e.translation_key == "package_update")]
        for entry in ordered:
            if (
                entry.platform == "synology_dsm"
                and entry.translation_key == "update"
                and entry.entity_id.startswith("update.")
            ):
                found["update"] = entry.entity_id
                taken.add(entry.entity_id)
                break
    keyed = [(e.entity_id, e.entity_id.split(".", 1)[0], _key(e)) for e in ordered]
    for role, domains, pattern in ROLES.get(base, []):
        if role in found:
            continue
        for entity_id, domain, key in keyed:
            if entity_id not in taken and domain in domains and re.search(pattern, key):
                found[role] = entity_id
                taken.add(entity_id)
                break
    return found


def _proxmox_kind(device: dr.DeviceEntry) -> str | None:
    # The custom integration's cluster-wide device (« Proxmox Cluster ») is no host
    if str(device.model or "").strip().lower() == "cluster":
        return None
    text = " ".join(
        str(x) for x in (device.model, device.name, *(i for ident in device.identifiers for i in ident)) if x
    ).lower()
    for kind, pattern in PROXMOX_KINDS:
        if re.search(pattern, text):
            return kind
    return "host"


# Dockhand, Portainer and Arcane type their devices by model: the environment (Dockhand/Arcane) or endpoint
# (Portainer), its containers, and other devices (stacks, compose projects, schedules, groups…) that stay out.
DOCKER_HOST_MODELS = ("environment", "endpoint")
DOCKER_MODEL_PLATFORMS = ("dockhand", "portainer", "arcane")


def _docker_kind(device: dr.DeviceEntry | None, entries: list[er.RegistryEntry], platform: str) -> str | None:
    """An environment / endpoint / host device, a container, or None for a device that is neither."""
    model = str(device.model or "").strip().lower() if device else ""
    if model in DOCKER_HOST_MODELS:
        return "docker_host"
    if model == "container":
        return "container"
    if platform in DOCKER_MODEL_PLATFORMS and model:
        return None
    text = " ".join(str(x) for x in (device.model, device.name) if x).lower() if device else ""
    if re.search(r"environment|endpoint|host|engine|server", text):
        return "docker_host"
    keys = " ".join(_key(e) for e in entries)
    if re.search(r"containers?_(running|stopped|total|count)", keys) and not any(
        e.entity_id.startswith("switch.") for e in entries
    ):
        return "docker_host"
    return "container"


# Komodo (dkarv/ha-komodo): a server and a stack are devices, and a stack's services are entities of its device, told
# apart by their unique id only: "<entry>_<resource>_<key>", or "<entry>_<stack>_<service>_<key>" for a service.
KOMODO_KEYS = {
    "sensor": {
        "server_state": "_state",
        "stack_count": "stacks",
        "service_count": "containers",
        "cpu_usage": "cpu_usage",
        "memory_usage": "memory_usage",
        "memory_total": "_memory_total",
        "memory_free": "_memory_free",
        "disk_usage": "_disk",
        "load_1m": "_load",
        "alert_list": "_alerts",
        "stack_state": "status",
    },
    "switch": {"stack_switch": "_switch"},
    "button": {"deploy_button": "_deploy"},
}
KOMODO_SERVICE_KEYS = {
    "sensor": {"container_cpu_usage": "_cpu", "container_memory_used": "_memory"},
    "switch": {"switch": "_switch"},
    "update": {"update": "_update"},
}
KOMODO_HOST_ROLES = {"total": "containers", "cpu": "cpu_usage", "ram": "memory_usage"}
KOMODO_SERVICE_ROLES = {"switch": "_switch", "update": "_update", "cpu": "_cpu", "ram": "_memory"}


def _komodo_part(entry: er.RegistryEntry) -> dict[str, str] | None:
    """What a Komodo entity tells, and of which service; None for one the panel does not read."""
    resource, _, rest = str(entry.unique_id).removeprefix(f"{entry.config_entry_id}_").partition("_")
    if resource == "global":
        return None
    domain = entry.entity_id.split(".", 1)[0]
    if key := KOMODO_KEYS.get(domain, {}).get(rest):
        return {"key": key}
    for suffix, key in KOMODO_SERVICE_KEYS.get(domain, {}).items():
        if service := rest.removesuffix(f"_{suffix}") if rest.endswith(f"_{suffix}") else "":
            return {"key": key, "service": service}
    return None


def _komodo_items(
    inv: Inventory, device: dr.DeviceEntry, parent: str | None, entries: list[er.RegistryEntry]
) -> list[Item]:
    """The Docker host of a Komodo server, or a container for each service of a stack."""
    own: dict[str, str] = {}
    services: dict[str, dict[str, str]] = {}
    for entry in sorted(entries, key=lambda e: e.entity_id):
        if part := _komodo_part(entry):
            inv.komodo[entry.entity_id] = part
            group = services.setdefault(part["service"], {}) if "service" in part else own
            group.setdefault(part["key"], entry.entity_id)

    def item(item_id: str, kind: str, name: str, model: str, found: dict[str, str], roles: dict[str, str]) -> Item:
        return Item(
            id=item_id,
            kind=kind,
            source="docker",
            platform="komodo",
            name=name,
            model=model,
            manufacturer=str(device.manufacturer or ""),
            parent=parent,
            url=device.configuration_url,
            entities={role: found[key] for role, key in roles.items() if key in found},
        )

    if "_state" in own or str(device.model or "") == "Server":
        name = str(device.name_by_user or device.name or device.id)
        return [item(device.id, "docker_host", name, "Server", own, KOMODO_HOST_ROLES)]
    return [
        item(f"{device.id}:{service}", "container", service, "Service", found, KOMODO_SERVICE_ROLES)
        for service, found in sorted(services.items())
    ]


# NAS models of the supported brands: UGREEN DXP / DH, Synology DS / RS / DVA, QNAP TS / TVS / TBS, ASUSTOR AS and the
# Flashstor / Lockerstor / Drivestor lines.
NAS_MODEL_RE = re.compile(
    r"\b(dxp|dh)\s?\d|\b(ds|rs|dva)\s?\d|\b(ts|tvs|tbs|tss)-?\s?\d|\bas\s?\d|flashstor|lockerstor|drivestor",
    re.IGNORECASE,
)


NAS_METRICS = {"cpu", "ram", "temperature", "volume", "volume_used", "volume_total"}


def _entry_id(dev: dr.DeviceEntry) -> str:
    """The device's config entry: config_entry_id on recent Home Assistant, else its first config entry."""
    if hasattr(type(dev), "config_entry_id"):
        return str(dev.config_entry_id or "")
    return next(iter(dev.config_entries), "")


def _part_kind(device: dr.DeviceEntry) -> str | None:
    """A disk, volume or pool of a NAS, by its name or model; None for another part (fan, network interface…)."""
    text = " ".join(str(x) for x in (device.model, device.name) if x).lower()
    # A pool (UGREEN, QNAP) holds the volumes: its "used" size is what it gave them, so it is no usage of its own
    # UGREEN names its parts after their pool ("UGREEN NAS (Pool 1 | Disk 1)"): a volume or a disk first, then a pool
    if re.search(r"volume", text):
        return "volume"
    if re.search(r"disk|drive|hdd|ssd|nvme|m\.2|sata", text):
        return "disk"
    if re.search(r"pool|storage|raid", text):
        return "pool"
    return None


def _nas_kinds(
    by_device: dict[str, list[er.RegistryEntry]],
    devices: dict[str, dr.DeviceEntry],
    domains: dict[str, str | None],
    platforms: Iterable[str],
) -> dict[str, tuple[str | None, str | None]]:
    """Kind and parent of each NAS device. Per config entry, the NAS is the root device with a NAS model (else the one
    with the most entities); its other devices, children or not (UGREEN and Synology split some parts into devices of
    their own), are its disks and volumes, and any other part is left out."""
    by_entry: dict[str, list[dr.DeviceEntry]] = {}
    for dev in devices.values():
        by_entry.setdefault(_entry_id(dev), []).append(dev)
    out: dict[str, tuple[str | None, str | None]] = {}
    for entry_id, devs in by_entry.items():
        # A device of another integration (a Marketplace repository named after the NAS…) is no NAS nor part of one
        if domains.get(entry_id) not in platforms:
            for d in devs:
                out[d.id] = (None, None)
            continue
        roots = [d for d in devs if not d.via_device_id or d.via_device_id not in devices]
        nas = [d for d in roots if NAS_MODEL_RE.search(str(d.model or ""))]
        if not nas:
            # No NAS model: the root with the most entities, if it reports what a NAS does (CPU, storage, heat…);
            # devices that only carry an update or a button (a dashboard plugin, an add-on) are not a NAS
            metered = [d for d in roots if NAS_METRICS & set(_roles("nas", by_device.get(d.id, [])))]
            nas = [max(metered, key=lambda d: len(by_device.get(d.id, [])))] if metered else []
        for d in devs:
            if d in nas:
                out[d.id] = ("nas", None)
                continue
            parent = d.via_device_id if d.via_device_id in devices else (nas[0].id if len(nas) == 1 else None)
            out[d.id] = (_part_kind(d) if nas else None, parent)
    return out


# Unraid keeps the server on one device: its disks (parity, array disks, pools) are entities of it, told by these
# translation keys and joined on the disk name of their entity ids.
UNRAID_PLATFORMS = ("unraid", "unraid_management_agent")
UNRAID_DISK_KEYS = ("disk_usage", "disk_temperature", "disk_health")
UNRAID_DISK_SUFFIX = re.compile(r"_(usage|temperature|temp|health|smart(_status)?)$")


def _unraid_disks(nas_id: str, ents: list[er.RegistryEntry]) -> tuple[list[Item], set[str]]:
    """The disks of an Unraid server as items of their own, and the entity ids they took from it."""
    disk_ents = [e for e in ents if e.translation_key in UNRAID_DISK_KEYS]
    if not disk_ents:
        return [], set()
    stems = {e.entity_id: UNRAID_DISK_SUFFIX.sub("", e.entity_id.split(".", 1)[1]) for e in disk_ents}
    distinct = sorted(set(stems.values()))
    # The part every disk shares (the server's name, "disk_"), cut at an underscore: what is left names the disk
    prefix = ""
    if len(distinct) > 1:
        common = distinct[0]
        for stem in distinct[1:]:
            while not stem.startswith(common):
                common = common[:-1]
        prefix = common[: common.rfind("_") + 1] if "_" in common else ""
    groups: dict[str, list[er.RegistryEntry]] = {}
    for e in disk_ents:
        label = stems[e.entity_id][len(prefix) :] or "1"
        groups.setdefault(label, []).append(e)

    def rank(label: str) -> tuple[int, list[Any]]:
        # Parity, the array's disks, then the pools; numbers in their order (disk2 before disk10)
        natural = [int(part) if part.isdigit() else part for part in re.split(r"(\d+)", label)]
        return (0 if label.startswith("parity") else 1 if re.match(r"disk\d", label) else 2, natural)

    items = [
        Item(
            id=f"{nas_id}:{label}",
            kind="disk",
            source="nas",
            platform=group[0].platform,
            name=label.replace("_", " ").title(),
            parent=nas_id,
            entities=_roles("disk", group),
        )
        for label, group in sorted(groups.items(), key=lambda kv: rank(kv[0]))
    ]
    return items, {e.entity_id for e in disk_ents}


# Glances keeps a server on one device: its file systems, sensors and network interfaces are entities of it, whose
# unique ids are "<entry id>-<what it is about>-<reading>".
GLANCES_ROLES = {"cpu_usage": "cpu", "memory_usage": "ram", "uptime": "uptime"}
GLANCES_VOLUME_ROLES = {"disk_use_percent": "used_pct", "disk_use": "used", "disk_size": "total"}
# Mounts of the system itself, or of files bound into the Glances container (/etc/hosts…): no storage of the NAS.
# Drives mounted under /run/media or /var/mnt, as some distributions do, are.
GLANCES_SYSTEM_MOUNT = re.compile(
    r"^(/rootfs)?/(boot|dev|etc|nix|overlay|proc|run(?!/media/)|snap|sys|tmp|usr"
    r"|var(?!/(home|media|mnt|srv)(/|$))|mnt/(boot|overlay))(/|$)"
)
GLANCES_DISK = re.compile(r"^(/dev/)?(sd[a-z]+|hd[a-z]+|nvme\d+\w*|(drivetemp|composite)( \d+)?)$", re.IGNORECASE)
# The temperature of the server: the whole CPU package before a single core, then the board
GLANCES_TEMPERATURES = (
    r"\bpackage\b",
    r"\b(tctl|tdie)\b",
    r"^(cpu|soc|coretemp|k10temp|x86_pkg)",
    r"\bcore\b",
    r"\b(acpitz|systin|motherboard|mainboard|board|pch\w*)\b",
)
GLANCES_PHYSICAL_NET = re.compile(r"^(eth\d+|en[opsx]\w+|bond\d+|br\d+|wl\w+)$", re.IGNORECASE)
GLANCES_VIRTUAL_NET = re.compile(r"^(lo$|hassio$|docker|veth|br-|virbr|vnet|zt|tailscale|wg|tun|tap)", re.IGNORECASE)


def _glances(nas_id: str, ents: list[er.RegistryEntry]) -> tuple[dict[str, str], list[Item]]:
    """The roles of a server watched by Glances, and its file systems and drives as items of their own."""
    roles: dict[str, str] = {}
    readings: dict[str, dict[str, str]] = {}
    for e in sorted(ents, key=lambda e: e.entity_id):
        if role := GLANCES_ROLES.get(e.translation_key or ""):
            roles.setdefault(role, e.entity_id)
        label, _, reading = str(e.unique_id).removeprefix(f"{e.config_entry_id}-").rpartition("-")
        if label:
            readings.setdefault(reading, {})[label] = e.entity_id

    volumes: dict[str, dict[str, str]] = {}
    for reading, role in GLANCES_VOLUME_ROLES.items():
        for mount, entity_id in readings.get(reading, {}).items():
            volumes.setdefault(mount, {})[role] = entity_id
    mounts = sorted(volumes, key=natural)
    # Glances in a container without the host's mounts only sees bound files: one of them still tells the host's disk
    mounts = [m for m in mounts if not GLANCES_SYSTEM_MOUNT.search(m)] or mounts[:1]

    temps = {**readings.get("temperature_core", {}), **readings.get("temperature_hdd", {})}
    hdd = set(readings.get("temperature_hdd", {}))
    disks = sorted((label for label in temps if label in hdd or GLANCES_DISK.search(label)), key=natural)
    others = sorted((label for label in temps if label not in disks), key=natural)
    for pattern in GLANCES_TEMPERATURES:
        if found := next((label for label in others if re.search(pattern, label, re.IGNORECASE)), None):
            roles["temperature"] = temps[found]
            break

    # The first physical interface, else the first that is not a container's, a bridge's or a VPN's
    for reading, role in (("rx", "lan_down"), ("tx", "lan_up")):
        nets = readings.get(reading, {})
        names = sorted(nets, key=natural)
        name = next((n for n in names if GLANCES_PHYSICAL_NET.search(n)), None) or next(
            (n for n in names if not GLANCES_VIRTUAL_NET.search(n)), None
        )
        if name:
            roles[role] = nets[name]

    def part(kind: str, label: str, name: str, entities: dict[str, str]) -> Item:
        return Item(
            id=f"{nas_id}:{label}",
            kind=kind,
            source="nas",
            platform=GLANCES,
            name=name,
            parent=nas_id,
            entities=entities,
        )

    # "Composite" is the name the Linux driver gives the temperature of an NVMe drive
    parts = [part("volume", m, m, volumes[m]) for m in mounts]
    parts += [
        part("disk", d, re.sub("^composite", "NVMe", d, flags=re.IGNORECASE), {"temperature": temps[d]}) for d in disks
    ]
    return roles, parts


def device_roles(kind: str, item_id: str, ents: list[er.RegistryEntry]) -> tuple[dict[str, str], list[Item]]:
    """The roles of a device's entities, and the parts it carries as entities (Unraid's disks, Glances' volumes,
    the hottest disk of SNMP Device)."""
    if ents and ents[0].platform == SNMP:
        if kind == "ups":
            return snmp_ups(ents), []
        roles, hottest = snmp_nas(ents)
        if kind == "host":
            return {role: roles[role] for role in ("cpu", "ram", "temperature", "uptime") if role in roles}, []
        if kind == "nas":
            disk = {"kind": "disk", "source": "nas", "platform": SNMP, "name": "Hottest disk", "parent": item_id}
            return roles, [Item(id=f"{item_id}:hottest", **disk, entities={"temperature": hottest})] if hottest else []
    if kind == "nas" and ents:
        if ents[0].platform == GLANCES:
            return _glances(item_id, ents)
        if ents[0].platform in UNRAID_PLATFORMS:
            disks, taken = _unraid_disks(item_id, ents)
            return _roles(kind, [e for e in ents if e.entity_id not in taken]), disks
    if kind == "host" and ents and ents[0].platform == GLANCES:
        # A server added by hand as a host: its own CPU and memory, not its containers'
        roles, _ = _glances(item_id, ents)
        return {role: roles[role] for role in ("cpu", "ram", "temperature", "uptime") if role in roles}, []
    return _roles(kind, ents), []


def _host(entry: ConfigEntry) -> str:
    return str(entry.data.get("host") or "").strip().lower()


def _doubles(hass: HomeAssistant, sources: Iterable[str], snmp: dict[str, str]) -> set[str]:
    """The entries of a machine that another integration already shows, at the same address: Glances' beside a Proxmox
    VE host or a NAS, SNMP Device's beside those, a server of Glances or a UPS."""

    def shown(names: tuple[str, ...], skipped: tuple[str, ...]) -> set[str]:
        return {
            host
            for source in names
            if source in sources
            for domain in SOURCES[source]
            if domain not in skipped
            for entry in hass.config_entries.async_entries(domain, include_disabled=False)
            if (host := _host(entry))
        }

    machines = shown(("proxmox", "nas"), (GLANCES, SNMP))
    glances = {e.entry_id for e in hass.config_entries.async_entries(GLANCES) if _host(e) in machines}
    others = {"nas": shown(("proxmox", "nas"), (SNMP,)), "ups": shown(("ups",), (SNMP,))}
    return glances | {
        e.entry_id
        for e in hass.config_entries.async_entries(SNMP)
        if e.entry_id in snmp and _host(e) in others[snmp[e.entry_id]]
    }


KIND_OF_SOURCE = {
    "ups": "ups",
    "services": "service",
    "proxy": "proxy",
    "backups": "backup",
    "certificates": "certificate",
}


@callback
def async_inventory(hass: HomeAssistant, sources: Iterable[str] | None = None) -> Inventory:
    """The panel's inventory of the sources asked for (every source by default)."""
    wanted = list(sources) if sources is not None else list(SOURCES)
    ent_reg = er.async_get(hass)
    dev_reg = dr.async_get(hass)
    inv = Inventory(servers=async_servers(hass))
    # SNMP Device reads anything: each of its entries is a NAS, a UPS, or nothing for the panel
    snmp = snmp_kinds(hass, NAS_MODEL_RE)
    doubles = _doubles(hass, wanted, snmp)
    for source in wanted:
        platforms = SOURCES.get(source)
        if not platforms:
            continue
        entries = [
            [e for e in hass.config_entries.async_entries(p) if p != SNMP or snmp.get(e.entry_id) == source]
            for p in platforms
        ]
        info = SourceInfo(
            platforms=list(platforms),
            entries=sum(len(e) for e in entries),
            loaded=sum(1 for es in entries for e in es if e.state is ConfigEntryState.LOADED),
        )
        by_device: dict[str, list[er.RegistryEntry]] = {}
        for entry in ent_reg.entities.values():
            if entry.platform not in platforms or entry.disabled_by is not None:
                continue
            # Left over by a removed or replaced integration entry: not a live item
            if entry.config_entry_id and hass.config_entries.async_get_entry(entry.config_entry_id) is None:
                continue
            if entry.config_entry_id in doubles:
                continue
            if entry.platform == SNMP and snmp.get(entry.config_entry_id or "") != source:
                continue
            info.entities += 1
            # An entity without a device (Monitor Docker, Certificate Expiry…) is its own item
            by_device.setdefault(entry.device_id or f"entity:{entry.entity_id}", []).append(entry)
        # A device shared with the machine's own integration is read through that one
        for dev_id, ents in by_device.items():
            by_device[dev_id] = [e for e in ents if e.platform != SNMP] or ents
        inv.sources[source] = info
        devices = {d: dev_reg.async_get(d) for d in by_device if not d.startswith("entity:")}
        devices = {k: v for k, v in devices.items() if v is not None}
        # Parents of a source's devices (a NAS whose disks only have entities) are read too
        for dev in list(devices.values()):
            if (
                dev.via_device_id
                and dev.via_device_id not in devices
                and (parent := dev_reg.async_get(dev.via_device_id))
            ):
                devices[parent.id] = parent
                by_device.setdefault(parent.id, [])
        nas_kinds = {}
        if source == "nas":
            domains = {
                eid: (e.domain if (e := hass.config_entries.async_get_entry(eid)) else None)
                for eid in {_entry_id(d) for d in devices.values()}
            }
            nas_kinds = _nas_kinds(by_device, devices, domains, platforms)
        for dev_id, ents in sorted(by_device.items(), key=lambda kv: kv[0]):
            device = devices.get(dev_id)
            platform = ents[0].platform if ents else ""
            if device is not None and not ents and (entry_id := _entry_id(device)):
                entry = hass.config_entries.async_get_entry(entry_id)
                platform = entry.domain if entry else platform
            parent = device.via_device_id if device and device.via_device_id in devices else None
            if platform == "komodo":
                if device is not None:
                    inv.items.extend(_komodo_items(inv, device, parent, ents))
                continue
            if source == "proxmox":
                kind = _proxmox_kind(device) if device else "host"
            elif source == "docker":
                kind = _docker_kind(device, ents, platform)
            elif source == "nas":
                # An entity without a device (the integration's settings: a Lovelace device select…) is no NAS
                kind, parent = nas_kinds.get(dev_id, (None, None))
            else:
                kind = KIND_OF_SOURCE[source]
            if kind is None:
                continue
            roles, parts = device_roles(kind, dev_id, ents)
            inv.items.extend(parts)
            name = (
                (device.name_by_user or device.name)
                if device
                else (ents[0].name or ents[0].original_name or ents[0].entity_id)
            )
            inv.items.append(
                Item(
                    id=dev_id,
                    kind=kind,
                    source=source,
                    platform=platform,
                    name=str(name or dev_id),
                    model=(snmp_model if platform == SNMP else str)(str(device.model or "")) if device else "",
                    manufacturer=str(device.manufacturer or "") if device else "",
                    parent=parent,
                    url=device.configuration_url if device else None,
                    entities=roles,
                )
            )
    _merge_proxmox_sensors(inv)
    return inv


def _merge_proxmox_sensors(inv: Inventory) -> None:
    """Proxmox Extended Sensors' node devices join the Proxmox VE host of the same name (temperature, health)."""
    hosts = {i.name.lower(): i for i in inv.items if i.kind == "host" and i.platform != "proxmox_sensors"}
    for item in list(inv.items):
        if item.platform == "proxmox_sensors" and item.kind == "host" and (host := hosts.get(item.name.lower())):
            for role, entity_id in item.entities.items():
                host.entities.setdefault(role, entity_id)
            inv.items.remove(item)
