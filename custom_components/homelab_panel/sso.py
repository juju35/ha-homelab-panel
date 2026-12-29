"""Sign-ins of the single sign-on provider, read only: Authentik (its events and sessions) or Authelia (its counters).

Nothing here is an entity: the panel asks for a summary of the last 24 hours (``homelab_panel/sso``, administrators
only), computed on the server. The address and the token stay in the options of the entry and are never sent to the
browser.

- Authentik: ``/api/v3/events/events/`` (``login``, ``login_failed``, ``authorize_application``) and
  ``/api/v3/core/authenticated_sessions/``, with an API token.
- Authelia publishes no user, address or session, only Prometheus counters that grow from its start: they are sampled
  every five minutes and what they gained is kept by hour, across restarts of either side.
"""

from __future__ import annotations

import asyncio
import ipaddress
import re
from collections import Counter
from collections.abc import Callable, Iterable
from datetime import datetime, timedelta
from typing import Any

import aiohttp
from homeassistant.config_entries import ConfigEntry
from homeassistant.core import CALLBACK_TYPE, HomeAssistant, callback
from homeassistant.helpers.aiohttp_client import async_get_clientsession
from homeassistant.helpers.event import async_track_time_interval
from homeassistant.helpers.storage import Store
from homeassistant.util import dt as dt_util
from yarl import URL

from .const import (
    CONF_SSO_PROVIDER,
    CONF_SSO_TOKEN,
    CONF_SSO_URL,
    CONF_SSO_VERIFY_SSL,
    DOMAIN,
    SSO_AUTHELIA,
    SSO_AUTHENTIK,
    SSO_PROVIDERS,
)

SSO_KEY = f"{DOMAIN}_sso"
STORE_KEY = f"{DOMAIN}_sso_store"
HOURS = 24
# The answer kept for the panels open at the same time
FRESH = timedelta(seconds=60)
SAMPLE_EVERY = timedelta(minutes=5)
# Counters not read for longer than this (Home Assistant stopped, Authelia out of reach): what they gained has no hour
MAX_GAP = timedelta(hours=1)
TIMEOUT = aiohttp.ClientTimeout(total=15)
PAGE_SIZE = 100
# A brute force writes thousands of events: past this many pages the counts are a floor, and the panel says so
MAX_PAGES = 10
MAX_ROWS = 20
# Failures from one address over the day, from which the panel raises an alert
BURST = 5
EVENTS = ("login", "login_failed", "authorize_application")
COUNTER = re.compile(r"^authelia_authn(_second_factor|_passkey)?\{([^}]*)\}\s+([0-9.eE+]+)", re.MULTILINE)
LABEL = re.compile(r'(\w+)="([^"]*)"')
LOCAL_NETWORKS = [
    ipaddress.ip_network(net)
    for net in (
        *("10.0.0.0/8", "172.16.0.0/12", "192.168.0.0/16", "100.64.0.0/10", "169.254.0.0/16", "127.0.0.0/8"),
        *("::1/128", "fe80::/10", "fc00::/7"),
    )
]
MOBILE = re.compile(r"iphone|ipad|ios|android|mobile|phone|tablet", re.IGNORECASE)


class SsoError(Exception):
    """A provider that does not answer as expected; the message is the reason shown by the panel."""


class SsoMissing(SsoError):
    """What was asked for does not exist (404)."""


def configured(options: dict[str, Any] | Any) -> str | None:
    """The provider set up in the options, else None."""
    provider = options.get(CONF_SSO_PROVIDER)
    return provider if provider in SSO_PROVIDERS and options.get(CONF_SSO_URL) else None


def _hour(when: datetime) -> datetime:
    return dt_util.as_local(when).replace(minute=0, second=0, microsecond=0)


def _hours(now: datetime) -> list[datetime]:
    """The clock hours shown, the current one last."""
    last = dt_util.as_utc(_hour(now))
    return [last - timedelta(hours=i) for i in reversed(range(HOURS))]


def _ms(when: datetime) -> int:
    return int(when.timestamp() * 1000)


