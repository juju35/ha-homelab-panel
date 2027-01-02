// Renders the sidebar panel with mock homelab data and saves the README screenshots.
// Usage: npm run screenshots (CHROMIUM_PATH=/path/to/chrome to use an installed browser)
// The workflow commits the captures on the branch of the pull request, except when it comes from a fork: refresh them
// after its merge, with a pull request from this repository that touches this file.
import { fileURLToPath } from "node:url";
import {browser,makePage} from "./preview-browser.mjs";
import * as komodo from "./mock-komodo.mjs";
import * as glances from "./mock-servers.mjs";
import * as homelab from "./mock-states.mjs";
import { shots } from "./screenshot-shots.mjs";
import { writeIfChanged } from "./screenshot-write.mjs";

const { historyOf, NOW, ssoAuthelia, ssoAuthentik } = homelab;

const root = fileURLToPath(new URL("..", import.meta.url));
async function open(s) {
  const page=await makePage(s,NOW,2);
  const { devices, entities, inventory, states } = s.komodo ? komodo : s.servers ? glances : homelab;
  await page.evaluate(
    async ({ s, sso, statistics, terminal, states, inventory: mock, entities, devices, history }) => {
      const inventory = { ...mock, sso: s.sso || null, settings: { ...mock.settings, ...s.settings } };
      const hass = {
        states,
        entities,
        devices,
        language: "en",
        locale: { language: "en" },
        user: { is_admin: true },
        themes: { darkMode: s.theme === "dark" },
        callWS: async (msg) => (msg.type === "homelab_panel/inventory" ? inventory : msg.type === "history/history_during_period" ? history : msg.type === "homelab_panel/sso" ? sso : msg.type === "recorder/statistics_during_period" ? statistics : msg.type === "homelab_panel/glances" ? { data: terminal } : { settings: inventory.settings }),
        callService: async () => {},
      };
      await customElements.whenDefined("homelab-panel");
      const el = document.createElement("homelab-panel");
      el.panel = { url_path: "homelab", config: { version: "test" } };
      el.route = { path: `/${s.tab}` };
      document.getElementById("root").appendChild(el);
      el._summary = s.tab;
      el.hass = hass;
      if (s.dev)
        setTimeout(() => {
          el._dev = { ...el._dev, sel: s.dev };
          el._render(true);
        }, 300);
      if (s.terminal) setTimeout(() => el._openTerminal(s.terminal), 300);
      if (s.detail)
        setTimeout(() => {
          el._detail = s.detail;
          el._render(true);
        }, 300);
      if (s.confirm)
        setTimeout(() => {
          el._confirm = { act: "press", entity: s.confirm[0], name: s.confirm[1], label: "Restart" };
          el._render(true);
        }, 300);
    },
    { s, sso: s.sso === "authelia" ? ssoAuthelia : ssoAuthentik, statistics: glances.statistics, terminal: glances.terminal, states, inventory, entities, devices, history: historyOf(Object.keys(states), states) },
  );
  await page.waitForTimeout(700);
  return page;
}

for (const s of shots) {
  const page = await open(s);
  let clip;
  if (s.terminal) {
    await page.setViewportSize({ width: s.width, height: s.height });
    clip = { x: 0, y: 0, width: s.width, height: s.height };
  } else if (s.clip) {
    // One card of the page, scrolled into view, with a margin around it
    const r = await page.evaluate((sel) => {
      const el = document.querySelector("homelab-panel").shadowRoot.querySelector(sel);
      el.scrollIntoView({ block: "start" });
      const b = el.getBoundingClientRect();
      return { x: b.left, y: b.top, w: b.width, h: b.height };
    }, s.clip);
    clip = { x: Math.max(0, r.x - 14), y: Math.max(0, r.y - 14), width: r.w + 28, height: Math.min(r.h + 28, 1400) };
  } else {
    const height = await page.evaluate(() => Math.ceil(document.querySelector("homelab-panel").shadowRoot.querySelector("main").getBoundingClientRect().bottom));
    clip = { x: 0, y: 0, width: s.width, height: Math.min(height, s.height || 1400) };
  }
  const png = await page.screenshot({ clip, animations: "disabled" });
  // Rewritten only when the pixels change: an identical picture never shows up as a modified file.
  const written = writeIfChanged(`${root}screenshots/${s.file}.png`, png);
  console.log(`screenshots/${s.file}.png${written ? "" : " (unchanged)"}`);
  await page.close();
}

await browser.close();
