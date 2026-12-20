// The panel's stylesheet: the ha-* charter (illustrated 90 px header, pill tabs, borderless tiles with a soft shadow,
// big numbers, no filled buttons), the theme's colours, a night palette with a dark theme. No subgrid, no :has():
// WebKit draws it as Chromium does.
export const HOMELAB_STYLE = `
:host { display:block; min-height:100vh; }
.wrap { --hl-bg:#F2F8F9; --hl-card:var(--card-background-color,#fff); --hl-text:var(--primary-text-color,#1f2328);
  --hl-muted:var(--secondary-text-color,#5b6470); --hl-tile:#F4F6F8; --hl-line:rgba(31,35,40,.08);
  --hl-accent:#0A7680; --hl-accent-soft:rgba(14,154,167,.12); --hl-ok:#1E7F52; --hl-warn:#A35F00; --hl-crit:#C62828;
  --hl-ok-soft:#E5F4EC; --hl-warn-soft:#FFF3E0; --hl-crit-soft:#FDECEC; --hl-shadow:0 1px 2px rgba(31,35,40,.05),0 6px 18px rgba(14,154,167,.07);
  min-height:100vh; background:var(--hl-bg); color:var(--hl-text); font-family:var(--ha-font-family-body,Roboto,"Segoe UI",Helvetica,Arial,sans-serif);
  font-size:14px; -webkit-font-smoothing:antialiased; }
.wrap.night { --hl-bg:var(--primary-background-color,#111418); --hl-tile:rgba(255,255,255,.05); --hl-line:rgba(255,255,255,.08);
  --hl-accent:#4FD0DA; --hl-accent-soft:rgba(79,208,218,.14); --hl-ok:#5FD39B; --hl-warn:#F5B451; --hl-crit:#F58A8A;
  --hl-ok-soft:rgba(95,211,155,.12); --hl-warn-soft:rgba(245,180,81,.12); --hl-crit-soft:rgba(245,138,138,.12); --hl-shadow:0 1px 2px rgba(0,0,0,.3); }
/* a theme that paints a page background behind every page (ha-panel-background): let it show */
:host([theme-background]) .wrap { background:transparent; }
button { font:inherit; color:inherit; cursor:pointer; }
.banner { position:relative; height:90px; overflow:hidden; }
.banner .scene { position:absolute; inset:0; width:100%; height:90px; display:block; }
.htext ha-menu-button { flex:none; color:inherit; margin-right:-4px; }
.htext { position:absolute; left:16px; top:0; bottom:10px; right:72px; display:flex; align-items:center; gap:12px; min-width:0; }
.hicon { width:44px; height:44px; border-radius:50%; background:#fff; display:grid; place-items:center; flex-shrink:0;
  box-shadow:0 2px 8px rgba(14,154,167,.22); color:#0A7680; }
.hicon svg { width:22px; height:22px; }
.htitle { min-width:0; }
.htitle .n { font-size:20px; font-weight:800; letter-spacing:-.01em; color:#1f2328; }
.htitle .s { font-size:13px; color:#3f5560; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
.night .htitle .n { color:#fff; } .night .htitle .s { color:rgba(255,255,255,.75); }
.hbtn { position:absolute; right:14px; top:26px; width:38px; height:38px; border-radius:50%; border:0; background:#fff;
  box-shadow:0 1px 4px rgba(31,35,40,.15); display:grid; place-items:center; color:#3f5560; }
.hbtn svg { width:18px; height:18px; }
.pill { display:inline-flex; align-items:center; gap:6px; font-size:12px; font-weight:700; border-radius:999px; padding:4px 10px;
  background:#fff; white-space:nowrap; flex-shrink:0; box-shadow:0 1px 4px rgba(31,35,40,.1); }
.pill i { width:8px; height:8px; border-radius:50%; background:currentColor; }
.pill.ok { color:#1E7F52; } .pill.warn { color:#A35F00; } .pill.crit { color:#C62828; } .pill.na { color:#6b737d; }
.hl-modules,.hl-slot { display:grid; grid-template-columns:minmax(0,1fr); gap:0; }
.hl-slot { min-width:0; }
.hl-slot > * { display:block; min-width:0; padding-block:8px 18px; }
.hl-slot > * + *, .hl-slot + .hl-slot { border-top:1px solid var(--hl-line); }
.hl-slot a { color:var(--hl-accent); font-weight:600; }
.hl-mode { display:flex; justify-content:flex-end; margin-bottom:4px; }
main { --hl-tile:transparent; }
main .card { background:transparent; box-shadow:none; border-radius:0; padding:16px 0; }
main .card h3 { font-size:17px; }
main .ovcol > * + *,main .grid > * + * { border-top:1px solid var(--hl-line); }
main .ovgrid { gap:32px; }
main .plan { border-bottom:1px solid var(--hl-line); }
main .row,main .svc,main .tile,main .pnode,main .gauge,main .count { border-radius:0; }
main .row,main .svc { border-bottom:1px solid var(--hl-line); }
main .svcs { display:grid; grid-template-columns:repeat(auto-fit,minmax(min(210px,100%),1fr)); gap:0 12px; }
main .svc { padding:10px 0; }
main .pnode.on { box-shadow:inset 0 -2px var(--hl-accent); }
.wrap main { max-width:1280px; padding-inline:clamp(14px,3vw,40px); }
.tabs { display:flex; gap:6px; padding:10px 16px; background:var(--hl-card); border-bottom:1px solid var(--hl-line); overflow-x:auto; scrollbar-width:none; }
/* Tabs (ha-* charter): grey text without an outline, the active one underlined in the accent colour. */
.tabs button { border:0; border-bottom:2px solid transparent; background:transparent; border-radius:0; padding:8px 4px 6px; margin:0 6px; font-size:13.5px; font-weight:500; color:var(--hl-muted); white-space:nowrap; min-height:36px; }
.tabs button:hover { color:var(--hl-text); }
.tabs button.on { color:var(--hl-text); font-weight:700; border-bottom-color:var(--hl-accent); }
main { padding:18px 16px 32px; max-width:1400px; margin:0 auto; box-sizing:border-box; }
.grid { display:grid; gap:14px; }
.kpis { display:grid; grid-template-columns:repeat(auto-fit,minmax(190px,1fr)); gap:12px; margin-bottom:14px; }
.cols { display:grid; grid-template-columns:repeat(auto-fit,minmax(300px,1fr)); gap:14px; align-items:start; }
.card { background:var(--hl-card); border-radius:20px; box-shadow:var(--hl-shadow); padding:16px; box-sizing:border-box; min-width:0; }
.card.tight { padding:10px 10px 12px; }
.card h3 { margin:0 0 12px; font-size:15px; font-weight:700; display:flex; align-items:center; justify-content:space-between; gap:8px; }
.card h3 small { font-size:12px; font-weight:500; color:var(--hl-muted); }
.art { height:66px; border-radius:14px; background:var(--hl-tile); overflow:hidden; display:flex; align-items:flex-end; justify-content:center; gap:10px; padding:6px 8px 8px; box-sizing:border-box; margin-bottom:10px; }
.art.scene-art { padding:0; justify-content:flex-end; }
.art svg { display:block; max-height:100%; }
.k { font-size:12px; color:var(--hl-muted); }
.big { font-size:26px; font-weight:800; letter-spacing:-.02em; line-height:1.15; font-variant-numeric:tabular-nums; }
.sub { font-size:12px; font-weight:600; }
.ok { color:var(--hl-ok); } .warn { color:var(--hl-warn); } .crit { color:var(--hl-crit); } .muted { color:var(--hl-muted); }
.nasn { display:flex; flex-direction:column; min-width:0; }
.nasn > * { overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
.nasn .muted { font-size:12px; }
.rows { display:flex; flex-direction:column; gap:8px; }
.row { display:flex; align-items:center; gap:10px; background:var(--hl-tile); border-radius:10px; padding:9px 12px; font-size:13px; min-width:0; }
.row.bad { background:var(--hl-crit-soft); } .row.mid { background:var(--hl-warn-soft); }
.row .grow { flex:1; min-width:0; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
.row .end { margin-left:auto; text-align:right; white-space:nowrap; font-size:12.5px; }
.dot { width:8px; height:8px; border-radius:50%; flex-shrink:0; background:var(--hl-muted); }
.dot.ok { background:var(--hl-ok); } .dot.warn { background:var(--hl-warn); } .dot.crit { background:var(--hl-crit); }
.bar { display:block; height:8px; border-radius:4px; background:var(--hl-line); overflow:hidden; }
.bar i { display:block; height:100%; border-radius:4px; background:var(--hl-accent); }
.bar.warn i { background:var(--hl-warn); } .bar.crit i { background:var(--hl-crit); } .bar.ok i { background:#0E9AA7; }
.meter { display:grid; grid-template-columns:auto 1fr auto; align-items:center; gap:8px; font-size:12.5px; }
.pair { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:8px; }
.tile { background:var(--hl-tile); border-radius:10px; padding:9px; font-size:12px; min-width:0; }
.tile b { display:block; font-size:15px; margin-top:2px; }
/* No filled button (ha-* charter): an outline on a see-through face; the main action outlined in the accent colour, a
   risky one in red, an update to review in amber. */
.btn { border:1px solid color-mix(in srgb, var(--hl-text) 18%, transparent); background:transparent; color:var(--hl-text); border-radius:18px; padding:5px 12px; font-size:13px; font-weight:500; min-height:32px; box-sizing:border-box; }
.btn:hover:not(:disabled) { background:color-mix(in srgb, var(--hl-accent) 8%, transparent); border-color:color-mix(in srgb, var(--hl-accent) 40%, transparent); }
.btn.danger { color:color-mix(in srgb, var(--hl-crit) 40%, var(--hl-text)); border-color:color-mix(in srgb, var(--hl-crit) 60%, transparent); }
.btn.danger:hover:not(:disabled) { background:color-mix(in srgb, var(--hl-crit) 8%, transparent); border-color:color-mix(in srgb, var(--hl-crit) 40%, transparent); }
.btn.accent { color:color-mix(in srgb, var(--hl-accent) 40%, var(--hl-text)); border-color:color-mix(in srgb, var(--hl-accent) 60%, transparent); }
table { width:100%; border-collapse:collapse; font-size:13px; }
th { text-align:left; font-size:11.5px; color:var(--hl-muted); font-weight:600; text-transform:uppercase; letter-spacing:.04em; padding:8px 10px; border-bottom:1px solid var(--hl-line); }
td { padding:9px 10px; border-bottom:1px solid var(--hl-line); }
tr:last-child td { border-bottom:0; }
.scroll { overflow-x:auto; }
.filters { display:flex; gap:8px; flex-wrap:wrap; margin-bottom:12px; }
.filters button { border:1px solid color-mix(in srgb, var(--hl-text) 18%, transparent); background:transparent; border-radius:18px; padding:5px 12px; font-size:13px; font-weight:500; min-height:32px; box-sizing:border-box; color:var(--hl-text); }
.filters button:hover { background:color-mix(in srgb, var(--hl-accent) 8%, transparent); border-color:color-mix(in srgb, var(--hl-accent) 40%, transparent); }
.filters button.on { color:color-mix(in srgb, var(--hl-accent) 40%, var(--hl-text)); border-color:color-mix(in srgb, var(--hl-accent) 60%, transparent); }
.empty { padding:28px 16px; text-align:center; color:var(--hl-muted); }
.set { display:flex; align-items:center; justify-content:space-between; gap:12px; padding:9px 0; border-bottom:1px solid var(--hl-line); font-size:13.5px; }
.set:last-child { border-bottom:0; }
.set input[type=text], .set select { min-width:0; max-width:52%; padding:6px; border-radius:8px; border:1px solid var(--hl-line); background:var(--hl-card); color:var(--hl-text); }
.set input[type=number] { width:64px; font:inherit; padding:4px 6px; border-radius:8px; border:1px solid var(--hl-line); background:var(--hl-card); color:var(--hl-text); }
.set input[type=checkbox] { width:18px; height:18px; accent-color:#0E9AA7; }
/* The confirmation at the top, not centred (ha-* charter). */
.modal { position:fixed; inset:0; background:rgba(0,0,0,.35); display:grid; place-items:start center; padding-top:72px; box-sizing:border-box; z-index:10; }
.modal .card { width:min(360px,90vw); }
.modal .acts { display:flex; justify-content:flex-end; gap:8px; margin-top:14px; }
/* Settings › Devices: the list and the selected device side by side, stacked on a narrow screen */
.devs .dgrid { display:flex; flex-wrap:wrap; gap:16px; align-items:flex-start; }
.devs .dlist { flex:1 1 280px; min-width:0; display:flex; flex-direction:column; gap:4px; }
.devs .dlist .chips { margin-bottom:8px; }
.devs .drows { display:flex; flex-direction:column; gap:2px; max-height:560px; overflow-y:auto; }
.devs .ddetail { flex:999 1 380px; min-width:0; border-left:1px solid var(--hl-line); padding-left:16px; display:flex; flex-direction:column; gap:12px; }
.chip.on { color:color-mix(in srgb, var(--hl-accent) 40%, var(--hl-text)); border-color:color-mix(in srgb, var(--hl-accent) 60%, transparent); }
.chip.accent { color:var(--hl-accent); border-color:color-mix(in srgb, var(--hl-accent) 45%, transparent); }
button.chip { cursor:pointer; min-height:28px; }
.drow { display:flex; align-items:center; gap:10px; text-align:left; border:0; background:transparent; border-radius:10px; padding:8px 10px; min-height:44px; }
.drow:hover { background:var(--hl-tile); }
.drow.on { background:var(--hl-accent-soft); box-shadow:inset 0 0 0 1.5px var(--hl-accent); }
.drow.off { opacity:.55; }
.ddot { width:9px; height:9px; border-radius:50%; background:var(--hl-ok); flex:none; }
.drow.off .ddot { background:var(--hl-muted); }
.dname { flex:1; min-width:0; display:flex; flex-direction:column; }
.dname b, .dname .k { white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
.dhead { display:flex; align-items:center; justify-content:space-between; gap:12px; flex-wrap:wrap; }
.dtitle { font-size:16px; }
.dshow { border:0; padding:0; gap:10px; }
.dsub { font-size:13px; font-weight:700; }
.dfields { display:grid; grid-template-columns:minmax(0,1fr) auto; gap:8px 10px; align-items:end; }
.dfield { display:flex; flex-direction:column; gap:4px; min-width:0; }
.dfield input, .dfield select { font:inherit; font-size:13px; padding:7px 10px; border-radius:10px; border:1px solid var(--hl-line); background:var(--hl-card); color:var(--hl-text); min-width:0; }
.dfield input.chosen { border-color:var(--hl-accent); box-shadow:0 0 0 1px var(--hl-accent); }
.dfield input.bad { border-color:var(--hl-crit); box-shadow:0 0 0 1px var(--hl-crit); }
.dfoot { display:flex; align-items:center; justify-content:flex-end; gap:10px; }
.dfoot .k { flex:1; }
.dhint { padding:18px 0; }
@media (max-width: 760px) { .devs .ddetail { border-left:0; padding-left:0; border-top:1px solid var(--hl-line); padding-top:12px; } }
.chips { display:inline-flex; flex-wrap:wrap; gap:6px; align-items:center; }
.chip { display:inline-flex; align-items:center; border:1px solid var(--hl-line); background:transparent; border-radius:999px; padding:2px 9px; font-size:11.5px; font-weight:600; color:var(--hl-muted); white-space:nowrap; max-width:100%; overflow:hidden; text-overflow:ellipsis; }
.chip.ok { color:var(--hl-ok); border-color:color-mix(in srgb, var(--hl-ok) 40%, transparent); }
.chip.warn { color:var(--hl-warn); border-color:color-mix(in srgb, var(--hl-warn) 45%, transparent); }
.chip.crit { color:var(--hl-crit); border-color:color-mix(in srgb, var(--hl-crit) 45%, transparent); }
.card .pill { box-shadow:none; background:var(--hl-tile); }
.nashead { display:flex; align-items:center; gap:14px; margin-bottom:14px; }
.naspic { width:120px; height:72px; flex-shrink:0; border-radius:14px; background:var(--hl-tile); display:flex; align-items:flex-end; justify-content:center; padding:4px 6px 8px; box-sizing:border-box; }
.naspic svg { max-width:100%; display:block; }
.nast { flex:1; min-width:0; }
.nast h3 { margin-bottom:6px; justify-content:flex-start; flex-wrap:wrap; }
.nashead .acts { display:flex; gap:8px; flex-wrap:wrap; justify-content:flex-end; }
.card h3 .chips { font-weight:500; }
.gauges { display:grid; grid-template-columns:repeat(auto-fit,minmax(140px,1fr)); gap:10px; }
.gauge { position:relative; overflow:hidden; text-align:left; border:0; background:var(--hl-tile); border-radius:10px; padding:10px 12px 11px; min-height:74px; display:flex; flex-direction:column; justify-content:flex-end; gap:1px; color:inherit; }
.gauge[disabled] { cursor:default; }
.gauge > * { position:relative; }
.gauge .spark { position:absolute; inset:0; width:100%; height:100%; }
.spark polyline { fill:none; stroke:var(--hl-accent); stroke-width:1.4; vector-effect:non-scaling-stroke; opacity:.55; }
.spark polygon { fill:var(--hl-accent); opacity:.08; stroke:none; }
.gauge.warn .spark polyline, .gauge.warn .spark polygon { stroke:var(--hl-warn); fill:var(--hl-warn); }
.gauge.crit .spark polyline, .gauge.crit .spark polygon { stroke:var(--hl-crit); fill:var(--hl-crit); }
.gauge .spark polyline { fill:none; }
.gauge .gl { font-size:12px; color:var(--hl-muted); }
.gauge b { font-size:20px; font-weight:800; letter-spacing:-.01em; font-variant-numeric:tabular-nums; }
.gauge.warn b { color:var(--hl-warn); } .gauge.crit b { color:var(--hl-crit); }
.gauge .gs { font-size:11.5px; color:var(--hl-muted); }
.sect { margin:16px 0 8px; font-weight:600; text-transform:uppercase; letter-spacing:.04em; font-size:11.5px; }
.vol { background:var(--hl-tile); border-radius:10px; padding:10px 12px; display:grid; gap:6px; font-size:13px; }
.vh, .vf { display:flex; justify-content:space-between; align-items:center; gap:8px; flex-wrap:wrap; }
.vf { font-size:12px; }
.disks { display:grid; grid-template-columns:repeat(auto-fill,minmax(220px,1fr)); gap:8px; }
.disk { background:var(--hl-tile); border-radius:10px; padding:10px 12px; font-size:12px; display:grid; gap:3px; min-width:0; }
.disk.bad { background:var(--hl-crit-soft); } .disk.mid { background:var(--hl-warn-soft); }
.disk .muted { overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
.df { display:flex; justify-content:space-between; gap:8px; align-items:baseline; }
.dh { display:flex; align-items:center; gap:8px; font-size:13px; }
.dh b { flex:1; min-width:0; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
.counts { display:grid; grid-template-columns:repeat(auto-fit,minmax(110px,1fr)); gap:8px; margin-top:10px; }
.count { border:0; background:var(--hl-tile); border-radius:10px; padding:8px 12px; text-align:left; display:flex; flex-direction:column; color:inherit; }
.count b { font-size:17px; font-weight:800; } .count span { font-size:12px; color:var(--hl-muted); }
.count.warn b { color:var(--hl-warn); }
.ctr { display:flex; align-items:center; gap:10px; background:var(--hl-tile); border-radius:10px; padding:8px 12px; font-size:13px; min-width:0; }
.ctr.bad { background:var(--hl-crit-soft); } .ctr.mid { background:var(--hl-warn-soft); }
.ctr .grow { flex:1; min-width:0; }
.ctn { display:flex; align-items:center; gap:6px; min-width:0; }
.ctn b { overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
.ctd { font-size:12px; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
.ctu { font-size:12px; white-space:nowrap; }
.ctb { display:flex; gap:6px; flex-shrink:0; }
.cttools { display:flex; gap:10px; align-items:center; flex-wrap:wrap; margin-bottom:10px; }
.cttools .filters { margin:0; }
.search { font:inherit; font-size:13px; border:1px solid var(--hl-line); border-radius:999px; padding:6px 14px; min-height:32px; background:var(--hl-card); color:var(--hl-text); min-width:200px; flex:1; max-width:320px; }
.btn.warn { color:color-mix(in srgb, var(--hl-warn) 40%, var(--hl-text)); border-color:color-mix(in srgb, var(--hl-warn) 60%, transparent); }
.btn.ghost { border-color:transparent; color:var(--hl-muted); }
.btn.ghost:hover:not(:disabled) { color:var(--hl-text); background:transparent; border-color:color-mix(in srgb, var(--hl-text) 18%, transparent); }
.btn.xs { min-height:26px; padding:2px 9px; font-size:12px; }
.row.ignored { opacity:.62; }
.row.ignfoot { justify-content:flex-end; padding-top:0; padding-bottom:0; }
.bkk { grid-template-columns:repeat(auto-fit,minmax(140px,1fr)); }
.bkk .tile b { font-size:18px; }
.bkr { display:flex; align-items:center; gap:12px; background:var(--hl-tile); border-radius:10px; padding:8px 12px; font-size:13px; min-width:0; }
.bkr.bad { background:var(--hl-crit-soft); } .bkr.mid { background:var(--hl-warn-soft); }
.bkr .grow { flex:1; min-width:0; }
.bkring-b { border:0; background:transparent; padding:0; width:44px; height:44px; flex-shrink:0; display:grid; place-items:center; }
.bkring { width:44px; height:44px; }
.bkring circle { fill:none; stroke-width:4; }
.bkring .bg { stroke:var(--hl-line); }
.bkring .fg { stroke:var(--hl-ok); stroke-linecap:round; }
.bkring.warn .fg { stroke:var(--hl-warn); } .bkring.crit .fg { stroke:var(--hl-crit); }
.bkspin { width:32px; height:32px; border-radius:50%; border:4px solid var(--hl-line); border-top-color:var(--hl-accent); animation:hlspin 1s linear infinite; box-sizing:border-box; }
@keyframes hlspin { to { transform:rotate(360deg); } }
@media (prefers-reduced-motion:reduce) { .bkspin { animation:none; } }
.plan { margin-bottom:14px; padding:14px; }
.pnodes { display:flex; align-items:stretch; gap:0; flex-wrap:wrap; row-gap:12px; }
.pnode { flex:1 1 150px; min-width:140px; border:0; background:var(--hl-tile); border-radius:10px; padding:10px 10px 12px; display:flex; flex-direction:column; align-items:center; gap:3px; color:inherit; text-align:center; }
.pnode:hover { background:var(--hl-accent-soft); }
/* The tile whose card is open under the plan (#43, #44), and that card: kept clear of the folded top bar when scrolled to */
.pnode.on { background:var(--hl-accent-soft); box-shadow:inset 0 0 0 2px var(--hl-accent); }
.pdetail { scroll-margin-top:96px; scroll-margin-bottom:16px; }
.pdetail h3 { justify-content:flex-start; flex-wrap:wrap; }
.pdacts { margin-left:auto; display:flex; gap:6px; align-items:center; }
.pdpic { display:flex; width:30px; height:30px; align-items:flex-end; justify-content:center; }
.pdpic svg { max-height:30px; width:auto; }
.pdetail .gauges { margin-bottom:10px; }
button.row { border:0; width:100%; text-align:left; color:inherit; font:inherit; font-size:13px; cursor:pointer; }
button.row:hover { background:var(--hl-accent-soft); }
.ppic { height:70px; width:100%; display:flex; align-items:flex-end; justify-content:center; margin-bottom:4px; }
.ppic svg { max-width:100%; display:block; }
.pwhale { display:block; width:150px; max-width:100%; height:62px; overflow:hidden; border-radius:10px; }
.pwhale svg { width:100%; height:100%; }
.penv { position:relative; display:inline-flex; align-items:flex-end; justify-content:center; height:66px; }
.phass { width:62px; height:62px; border-radius:16px; background:#fff; display:grid; place-items:center; box-shadow:0 1px 3px rgba(0,0,0,.18); }
.phass svg { width:44px; height:44px; }
.pbadge { position:absolute; right:-12px; bottom:-4px; width:28px; height:28px; border-radius:50%; background:#fff; display:grid; place-items:center; box-shadow:0 1px 3px rgba(0,0,0,.25); }
.pbadge svg { width:20px; height:20px; }
.pnode b { font-size:13.5px; max-width:100%; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
.pnode .pl { font-size:12px; color:var(--hl-muted); max-width:100%; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
.pnode .chip { margin-top:5px; }
.plink { align-self:center; flex:0 0 18px; height:3px; background:repeating-linear-gradient(90deg,var(--hl-accent) 0 5px,transparent 5px 9px); opacity:.8; }
.ovgrid { display:grid; grid-template-columns:minmax(0,1.25fr) minmax(0,1fr); gap:14px; align-items:start; }
.ovcol { display:grid; gap:14px; min-width:0; }
.svcs { display:grid; grid-template-columns:repeat(auto-fill,minmax(150px,1fr)); gap:6px; }
.svc { display:flex; align-items:center; gap:7px; background:var(--hl-tile); border-radius:10px; padding:7px 10px; font-size:12.5px; min-width:0; }
.svc span:last-child { overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
.svc.bad { background:var(--hl-crit-soft); }
@media (max-width:980px) { .ovgrid { grid-template-columns:minmax(0,1fr); } .plink { display:none; } .pnodes { gap:10px; } }
@media (max-width:760px) { .ctu { display:none; } .nashead { flex-wrap:wrap; } }
@media (max-width:600px) { .htitle .s { display:none; } main { padding:12px 10px 24px; } .kpis { grid-template-columns:repeat(2,minmax(0,1fr)); } }
`;