def is_local(address: str | None) -> bool:
    """A private, loopback or link-local address (or a CGNAT one, as a VPN mesh gives)."""
    try:
        ip = ipaddress.ip_address(str(address or "").strip())
    except ValueError:
        return False
    if isinstance(ip, ipaddress.IPv6Address) and ip.ipv4_mapped:
        ip = ip.ipv4_mapped
    return any(ip in network for network in LOCAL_NETWORKS)


async def _get(hass: HomeAssistant, url: URL, token: str, verify_ssl: bool) -> aiohttp.ClientResponse:
    """GET without following a redirect: the token only goes to the address typed in."""
    headers = {"Authorization": f"Bearer {token}"} if token else {}
    try:
        response = await async_get_clientsession(hass, verify_ssl=verify_ssl).get(
            url, headers=headers, timeout=TIMEOUT, allow_redirects=False
        )
    except (aiohttp.ClientError, TimeoutError, ValueError) as err:
        raise SsoError("cannot_connect") from err
    if response.status in (401, 403):
        response.release()
        raise SsoError("invalid_auth")
    if response.status == 404:
        response.release()
        raise SsoMissing("cannot_connect")
    if response.status != 200:
        response.release()
        raise SsoError("cannot_connect")
    return response


# ── Authentik ──


class Authentik:
    """Its REST API, read only."""

    def __init__(self, hass: HomeAssistant, options: Any) -> None:
        self._hass = hass
        self._base = URL(options[CONF_SSO_URL].rstrip("/") + "/api/v3/")
        self._token = options.get(CONF_SSO_TOKEN) or ""
        self._verify = options.get(CONF_SSO_VERIFY_SSL, True)

    async def _json(self, path: str, **query: str | int) -> dict[str, Any]:
        response = await _get(self._hass, (self._base / path).with_query(query), self._token, self._verify)
        try:
            data = await response.json(content_type=None)
        except (aiohttp.ClientError, TimeoutError, ValueError) as err:
            raise SsoError("cannot_connect") from err
        if not isinstance(data, dict) or not isinstance(data.get("results", []), list):
            raise SsoError("cannot_connect")
        return data

    async def check(self) -> None:
        """The token reads the events."""
        await self._json("events/events/", page_size=1)

    async def _events(self, action: str, since: datetime) -> tuple[list[dict[str, Any]], bool]:
        """The events of an action since `since`, newest first, and whether there were too many to read them all."""
        out: list[dict[str, Any]] = []
        for page in range(1, MAX_PAGES + 1):
            data = await self._json(
                "events/events/", action=action, ordering="-created", page_size=PAGE_SIZE, page=page
            )
            for event in data.get("results", []):
                created = dt_util.parse_datetime(str(event.get("created") or ""))
                if created is None:
                    continue
                if created < since:
                    return out, False
                # The filter matches a part of the name: `login` answers `login_failed` too
                if event.get("action") == action:
                    out.append({**event, "at": created})
            if not (data.get("pagination") or {}).get("next"):
                return out, False
        return out, True

    async def _sessions(self) -> list[dict[str, Any]] | None:
        """The sessions, or None when the token may not list them."""
        out: list[dict[str, Any]] = []
        try:
            for page in range(1, MAX_PAGES + 1):
                data = await self._json("core/authenticated_sessions/", page_size=PAGE_SIZE, page=page)
                out += data.get("results", [])
                if not (data.get("pagination") or {}).get("next"):
                    break
        except SsoError as err:
            if str(err) == "invalid_auth":
                return None
            raise
        return out

    async def _names(self, pks: Iterable[int]) -> dict[int, str]:
        """The names of users signed in for longer than the events read."""
        names = {}
        for pk in list(pks)[:MAX_ROWS]:
            try:
                names[pk] = str((await self._json(f"core/users/{pk}/")).get("username") or "")
            except SsoMissing:
                # Deleted since: the others still have their name
                continue
            except SsoError:
                break
        return names

    async def summary(self, now: datetime) -> dict[str, Any]:
        """The last 24 hours."""
        since = _hours(now)[0]
        answers = await asyncio.gather(*(self._events(action, since) for action in EVENTS), self._sessions())
        logins, failures, opened = (a[0] for a in answers[:3])
        sessions = answers[3]
        names = {
            user["pk"]: user.get("username", "")
            for event in (*opened, *logins)
            if (user := event.get("user") or {}) and user.get("pk")
        }
        live = [
            s for s in sessions or [] if (e := dt_util.parse_datetime(str(s.get("expires") or ""))) is None or e > now
        ]
        missing = {s["user"] for s in live if s.get("user") and s["user"] not in names}
        if missing:
            names |= await self._names(missing)
        return {
            **authentik_events(logins, failures, opened, now),
            "sessions": None if sessions is None else authentik_sessions(live, names),
            "sessions_total": len(live),
            "users": len({s.get("user") for s in live}),
            "partial": any(a[1] for a in answers[:3]),
        }


