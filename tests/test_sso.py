"""The sign-ins of the single sign-on provider: Authentik's events and sessions, Authelia's counters, their setup."""

from datetime import timedelta
from unittest.mock import AsyncMock, patch

import aiohttp
import pytest
from homeassistant.core import HomeAssistant
from homeassistant.util import dt as dt_util
from pytest_homeassistant_custom_component.common import MockConfigEntry

from custom_components.homelab_panel import sso
from custom_components.homelab_panel.const import DEFAULTS, DOMAIN

BASE = "https://auth.example.com"
API = f"{BASE}/api/v3"
AUTHENTIK = {"sso_provider": "authentik", "sso_url": BASE, "sso_token": "s3cret", "sso_verify_ssl": True}
METRICS = "http://192.168.1.10:9959/metrics"
AUTHELIA = {"sso_provider": "authelia", "sso_url": "http://192.168.1.10:9959", "sso_verify_ssl": True}
NOW = dt_util.parse_datetime("2026-11-27T18:30:00+00:00")
OUT, HOME = "203.0.113.24", "192.168.1.31"


def _event(action, minutes, ip=HOME, user=None, **context):
    return {
        "action": action,
        "created": (NOW - timedelta(minutes=minutes)).isoformat(),
        "client_ip": ip,
        "user": user or {"pk": 1, "username": "AnonymousUser", "is_anonymous": True},
        "context": context,
    }


ALEX = {"pk": 5, "username": "alex"}
# A pending user that does not exist has no key
GHOST = {"pk": None, "username": "admin"}
EVENTS = {
    "login": [_event("login", 60, user=ALEX), _event("login_failed", 61, user=ALEX), _event("login", 200, user=ALEX)],
    "login_failed": [
        *[_event("login_failed", 900 + i, ip=OUT, user=GHOST, username="admin") for i in range(6)],
        _event("login_failed", 1300, user=ALEX, username="alex"),
        _event("login_failed", 60 * 40, ip=OUT, user=GHOST, username="old"),
    ],
    "authorize_application": [
        _event("authorize_application", 59, user=ALEX, authorized_application={"name": "Immich"}),
        _event("authorize_application", 50, user=ALEX, authorized_application={"name": "Immich"}),
        _event("authorize_application", 40, user=ALEX, authorized_application={"name": "Grafana"}),
    ],
}
SESSIONS = [
    {
        "user": 5,
        "last_ip": HOME,
        "last_used": NOW.isoformat(),
        "expires": (NOW + timedelta(days=1)).isoformat(),
        "user_agent": {
            "user_agent": {"family": "Mobile Safari"},
            "os": {"family": "iOS"},
            "device": {"family": "iPhone"},
        },
        "geo_ip": None,
    },
    {"user": 9, "last_ip": OUT, "last_used": (NOW - timedelta(hours=3)).isoformat(), "geo_ip": {"city": "Springfield"}},
    {"user": 9, "last_ip": OUT, "expires": (NOW - timedelta(hours=1)).isoformat()},
]


def _page(results, more=0):
    return {"pagination": {"next": more}, "results": results}


def _authentik(mock, sessions=None):
    for action, events in EVENTS.items():
        mock.get(f"{API}/events/events/?action={action}&ordering=-created&page_size=100&page=1", json=_page(events))
    mock.get(f"{API}/core/authenticated_sessions/?page_size=100&page=1", **(sessions or {"json": _page(SESSIONS)}))
    mock.get(f"{API}/core/users/9/", json={"username": "sam"})
    mock.get(f"{API}/events/events/?page_size=1", json=_page([]))


