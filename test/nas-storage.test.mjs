import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";
import { nasFixture } from "../scripts/fixtures/nas-storage.mjs";
import { homelabNasDetail } from "../src/homelab-panel/detail.js";
import { homelabModel } from "../src/homelab-panel/model.js";

const src = readFileSync(new URL("../custom_components/homelab_panel/frontend/modules/nas.js", import.meta.url), "utf8");
const { discover, optionsFor, NasView, packageRows, arcRows } = vm.runInNewContext(
  src.split("export const instances")[0] + "\n({discover,optionsFor,NasView,packageRows,arcRows})",
  { HTMLElement: class {}, window: { addEventListener() {} } },
);
function setup() {
  const {hass, items, calls} = nasFixture();
  const options = optionsFor(hass,"Atlas",items);
  const nas = discover(hass,"Atlas");
  const card = Object.assign(Object.create(NasView.prototype),{
    _config:{nas:"Atlas",...options}, _hass:hass, _infoOpen:true,
    _update(){}, _t:k=>k, shadowRoot:{querySelector:()=>null},
  });
  const feed = hass.states[options.community_packages_entity];
  const rows = () => packageRows(nas,hass.states,feed);
  return {hass, items, calls, options, nas, card, feed, rows};
}
test("a NAS that is off is not taken for running by the sensors chosen beside it", () => {
  const { hass, items } = nasFixture();
  const up = () => homelabModel({ items, devices: [] }, hass, {}).nas[0].up;
  assert.equal(up(), true);
  const outside = new Set(["arc_loader", "community_packages_entity", "wake_entity"].map((role) => items[0].entities[role]));
  for (const id of Object.keys(hass.states)) if (id.includes("atlas") && !outside.has(id)) hass.states[id].state = "unavailable";
  assert.equal(up(), false);
});
test("DSM wins over alphabetically earlier packages, even with localized ids", () => {
  const {hass,items,nas} = setup();
  assert.equal(nas.scalars.update,"update.atlas_system");
  assert.equal(homelabNasDetail(hass,items[0],items).scalars.update,nas.scalars.update);
  assert.equal(nas.packages.length,6);
  assert(nas.packages.every(id=>id.startsWith("update.atlas_")));
  const copy={...hass,entities:{...hass.entities}};
  delete copy.entities[nas.scalars.update];
  assert.equal(discover(copy,"Atlas").scalars.update,undefined);
  assert.equal(homelabNasDetail(copy,items[0],items).scalars.update,undefined);
});
test("community offers are fresh, unique, DSM-compatible and subordinate to native data", () => {
  const {feed,rows,hass,nas,card}=setup();
  const control=()=>rows().find(x=>x.id==="update.atlas_control");
  assert.equal(control().status,"package_candidate");
  assert.equal(rows().filter(x=>x.community).length,2);
  assert.match(card._packages(nas),/DSM \(4\)/);
  assert.match(card._packages(nas),/package_community \(2\)/);
  const attrs=feed.attributes, stamp=attrs.checked_at;
  for(const ms of [-10800001,60000]){
    attrs.checked_at=new Date(Date.now()+ms).toISOString();
    assert.equal(control().status,"unknown");
  }
  attrs.checked_at=stamp;
  const row=attrs.packages[0];
  row.minimum="7.5";assert.equal(control().community,false);
  row.minimum="7.1";row.maximum="7.2.1";assert.equal(control().community,false);
  row.maximum="";attrs.packages.push(row);assert.equal(control().community,false);
  attrs.packages.pop();
  hass.states[row.entity_id].attributes.latest_version="5.0.1-0";
  assert.equal(control().community,false);assert.equal(control().status,"up_to_date");
  hass.states[nas.scalars.update].state="unavailable";
  assert.equal(rows().filter(x=>x.community).length,0);
});
test("new package states invalidate an open view and unsafe titles stay text",()=>{
  const {card,nas,hass}=setup();
  const before=card._signature();
  const id=nas.packages[0],s=hass.states[id];
  hass.states[id]={...s,attributes:{...s.attributes,title:"<b>example</b>"}};
  assert(!before.includes(hass.states[id]));
  assert(card._signature().includes(hass.states[id]));
  card._packagesOpen=true;
  assert.match(card._packages(nas), /&lt;b&gt;example/);
  card._setInfo(false);assert(!card._packagesOpen);
});
test("Arc stays optional and stale readings and another NAS's package are rejected",()=>{
  const {nas,options,hass,items,card}=setup();
  assert.match(card._arc(nas), /Arc Loader/);
  assert.match(card._arc(nas), /5\.0\.1-0 → 5\.0\.2-0/);
  hass.states[options.arc.entity].attributes.observed_at=new Date(0).toISOString();
  assert.equal(arcRows(nas,hass.states,options.arc)[0].installed,"");
  items[0].entities.arc_control="update.orion_control";
  assert.equal(optionsFor(hass,"Atlas",items).arc.control,undefined);
  assert.equal(optionsFor(hass,"Atlas",[]).arc,undefined);
  delete items[0].entities.arc_loader;
  assert.equal(optionsFor(hass,"Atlas",items).arc,undefined);
});
test("folding leaves volumes and warnings visible, with independent per-NAS settings",()=>{
  const {card,nas,hass,items}=setup();
  assert.match(card._volumes(nas),/Volume 1/);
  hass.states["sensor.atlas_temp1"].state="62";
  assert.match(card._disks(nas),/aria-expanded="false"/);
  assert.match(card._disks(nas),/status_problem \(1\)/);
  card._disksOpen=true;
  assert.equal(card._disks(nas).split('class="disk clickable"').length-1,4);
  items[1].collapse_disks=false;
  assert(!optionsFor(hass,"Orion",items).collapse_disks);
  assert(optionsFor(hass,"Atlas",items).collapse_disks);
});
test("wake requires a selected WOL entity and a current confirmation for this NAS",async()=>{
  const {card,nas,hass,items,calls}=setup();
  const offline=()=>{for(const id of Object.values(nas.scalars))hass.states[id].state="unavailable"};
  offline();
  assert(card._hasWake(nas));
  card._confirmPower("reboot");
  assert.equal(calls.length,0);
  hass.states[nas.scalars.cpu_usage].state="3";
  card._dialog.onOk();await Promise.resolve();assert.equal(calls.length,0);
  offline();card._confirmPower("reboot");
  card._config.wake_entity="button.orion_wake";
  card._dialog.onOk();await Promise.resolve();assert.equal(calls.length,0);
  card._config.wake_entity="button.atlas_wake";card._confirmPower("reboot");card._dialog.onOk();await Promise.resolve();
  assert.equal(calls.length,1);assert.equal(calls[0][2].entity_id,"button.atlas_wake");
  items[0].entities.wake_entity="button.atlas_shutdown";
  assert.equal(optionsFor(hass,"Atlas",items).wake_entity,undefined);
});
test("a disconnected Tailscale control channel does not override live DSM metrics",()=>{
  const {card,hass,nas}=setup();
  const id="binary_sensor.demo_control";
  card._config.online_entity=id;
  hass.states[id]={state:"off",attributes:{}};
  hass.entities[id]={platform:"tailscale",translation_key:"connected_to_control"};
  assert.equal(card._powerState(nas),"online");
});
