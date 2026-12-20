// French demo and browser checks using local fixtures. Run npm run previews.
import { mkdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import {browser,makePage,ORIGIN} from "./preview-browser.mjs";
import { devices, entities, historyOf, inventory, NOW, states } from "./mock-states.mjs";
import * as pve from "./fixtures/proxmox.mjs";
import * as uptime from "./fixtures/uptime-card.mjs";
import * as cert from "./fixtures/certificate-card.mjs";
import * as ups from "./fixtures/ups-card.mjs";
import * as photos from "./fixtures/immich-card.mjs";
import * as speed from "./fixtures/speedtest-card.mjs";
import proxy from "./fixtures/proxy.json" with {type:"json"};
import * as seedbox from "./fixtures/seedbox-card.mjs";
import {adguard} from "./fixtures/dns-filter-card.mjs";
import * as box from "./fixtures/internet-box-card.mjs";
import * as router from "./fixtures/router-card.mjs";
import {setup} from "./fixtures/media.mjs";
const media=setup().hass;
const data=[seedbox,adguard,box,router,media,uptime,cert,photos.mockData(),speed.mockData(),proxy,ups];
for(const part of data) {
  Object.assign(states,part.states);Object.assign(entities,part.entities);Object.assign(devices,part.devices);
}
Object.assign(states,pve.states);
for(const [id,e] of Object.entries(entities)) if(e.device_id==="dev_ups") delete entities[id];
const hist={...historyOf(Object.keys(states)),...pve.history,...uptime.history(Object.keys(uptime.states))};
for(const id of Object.keys(ups.states)) hist[id]=ups.historyFor(id)[id];


const root = fileURLToPath(new URL("..", import.meta.url));
const folder = process.env.RENDER_DIR || root+"report/v2";
mkdirSync(folder,{recursive:true});
async function open(s) {
  const page=await makePage(s,({services:uptime.NOW,certificates:cert.NOW,power:ups.NOW,hosts:pve.NOW,proxy:Date.parse("2026-10-20T08:30:00+02:00")})[s.tab]||NOW,1.5);
  page.on("pageerror",error=>{console.error(error.message);process.exitCode=1;});
  await page.evaluate(
    async ({ media,px, s, states, inventory, entities, devices, history }) => {
      const hass = {
        states,
        entities,
        devices,
        language: "fr",
        locale: { language: "fr" },
        services:media.services,config:{time_zone:"UTC"},user: { is_admin: true },connection:{subscribeMessage:async()=>()=>{}},
        themes: { darkMode: s.theme === "dark" },
        callWS: async (msg) => (msg.type==="call_service"?{response:media.__data[msg.domain+"."+msg.service]}:msg.type === "homelab_panel/pve/inventory"?px:msg.type === "homelab_panel/inventory" ? inventory : msg.type === "history/history_during_period" ? history : { settings: inventory.settings }),
        callService: async () => { throw Error("Read-only demo"); },
      };
      const Panel = await customElements.whenDefined("homelab-panel");
      const el = new Panel();
      el.panel = { url_path: "homelab", config: { version: "2.0.1" } };
      el.route = { path: `/${s.tab}` };
      document.querySelector("#root").append(el);
      el.hass = hass;
    },
    { media,px:pve.inventory,s,states,inventory,entities,devices,history:hist },
  );
  await page.waitForTimeout(700);
  return page;
}


for (const tab of (process.argv.slice(2).length?process.argv.slice(2):"overview hosts machines snapshots containers storage services proxy certificates backups power applications network settings mobile".split(" "))) {
  const page=await open({file:tab,tab:tab==="mobile"?"services":["machines","snapshots"].includes(tab)?"hosts":tab,width:tab==="mobile"?390:1216,theme:["services","mobile","power","hosts","storage","applications"].includes(tab)?"dark":"light"});
  if(["machines","snapshots"].includes(tab)){
    const host=page.locator("hl2-proxmox-panel");
    await host.locator("#tabbtn-"+(tab==="machines"?"vms":"backups")).click({timeout:3000});
    if(tab==="machines") await host.locator("button.fold").first().click({timeout:3000});
    if(!page.url().startsWith(ORIGIN+"/") || page.url().includes("/proxmox")) throw Error("Nested navigation escaped the panel");
  }
  const result=await page.evaluate(()=>{
    const r=document.querySelector("homelab-panel").shadowRoot;
    const views=[...r.querySelectorAll("[data-live-view]")];
    return [r.querySelector("main").textContent.slice(0,90),views.map(c=>[c.tagName,c.offsetHeight,c.shadowRoot?.textContent.trim().slice(-95)]),document.body.scrollWidth]
  });
  if (await page.locator("ha-card, [data-live-card], .hl-slot summary, [class=module-error]").count()) throw Error(`Unexpected card in ${tab}`);
  if (tab==="proxy" && await page.getByText("Aucun certificat trouvé.").count()) throw Error("Missing proxy certificates");
  if (result[1].some(([,height])=>!height)) throw Error(`Empty view in ${tab}`);
  console.log(tab,result);
  if(await page.locator(".module-error").count() || result[2]>(tab==="mobile"?390:1216)) throw Error("Layout or module error "+tab);
  if(!["overview","settings"].includes(tab) && !result[1].length) throw Error("No modules "+tab);
  const height=await page.evaluate(()=>Math.ceil(document.querySelector("homelab-panel").shadowRoot.querySelector("main").getBoundingClientRect().bottom));
  await page.setViewportSize({width:tab==="mobile"?390:1216,height:Math.min(height,4600)});
  await page.screenshot({path:folder+"/"+tab+".png",clip:{x:0,y:0,width:tab==="mobile"?390:1216,height:Math.min(height,4600)},animations:"disabled"});
  if(tab==="containers"){
    await page.locator("[data-mode]").click();
    await page.locator("[data-mode]").click();
    await page.locator("homelab-docker-view").waitFor({state:"attached",timeout:2000});
    // A registry update must add Arcane alongside the existing Dockhand instance.
    await page.evaluate(()=>{
      const panel=document.querySelector("homelab-panel");
      const {entities,devices,states}=panel.hass;
      const metrics=[
        ["sensor.arc_total","arc","containers_total","1"],
        ["sensor.arc_running","arc","containers_running","1"],
        ["sensor.arc_stack","project","project_status","running"],
        ["binary_sensor.arc_app","app","container_running","on"],
        ["binary_sensor.arc_health","app","container_healthy","off"]
      ];
      const next={...entities}, values={...states};
      for(const [entity_id,device_id,translation_key,state] of metrics){
        next[entity_id]={entity_id,device_id,translation_key,platform:"arcane"};
        values[entity_id]={entity_id,state,attributes:{}};
      }
      panel.hass={...panel.hass,states:values,entities:next,devices:{...devices,
        arc:{id:"arc",name:"Arcane Lab",model:"Environment"},
        project:{id:"project",name:"Lab Stack",model:"Compose project",via_device_id:"arc"},
        app:{id:"app",name:"Lab Container",model:"Container",via_device_id:"project"}
      }};
    });
    const docker=page.locator("homelab-docker-view");
    await docker.nth(1).waitFor({state:"attached",timeout:3000});
    const arcane = docker.filter({hasText:"Lab Container"});
    if(await arcane.count()!==1 || !(await arcane.evaluate(el=>el.shadowRoot.textContent)).includes("Lab Stack")) throw Error("Arcane discovery failed");
  }
  await page.close();
}
await browser.close();
