// Synthetic entities only. The callback records requested actions without any HA connection.
export function nasFixture(language = "en") {
  const calls = [], items = [], devices = {}, entities = {}, states = {};
  const hass = {
    devices, entities, states, language, locale: {language}, themes: {darkMode:true},
    config: {unit_system: {temperature:"°C"}}, callWS: async () => ({}),
    callService: (...args) => calls.push(args),
  };
  const names = ["Atlas","Orion"];
  for (const [i,name] of names.entries()) {
    const k=name.toLowerCase(), root=(i?"b":"a").repeat(32);
    devices[root]={id:root,name,model:"RS2423+",sw_version:"DSM 7.2.2-72806",manufacturer:"Synology"};
    function add(domain, slug, key, value, attributes={}, device=root, platform="synology_dsm") {
      const id=domain+"."+k+"_"+slug;
      entities[id]={entity_id:id,platform,device_id:device,translation_key:key};
      states[id]={entity_id:id,state:String(value),attributes:{friendly_name:slug,...attributes}};
      return id;
    }
    const addPkg=(slug,title,installed,latest,status="off")=>add("update",slug,"package_update",status,
      {title,installed_version:installed,latest_version:latest});
    addPkg("active","Active Insight","3.0.1-100","3.0.1-100");
    addPkg("drive","Synology Drive","3.5.0-100","3.5.1-110","on");
    addPkg("photos","Synology Photos","1.7.0-100","1.7.0-100");
    addPkg("snapshot","Snapshot Replication","7.4.0-120","7.4.0-120");
    const control=addPkg("control","Arc Control","5.0.1-0",null,"unknown");
    const video=addPkg("video","Video Compute Runtime","2.0.0-0",null,"unknown");
    const update=add("update","system","update","off",{installed_version:devices[root].sw_version,latest_version:devices[root].sw_version});
    add("sensor","cpu","cpu_total_load",18,{unit_of_measurement:"%"});
    add("sensor","ram","memory_real_usage",32,{unit_of_measurement:"%"});
    add("sensor","temperature",null,37,{unit_of_measurement:"°C",device_class:"temperature"});
    add("binary_sensor","security","status","off");
    add("sensor","rx","network_down",8.6,{unit_of_measurement:"MB/s"});
    add("sensor","tx","network_up",1.3,{unit_of_measurement:"MB/s"});
    add("button","restart","reboot","unknown"); add("button","shutdown","shutdown","unknown");
    const child=(suffix,label,model)=>{const id=k+"_"+suffix;devices[id]={id,name:name+" ("+label+")",via_device_id:root,model};return id};
    const vol=child("vol","Volume 1");
    add("sensor","used","volume_percentage_used",46,{unit_of_measurement:"%"},vol);
    add("sensor","used_size","volume_size_used",5.5,{unit_of_measurement:"TiB"},vol);
    add("sensor","total","volume_size_total",12,{unit_of_measurement:"TiB"},vol);
    add("sensor","volume_status","volume_status","normal",{},vol);
    for(let n=1;n<=(i?6:4);n++){
      const d=child("disk"+n,"Drive "+n,"HDD 4 TB");
      add("sensor","disk"+n,"disk_status","normal",{},d);
      add("sensor","temp"+n,"disk_temp",35+n,{unit_of_measurement:"°C"},d);
    }
    const stamp=new Date().toISOString();
    const arc=add("sensor","arc",null,"5.0.5",{observed_at:stamp,latest_version:"5.0.5",package_installed:"5.0.1-0",package_latest:"5.0.2-0"},null,"template");
    const feed=add("sensor","offers",null,"2",{checked_at:stamp,packages:[
      {entity_id:control,version:"5.0.2-0",minimum:"7.2",maximum:""},
      {entity_id:video,version:"2.0.0-0",minimum:"7.2",maximum:""},
    ]},null,"template");
    const wake=add("button","wake","wake","unknown",{},null,"wake_on_lan");
    items.push({id:root,kind:"nas",name,platform:"synology_dsm",collapse_disks:true,
      entities:{update,arc_loader:arc,arc_control:control,community_packages_entity:feed,wake_entity:wake}});
  }
  return {hass,items,calls};
}
