"""Constants for the Homelab Panel integration."""

DOMAIN = "homelab_panel"
VERSION = "3.2.0"

# Files served by the integration, and the sidebar panel (its own path, not /homelab_panel, so the frontend's panel
# route never shadows the files)
URL_BASE = f"/{DOMAIN}"
PANEL_URL = f"{URL_BASE}/homelab-panel.js"
I18N_URL = f"{URL_BASE}/i18n"
PANEL_PATH = "homelab"
PANEL_TITLE = "Homelab"
PANEL_ICON = "mdi:server"
# hass.data key of the panel's cached inventory (panel.py)
INVENTORY_KEY = f"{DOMAIN}_inventory"

# The sources the panel reads, and the integrations (domains, or entity platforms) each one is read from. A source
# is shown when one of its integrations has entities; the Settings tab and the setup can leave a source out.
SOURCES: dict[str, tuple[str, ...]] = {
    # Proxmox VE (core proxmoxve, the custom one under proxmoxve_custom) and Proxmox Extended Sensors
    "proxmox": ("proxmoxve", "proxmoxve_custom", "proxmox_sensors"),
    # Docker: Dockhand, Monitor Docker (YAML, entities only), Portainer, Arcane, Komodo
    "docker": ("dockhand", "monitor_docker", "portainer", "arcane", "komodo"),
    # NAS: UGREEN (ugreen), Synology DSM, QNAP, Unraid (its GraphQL integration and its Management Agent), and the
    # servers watched by Glances (ZimaOS, CasaOS…) or read over SNMP (SNMP Device: only its NAS and servers); several
    # NAS are shown side by side
    "nas": (
        "ugreen",
        "synology_dsm",
        "qnap",
        "asustor",
        "omv",
        "openmediavault",
        "unraid",
        "unraid_management_agent",
        "glances",
        "snmp_device",
    ),
    # UPS: Network UPS Tools, APC UPS Daemon, and those read by SNMP Device
    "ups": ("nut", "apcupsd", "snmp_device"),
    # Services: Uptime Kuma monitors
    "services": ("uptime_kuma",),
    # Reverse proxy: Reverse Proxy (Zoraxy, Traefik, Nginx Proxy Manager)
    "proxy": ("reverse_proxy",),
    # Backups: Home Assistant's own (the Backup integration)
    "backups": ("backup",),
    # Certificates: Certificate Expiry
    "certificates": ("cert_expiry",),
}

# Settings (options of the config entry): the sources shown, and the panel's thresholds. The panel is always for
# administrators only.
CONF_SOURCES = "sources"
CONF_CONFIRM_ACTIONS = "confirm_actions"
CONF_SHOW_STOPPED = "show_stopped"
CONF_CERT_DAYS = "cert_warning_days"
CONF_DISK_TEMP = "disk_warning_temperature"
# The header on phones: "normal" (90 px) or "tall" (118 px, the scene under the title)
CONF_PHONE_HEADER = "phone_header"
PHONE_HEADERS = ("normal", "tall")
# The alerts dismissed from the overview's "Needs attention" (#21), by key (kind and name): no longer counted nor
# listed until restored
CONF_DISMISSED = "dismissed_alerts"
# Devices chosen by hand from the Settings tab, by item id: {"hidden": bool, "entities": {role: entity_id}} for a
# device the panel found, plus {"added": true, "kind": kind} for a device added by hand. Kept in the options beside the
# settings, outside DEFAULTS.
CONF_DEVICES = "devices"
# The single sign-on provider whose sign-ins are shown (sso.py), kept in the options outside DEFAULTS so that its
# address and token are never part of the settings sent to the panel
CONF_SSO_PROVIDER = "sso_provider"
CONF_SSO_URL = "sso_url"
CONF_SSO_TOKEN = "sso_token"
CONF_SSO_VERIFY_SSL = "sso_verify_ssl"
SSO_AUTHENTIK = "authentik"
SSO_AUTHELIA = "authelia"
SSO_PROVIDERS = (SSO_AUTHENTIK, SSO_AUTHELIA)
DEFAULTS = {
    "router_wan": "",
    "router_ports": "",
    "router_show_ip": False,
    "router_temp": 75,
    "backup_source": "ha",
    "backup_vm": "",
    "backup_vm_status": "",
    "backup_hours": 26,
    CONF_SOURCES: list(SOURCES),
    CONF_CONFIRM_ACTIONS: True,
    CONF_SHOW_STOPPED: True,
    CONF_CERT_DAYS: 14,
    CONF_DISK_TEMP: 45,
    CONF_PHONE_HEADER: "normal",
    CONF_DISMISSED: [],
}