async def test_authentik_last_24_hours(hass: HomeAssistant, aioclient_mock):
    _authentik(aioclient_mock)
    res = await sso.Authentik(hass, AUTHENTIK).summary(NOW)
    # `action=login` answers the failures too: only the sign-ins are kept
    assert (res["logins"], res["failures"]) == (2, 7)
    assert len(res["hours"]) == 24
    assert sum(h["ok"] for h in res["hours"]) == 2
    assert sum(h["ko"] for h in res["hours"]) == 7
    admin, alex = res["failed"]
    assert (admin["name"], admin["known"], admin["local"], admin["count"], admin["recovered"]) == (
        "admin", False, False, 6, False,
    )  # fmt: skip
    assert (alex["name"], alex["known"], alex["local"], alex["recovered"]) == ("alex", True, True, True)
    assert (res["internet"], res["local"]) == (6, 1)
    (attack,) = res["attacks"]
    assert (attack["ip"], attack["name"], attack["accounts"], attack["count"]) == (OUT, "admin", 1, 6)
    assert attack["peak"] in [h["at"] for h in res["hours"] if h["ko"]]
    assert res["apps"] == [{"name": "Immich", "count": 2}, {"name": "Grafana", "count": 1}]
    # The session past its end is left out; a user signed in for days is looked up
    assert [(s["user"], s["system"], s["mobile"], s["local"], s["city"]) for s in res["sessions"]] == [
        ("alex", "iPhone", True, True, ""),
        ("sam", "", False, False, "Springfield"),
    ]
    assert (res["sessions_total"], res["users"], res["partial"]) == (2, 2, False)
    assert all(call[3]["Authorization"] == "Bearer s3cret" for call in aioclient_mock.mock_calls)


async def test_authentik_without_the_sessions_permission(hass: HomeAssistant, aioclient_mock):
    _authentik(aioclient_mock, sessions={"status": 403})
    res = await sso.Authentik(hass, AUTHENTIK).summary(NOW)
    assert res["sessions"] is None
    assert res["failures"] == 7


async def test_too_many_events_are_a_minimum(hass: HomeAssistant, aioclient_mock):
    events = [_event("login_failed", 10, ip=OUT, user=GHOST, username="admin")] * 100
    for page in range(1, sso.MAX_PAGES + 1):
        aioclient_mock.get(
            f"{API}/events/events/?action=login_failed&ordering=-created&page_size=100&page={page}",
            json=_page(events, page + 1),
        )
    got, partial = await sso.Authentik(hass, AUTHENTIK)._events("login_failed", NOW - timedelta(hours=23))
    assert (len(got), partial) == (1000, True)


def test_attacks():
    def failures(ip, names, user=GHOST):
        return [
            {**_event("login_failed", 30, ip=ip, user=user, username=n), "at": NOW - timedelta(minutes=30)}
            for n in names
        ]

    def attacks(failed, logins=()):
        return sso.authentik_events(list(logins), failed, [], NOW)["attacks"]

    # Five accounts tried from one address
    (spray,) = attacks(failures(OUT, "abcde"))
    assert (spray["name"], spray["accounts"], spray["count"]) == ("", 5, 5)
    assert attacks(failures(OUT, "abcd")) == []
    # A sign-in afterwards clears the local network, never the internet
    five = ["alex"] * 5
    for ip, count in ((HOME, 0), (OUT, 1)):
        login = {**_event("login", 5, ip=ip, user=ALEX), "at": NOW - timedelta(minutes=5)}
        assert len(attacks(failures(ip, five, ALEX), [login])) == count
        # … nor does a sign-in from another address
        assert len(attacks(failures(ip, five, ALEX), [{**login, "client_ip": "198.51.100.7"}])) == 1


@pytest.mark.parametrize(
    ("address", "local"),
    [
        ("192.168.1.2", True), ("10.0.0.1", True), ("100.64.0.3", True), ("::1", True), ("fd00::1", True),
        ("::ffff:192.168.1.2", True), ("8.8.8.8", False), ("2001:4860:4860::8888", False), ("", False), (None, False),
    ],
)  # fmt: skip
def test_local_addresses(address, local):
    assert sso.is_local(address) is local


def _metrics(ok, ko=0, banned=0, second=0, passkey=0):
    return f"""# TYPE authelia_authn counter
authelia_authn{{banned="false",success="true"}} {ok}
authelia_authn{{banned="false",success="false"}} {ko}
authelia_authn{{banned="true",success="false"}} {banned}
authelia_authn_passkey{{success="true"}} {passkey}
authelia_authn_second_factor{{banned="false",success="true",type="totp"}} {second}
authelia_authn_duration_sum{{success="true"}} 12.5
"""