def _attempt(event: dict[str, Any]) -> tuple[str, bool]:
    """The account a failed sign-in was tried on, and whether it exists (an unknown one has no key)."""
    user = event.get("user") or {}
    context = event.get("context") or {}
    known = bool(user.get("pk")) and not user.get("is_anonymous")
    name = (
        context.get("username")
        or context.get("uid_field")
        or ("" if user.get("is_anonymous") else user.get("username"))
    )
    return str(name or ""), known


def authentik_events(logins: list, failures: list, opened: list, now: datetime) -> dict[str, Any]:
    """The hours, the failures by account and address, and the applications, from the events."""
    hours = _hours(now)
    index = {hour: i for i, hour in enumerate(hours)}
    ok, ko = [0] * HOURS, [0] * HOURS
    for events, counts in ((logins, ok), (failures, ko)):
        for event in events:
            if (i := index.get(dt_util.as_utc(_hour(event["at"])))) is not None:
                counts[i] += 1
    groups: dict[tuple[str, str], dict[str, Any]] = {}
    for event in failures:
        name, known = _attempt(event)
        ip = str(event.get("client_ip") or "")
        group = groups.setdefault(
            (name, ip), {"name": name, "ip": ip, "local": is_local(ip), "known": known, "count": 0, "last": event["at"]}
        )
        group["count"] += 1
        group["known"] = group["known"] or known
        group["last"] = max(group["last"], event["at"])
    for (name, ip), group in groups.items():
        # Mistyped, then signed in from the same address
        group["recovered"] = any(
            (e.get("user") or {}).get("username") == name
            and str(e.get("client_ip") or "") == ip
            and e["at"] >= group["last"]
            for e in logins
        )
    failed = sorted(groups.values(), key=lambda g: (-g["count"], -g["last"].timestamp()))
    apps = Counter(
        str(((event.get("context") or {}).get("authorized_application") or {}).get("name") or "") for event in opened
    )
    apps.pop("", None)
    local = sum(g["count"] for g in failed if g["local"])
    return {
        "logins": len(logins),
        "failures": len(failures),
        "hours": [{"at": _ms(h), "ok": ok[i], "ko": ko[i]} for i, h in enumerate(hours)],
        "failed": [{**g, "last": _ms(g["last"])} for g in failed[:MAX_ROWS]],
        "attacks": _attacks(failures, failed),
        "local": local,
        "internet": len(failures) - local,
        "apps": [{"name": name, "count": count} for name, count in apps.most_common(8)],
    }


def _attacks(failures: list, failed: list[dict[str, Any]]) -> list[dict[str, Any]]:
    """The addresses that failed again and again, whatever the accounts tried: the most insistent first.

    A sign-in that follows only clears an address of the local network: from the internet it may be the attack that
    worked.
    """
    out = []
    for ip in {g["ip"] for g in failed if g["ip"]}:
        rows = [g for g in failed if g["ip"] == ip and not (g["local"] and g["recovered"])]
        if (count := sum(g["count"] for g in rows)) < BURST:
            continue
        hours = Counter(_ms(_hour(e["at"])) for e in failures if str(e.get("client_ip") or "") == ip)
        out.append(
            {
                "ip": ip,
                "name": rows[0]["name"] if len(rows) == 1 else "",
                "accounts": len(rows),
                "count": count,
                "peak": hours.most_common(1)[0][0],
                "last": _ms(max(g["last"] for g in rows)),
            }
        )
    out.sort(key=lambda a: -a["count"])
    return out[:MAX_ROWS]


