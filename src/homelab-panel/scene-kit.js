// What the header's scenes are drawn with (scenes-rooms.js, scenes-outdoors.js): shapes, skies, walls, floors and the
// small things several of them share. One kit per drawing: it knows the theme and how far the picture runs, and
// numbers its gradients so that none is shared with another drawing of the panel.
import { homelabEsc } from "./core.js";
import { homelabNasSvg, homelabUid } from "./drawings.js";

const homelabN1 = (v) => +(+v).toFixed(1);

/** `N`: night; `L` and `R`: where the picture starts and ends, the scenes being drawn between 0 and 1216. */
export const homelabSceneKit = (N, L, R) => {
  let count = 0;
  const id = () => `sc${++count}`;
  // Shapes
  const r = (x, y, w, h, f, rx = 0, e = "") => `<rect x="${homelabN1(x)}" y="${homelabN1(y)}" width="${homelabN1(w)}" height="${homelabN1(h)}" fill="${f}"${rx ? ` rx="${rx}"` : ""} ${e}/>`;
  const ci = (x, y, q, f, e = "") => `<circle cx="${homelabN1(x)}" cy="${homelabN1(y)}" r="${q}" fill="${f}" ${e}/>`;
  const el = (x, y, a, b, f, e = "") => `<ellipse cx="${homelabN1(x)}" cy="${homelabN1(y)}" rx="${homelabN1(a)}" ry="${b}" fill="${f}" ${e}/>`;
  const p = (d, f, e = "") => `<path d="${d}" fill="${f}" ${e}/>`;
  const l = (d, s, w = 1, e = "") => `<path d="${d}" fill="none" stroke="${s}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${e}/>`;
  const g = (x, y, c, s = 1, e = "") => `<g transform="translate(${homelabN1(x)} ${homelabN1(y)})${s !== 1 ? ` scale(${s})` : ""}" ${e}>${c}</g>`;
  const t = (x, y, s, f, z = 6) => `<text x="${homelabN1(x)}" y="${homelabN1(y)}" font-size="${z}" font-weight="700" fill="${f}" text-anchor="middle">${s}</text>`;
  /** `draw` filled with a gradient from `a` to `b`, downwards or (`across`) to the right. */
  const G = (a, b, draw, across = 0) => {
    const i = id();
    return `<defs><linearGradient id="${i}" x1="0" y1="0" x2="${across ? 1 : 0}" y2="${across ? 0 : 1}"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs>${draw(`url(#${i})`)}`;
  };
  const glow = (x, y, q, c, o = 0.5) => {
    const i = id();
    return `<defs><radialGradient id="${i}"><stop offset="0" stop-color="${c}" stop-opacity="${o}"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></radialGradient></defs>${ci(x, y, q, `url(#${i})`)}`;
  };
  /** `c` appearing from left to right between `a` and `b`: nothing of it under the title. */
  const fade = (c, a = 440, b = 600) => {
    const i = id();
    return `<defs><linearGradient id="${i}g" gradientUnits="userSpaceOnUse" x1="${homelabN1(a)}" x2="${homelabN1(b)}" y1="0" y2="0"><stop offset="0" stop-color="#000"/><stop offset="1" stop-color="#fff"/></linearGradient><mask id="${i}" maskUnits="userSpaceOnUse" x="${homelabN1(L)}" y="-5" width="${homelabN1(R - L)}" height="100"><rect x="${homelabN1(L)}" y="-5" width="${homelabN1(R - L)}" height="100" fill="url(#${i}g)"/></mask></defs><g mask="url(#${i})">${c}</g>`;
  };
  /** A drawing of drawings.js, standing on the bottom of its box. */
  const place = (svg, x, y, w, h) => homelabUid(svg, id()).replace(/^<svg\b/, `<svg x="${homelabN1(x)}" y="${homelabN1(y)}" width="${homelabN1(w)}" height="${homelabN1(h)}" preserveAspectRatio="xMidYMax meet"`);
  /** A NAS from its model and the size it takes: at most `h` high and `w` wide. */
  const nasBox = (nas, h, w) => {
    const svg = homelabNasSvg(nas.model, nas.brand);
    const vb = svg.match(/viewBox="0 0 ([\d.]+) ([\d.]+)"/);
    const ratio = vb ? +vb[1] / +vb[2] : 1.4;
    const wide = Math.min(w, h * ratio);
    return { svg, w: wide, h: wide / ratio };
  };
  // Skies and grounds, as wide as the picture
  const stars = () =>
    [0.06, 0.14, 0.23, 0.31, 0.4, 0.46, 0.53, 0.61, 0.68, 0.75, 0.83, 0.9, 0.96].map((f, i) => ci(L + (R - L) * f, 7 + ((i * 19) % 34), i % 3 ? 0.8 : 1.3, "#fff", `opacity=".85"${i % 3 ? "" : ' class="bl"'}`)).join("");
  const wall = (a, b, na, nb) => G(N ? na : a, N ? nb : b, (u) => r(L, 0, R - L, 82, u));
  const sky = (a, b, na = "#0f1c33", nb = "#28456a") => wall(a, b, na, nb) + (N ? stars() : "");
  const span = (c) => `<g transform="translate(${homelabN1(L)} 0) scale(${((R - L) / 1216).toFixed(4)} 1)">${c}</g>`;
  const hills = (far, near) => span(p("M0 66Q180 46 380 60T760 54T1216 50V82H0Z", far) + p("M0 75Q240 62 470 71T900 66T1216 68V82H0Z", near));
  const floor = (a, b, seam) => {
    const from = Math.floor(L / 48);
    const joints = Array.from({ length: Math.ceil((R - L) / 48) + 1 }, (_, i) => `M${(from + i) * 48 + (i % 2) * 9} 81.5v8`).join("");
    return G(a, b, (u) => r(L, 80, R - L, 10, u)) + r(L, 80, R - L, 1, "#fff", 0, 'opacity=".28"') + l(`${joints}M${homelabN1(L)} 85.6H${homelabN1(R)}`, seam, 0.7, `opacity="${seam === "#fff" ? 0.32 : 0.55}"`);
  };
  const road = (a, b, y, dashes) =>
    G(a, b, (u) => r(L, 79, R - L, 11, u)) + l(`M${homelabN1(L)} ${y}H${homelabN1(R)}`, "#fff", 1.5, `stroke-dasharray="${dashes}" opacity=".85"`) + r(L, 79, R - L, 1, "#fff", 0, 'opacity=".3"');
  const cloud = (x, y, s) =>
    g(x, y, `<g class="dr">${G(N ? "#4a5f7c" : "#ffffff", N ? "#2c3f5a" : "#d5e6f3", (u) => `<g fill="${u}"><circle cx="-17" r="7.5"/><circle cx="-8" cy="-6" r="9.5"/><circle cx="5" cy="-8" r="11"/><circle cx="17" cy="-2" r="8.5"/><rect x="-25" y="-2" width="51" height="10" rx="5"/></g>`)}</g>`, s);
  const sun = (x, y, q = 11) => glow(x, y, q * 3.4, "#ffd65a", 0.6) + G("#ffe27a", "#ffb01f", (u) => ci(x, y, q, u));
  const moon = (x, y) => glow(x, y, 34, "#f4e7c4", 0.35) + ci(x, y, 10.5, "#f4e7c4") + ci(x - 3, y - 3, 2, "#dccfa8") + ci(x + 4, y + 2, 2.6, "#dccfa8") + ci(x - 1, y + 5, 1.4, "#dccfa8");
  // Things
  const tree = (x, y, s) =>
    g(x, y, r(-1.8, -12, 3.6, 12, N ? "#4d3a2c" : "#8a5f3c", 1) + G(N ? "#3c6a55" : "#8fd08d", N ? "#23453a" : "#4b9a63", (u) => ci(0, -22, 11, u) + ci(-7, -15, 7.5, u) + ci(7, -15, 7.5, u)) + ci(-3, -26, 3, "#fff", 'opacity=".18"'), s);
  const pot = (x, y, s = 1) =>
    g(x, y, p("M0 -12C-9 -14 -12 -21 -11 -26C-4 -24 0 -19 0 -12Z", "#4c9f68") + p("M0 -12C9 -15 11 -22 10 -29C3 -26 -1 -20 0 -12Z", "#67b87f") + p("M0 -11C-3 -20 -2 -29 1 -34C5 -28 4 -19 0 -11Z", "#3d8757") + p("M-8 -12H8L6 0H-6Z", "#d98a5c") + r(-9, -13, 18, 3.6, "#c5764a", 1), s);
  const led = (x, y, c, blink) => ci(x, y, 1.1, c, blink ? 'class="bl"' : "");
  /** A rack of servers; `dim`: one of those at the back. */
  const rack = (x, y, w, h, seed = 0, dim = 0) => {
    const [top, bottom] = !dim ? ["#3a4350", "#1f262f"] : N ? ["#33435a", "#243246"] : ["#8593a6", "#69778b"];
    let o = G(top, bottom, (u) => r(x, y, w, h, u, 2));
    for (let i = 0; i < Math.floor((h - 6) / 7); i++) {
      const at = y + 4 + i * 7;
      o += r(x + 3, at, w - 6, 5, !dim ? "#4b5665" : N ? "#1c2839" : "#566477", 1) + led(x + 6, at + 2.5, ["#4fe08a", "#5cb8ff", "#4fe08a", "#ffb84a"][(i + seed) % 4], !dim && (i + seed) % 3 === 0) + l(`M${x + 10} ${at + 2.5}H${x + w - 7}`, "#fff", 0.8, 'opacity=".28"');
    }
    return o;
  };
  const person = (x, y, c, hair = "#6b4a35", skin = "#e6b48f", s = 1) =>
    g(x, y, r(-3.6, -14, 3.2, 14, "#2f3b4c", 1) + r(0.4, -14, 3.2, 14, "#2f3b4c", 1) + p("M-6 -13V-23Q-6 -29 0 -29T6 -23V-13Z", c) + ci(0, -34, 4.6, skin) + p("M-4.8 -34Q-5 -39.5 0 -39.6T4.8 -34Q2 -37 -4.8 -34Z", hair), s);
  const ok = (x, y, s = 1) => g(x, y, ci(0, 0, 4.4, "#2aa866") + l("M-2 .2L-.5 1.8 2.2 -1.5", "#fff", 1.3), s);
  const ko = (x, y, s = 1) => g(x, y, ci(0, 0, 4.4, "#e5383b", 'class="bl"') + l("M-1.6 -1.6L1.6 1.6M1.6 -1.6L-1.6 1.6", "#fff", 1.3), s);
  const flow = (d, c, w = 1.8) => l(d, c, w, 'stroke-dasharray="4 4" class="fl"');
  const cut = (s, max) => (String(s).length > max ? `${String(s).slice(0, max - 1)}…` : String(s));
  return { N, L: homelabN1(L), R: homelabN1(R), r, ci, el, p, l, g, t, G, glow, fade, place, nasBox, wall, sky, span, hills, floor, road, cloud, sun, moon, tree, pot, led, rack, person, ok, ko, flow, cut, esc: homelabEsc, id };
};

// Each animation goes on from where it was when the panel draws itself again (`--t`, set by the panel): `--d` is an
// element's own delay. Nothing moves where the system asks for less motion.
export const HOMELAB_SCENE_CSS = `
.scene * { transform-origin:0 0; }
@keyframes sc-bl { 50% { opacity:.35; } }
@keyframes sc-bo { 50% { translate:0 -1.6px; } }
@keyframes sc-dr { 50% { translate:7px 0; } }
@keyframes sc-fl { to { stroke-dashoffset:-16; } }
@keyframes sc-fs { to { stroke-dashoffset:-36; } }
@keyframes sc-sp { to { rotate:360deg; } }
@keyframes sc-sw { 50% { scale:-1 1; } }
.scene :is(.bl,.wv) { animation:sc-bl 2s ease-in-out infinite; }
.scene .bo { animation:sc-bo 3.6s ease-in-out infinite; }
.scene .dr { animation:sc-dr 14s ease-in-out infinite; }
.scene .fl { animation:sc-fl 1.2s linear infinite; }
.scene .fs { animation:sc-fs 2.4s linear infinite; }
.scene .sp { animation:sc-sp 9s linear infinite; }
.scene .rs { animation:sc-sp 6s linear infinite reverse; }
.scene .sw { animation:sc-sw 5s ease-in-out infinite; }
.scene :is(.bl,.wv,.bo,.dr,.fl,.fs,.sp,.rs,.sw) { animation-delay:calc(var(--t,0s) + var(--d,0s)); }
@media (prefers-reduced-motion:reduce) { .scene * { animation:none !important; } }
`;