async def test_authelia_counts_by_hour_across_restarts(hass: HomeAssistant, aioclient_mock, hass_storage):
    client = sso.Authelia(hass, AUTHELIA, sso.store(hass))

    async def read(text, minutes):
        aioclient_mock.clear_requests()
        aioclient_mock.get(METRICS, text=text)
        return await client.summary(NOW + timedelta(minutes=minutes))

    # What was counted before the address was set is not the last 24 hours'
    first = await read(_metrics(100, 7, second=40), 0)
    assert (first["logins"], first["failures"], first["since"]) == (0, 0, int(NOW.timestamp() * 1000))
    res = await read(_metrics(103, 9, second=41, passkey=1), 20)
    assert res["factors"] == {"first": {"ok": 4, "ko": 2, "banned": 0}, "second": {"ok": 1, "ko": 0, "banned": 0}}
    # Authelia restarted: everything it counts is new
    res = await read(_metrics(2, 0, banned=1), 60)
    assert (res["logins"], res["failures"], res["factors"]["first"]["banned"]) == (6, 3, 1)
    assert [h["ok"] for h in res["hours"]][-2:] == [4, 2]
    # A day later, only the new hours are left
    res = await read(_metrics(2, 0, banned=1), 60 * 26)
    assert (res["logins"], res["failures"]) == (0, 0)


async def test_authelia_gap_is_not_a_burst(hass: HomeAssistant, aioclient_mock):
    """Home Assistant stopped for hours: what was counted meanwhile has no hour, the hours known before stay."""
    client = sso.Authelia(hass, AUTHELIA, sso.store(hass))
    for minutes, total, logins in ((0, 100, 0), (5, 103, 3), (60 * 5, 400, 3), (60 * 5 + 5, 402, 5)):
        aioclient_mock.clear_requests()
        aioclient_mock.get(METRICS, text=_metrics(total))
        res = await client.summary(NOW + timedelta(minutes=minutes))
        assert res["logins"] == logins, minutes
    assert res["since"] == int((NOW + timedelta(hours=5)).timestamp() * 1000)


async def test_authelia_unreachable_keeps_what_is_counted(hass: HomeAssistant, aioclient_mock):
    """No answer: the hours already counted, with the reason; nothing counted yet, the error alone."""
    client = sso.Authelia(hass, AUTHELIA, sso.store(hass))
    aioclient_mock.get(METRICS, status=500)
    with pytest.raises(sso.SsoError):
        await client.summary(NOW)
    for minutes, total in ((0, 100), (5, 103)):
        aioclient_mock.clear_requests()
        aioclient_mock.get(METRICS, text=_metrics(total))
        res = await client.summary(NOW + timedelta(minutes=minutes))
    assert (res["logins"], res["stale"]) == (3, None)
    aioclient_mock.clear_requests()
    aioclient_mock.get(METRICS, status=500)
    res = await client.summary(NOW + timedelta(minutes=10))
    assert (res["logins"], res["stale"]) == (3, "cannot_connect")
    # A day later, none of them is in the last 24 hours any more
    assert (await client.summary(NOW + timedelta(hours=26)))["logins"] == 0


async def test_removed_for_good(hass: HomeAssistant, hass_ws_client, aioclient_mock):
    """The store removed is the one with a save waiting, which Home Assistant then drops: the file never comes back."""
    aioclient_mock.get(METRICS, text=_metrics(3))
    entry = await _setup(hass, AUTHELIA)
    store = sso.store(hass)
    await _ask(await hass_ws_client(hass), "sso")
    assert store._delay_handle is not None
    with patch.object(store, "async_remove", AsyncMock()) as remove:
        await hass.config_entries.async_remove(entry.entry_id)
    remove.assert_awaited_once()
    # Set up again, it starts from nothing
    assert sso.store(hass) is not store


async def test_a_deleted_user_leaves_the_others_named(hass: HomeAssistant, aioclient_mock):
    aioclient_mock.get(f"{API}/core/users/7/", status=404)
    aioclient_mock.get(f"{API}/core/users/9/", json={"username": "sam"})
    assert await sso.Authentik(hass, AUTHENTIK)._names([7, 9]) == {9: "sam"}