def authentik_sessions(sessions: list[dict[str, Any]], names: dict[int, str]) -> list[dict[str, Any]]:
    """The sessions, the last used first: who, on what, from where."""
    out = []
    for session in sessions:
        agent = session.get("user_agent") or {}
        browser = (agent.get("user_agent") or {}).get("family") or ""
        system = (agent.get("os") or {}).get("family") or ""
        device = (agent.get("device") or {}).get("family") or ""
        used = dt_util.parse_datetime(str(session.get("last_used") or ""))
        ip = str(session.get("last_ip") or "")
        out.append(
            {
                "user": names.get(session.get("user"), ""),
                "browser": "" if browser == "Other" else browser,
                "system": device if device in ("iPhone", "iPad") else "" if system == "Other" else system,
                "mobile": bool(MOBILE.search(f"{browser} {system} {device}")),
                "ip": ip,
                "local": is_local(ip),
                "city": str((session.get("geo_ip") or {}).get("city") or ""),
                "last": _ms(used) if used else None,
            }
        )
    out.sort(key=lambda s: -(s["last"] or 0))
    return out[:MAX_ROWS]


# ── Authelia ──


def authelia_counters(text: str) -> dict[str, float]:
    """The sign-ins counted since Authelia started, by factor and result (``first_ok``, ``second_banned``…)."""
    out = dict.fromkeys((f"{f}_{r}" for f in ("first", "second") for r in ("ok", "ko", "banned")), 0.0)
    for suffix, labels, value in COUNTER.findall(text):
        label = dict(LABEL.findall(labels))
        result = "banned" if label.get("banned") == "true" else "ok" if label.get("success") == "true" else "ko"
        out[f"{'second' if suffix == '_second_factor' else 'first'}_{result}"] += float(value)
    return out


class Authelia:
    """Its Prometheus counters, sampled: what they gained is kept by hour."""

    def __init__(self, hass: HomeAssistant, options: Any, store: Store) -> None:
        self._hass = hass
        url = URL(options[CONF_SSO_URL])
        self._url = url if url.path.strip("/") else url.with_path("/metrics")
        self._verify = options.get(CONF_SSO_VERIFY_SSL, True)
        self._store = store
        self._data: dict[str, Any] | None = None

    async def _read(self) -> dict[str, float]:
        response = await _get(self._hass, self._url, "", self._verify)
        try:
            text = await response.text()
        except (aiohttp.ClientError, TimeoutError, UnicodeDecodeError) as err:
            raise SsoError("cannot_connect") from err
        # Its counters appear with the first sign-in: any other metric of Authelia tells it is the right address
        if "authelia_" not in text:
            raise SsoError("not_authelia")
        return authelia_counters(text)

    async def check(self) -> None:
        """The address answers Authelia's metrics."""
        await self._read()

    async def sample(self, now: datetime) -> dict[str, Any]:
        """Read the counters and add what they gained to the current hour."""
        if self._data is None:
            saved = await self._store.async_load() or {}
            self._data = saved if saved.get("url") == str(self._url) else {"url": str(self._url)}
        data = self._data
        counters = await self._read()
        last = data.get("counters")
        if last is not None and _ms(now) - data["read"] > MAX_GAP / timedelta(milliseconds=1):
            # Not put on the current hour, where it would look like a burst: counted again from now
            last = None
        data["read"] = _ms(now)
        if last is None:
            data["since"] = _ms(now)
        hours = data.setdefault("hours", {})
        for key, value in counters.items():
            before = (last or {}).get(key, 0) if last is not None else value
            # Lower than before: Authelia restarted, everything it counts is new
            if gain := int(value - before if value >= before else value):
                bucket = hours.setdefault(str(_ms(_hour(now))), {})
                bucket[key] = bucket.get(key, 0) + gain
        data["counters"] = counters
        first = _ms(_hours(now)[0])
        data["hours"] = {hour: bucket for hour, bucket in hours.items() if int(hour) >= first}
        self._store.async_delay_save(lambda: data, 30)
        return data

    async def summary(self, now: datetime) -> dict[str, Any]:
        """The last 24 hours, counted since the address was set at the earliest."""
        stale = None
        try:
            data = await self.sample(now)
        except SsoError as err:
            # What is already counted is still shown, with the reason why it is not up to date
            data = self._data or {}
            if not data.get("hours") or "since" not in data:
                raise
            stale = str(err)
        first = _ms(_hours(now)[0])
        buckets = {hour: bucket for hour, bucket in data["hours"].items() if int(hour) >= first}
        total = Counter[str]()
        for bucket in buckets.values():
            total.update(bucket)
        hours = []
        for hour in _hours(now):
            bucket = buckets.get(str(_ms(hour)), {})
            failed = sum(bucket.get(f"{f}_{r}", 0) for f in ("first", "second") for r in ("ko", "banned"))
            hours.append({"at": _ms(hour), "ok": bucket.get("first_ok", 0), "ko": failed})
        return {
            "logins": total["first_ok"],
            "failures": sum(h["ko"] for h in hours),
            "hours": hours,
            "since": data["since"],
            "stale": stale,
            "factors": {f: {r: total[f"{f}_{r}"] for r in ("ok", "ko", "banned")} for f in ("first", "second")},
        }


