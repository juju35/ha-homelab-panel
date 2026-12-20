import {readFileSync} from "node:fs";
import {fileURLToPath} from "node:url";
import {chromium} from "playwright";
const root=fileURLToPath(new URL("..",import.meta.url));
const frontend = `${root}custom_components/homelab_panel/frontend/`;
// The panel is an ES module: the page is served from a fake origin whose /homelab_panel/ files come from the repository.
export const ORIGIN = "http://ha.test";

const THEMES = {
  light: {
    "--primary-background-color": "#e8eaed",
    "--card-background-color": "#ffffff",
    "--primary-text-color": "#212121",
    "--secondary-text-color": "#5f6368",
  },
  dark: {
    "--primary-background-color": "#111418",
    "--card-background-color": "#1c1f24",
    "--primary-text-color": "#e6e6e6",
    "--secondary-text-color": "#a3a8b0",
  },
};

const pageHtml = (theme, width) => `<!doctype html><html><head><meta charset="utf-8">
<style>
  :root { ${Object.entries(THEMES[theme]).map(([k, v]) => `${k}:${v};`).join("")} }
  body { margin: 0; background: var(--primary-background-color); color: var(--primary-text-color);
         font-family: Roboto, "Segoe UI", Helvetica, Arial, sans-serif; width: ${width}px; }
</style></head><body><div id="root"></div></body></html>`;

// --disable-partial-raster: a repaint redraws whole tiles. With partial raster, only the changed area of a tile is
// redrawn over its previous content, so an anti-aliased edge depended on the frames drawn before (CI timing) and the
// same capture came out with different pixels from one run to the next.
export const browser = await chromium.launch({
  args: ["--disable-partial-raster"],
  ...(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {}),
});

export async function makePage(s,now,deviceScaleFactor){
  const page = await browser.newPage({deviceScaleFactor,viewport:{width:s.width,height:1400}});
  await page.clock.setFixedTime(now);
  page.on("pageerror", (err) => console.error(`${s.file}: ${err.message}`));
  await page.route(`${ORIGIN}/**`, (route) => {
    const path = new URL(route.request().url()).pathname;
    if (path.startsWith("/homelab_panel/") && path.endsWith(".js"))
      return route.fulfill({ contentType: "text/javascript", body: readFileSync(`${frontend}${path.slice(15)}`, "utf8") });
    if (path.endsWith(".json")) return route.fulfill({contentType:"application/json",body:readFileSync(frontend+path.slice(15),"utf8")});
    return route.fulfill({ contentType: "text/html", body: pageHtml(s.theme, s.width) });
  });
  await page.goto(`${ORIGIN}/`);
  await page.evaluate(()=>customElements.define("ha-card",class extends HTMLElement{
    constructor(){super();this.attachShadow({mode:"open"}).innerHTML="<style>:host{display:block;background:var(--card-background-color);border-radius:16px;box-shadow:0 2px 6px #0001;color:var(--primary-text-color);overflow:hidden}</style><slot></slot>";}
  }));
  await page.addScriptTag({ url: "/homelab_panel/homelab-panel.js", type: "module" });
  return page;
}