async def test_authelia_wrong_address(hass: HomeAssistant, aioclient_mock):
    aioclient_mock.get(METRICS, text="go_goroutines 12")
    with pytest.raises(sso.SsoError, match="not_authelia"):
        await sso.Authelia(hass, AUTHELIA, sso.store(hass)).check()


async def _setup(hass, options):
    from homeassistant.setup import async_setup_component

    assert await async_setup_component(hass, "http", {})
    entry = MockConfigEntry(domain=DOMAIN, title="Homelab Panel", data={}, options={**DEFAULTS, **options})
    entry.add_to_hass(hass)
    assert await hass.config_entries.async_setup(entry.entry_id)
    await hass.async_block_till_done()
    return entry


async def _ask(client, command):
    await client.send_json_auto_id({"type": f"{DOMAIN}/{command}"})
    return await client.receive_json()


async def test_command_never_sends_the_address_or_the_token(hass, hass_ws_client, hass_admin_user, aioclient_mock):
    _authentik(aioclient_mock)
    await _setup(hass, AUTHENTIK)
    client = await hass_ws_client(hass)
    with patch("custom_components.homelab_panel.sso.dt_util.utcnow", return_value=NOW):
        res = await _ask(client, "sso")
        calls = aioclient_mock.call_count
        # Asked twice within a minute: answered once by Authentik
        assert (await _ask(client, "sso"))["result"] == res["result"]
    assert aioclient_mock.call_count == calls
    assert res["result"]["failures"] == 7
    inventory = await _ask(client, "inventory")
    assert inventory["result"]["sso"] == "authentik"
    for answer in (res, inventory, await _ask(client, "settings")):
        assert "s3cret" not in str(answer)
        assert "auth.example.com" not in str(answer)
    hass_admin_user.groups = []
    res = await _ask(await hass_ws_client(hass), "sso")
    assert res["error"]["code"] == "unauthorized"


async def test_command_says_what_is_wrong(hass: HomeAssistant, hass_ws_client, aioclient_mock):
    aioclient_mock.get(METRICS, exc=aiohttp.ClientError)
    entry = await _setup(hass, AUTHELIA)
    client = await hass_ws_client(hass)
    assert (await _ask(client, "sso"))["result"] == {"provider": "authelia", "error": "cannot_connect"}
    # Taken out of the options: nothing to show
    hass.config_entries.async_update_entry(entry, options=dict(DEFAULTS))
    await hass.async_block_till_done()
    assert (await _ask(client, "sso"))["result"] == {"provider": None}
    assert await hass.config_entries.async_remove(entry.entry_id)


async def test_options_flow(hass: HomeAssistant, aioclient_mock):
    entry = await _setup(hass, {})
    flow = hass.config_entries.options

    async def step(**data):
        res = await flow.async_init(entry.entry_id)
        res = await flow.async_configure(res["flow_id"], {"next_step_id": "sso"})
        assert res["step_id"] == "sso"
        res = await flow.async_configure(res["flow_id"], {"sso_verify_ssl": True, **data})
        await hass.async_block_till_done()
        return res

    typed = {"sso_provider": "authentik", "sso_url": BASE}
    assert (await step(**typed, sso_token=""))["errors"] == {"sso_token": "token_needed"}
    assert (await step(sso_provider="authentik", sso_url="auth", sso_token="x"))["errors"] == {"sso_url": "invalid_url"}
    aioclient_mock.get(f"{API}/events/events/?page_size=1", status=403)
    assert (await step(**typed, sso_token="bad"))["errors"] == {"base": "invalid_auth"}
    assert "sso_url" not in entry.options
    aioclient_mock.clear_requests()
    _authentik(aioclient_mock)
    assert (await step(**typed, sso_token="s3cret"))["type"] == "create_entry"
    assert entry.options["sso_token"] == "s3cret"
    assert entry.options["cert_warning_days"] == DEFAULTS["cert_warning_days"]
    # Left empty, the token is kept for the same address only
    assert (await step(**typed))["type"] == "create_entry"
    assert entry.options["sso_token"] == "s3cret"
    other = await step(sso_provider="authentik", sso_url="https://other.example.com")
    assert other["errors"] == {"sso_token": "token_needed"}
    assert (await step(sso_provider="none"))["type"] == "create_entry"
    assert not [key for key in entry.options if key.startswith("sso_")]
