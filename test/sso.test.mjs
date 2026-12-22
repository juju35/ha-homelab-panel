// The Sign-ins tab: Authentik's answer, Authelia's counters, the errors, and the alert in the overview.
import assert from "node:assert/strict";
import { test } from "node:test";
import { devices, entities, inventory, NOW, ssoAuthelia, ssoAuthentik, states } from "../scripts/mock-states.mjs";
import { lib } from "./load.mjs";

const t = (key, vars = {}) => lib.HOMELAB_EN[key].replace(/\{(\w+)\}/g, (_, k) => vars[k]);
const ctx = { t, lang: "en", strings: lib.HOMELAB_EN, now: NOW };

test("Authentik: the figures, the sessions, the failures and the applications", () => {
  const html = lib.homelabSso(ssoAuthentik, ctx);
  for (const text of ["38", "Active sessions", "Mobile Safari · iPhone", "198.51.100.7 · Springfield", "unknown account · 203.0.113.24", "local network · then signed in", "Attempts: 5", "Immich", "opened: 38"]) assert.ok(html.includes(text), text);
  // The attack is named on its hour, in the night
  assert.match(html, /“admin” · Attempts: 5/);
  assert.match(html, />night</);
  assert.doesNotMatch(html, /undefined|NaN/);
});

test("a token without the sessions says so, and an empty day stays clean", () => {
  const none = { ...ssoAuthentik, sessions: null, sessions_total: 0, logins: 0, failures: 0, failed: [], attacks: [], apps: [], internet: 0, local: 0, hours: ssoAuthentik.hours.map((h) => ({ ...h, ok: 0, ko: 0 })) };
  const html = lib.homelabSso(none, ctx);
  assert.match(html, /may not list the sessions/);
  assert.match(html, /No failed sign-in/);
  assert.match(html, /No application opened/);
  assert.doesNotMatch(html, /undefined|NaN|Users signed in/);
});

test("Authelia: its counters only, and since when while the first day fills up", () => {
  const html = lib.homelabSso(ssoAuthelia, ctx);
  assert.match(html, /Second factor/);
  assert.match(html, /only publishes counters/);
  assert.doesNotMatch(html, /Active sessions|Counted since|undefined|NaN/);
  assert.match(lib.homelabSso({ ...ssoAuthelia, since: NOW - 3600e3 }, ctx), /Counted since/);
});

test("an error says what to check, loading says so", () => {
  for (const error of ["cannot_connect", "invalid_auth", "not_authelia"]) assert.match(lib.homelabSso({ provider: "authelia", error }, ctx), /Authelia<\/b> · [\s\S]*Configure/);
  assert.match(lib.homelabSso(null, ctx), /Loading/);
});

test("names and addresses are escaped", () => {
  const x = '<img src=x onerror="a">';
  const html = lib.homelabSso({ ...ssoAuthentik, failed: [{ ...ssoAuthentik.failed[0], name: x, ip: x }], attacks: [{ ...ssoAuthentik.attacks[0], name: x, ip: x }], apps: [{ name: x, count: 1 }], sessions: [{ user: x, browser: x, system: x, ip: x, city: x, last: NOW }] }, ctx);
  assert.doesNotMatch(html, /<img/);
});

test("the chart keeps four lines at most, whatever the counts", () => {
  for (const n of [0, 1, 7, 45, 999, 90000]) {
    const html = lib.homelabSsoChart({ ...ssoAuthentik, hours: ssoAuthentik.hours.map((h) => ({ ...h, ok: n })) }, ctx);
    assert.ok((html.match(/<path d="M30 /g) || []).length <= 6, String(n));
  }
});

globalThis.getComputedStyle ??= () => ({ paddingTop: "", paddingRight: "", paddingLeft: "", getPropertyValue: () => "" });
const open = async (tab, extra = {}) => {
  const Panel = lib.HomelabPanel;
  const el = new Panel();
  el.toggleAttribute = () => {};
  el.route = { path: `/${tab}` };
  el._summary = tab;
  const asked = [];
  el.hass = {
    states, entities, devices, locale: { language: "en" }, themes: {},
    callWS: async (msg) => {
      asked.push(msg.type);
      return msg.type === "homelab_panel/inventory" ? { ...inventory, sso: "authentik", ...extra } : msg.type === "homelab_panel/sso" ? ssoAuthentik : {};
    },
  };
  await new Promise((r) => setTimeout(r, 20));
  return { el, asked, html: el.shadowRoot.innerHTML };
};

test("the panel asks for the sign-ins and raises an alert, dismissed for the day", async () => {
  const { html } = await open("overview");
  assert.match(html, /Failed sign-ins: 5<\/b> · “admin” · 203\.0\.113\.24/);
  assert.match(html, /data-tab="signins"/);
  const [a] = lib.homelabSsoAlerts(ssoAuthentik);
  assert.match(a.key, /^sso:203\.0\.113\.24\|2026-11-27$/);
  const quiet = await open("overview", { settings: { ...inventory.settings, dismissed_alerts: [a.key] } });
  assert.doesNotMatch(quiet.html, /Failed sign-ins: 5<\/b> · “admin”/);
});

test("no provider, no tab and no question asked", async () => {
  const { html, asked } = await open("signins", { sso: null });
  assert.doesNotMatch(html, /data-tab="signins"/);
  assert.ok(!asked.includes("homelab_panel/sso"));
});

test("the login screen stands in the top bar when there is room beside the title", () => {
  const nas = [{ model: "DS923+", brand: "synology" }];
  const has = (o) => lib.homelabScene({ nas, ...o }).includes("#fd7e14");
  assert.ok(has({ width: 1200, sso: true }));
  assert.ok(!has({ width: 1200 }));
  assert.ok(!has({ width: 390, sso: true }));
  assert.ok(!has({ width: 466, sso: true, tall: true }));
});