# ── The provider of the entry ──


class Sso:
    """The provider set up in the options, its last answer kept a minute."""

    def __init__(self, hass: HomeAssistant, options: Any) -> None:
        self.provider = configured(options)
        self._lock = asyncio.Lock()
        self._answer: tuple[datetime, dict[str, Any]] | None = None
        self._client = client(hass, options)

    async def summary(self) -> dict[str, Any]:
        """What the panel shows, or the reason why there is nothing."""
        async with self._lock:
            now = dt_util.utcnow()
            if self._answer and now - self._answer[0] < FRESH:
                return self._answer[1]
            try:
                answer = {"provider": self.provider, **await self._client.summary(now)}
            except SsoError as err:
                answer = {"provider": self.provider, "error": str(err)}
            self._answer = (now, answer)
            return answer

    async def sample(self, _: datetime) -> None:
        """Authelia's counters, read even when no panel is open; an address that is down is tried again later."""
        async with self._lock:
            try:
                await self._client.sample(dt_util.utcnow())  # type: ignore[union-attr]
            except SsoError:
                return


def store(hass: HomeAssistant) -> Store:
    """Where Authelia's hours are kept: one store, so that a save still waiting is known to the next reader, and dropped
    when the file is removed."""
    return hass.data.setdefault(STORE_KEY, Store(hass, 1, f"{DOMAIN}.sso"))


def client(hass: HomeAssistant, options: Any) -> Authentik | Authelia:
    """The client of the provider."""
    if options[CONF_SSO_PROVIDER] == SSO_AUTHENTIK:
        return Authentik(hass, options)
    return Authelia(hass, options, store(hass))


@callback
def async_setup_sso(hass: HomeAssistant, entry: ConfigEntry) -> Callable[[], None]:
    """Start the provider of the options; the answer stops it."""
    hass.data.pop(SSO_KEY, None)
    if not (provider := configured(entry.options)):
        return lambda: None
    sso = hass.data[SSO_KEY] = Sso(hass, entry.options)
    stop: CALLBACK_TYPE | None = None
    if provider == SSO_AUTHELIA:
        stop = async_track_time_interval(hass, sso.sample, SAMPLE_EVERY, cancel_on_shutdown=True)

    def _stop() -> None:
        hass.data.pop(SSO_KEY, None)
        if stop:
            stop()

    return _stop
