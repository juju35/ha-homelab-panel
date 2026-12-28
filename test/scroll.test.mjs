// The page does not move when a tab with detailed sections is drawn again (skipped without Chromium, but not in CI): their modules are
// put back a moment after the page, which was empty meanwhile, hence brought back to its top.
// Without the browser's scroll anchoring, which hides the jump in Chromium.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import * as komodo from "../scripts/mock-komodo.mjs";
import * as homelab from "../scripts/mock-states.mjs";

let chromium;
try {
  ({ chromium } = await import("playwright"));
} catch (err) {
  if (process.env.CI) throw err;
}
const browser = await chromium?.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {}).catch((err) => {
  if (process.env.CI) throw err;
  return null;
});
test.after(() => browser?.close());

const { devices, entities, historyOf, inventory, NOW, states } = homelab;
const ORIGIN = "http://ha.test";
const frontend = new URL("../custom_components/homelab_panel/frontend/", import.meta.url);

for (const [name, data] of [["", homelab], [", Komodo's too", komodo]])
  test(`a redraw keeps the scroll of a tab with detailed sections${name}`, { skip: !browser && "no Chromium" }, async () => {
    const page = await browser.newPage({ viewport: { width: 1000, height: 400 } });
    await page.clock.setFixedTime(NOW);
    await page.route(`${ORIGIN}/**`, (route) => {
      const path = new URL(route.request().url()).pathname;
      if (!path.startsWith("/homelab_panel/")) return route.fulfill({ contentType: "text/html", body: '<!doctype html><body style="margin:0"></body>' });
      const contentType = path.endsWith(".json") ? "application/json" : "text/javascript";
      return route.fulfill({ contentType, body: readFileSync(new URL(path.slice(15), frontend), "utf8") });
    });
    await page.goto(ORIGIN);
    await page.addScriptTag({ url: "/homelab_panel/homelab-panel.js", type: "module" });
    const out = await page.evaluate(
      async ({ states, entities, devices, inventory, history }) => {
        const later = (ms) => new Promise((done) => setTimeout(done, ms));
        document.scrollingElement.style.overflowAnchor = "none";
        const Panel = await customElements.whenDefined("homelab-panel");
        const el = new Panel();
        el.panel = { url_path: "homelab", config: {} };
        el.route = { path: "/containers" };
        document.body.append(el);
        el.hass = {
          states,
          entities,
          devices,
          language: "en",
          locale: { language: "en" },
          services: {},
          config: { time_zone: "UTC" },
          user: { is_admin: true },
          themes: {},
          connection: { subscribeMessage: async () => () => {} },
          callWS: async (msg) => (msg.type === "homelab_panel/inventory" ? inventory : msg.type.startsWith("history/") ? history : {}),
          callService: async () => {},
        };
        await later(700);
        window.scrollTo(0, 1e6);
        await later(100);
        const drawn = el.shadowRoot.querySelector("[data-live-view]");
        const state = () => [window.scrollY, el.offsetHeight, el.style.minHeight];
        const before = state();
        el._render(true);
        const redrawn = Boolean(drawn) && !drawn.isConnected;
        await later(500);
        return { redrawn, before, after: state() };
      },
      { states: data.states, entities: data.entities, devices: data.devices, inventory: data.inventory, history: historyOf(Object.keys(data.states), data.states) },
    );
    assert.ok(out.redrawn && out.before[0] > 0, "drawn again, on a scrolled page");
    assert.deepEqual(out.after, out.before);
  });

test("a state read again without a visible change writes nothing, a visible one updates the page in place", { skip: !browser && "no Chromium" }, async () => {
  const page = await browser.newPage({ viewport: { width: 1000, height: 400 } });
  await page.clock.setFixedTime(NOW);
  await page.route(`${ORIGIN}/**`, (route) => {
    const path = new URL(route.request().url()).pathname;
    if (!path.startsWith("/homelab_panel/")) return route.fulfill({ contentType: "text/html", body: '<!doctype html><body style="margin:0"></body>' });
    const contentType = path.endsWith(".json") ? "application/json" : "text/javascript";
    return route.fulfill({ contentType, body: readFileSync(new URL(path.slice(15), frontend), "utf8") });
  });
  await page.goto(ORIGIN);
  await page.addScriptTag({ url: "/homelab_panel/homelab-panel.js", type: "module" });
  const out = await page.evaluate(
    async ({ states, entities, devices, inventory, history }) => {
      const later = (ms) => new Promise((done) => setTimeout(done, ms));
      document.scrollingElement.style.overflowAnchor = "none";
      const Panel = await customElements.whenDefined("homelab-panel");
      const el = new Panel();
      el.panel = { url_path: "homelab", config: {} };
      el.route = { path: "/overview" };
      document.body.append(el);
      el.hass = {
        states,
        entities,
        devices,
        language: "en",
        locale: { language: "en" },
        services: {},
        config: { time_zone: "UTC" },
        user: { is_admin: true },
        themes: {},
        connection: { subscribeMessage: async () => () => {} },
        callWS: async (msg) => (msg.type === "homelab_panel/inventory" ? inventory : msg.type.startsWith("history/") ? history : {}),
        callService: async () => {},
      };
      await later(700);
      const main = () => el.shadowRoot.querySelector("main");
      const first = main();
      const sig = el._sig;
      let draws = 0;
      const draw = el._drawInPlace;
      el._drawInPlace = function (...args) {
        draws++;
        return draw.apply(this, args);
      };
      // Every state read again a minute later, with the same values
      const again = Object.fromEntries(Object.entries(states).map(([id, st]) => [id, { ...st, last_updated: "2031-01-01T00:00:00Z" }]));
      el.hass = { ...el._hass, states: again };
      const same = !draws;
      const reached = el._sig !== sig;
      // A visible change: the page's elements are kept, brought up to date
      const shown = [...el.shadowRoot.querySelectorAll("main *:not(svg *)")];
      el.hass = { ...el._hass, themes: { darkMode: true } };
      const night = Boolean(el.shadowRoot.querySelector(".wrap.night"));
      return { same, reached, draws, night, kept: main() === first && shown.length > 20 && shown.every((n) => n.isConnected) };
    },
    { states, entities, devices, inventory, history: historyOf(Object.keys(states)) },
  );
  assert.deepEqual(out, { same: true, reached: true, draws: 1, night: true, kept: true });
  await page.close();
});
