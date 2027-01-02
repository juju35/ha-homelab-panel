// Mount the same Storage adapter as the live panel, with no network or connected Home Assistant.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { nasFixture } from "../scripts/fixtures/nas-storage.mjs";
import { homelabDevicesCard } from "../src/homelab-panel/devices.js";

test("Settings exposes the optional fields only on the correct kind",()=>{
  const {hass,items}=nasFixture();
  const render=(device,more=true)=>homelabDevicesCard({devices:[device]}, {sel:device.id,more}, {hass,t:k=>k});
  const folded=render(items[0],false);
  assert.match(folded,/data-dvmore aria-expanded="false"/);
  assert.doesNotMatch(folded,/data-dvrole="arc_loader"/);
  assert.match(folded,/data-dvrole="cpu"/);
  const html=render(items[0]);
  for(const key of ["wake_entity","arc_loader","arc_control","online_entity","community_packages_entity"])
    assert(html.includes('data-dvrole="'+key+'"'));
  assert.match(html,/data-dvfold checked/);
  assert.doesNotMatch(render({...items[0],platform:"qnap"}), /data-dvrole="arc_loader"|data-dvmore/);
  assert.doesNotMatch(render({...items[0],kind:"host"}), /data-dvfold/);
});

test("Storage binds two NAS independently, reuses views and clears options on reset",async t=>{
  let browser;
  try {
    const {chromium}=await import("playwright");
    browser=await chromium.launch(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{});
  } catch(error) {
    if(process.env.CI) throw error;
    return t.skip("no Chromium");
  }
  t.after(()=>browser.close());
  const page=await browser.newPage({viewport:{width:375,height:840}});
  const base=new URL("../",import.meta.url);
  await page.route("**/*",route=>{
    const url=new URL(route.request().url()),p=url.pathname;
    if(url.origin!=="http://fixture.test")return route.abort();
    if(p==="/")return route.fulfill({contentType:"text/html",body:'<main id="slot"></main>'});
    const file=p==="/homelab_panel/modules/nas.js"?"custom_components/homelab_panel/frontend/modules/nas.js":
      /^[/]src[/]homelab-panel[/][a-z-]+[.]js$/.test(p)?p.slice(1):null;
    if(!file)return route.abort();
    return route.fulfill({contentType:"text/javascript",body:readFileSync(new URL(file,base))});
  });
  await page.goto("http://fixture.test/");
  const data=JSON.parse(JSON.stringify(nasFixture("fr")));
  const result=await page.evaluate(async({hass,items})=>{
    const {homelabMount}=await import("/src/homelab-panel/modules.js");
    const calls=[];
    hass.callService=(...args)=>calls.push(args);
    hass.callWS=async()=>({});
    const panel={_inv:{items},_moduleHass:()=>hass,_hass:hass};
    const slot=document.querySelector("main");
    const mount=()=>homelabMount(slot,["nas","nas"],panel);
    await mount();
    if(slot.classList.contains("module-error"))throw Error(slot.textContent);
    const [a,b]=slot.children;
    const root=a.shadowRoot;
    root.querySelector(".info-toggle").click();
    root.querySelector(".pkg-toggle").click();
    const rows=[...root.querySelectorAll(".pkg-row")].map(r=>r.dataset.entity);
    const arc=root.querySelector(".arc").innerText;
    const widthOK=root.querySelector("article").scrollWidth<=a.clientWidth+1;
    root.querySelector(".disk-toggle").click();
    await mount();
    const kept=slot.children[0]===a&&a._disksExpanded&&!b._disksExpanded;
    const targets=[a,b].map(v=>v._config.wake_entity);
    items[0].entities={};
    items[0].collapse_disks=false;
    await mount();
    const reset=!a._config.arc&&!a._config.wake_entity&&!a._config.community_packages_entity&&a._disksExpanded;
    return {rows,arc,widthOK,kept,targets,reset,calls};
  },data);
  assert.equal(result.rows.length,6);
  assert(result.rows.every(id=>id.startsWith("update.atlas_")));
  assert.match(result.arc,/Arc Control/);
  assert(result.kept && result.reset && result.widthOK);
  assert.deepEqual(result.targets,["button.atlas_wake","button.orion_wake"]);
  assert.deepEqual(result.calls,[]);
});
