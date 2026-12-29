// The page does not move when a tab with detailed sections is drawn again (skipped without Chromium, but not in CI): their modules are
// put back a moment after the page, which was empty meanwhile, hence brought back to its top.
// Without the browser's scroll anchoring, which hides the jump in Chromium.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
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

/** A page of Home Assistant's address, the panel's module loaded. */
const opened = async () => {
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
  return page;
};

for (const [name, data] of [["", homelab], [", Komodo's too", komodo]])
  test(`a redraw keeps the scroll of a tab with detailed sections${name}`, { skip: !browser && "no Chromium" }, async () => {
    const page = await opened();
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
        await el._load();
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
  const page = await opened();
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

test("the page keeps its place and its sections: registry, Refresh, background, tabs, failures", { skip: !browser && "no Chromium" }, async () => {
  const page = await opened();
  const out = await page.evaluate(
    async ({ states, entities, devices, inventory, history }) => {
      const later = (ms) => new Promise((done) => setTimeout(done, ms));
      document.scrollingElement.style.overflowAnchor = "none";
      const Panel = await customElements.whenDefined("homelab-panel");
      const el = new Panel();
      const calls = [];
      const said = [];
      let refused = false;
      addEventListener("hass-notification", (ev) => said.push(ev.detail.message));
      const answer = async (msg) => {
        calls.push(msg.type);
        if (refused) throw { code: "failed", message: "refused" };
        return msg.type === "homelab_panel/inventory" ? inventory : msg.type.startsWith("history/") ? history : {};
      };
      const root = el.shadowRoot;
      const live = () => root.querySelector("[data-live-view]");
      const scrolled = async () => {
        scrollTo(0, 150);
        await later(150);
        return scrollY;
      };
      const out = {};
      el.panel = { url_path: "homelab", config: {} };
      el.route = { path: "/containers" };
      document.body.append(el);
      const base = { states, entities, devices, language: "en", locale: { language: "en" }, services: {}, config: { time_zone: "UTC", state: "RUNNING" }, user: { is_admin: true }, themes: {}, connection: { subscribeMessage: async () => () => {} }, callWS: answer, callService: async () => { throw new Error("no"); } };
      el.hass = base;
      await later(700);

      // A registry change, the theme: the detailed sections stay, the inventory is read again once
      const view = live();
      out.y = await scrolled();
      calls.length = 0;
      el.hass = { ...base, entities: { ...entities } };
      el.hass = { ...base, entities: { ...entities }, themes: { darkMode: true } };
      await later(1900);
      out.registry = [live() === view, scrollY, calls.filter((x) => x === "homelab_panel/inventory").length];

      // Refresh: never emptied, at the same place
      let low = scrollY;
      const follow = setInterval(() => { low = Math.min(low, scrollY); }, 5);
      root.querySelector("[data-refresh]").click();
      out.busy = root.querySelector("[data-refresh]").getAttribute("aria-busy");
      await later(600);
      clearInterval(follow);
      out.refresh = [low, root.querySelector("[data-refresh]").getAttribute("aria-busy")];

      // Taken out in the background, then put back
      Object.defineProperty(document, "hidden", { configurable: true, value: true });
      el.remove();
      await later(50);
      Object.defineProperty(document, "hidden", { configurable: true, value: false });
      document.body.append(el);
      await later(300);
      out.back = scrollY;

      // Another tab opens at its top, drawn once though Home Assistant gives its route too
      let draws = 0;
      const mount = el._mount;
      el._mount = function (...args) { draws++; return mount.apply(this, args); };
      el._navigate("storage");
      el.route = { prefix: "/homelab", path: "/storage" };
      await later(500);
      out.tab = [scrollY, draws];

      // Home Assistant is starting: its unavailable entities are not failures
      el._navigate("overview");
      await later(300);
      const pill = () => root.querySelector(".htext .pill").textContent;
      const before = pill();
      const gone = Object.fromEntries(Object.entries(states).map(([id, st]) => [id, { ...st, state: "unavailable", last_updated: "x" }]));
      el.hass = { ...base, states: gone, config: { state: "STARTING" } };
      out.starting = pill() === before;
      el.hass = { ...base, states: gone };
      out.started = pill() !== before;
      el.hass = base;

      // Refused by the server: what is saved is shown, and the reason is said
      refused = true;
      const kept = el._settings.confirm_actions;
      await el._save({ confirm_actions: !kept });
      out.refused = [el._settings.confirm_actions === kept, said.length, root.querySelector("main").textContent.includes("refused")];
      refused = false;

      // A backup that does not start is not running
      const run = root.querySelector("[data-bkrun]")?.dataset.bkrun;
      const spins = () => root.querySelectorAll(".bkspin").length;
      const still = spins();
      await el._runBackup(run);
      out.backup = [Boolean(run), spins() - still];

      // The folded bar is not written again for a value that is not in it
      scrollTo(0, 300);
      await later(300);
      let writes = 0;
      const seen = new MutationObserver((l) => { writes += l.length; });
      const bar = root.querySelector(".pf-fold");
      seen.observe(bar, { subtree: true, childList: true, attributes: true, characterData: true });
      el._render(true);
      el._fold.sync();
      await later(100);
      out.fold = [el.hasAttribute("pf-folded"), writes];
      return out;
    },
    { states, entities, devices, inventory, history: historyOf(Object.keys(states)) },
  );
  assert.ok(out.y > 0, "a scrolled page");
  assert.deepEqual(out, { y: out.y, registry: [true, out.y, 1], busy: "true", refresh: [out.y, null], back: out.y, tab: [0, 1], starting: true, started: true, refused: [true, 1, false], backup: [true, 0], fold: [true, 0] });
  await page.close();
});

test("a module imported by another carries its content in its address: a new one is never served from the cache", () => {
  const modules = new URL("modules/", frontend);
  const hash = createHash("sha256").update(readFileSync(new URL("proxmox-common.js", modules))).digest("hex").slice(0, 8);
  assert.match(readFileSync(new URL("proxmox-panel.js", modules), "utf8"), new RegExp(`"\\./proxmox-common\\.js\\?v=${hash}"`));
});
