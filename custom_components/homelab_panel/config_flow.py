"""Config flow: one entry; the setup picks the sources shown (the Settings tab and the options change them later)."""

from __future__ import annotations

import re
from typing import Any

import voluptuous as vol
from homeassistant.config_entries import ConfigEntry, ConfigFlow, ConfigFlowResult, OptionsFlow
from homeassistant.core import HomeAssistant, callback
from homeassistant.helpers import selector

from .const import (
    CONF_SOURCES,
    CONF_SSO_PROVIDER,
    CONF_SSO_TOKEN,
    CONF_SSO_URL,
    CONF_SSO_VERIFY_SSL,
    DEFAULTS,
    DOMAIN,
    SOURCES,
    SSO_AUTHENTIK,
    SSO_PROVIDERS,
)
from .discovery import NAS_MODEL_RE
from .snmp import SNMP, snmp_kinds
from .sso import SsoError, client

SSO_NONE = "none"
# The addresses the form gives as examples (translations hold no URL)
SSO_EXAMPLES = {
    "authentik_url": "https://auth.example.com",
    "authelia_url": "http://192.168.1.10:9959/metrics",
}
SSO_SCHEMA = vol.Schema(
    {
        vol.Required(CONF_SSO_PROVIDER, default=SSO_NONE): selector.SelectSelector(
            selector.SelectSelectorConfig(options=[SSO_NONE, *SSO_PROVIDERS], translation_key=CONF_SSO_PROVIDER)
        ),
        vol.Optional(CONF_SSO_URL): selector.TextSelector(
            selector.TextSelectorConfig(type=selector.TextSelectorType.URL)
        ),
        vol.Optional(CONF_SSO_TOKEN): selector.TextSelector(
            selector.TextSelectorConfig(type=selector.TextSelectorType.PASSWORD)
        ),
        vol.Required(CONF_SSO_VERIFY_SSL, default=True): bool,
    }
)


def detected(hass: HomeAssistant) -> list[str]:
    """The sources one of whose integrations is set up (every source when none is: the panel explains what to add)."""
    # An entry of SNMP Device only counts for what it reads
    snmp = set(snmp_kinds(hass, NAS_MODEL_RE).values())
    found = [
        s
        for s, domains in SOURCES.items()
        if s in snmp or any(hass.config_entries.async_entries(d) for d in domains if d != SNMP)
    ]
    return found or list(SOURCES)


def _schema(default: list[str]) -> vol.Schema:
    return vol.Schema(
        {
            vol.Required(CONF_SOURCES, default=default): selector.SelectSelector(
                selector.SelectSelectorConfig(
                    options=list(SOURCES),
                    multiple=True,
                    mode=selector.SelectSelectorMode.LIST,
                    translation_key=CONF_SOURCES,
                )
            )
        }
    )


class HomelabPanelConfigFlow(ConfigFlow, domain=DOMAIN):
    """Add the Homelab panel to the sidebar."""

    VERSION = 1

    @staticmethod
    @callback
    def async_get_options_flow(config_entry: ConfigEntry) -> OptionsFlow:
        return HomelabPanelOptionsFlow()

    async def async_step_user(self, user_input: dict[str, Any] | None = None) -> ConfigFlowResult:
        if user_input is None:
            return self.async_show_form(step_id="user", data_schema=_schema(detected(self.hass)))
        options = {**DEFAULTS, CONF_SOURCES: [s for s in SOURCES if s in user_input[CONF_SOURCES]]}
        return self.async_create_entry(title="Homelab Panel", data={}, options=options)


class HomelabPanelOptionsFlow(OptionsFlow):
    """The sources shown and the single sign-on provider; the other settings are in the panel's Settings tab."""

    async def async_step_init(self, user_input: dict[str, Any] | None = None) -> ConfigFlowResult:
        return self.async_show_menu(step_id="init", menu_options=["sources", "sso"])

    async def async_step_sources(self, user_input: dict[str, Any] | None = None) -> ConfigFlowResult:
        current = {**DEFAULTS, **self.config_entry.options}
        if user_input is None:
            return self.async_show_form(step_id="sources", data_schema=_schema(current[CONF_SOURCES]))
        return self.async_create_entry(
            data={**current, CONF_SOURCES: [s for s in SOURCES if s in user_input[CONF_SOURCES]]}
        )

    async def async_step_sso(self, user_input: dict[str, Any] | None = None) -> ConfigFlowResult:
        """Authentik or Authelia: checked before it is saved. The token saved is never shown again: empty keeps it."""
        options = self.config_entry.options
        errors: dict[str, str] = {}
        if user_input is not None:
            kept = {key: value for key, value in options.items() if not key.startswith("sso_")}
            if user_input[CONF_SSO_PROVIDER] == SSO_NONE:
                return self.async_create_entry(data=kept)
            chosen = {**user_input, CONF_SSO_URL: user_input.get(CONF_SSO_URL, "").strip()}
            token = user_input.get(CONF_SSO_TOKEN, "").strip()
            # The token saved only goes to the address it was given for
            if not token and chosen[CONF_SSO_URL] == options.get(CONF_SSO_URL):
                token = options.get(CONF_SSO_TOKEN, "")
            chosen.pop(CONF_SSO_TOKEN, None)
            if chosen[CONF_SSO_PROVIDER] == SSO_AUTHENTIK:
                chosen[CONF_SSO_TOKEN] = token
            if error := await self._sso_error(chosen):
                errors = error
            else:
                return self.async_create_entry(data={**kept, **chosen})
        shown = {**options, **(user_input or {})}
        shown.pop(CONF_SSO_TOKEN, None)
        return self.async_show_form(
            step_id="sso",
            data_schema=self.add_suggested_values_to_schema(SSO_SCHEMA, shown),
            errors=errors,
            description_placeholders=SSO_EXAMPLES,
        )

    async def _sso_error(self, chosen: dict[str, Any]) -> dict[str, str]:
        """Why the provider can't be saved, by field."""
        if not re.match(r"https?://[^/]", chosen[CONF_SSO_URL]):
            return {CONF_SSO_URL: "invalid_url"}
        if chosen[CONF_SSO_PROVIDER] == SSO_AUTHENTIK and not chosen[CONF_SSO_TOKEN]:
            return {CONF_SSO_TOKEN: "token_needed"}
        try:
            await client(self.hass, chosen).check()
        except SsoError as err:
            return {"base": str(err)}
        except ValueError:
            return {CONF_SSO_URL: "invalid_url"}
        return {}
