// ── Phones: the header ──
// Home Assistant keeps a page clear of the screen's edges (the status bar, a camera or a status capsule at the side) by
// padding around the panel. The header, the tabs and the folded bar are drawn up to the edges all the same, as on the
// dashboards, their content staying clear: the padding is measured on the element around the panel and handed to the
// styles as `--ph-t`, `--ph-r`, `--ph-l` (all 0 where there is none). `phone_header: tall` gives phones a 118 px
// header, the scene under the title and the buttons (`ph-tall` on the panel).
export const HOMELAB_PHONE_MAX = 600;

/** The room around the panel and the header's size, measured before a render: { left, right, top, width, tall }. */
export const homelabPhone = (host, choice) => {
  const around = host.parentElement;
  const style = around && typeof getComputedStyle === "function" ? getComputedStyle(around) : null;
  const px = (side) => Math.max(0, Math.round(Number.parseFloat(style?.[`padding${side}`]) || 0));
  const box = { left: px("Left"), right: px("Right"), top: px("Top") };
  const inner = host.clientWidth || 0;
  const tall = choice === "tall" && inner > 0 && inner < HOMELAB_PHONE_MAX;
  for (const [name, value] of [["t", box.top], ["r", box.right], ["l", box.left]]) host.style?.setProperty?.(`--ph-${name}`, `${value}px`);
  host.toggleAttribute?.("ph-tall", tall);
  return { ...box, width: (inner || 1216) + box.left + box.right, tall };
};

export const HOMELAB_PHONE_CSS = `
.wrap { box-shadow:var(--ph-r,0px) 0 0 0 var(--hl-bg), calc(-1 * var(--ph-l,0px)) 0 0 0 var(--hl-bg); }
:host([theme-background]) .wrap { box-shadow:none; }
/* the scene's sky (HOMELAB_SKY), carried on above it */
.banner { background:#E2F3F5; }
.night .banner { background:#16263A; }
.banner { height:calc(90px + var(--ph-t,0px)); margin:calc(-1 * var(--ph-t,0px)) calc(-1 * var(--ph-r,0px)) 0 calc(-1 * var(--ph-l,0px)); }
.banner .scene { inset:auto 0 0; }
.htext { top:var(--ph-t,0px); left:calc(16px + var(--ph-l,0px)); right:calc(72px + var(--ph-r,0px)); }
.hbtn { top:calc(26px + var(--ph-t,0px)); right:calc(14px + var(--ph-r,0px)); }
:host([ph-tall]) .banner { height:calc(118px + var(--ph-t,0px)); }
:host([ph-tall]) .banner .scene { height:58px; }
:host([ph-tall]) .htext { bottom:48px; }
:host([ph-tall]) .hbtn { top:calc(16px + var(--ph-t,0px)); }
/* A see-through border at the sides: the row's background runs under it, no tab does. */
.tabs, .pf-fold { margin-inline:calc(-1 * var(--ph-l,0px)) calc(-1 * var(--ph-r,0px)); border-inline:0 solid transparent;
  border-left-width:var(--ph-l,0px); border-right-width:var(--ph-r,0px); }
.pf-fold { padding-top:var(--ph-t,0px); }
`;
