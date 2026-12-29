// The indoor scenes of the header, one per tab (see scene.js): each returns [what fills the width, what stands on it],
// drawn with the kit in a 1216 × 90 space, the title over its left part.
import { HOMELAB_PVE_SVG, HOMELAB_UPS_SVG } from "./drawings.js";
import { homelabSsoScene } from "./sso.js";

/** Overview: the house cut open, with the devices found. */
export const homelabSceneOverview = (kit, D) => {
  const { N, L, R, r, ci, p, l, G, glow, place, cloud, sun, moon, sky, hills, tree, pot, rack, flow, nasBox } = kit;
  const wl = N ? "#4a4038" : "#fff1d8",
    wl2 = N ? "#3b4552" : "#e3eef3",
    wl3 = N ? "#4b4650" : "#fbe6dc";
  const back =
    sky("#a9dcf5", "#eaf7fb") +
    hills(N ? "#1f3a4c" : "#bfe3cf", N ? "#1b3340" : "#9fd3b0") +
    G(N ? "#2f5a48" : "#8ccb92", N ? "#20402f" : "#5fa56d", (u) => r(L, 80, R - L, 10, u)) +
    r(L, 80, R - L, 1, "#fff", 0, 'opacity=".25"');
  let o = (N ? moon(560, 20) : sun(560, 21)) + cloud(480, 30, 0.7) + cloud(1080, 18, 0.8);
  o += tree(538, 80, 0.95) + tree(572, 80, 0.72) + tree(1168, 80, 1) + tree(600, 80, 0.9);
  // the pole and its fibre
  o +=
    r(1098, 22, 3.4, 58, N ? "#5b4634" : "#9a7350", 1) +
    r(1088, 26, 23, 2.6, N ? "#5b4634" : "#9a7350", 1) +
    l("M1090 27Q1050 40 1016 34", "#0E9AA7", 1.5) +
    l("M1109 27Q1170 38 1216 24", "#0E9AA7", 1.5) +
    flow("M1090 27Q1050 40 1016 34", "#fff", 0.9);
  // the house, cut open
  o += r(690, 6, 11, 18, N ? "#6b4a40" : "#b9705a") + r(688, 4, 15, 3.4, N ? "#815b4f" : "#d18a72", 1);
  o += G(N ? "#56404a" : "#d9705a", N ? "#3f2f3a" : "#b9543f", (u) => p("M622 32L658 11H982L1018 32Z", u)) + l("M640 25H1000M652 18H990", N ? "#6a5260" : "#e88f79", 0.8, 'opacity=".7"');
  for (let i = 0; i < 5; i++)
    o += G("#3a6ea8", "#1e3d69", (u) => p(`M${742 + i * 34} 28L${748 + i * 34} 14H${776 + i * 34}L${770 + i * 34} 28Z`, u)) + l(`M${745 + i * 34} 21h28M${756 + i * 34} 28l6 -14`, "#9cc6ee", 0.6);
  o += r(930, 3, 1.6, 12, "#7d8a99") + p("M925 3Q932 -2 938 5L931 8Z", N ? "#8d9bab" : "#eef3f7", 'stroke="#7d8a99" stroke-width=".6"');
  o += r(632, 31, 376, 51, N ? "#8b8379" : "#f7f3ea", 1) + r(636, 33, 118, 47, wl2) + r(758, 33, 128, 47, wl) + r(890, 33, 114, 47, wl3);
  if (N) o += glow(695, 40, 46, "#8ed8ff", 0.35) + glow(822, 38, 56, "#ffd58a", 0.45) + glow(950, 42, 50, "#ffcf8a", 0.4);
  if (D.rack) o += rack(644, 38, 26, 42) + rack(672, 38, 26, 42, 2) + place(HOMELAB_PVE_SVG, 694, 37, 59, 43);
  else o += r(652, 40, 40, 40, N ? "#5d6a7a" : "#c3d0da", 2) + r(656, 44, 32, 14, N ? "#4a5666" : "#dbe5ec", 1) + r(656, 61, 32, 15, N ? "#4a5666" : "#dbe5ec", 1) + pot(722, 80, 1);
  o += r(766, 59, 112, 2.6, N ? "#7a5b3e" : "#b98552", 0.6) + r(770, 61, 2.4, 19, N ? "#7a5b3e" : "#a87645") + r(872, 61, 2.4, 19, N ? "#7a5b3e" : "#a87645");
  D.nas.slice(0, 2).forEach((n, i) => {
    const a = nasBox(n, 25.5, 52);
    o += place(a.svg, (D.nas.length > 1 ? 795 + i * 54 : 822) - a.w / 2, 59.4 - a.h, a.w, a.h);
  });
  o += r(778, 66, 20, 14, "#c99a63", 1) + r(785, 69, 6, 2.4, "#fff") + r(801, 69, 17, 11, "#b9854f", 1) + pot(850, 80, 0.55);
  o += r(932, 58, 64, 2.6, N ? "#7a5b3e" : "#b98552", 0.6) + r(990, 60, 2.4, 20, N ? "#7a5b3e" : "#a87645") + r(934, 60, 2.4, 20, N ? "#7a5b3e" : "#a87645");
  o += r(944, 37, 32, 19, "#26303b", 1.5) + r(946, 39, 28, 15, "#0f5e68") + l("M948 49l5 -4 5 3 6 -6 8 4", "#6fe3ec", 1.2) + r(958, 56, 5, 2.4, "#26303b");
  if (D.ups) o += place(HOMELAB_UPS_SVG, 940, 61, 24, 19);
  o +=
    r(896, 54, 20, 26, N ? "#66554a" : "#d9a574", 1) +
    ci(912, 67, 1.2, "#fff") +
    l("M986 58v-8l-5 -4", N ? "#c9d2dc" : "#5b6672", 1.3) +
    p("M976 47l7 -4 3 4 -7 3Z", "#0E9AA7") +
    (N ? glow(980, 52, 16, "#ffe08a", 0.7) : "");
  o += flow(D.rack ? "M722 78.6H944" : "M770 78.6H944", "#13b3c0", 1.6) + flow("M1006 34V78.6H964", "#13b3c0", 1.6);
  return [back, o + r(628, 80, 384, 3, N ? "#6b6660" : "#c9c2b4")];
};

/** Proxmox: the server room, a rack per node, the guests as cubes. */
export const homelabSceneHosts = (kit, D) => {
  const { N, L, R, r, ci, el, p, l, g, t, G, glow, fade, wall, floor, led, rack, ko, id } = kit;
  let d = r(L, 0, R - L, 6, N ? "#2a3647" : "#c3cfdd");
  for (let i = 0; i < 8; i++) d += r(474 + i * 92, 2, 56, 3, N ? "#bfe6ff" : "#ffffff", 1.5) + (N ? glow(502 + i * 92, 6, 34, "#8ed0ff", 0.28) : "");
  d += r(440, 12, R - 440, 2, N ? "#55657a" : "#94a4b7") + ["#ff9d3b", "#38b6c4", "#5b8fe0", "#f2c744"].map((c, i) => l(`M440 ${15 + i * 1.5}H${R}`, c, 1.2)).join("");
  const rid = id();
  d += `<defs><g id="${rid}">${rack(0, 0, 42, 56, 1, 1)}</g></defs>`;
  for (let i = 0; i < 13; i++) d += `<use href="#${rid}" x="${478 + i * 50}" y="24"/>` + l(`M${499 + i * 50} 20v4`, ["#ff9d3b", "#38b6c4", "#5b8fe0"][i % 3], 1.4);
  const back = wall("#eef4fa", "#d3dfec", "#131d2b", "#22334a") + floor(N ? "#3a4a5e" : "#aebccb", N ? "#26354a" : "#8b9bad", "#fff");
  let o = fade(d);
  // the nodes (two at most) in front, their CPU on the drives

  const node = (x, h) => {
    const u = h.up ? Math.round(((h.cpu ?? 35) / 100) * 6 + 1) : 0;
    let q = el(x + 31, 80, 40, 3, "#000", 'opacity=".22"') + G("#48525f", "#1e252e", (f) => r(x, 8, 62, 72, f, 3)) + r(x + 3, 11, 56, 66, "#11171e", 2);
    for (let i = 0; i < 8; i++) {
      const y = 13 + i * 7.8;
      q +=
        G("#566272", "#3b4552", (f) => r(x + 5, y, 52, 6.4, f, 1.2)) +
        led(x + 9, y + 3.2, h.up ? "#4fe08a" : "#e5383b", h.up && i % 3 === 1) +
        led(x + 13, y + 3.2, h.up ? "#5cb8ff" : "#39434f", h.up && i % 2);
      for (let k = 0; k < 6; k++)
        q += r(x + 18 + k * 5, y + 1.4, 3.6, 3.6, "#222b35", 0.5) + (k < u - (u > 3 ? i % 3 : 0) ? r(x + 18 + k * 5, y + 3.4, 3.6, 1.6, h.cpu >= 90 ? "#ff7a5c" : "#38c7d3", 0.4) : "");
      q += l(`M${x + 51} ${y + 2}v2.6`, "#9aa7b6", 1);
    }
    return q + g(x + 31, 4, r(-15, -3, 30, 10.5, h.up ? "#e57000" : "#77818d", 2.5) + t(0, 5, "PVE", "#fff", 7.5)) + (h.up ? "" : ko(x + 56, 14));
  };
  const two = D.hosts.length > 1;
  D.hosts.slice(0, 2).forEach((h, i) => {
    o += node(702 + i * 160, h);
  });
  // the guests: VM and LXC, grey when stopped
  const vm = (x, y, c, s, k) =>
    g(
      x,
      y,
      p("M0 -9L9 -4.5V5L0 9.5L-9 5V-4.5Z", c) + p("M0 -9L9 -4.5L0 0L-9 -4.5Z", "#fff", 'opacity=".35"') + p("M0 0L9 -4.5V5L0 9.5Z", "#000", 'opacity=".14"') + t(0, 5.4, s, "#fff", 5.4),
      1,
      `class="bo" style="--d:${k}s"`,
    );
  const at = [
    [790, 30],
    [838, 58],
    [813, 43],
    [790, 56],
    [838, 30],
  ];
  if (D.guests.length) o += l(`M766 30H778M766 54H778${two ? "M850 30H862M850 58H862" : ""}`, "#13b3c0", 1.6);
  D.guests.slice(0, 5).forEach((q, i) => {
    o += vm(at[i][0], at[i][1], q.up ? (q.type === "lxc" ? "#2aa89a" : "#5b8fe0") : N ? "#5a6675" : "#9aa6b4", q.type === "lxc" ? "LXC" : "VM", i * 0.4);
  });
  // cooling
  o +=
    G(N ? "#cbd6e2" : "#ffffff", N ? "#8b9aac" : "#cfd9e4", (u) => r(1010, 18, 56, 62, u, 3)) +
    [0, 1]
      .map(
        (i) =>
          ci(1038, 34 + i * 26, 10.5, N ? "#4a5a6d" : "#8fa0b3") +
          g(1038, 34 + i * 26, `<g class="sp">${p("M0 0C-3 -8 4 -9 3 -2ZM0 0C8 -3 9 4 2 3ZM0 0C3 8 -4 9 -3 2ZM0 0C-8 3 -9 -4 -2 -3Z", "#e8f0f7")}</g>`, 1.1) +
          ci(1038, 34 + i * 26, 1.8, "#3b4a5c"),
      )
      .join("") +
    r(1056, 22, 7, 5, "#1b2a38", 1) +
    t(1059.5, 26, "21", "#6fe3ec", 4);
  o += ["M996 50q-6 -4 -12 0t-12 0", "M996 60q-6 -4 -12 0t-12 0", "M996 70q-6 -4 -12 0t-12 0"].map((q) => l(q, "#58c4ec", 1.4, 'opacity=".75" class="dr"')).join("");
  // trolley
  o +=
    r(626, 56, 38, 2.6, "#5b6776", 1) +
    r(630, 58, 2, 18, "#5b6776") +
    r(658, 58, 2, 18, "#5b6776") +
    r(628, 68, 34, 2, "#7c8998") +
    ci(631, 77.5, 2.4, "#222") +
    ci(659, 77.5, 2.4, "#222") +
    p("M634 56l3 -14h21l-2 14Z", "#28323e") +
    p("M637 54l2.4 -10h16.600l-1.6 10Z", "#0f5e68") +
    l("M640 50l4 -3 3 2 5 -4", "#6fe3ec", 1);
  return [back, o];
};

/** Storage: the shelves. */
export const homelabSceneStorage = (kit, D) => {
  const { N, r, ci, el, p, l, t, G, glow, place, fade, wall, floor, led, ko, nasBox } = kit;
  const wd = N ? "#7a5638" : "#c08a57",
    w2 = N ? "#5c4029" : "#9c6b3f";
  const back = wall("#f6f1e4", "#ebe0c9", "#2a2520", "#40352b") + floor(N ? "#6a4a31" : "#cf9d68", N ? "#4b3422" : "#a97645", "#5b3a1e");
  let o = "";
  let d = "";
  for (let i = 0; i < 20; i++) d += r(440 + i * 40, 0, 20, 80, "#fff", 0, `opacity="${N ? 0.03 : 0.3}"`);
  o += fade(d);
  if (N) o += glow(700, 30, 120, "#ffcf8a", 0.35) + glow(960, 30, 120, "#ffcf8a", 0.35);
  // shelves
  const X = 600,
    WW = 372;
  o += r(X, 4, WW, 76, N ? "#3b2e24" : "#e2c9a4", 1);
  o += r(X, 2, WW, 3.6, wd, 1) + r(X, 43, WW, 3.2, wd) + r(X, 76, WW, 4, w2) + [0, 124, 248, 369].map((q) => r(X + q - (q ? 1.5 : 0), 3, 4, 77, w2)).join("");
  const hdd = (x, y, c) =>
    G("#d7dde3", "#9aa5b0", (u) => r(x, y, 8, 30, u, 1)) +
    r(x + 1, y + 3, 6, 12, "#fff", 0.6) +
    r(x + 1, y + 3, 6, 3, c) +
    l(`M${x + 2} ${y + 9}h4M${x + 2} ${y + 11.5}h3`, "#8a96a3", 0.7) +
    led(x + 4, y + 25, "#4fe08a");
  const cl = ["#0E9AA7", "#e57000", "#5b8fe0", "#2aa866", "#d4537e"];
  if (D.nas.length < 3) for (let i = 0; i < 11; i++) o += hdd(608 + i * 10.2, 13, cl[i % 5]);
  // Each NAS in its case with its usage under it: the third one takes the place of the spare disks
  const cell = [
    [728, 92],
    [852, 92],
    [604, 92],
  ];
  const bar = (x, v) =>
    r(x, 50, 84, 9, N ? "#1c1712" : "#fff", 4.5) +
    r(x + 1.5, 51.5, +(0.81 * Math.max(4, Math.min(100, v))).toFixed(1), 6, v >= 92 ? "#d93a3a" : v >= 80 ? "#e08a00" : "#0E9AA7", 3) +
    t(x + 97, 57, `${Math.round(v)} %`, N ? "#f3e6d2" : "#4b3521", 7.5);
  D.nas.slice(0, 3).forEach((n, i) => {
    const a = nasBox(n, 34, 104),
      x = cell[i][0];
    const wide = a.w > 70 || n.ok === false;
    o +=
      place(a.svg, x + (wide ? 58 - a.w / 2 : 6), 43 - a.h, a.w, a.h) +
      (wide ? "" : r(x + 72, 17, 18, 26, "#5b8fe0", 1.5) + r(x + 92, 13, 16, 30, "#e8a13c", 1.5) + r(x + 75, 21, 12, 5, "#fff", 0.6) + r(x + 94, 18, 12, 5, "#fff", 0.6));
    if (n.ok === false) o += ko(x + 58 + a.w / 2, 41 - a.h);
    if (n.pct !== null && n.pct !== undefined) o += bar(x + 4, n.pct);
  });
  // Boxes, lower ones under a third NAS and its usage
  const top = D.nas.length > 2 ? 62 : 54;
  o += [0, 1, 2]
    .map((i) => G("#cf9c62", "#ad7a45", (u) => r(610 + i * 37, top, 32, 76 - top, u, 1)) + r(619 + i * 37, top + 4, 14, 6, "#fff", 0.6) + l(`M${621 + i * 37} ${top + 7}h10`, "#8a96a3", 0.8))
    .join("");
  o +=
    [0, 1, 2, 3, 4, 5].map((i) => r(736 + i * 10, 63, 8, 13, ["#445566", "#59708a"][i % 2], 1) + r(738 + i * 10, 65, 4, 3, "#dfe7ee")).join("") +
    r(806, 66, 30, 10, "#2b3540", 1) +
    led(811, 71, "#4fe08a", 1) +
    l("M816 71h15", "#7d8b9a", 1);
  o += [0, 1, 2, 3].map((i) => ci(866 + i * 13, 70, 5.8, "#cfd6dd") + ci(866 + i * 13, 70, 2, "#8391a0")).join("") + r(922, 62, 38, 14, "#8a5f3c", 1) + r(934, 66, 14, 3.5, "#f0dcc0", 1);
  // ladder
  o += l("M590 80L604 6M576 80L590 6", w2, 2.6) + l("M578 70h14M580 58h14M582.500 46h14M585 34h14M587.500 22h14", wd, 2);
  // workbench, an open disk
  o += r(990, 54, 122, 4, wd, 1) + r(996, 58, 4, 22, w2) + r(1102, 58, 4, 22, w2) + r(1034, 58, 40, 13, wd, 1) + ci(1054, 64.5, 1.6, "#fff");
  o +=
    G("#e3e8ed", "#a9b4bf", (u) => p("M1000 54L1008 41H1058L1052 54Z", u)) +
    el(1028, 47.5, 15, 4.8, "#f8fbfd", 'stroke="#8391a0" stroke-width=".8"') +
    el(1028, 47.5, 3.6, 1.3, "#8391a0") +
    l("M1048 50L1034 47", "#57636f", 1.8) +
    ci(1048, 50, 2, "#57636f");
  o +=
    l("M1094 54V34L1080 24", N ? "#cbd3dc" : "#56616d", 2) +
    p("M1068 26L1080 18L1085 25L1075 33Z", "#0E9AA7") +
    (N ? glow(1066, 40, 36, "#ffe08a", 0.65) : glow(1066, 40, 28, "#ffe08a", 0.4)) +
    r(1078, 48, 10, 6, "#e8a13c", 1);
  return [back, o];
};

/** Certificates: the gallery. */
export const homelabSceneCertificates = (kit, D) => {
  const { N, R, r, ci, el, p, l, t, G, glow, fade, wall, floor, person, cut, esc } = kit;
  const back = wall("#eef4ee", "#d7e4d8", "#17231f", "#29403a") + floor(N ? "#5a4632" : "#d8b78a", N ? "#3f3123" : "#b48e5e", "#7a5a35");
  let o = "";
  const d =
    r(440, 60, R - 440, 20, N ? "#24352f" : "#c3d5c6") +
    r(440, 58.5, R - 440, 2, N ? "#4a675c" : "#fff") +
    l(Array.from({ length: 16 }, (_, i) => `M${452 + i * 50} 64h38v12h-38Z`).join(""), N ? "#3b554b" : "#abc3b0", 0.9) +
    r(440, 3, R - 440, 2.4, N ? "#93a89d" : "#8a7a58");
  o += fade(d);
  const fr = (x, w, h, c, s, warn, days, z = 6) => {
    const y = 14;
    let q =
      p(`M${x + w / 2 - 5} 5L${x - 8} ${y + h + 6}H${x + w + 8}L${x + w / 2 + 5} 5Z`, "#fff3c4", `opacity="${N ? 0.2 : 0.45}"`) +
      l(`M${x + w / 2 - 6} 4L${x + 4} ${y}M${x + w / 2 + 6} 4L${x + w - 4} ${y}`, "#8a7a58", 0.7) +
      r(x + w / 2 - 4, 3, 8, 4.5, "#33413b", 1);
    q +=
      G(c[0], c[1], (u) => r(x, y, w, h, u, 1.5)) +
      r(x + 3, y + 3, w - 6, h - 6, "#fffdf5") +
      r(x + 5, y + 5, w - 10, h - 10, "none", 0, `stroke="${{ ok: "#9dbfa8", warn: "#e08a00", bad: "#d93a3a", none: "#c3ccd2" }[warn]}" stroke-width=".7"`);
    q += t(x + w / 2, y + 13, s, "#2c3a44", z) + l(`M${x + 11} ${y + 18}H${x + w - 11}M${x + 11} ${y + 22}H${x + w - 22}`, "#b4bfc6", 1.1);
    const sx = x + w - 12,
      sy = y + h - 9,
      k = { ok: ["#2aa866", "#1c7d4a"], warn: ["#f0a52c", "#b36b00"], bad: ["#e5383b", "#a51f22"], none: ["#9aa6b0", "#75818b"] }[warn];
    return (
      q +
      p(`M${sx - 3.5} ${sy + 2}L${sx - 5} ${sy + 12}L${sx} ${sy + 8.5}L${sx + 5} ${sy + 12}L${sx + 3.5} ${sy + 2}Z`, k[1]) +
      ci(sx, sy, 6, k[0]) +
      ci(sx, sy, 4, "none", 'stroke="#fff" stroke-width=".7" stroke-dasharray="1.2 1"') +
      (warn === "warn"
        ? t(sx, sy + 2.3, days, "#fff", 6)
        : warn === "bad"
          ? l(`M${sx - 1.8} ${sy - 1.8}l3.600 3.6m0 -3.6l-3.6 3.6`, "#fff", 1.2)
          : warn === "ok"
            ? l(`M${sx - 2} ${sy + 0.2}l1.500 1.6 2.7 -3.3`, "#fff", 1.2)
            : "")
    );
  };
  const gd = ["#e9c46a", "#b68a2e"],
    wd = ["#a8744a", "#74492a"];
  // The first to expire hangs in the large frame
  [
    [652, 84, 40, gd, 6.6, 16],
    [556, 72, 38, wd, 6, 13],
    [760, 72, 38, wd, 6, 13],
    [950, 72, 38, gd, 6, 13],
    [1044, 72, 38, wd, 6, 13],
  ].forEach(([x, w, h, c, z, len], i) => {
    const q = D.certificates[i];
    if (q) o += fr(x, w, h, c, esc(cut(q.name, len)), q.level, q.days, z);
  });
  // the padlock in its case
  o +=
    (N ? glow(891, 38, 52, "#ffe08a", 0.6) : glow(891, 38, 44, "#fff2b8", 0.9)) +
    G(N ? "#d9dfe3" : "#ffffff", N ? "#8f9da4" : "#cfd8d6", (u) => r(868, 60, 46, 20, u, 1)) +
    r(864, 57, 54, 4, N ? "#b9c4c9" : "#f4f7f5", 1) +
    r(880, 66, 22, 7, "#b68a2e", 1) +
    t(891, 71.5, "TLS", "#fff", 5.6);
  o +=
    r(868, 12, 46, 45, "#dff3f7", 2, 'opacity=".35" stroke="#fff" stroke-width="1.2"') +
    l("M881 33v-6a10 10 0 0 1 20 0v6", N ? "#c9d2d8" : "#8b97a0", 3.6) +
    G("#ffd76a", "#e09a12", (u) => r(876, 32, 30, 23, u, 3.5)) +
    ci(891, 41.5, 3.2, "#7a4f06") +
    p("M889.600 42h2.800l1 7h-4.8Z", "#7a4f06") +
    l("M880 36v12", "#fff", 1.6, 'opacity=".6"') +
    l("M873 17L881 26M873 24L877 28", "#fff", 1.3, 'opacity=".9"');
  // velvet rope
  const po = (x) => r(x - 1.3, 54, 2.6, 24, "#d9a93a") + ci(x, 53, 2.8, "#f0c658") + el(x, 79, 6, 1.8, "#b68a2e");
  o += l("M548 58Q586 74 624 58Q685 74 746 58Q777 72 808 58M944 58Q984 74 1024 58Q1070 74 1112 58", "#b3263c", 3) + [548, 624, 746, 808, 944, 1024, 1112].map(po).join("");
  o += person(641, 80, "#5b7fb0", "#5a3a26", "#e6b48f", 0.98) + person(1034, 80, "#c9705a", "#2e2320", "#b87b55", 0.98);
  return [back, o];
};

/** Backups: the vault. */
export const homelabSceneBackups = (kit, D) => {
  const { N, r, ci, el, p, l, g, t, G, fade, cloud, wall, floor, ok, ko, id } = kit;
  const back = wall("#eff1f5", "#d4d9e2", "#1a1f2b", "#2e3748") + floor(N ? "#4b586b" : "#a9b3c1", N ? "#333e4e" : "#848f9f", "#fff");
  let o = "";
  let d = "";
  for (let i = 0; i < 9; i++)
    d +=
      G(N ? "#333e51" : "#e6eaf0", N ? "#29323f" : "#c9d0da", (u) => r(440 + i * 92, 3, 88, 74, u, 2)) +
      [
        [5, 8],
        [83, 8],
        [5, 72],
        [83, 72],
      ]
        .map(([a, b]) => ci(440 + i * 92 + a, b, 1.4, N ? "#5a6880" : "#9aa5b5"))
        .join("");
  o += fade(d);
  // clock
  o +=
    ci(604, 24, 13, N ? "#c9d2de" : "#fff", 'stroke="#5f6d80" stroke-width="2.2"') +
    l("M604 15.5v1.500M604 31v1.500M595.500 24h1.500M611 24h1.500", "#5f6d80", 1.2) +
    l("M604 24V17M604 24L609 27", "#28323e", 1.6);
  // vault
  o += ci(890, 41, 40, N ? "#4c596c" : "#a3aebd") + G("#ffe9b0", "#e9ab4d", (u) => ci(890, 41, 34, u));
  const cp = id();
  o +=
    `<defs><clipPath id="${cp}"><circle cx="890" cy="41" r="34"/></clipPath></defs><g clip-path="url(#${cp})">${[24, 43, 62].map((y) => r(850, y, 80, 2.2, "#8a5b22")).join("")}${[0, 1, 2].map((k) => Array.from({ length: 7 }, (_, i) => r(857 + i * 9.8, 11 + k * 19, 8, 13, ["#0E9AA7", "#5b8fe0", "#2aa866", "#d4537e", "#e57000"][(i + k * 2) % 5], 1) + r(858.5 + i * 9.8, 14 + k * 19, 5, 3.5, "#fff", 0.5)).join("")).join("")}${r(850, 66, 80, 14, "#6d4a22")}</g>` +
    ci(890, 41, 34, "none", 'stroke="#6b7789" stroke-width="2.6"') +
    Array.from({ length: 12 }, (_, i) => {
      const a = (i * Math.PI) / 6;
      return ci(+(890 + 37 * Math.cos(a)).toFixed(1), +(41 + 37 * Math.sin(a)).toFixed(1), 1.3, "#e8edf3");
    }).join("");
  // its open door
  o +=
    el(966, 79, 34, 3, "#000", 'opacity=".2"') +
    r(925, 34, 9, 14, "#6b7789", 2) +
    G("#dfe5ec", "#8e9aab", (u) => el(964, 41, 30, 38, u, 'stroke="#5f6b7c" stroke-width="2"')) +
    el(964, 41, 23, 30, "none", 'stroke="#fff" stroke-width="1.3" opacity=".8"') +
    Array.from({ length: 8 }, (_, i) => {
      const a = (i * Math.PI) / 4 + 0.39;
      return ci(+(964 + 26.5 * Math.cos(a)).toFixed(1), +(41 + 34 * Math.sin(a)).toFixed(1), 1.7, "#5f6b7c");
    }).join("") +
    g(
      964,
      41,
      l("M-13 0H13M0 -15V15M-9 -10.5L9 10.5M9 -10.5L-9 10.5", "#46566a", 2.2) +
        ci(0, 0, 5, "#f0c658", 'stroke="#46566a" stroke-width="1.3"') +
        [
          [-13, 0],
          [13, 0],
          [0, -15],
          [0, 15],
        ]
          .map(([a, b]) => ci(a, b, 2.2, "#46566a"))
          .join(""),
    );
  // conveyor belt
  o +=
    G("#5a6677", "#333d4a", (u) => r(634, 62, 214, 7, u, 3.5)) +
    Array.from({ length: 14 }, (_, i) => ci(641 + i * 15.4, 65.5, 2.2, "#aab5c2")).join("") +
    [652, 740, 828].map((x) => r(x, 69, 4, 11, "#5a6677")).join("");
  const pk = (x, ic, late) =>
    G("#d9a86e", "#b67f48", (u) => r(x, 40, 30, 22, u, 1.5)) +
    r(x + 12, 40, 6, 22, "#f1d9b3", 0, 'opacity=".7"') +
    r(x + 5, 45, 20, 13, "#fff", 1.5) +
    ic(x + 15, 51.5) +
    (late ? g(x + 29, 41, ci(0, 0, 4.4, "#e08a00") + l("M0 -2.2V.6M0 2.2v.1", "#fff", 1.4), 0.85) : ok(x + 29, 41, 0.85));
  const ic = {
    ha: (x, y) => g(x, y, p("M0 -5L6 .5H4V5H-4V.5H-6Z", "#18a0dc") + l("M0 4V-1M0 2l-2.2 -2M0 1l2.200 -2", "#fff", 0.9)),
    pve: (x, y) => r(x - 8, y - 3.5, 16, 7.4, "#e57000", 1.5) + t(x, y + 2.3, "PVE", "#fff", 5.5),
    other: (x, y) => g(x, y, r(-6, -4, 12, 3, "#5b8fe0", 0.8) + r(-5, -1, 10, 6, "#8fb3ea", 0.8) + l("M-1.5 1.5h3", "#fff", 1.1)),
  };
  const belt = D.backups.filter((b) => b.status !== "failed"),
    bad = D.backups.find((b) => b.status === "failed");
  belt.slice(0, 3).forEach((b, i) => {
    o += pk(648 + i * 52, ic[b.icon] || ic.other, b.status === "late");
  });
  if (belt.length) o += l("M806 52h20M820 47l6 5 -6 5", N ? "#8fe3b5" : "#2aa866", 2.4, 'class="bl"');
  // A failed copy stays on the ground, its link to the cloud cut
  o += cloud(1064, 26, 1.1);
  if (bad)
    o +=
      l("M1064 60V40", "#e5383b", 2, 'stroke-dasharray="3.5 3.5"') +
      ko(1064, 44, 1.15) +
      g(1064, 80, G("#d9a86e", "#b67f48", (u) => r(-17, -22, 34, 22, u, 1.5)) + r(-11, -17, 22, 13, "#fff", 1.5) + l("M-17 -22L-22 -27M17 -22L22 -27", "#b67f48", 2)) +
      (ic[bad.icon] || ic.other)(1064, 69.5);
  else o += l("M1064 78V44M1058 50l6 -6 6 6", N ? "#8fe3b5" : "#2aa866", 2, 'stroke-dasharray="4 3" class="fl"');
  return [back, o];
};

/** UPS: the power line outside, the UPS inside. */
export const homelabScenePower = (kit, D) => {
  const { N, R, r, ci, el, p, l, g, t, G, glow, fade, cloud, sun, moon, sky, wall, floor, led, rack, ko, flow, hills } = kit;
  const storm = D.onBattery;
  const land = hills(N ? "#22343c" : "#b3cfb8", N ? "#1b2c30" : "#97bd9d");
  const back = (storm ? wall("#dfe9ef", "#edf3f4", "#141b2c", "#2b3852") : sky("#b9def3", "#eff8fa")) + land + floor(N ? "#565248" : "#bcae95", N ? "#3d3a33" : "#988a70", "#fff");
  let o = storm ? fade(G(N ? "#101626" : "#7f97ae", N ? "#3a4a68" : "#cfdde4", (u) => r(440, 0, 340, 80, u)) + land, 440, 560) : "";
  const dc = (x, y, s) =>
    g(
      x,
      y,
      G(
        N ? "#42506a" : "#8fa2b6",
        N ? "#2a354b" : "#64798f",
        (u) => `<g fill="${u}">${ci(-22, 0, 10)}${ci(-9, -8, 12)}${ci(8, -9, 14)}${ci(23, -1, 10)}<rect x="-32" y="-2" width="65" height="12" rx="6"/></g>`,
      ),
      s,
      'class="dr"',
    );
  const py = (x) =>
    l(
      `M${x - 10} 80L${x - 3} 12H${x + 3}L${x + 10} 80M${x - 17} 24H${x + 17}M${x - 13} 36H${x + 13}M${x - 17} 24L${x - 3} 18M${x + 17} 24L${x + 3} 18M${x - 8} 62L${x + 7} 48M${x + 8} 62L${x - 7} 48M${x - 9.5} 78L${x + 8} 62M${x + 9.5} 78L${x - 8} 62M${x - 5} 36L${x + 4} 24M${x + 5} 36L${x - 4} 24`,
      N ? "#a5b4c8" : "#4f5f70",
      1.3,
    );
  o +=
    (storm ? dc(560, 15, 0.9) + dc(690, 11, 0.8) : (N ? moon(622, 20) : sun(622, 20)) + cloud(556, 14, 0.55) + cloud(722, 12, 0.6)) +
    l(
      [
        [-17, 24],
        [17, 24],
        [-13, 36],
      ]
        .map(([a, b]) => `M${440} ${b + 4}Q500 ${b + 12} ${562 + a} ${b}Q${619 + a} ${b + 15} ${676 + a} ${b}Q${726} ${b + 12} 772 ${b + 9}`)
        .join(""),
      N ? "#a5b4c8" : "#4f5f70",
      0.9,
    ) +
    py(562) +
    py(676);
  if (storm)
    o +=
      (N ? glow(622, 40, 34, "#cfe0ff", 0.8) : glow(622, 40, 26, "#fff", 0.9)) +
      p("M626 24L614 45H621L616 62L632 39H624L630 24Z", "#ffd43b", 'stroke="#f0a500" stroke-width=".6" class="bl"') +
      l(Array.from({ length: 12 }, (_, i) => `M${540 + i * 18} ${34 + ((i * 13) % 22)}l-3 9`).join(""), N ? "#8ea9d6" : "#fff", 1, 'opacity=".7"');
  // the electrical room
  o += G(N ? "#40382f" : "#fbf1df", N ? "#332c26" : "#f1e2c6", (u) => r(772, 6, R - 772, 74, u)) + r(764, 4, 10, 76, N ? "#7d8591" : "#b9a68a") + r(760, 0, R - 760, 7, N ? "#8f98a5" : "#d1c0a5");
  o += N ? glow(970, 30, 130, "#ffcf8a", 0.4) : "";
  // breakers
  o +=
    G("#ffffff", "#d5dce3", (u) => r(790, 14, 50, 44, u, 2, 'stroke="#8d99a6" stroke-width=".8"')) +
    [0, 1]
      .map(
        (k) =>
          r(794, 20 + k * 18, 42, 13, "#3b4652", 1) +
          Array.from(
            { length: 7 },
            (_, i) =>
              r(796 + i * 5.7, 22 + k * 18, 4.5, 9, "#e9eef2", 0.6) +
              r(797.2 + i * 5.7, (storm && k === 1 && i === 5 ? 26.5 : 22.8) + k * 18, 2.2, 3.6, storm && k === 1 && i === 5 ? "#e5383b" : "#2aa866", 0.4),
          ).join(""),
      )
      .join("");
  o += storm ? l("M774 45H790M815 58V74H872", N ? "#8b8f96" : "#9aa3ad", 2.4, 'stroke-dasharray="4 4"') + ko(781, 45, 1.15) : flow("M774 45H790M815 58V74H872", "#2aa866", 2.4);
  // the UPS and its batteries
  const lvl = (D.battery ?? 100) < 25 ? "#ff6b5e" : (D.battery ?? 100) < 50 ? "#ffb84a" : "#4fe08a",
    cells = Math.max(1, Math.ceil((D.battery ?? 100) / 25));
  o +=
    el(904, 80, 34, 3, "#000", 'opacity=".25"') +
    G("#4a5563", "#1c232c", (u) => r(872, 12, 62, 68, u, 4)) +
    r(877, 17, 52, 22, "#0d1f1a", 2) +
    r(881, 21, 26, 13, "none", 1.5, 'stroke="#4fe08a" stroke-width="1.3"') +
    r(907.5, 25, 2, 5, "#4fe08a") +
    [0, 1, 2, 3].map((i) => (i < cells ? r(883 + i * 5.7, 23, 4.5, 9, lvl, 0.6, storm && i === cells - 1 ? 'class="bl"' : "") : "")).join("") +
    (D.minutes !== null
      ? t(919.5, 30.5, D.minutes > 99 ? "99+" : D.minutes, lvl, D.minutes > 99 ? 6 : 7.5) + t(919.5, 36, "min", lvl, 4.2)
      : D.battery !== null
        ? t(919.5, 33, Math.round(D.battery), lvl, 7.5)
        : "") +
    ci(903, 54, 8.5, "#0d1217", 'stroke="#5d6b7a" stroke-width="1.3"') +
    p("M905 48L899 55.5H902.500L901 60.5L907 53H903.500Z", "#4fe08a") +
    l("M880 69H926M880 73H926", "#5d6b7a", 1.3) +
    led(882, 46, "#4fe08a", 1) +
    led(882, 50, "#ffb84a");
  o +=
    G("#59657a", "#2b3442", (u) => r(940, 30, 40, 50, u, 3)) +
    [0, 1, 2]
      .map((i) => r(944, 35 + i * 14.5, 32, 11, "#1b222b", 1.5) + r(946, 37 + i * 14.5, 26, 7, "#2aa866", 1) + r(974, 39 + i * 14.5, 2, 3, "#9fb0c0") + t(959, 42.6 + i * 14.5, "+  −", "#dff8e9", 5.6))
      .join("");
  // what the UPS powers
  o +=
    flow("M980 74H1010M1034 80V80", "#2aa866", 2.4) +
    rack(1008, 20, 36, 60, 1) +
    rack(1048, 36, 28, 44, 3) +
    l("M1044 74h4", "#2aa866", 2.4) +
    r(1086, 38, 26, 3, "#8d99a6") +
    g(1099, 22, r(-13, -10, 26, 18, "#26303b", 1.5) + r(-11, -8, 22, 14, "#0f5e68") + l("M-9 1l4 -4 4 3 4 -5 5 3", "#6fe3ec", 1.2) + r(-2, 8, 4, 8, "#26303b")) +
    r(1090, 41, 2.4, 39, "#8d99a6") +
    r(1106, 41, 2.4, 39, "#8d99a6");
  o += l("M970 7V13", N ? "#c9d2dc" : "#77838f", 1.3) + p("M960 19Q961 12 970 12T980 19Z", "#0E9AA7") + ci(970, 20, 2.8, "#ffe08a") + glow(970, 24, 26, "#ffe08a", N ? 0.8 : 0.5);
  return [back, o];
};

/** Applications: the living room. */
export const homelabSceneApplications = (kit, D) => {
  const { N, R, r, ci, el, p, l, g, G, glow, fade, cloud, wall, floor, pot, led } = kit;
  const back = wall("#fdf0e8", "#f7dccd", "#2a1f2e", "#46324a") + floor(N ? "#6a4a38" : "#d6a878", N ? "#4a3327" : "#b1814f", "#6b4526");
  let o = "";
  let d = "";
  for (let i = 0; i < 26; i++) d += r(440 + i * 30, 0, 1.2, 80, N ? "#fff" : "#e9bfa8", 0, `opacity="${N ? 0.05 : 0.4}"`);
  o += fade(d + r(440, 75, R - 440, 5, N ? "#5c4562" : "#fff"));
  // photos on the wall
  const ph = (x, y, w, h, c, i) => r(x, y, w, h, N ? "#d8c9b4" : "#fff", 1, 'stroke="#b9977a" stroke-width="1"') + G(c[0], c[1], (u) => r(x + 2.5, y + 2.5, w - 5, h - 5, u)) + i;
  if (D.photos)
    o += g(
      18,
      0,
      ph(520, 8, 42, 28, ["#8fd0f5", "#e6f6fd"], p("M523 33L534 20L542 28L549 22L559 33Z", "#4c9f68") + ci(551, 16, 3, "#ffd65a")) +
        ph(568, 14, 24, 30, ["#ffd9a8", "#ff9f7a"], p("M571 41V34Q580 28 589 34V41Z", "#5b4a8a") + ci(580, 26, 4, "#fff3c4")) +
        ph(530, 41, 30, 22, ["#bfe6c6", "#6fbb82"], ci(545, 51, 4.5, "#e5484d") + ci(545, 51, 1.8, "#ffd65a")) +
        ph(598, 8, 28, 22, ["#c9b8f0", "#8a6fd1"], p("M601 27Q607 18 612 24T623 20V27Z", "#fff", 'opacity=".8"')),
    );
  // plant
  o += pot(650, 80, 1);
  // television
  o += (N && D.media ? glow(790, 40, 105, "#7ab6ff", 0.45) : "") + G("#1b2027", "#0c0f13", (u) => r(690, 4, 200, 62, u, 3)) + r(693, 7, 194, 55, "#10202e", 1);
  const po = [
    ["#e5484d", "#7a1f3a"],
    ["#2496ed", "#123c7a"],
    ["#f5b400", "#a84f12"],
    ["#43a047", "#14502f"],
    ["#7f77dd", "#35257a"],
    ["#1d9e75", "#0b4a52"],
  ];
  if (D.media)
    o +=
      po
        .map(
          (c, i) =>
            G(c[0], c[1], (u) => r(699 + i * 31, 25, 27, 33, u, 1.5)) +
            [
              p(`M${703 + i * 31} 54l8 -14 6 8 3 -4 4 10Z`, "#fff", 'opacity=".55"'),
              ci(712 + i * 31, 40, 7, "#fff", 'opacity=".5"'),
              p(`M${712 + i * 31} 32l3 7 7 .5 -5.5 4.5 2 7 -6.5 -4 -6.5 4 2 -7 -5.5 -4.5 7 -.5Z`, "#fff", 'opacity=".55"'),
            ][i % 3],
        )
        .join("") +
      r(698, 23.8, 29, 35.5, "none", 2.4, 'stroke="#fff" stroke-width="1.5"') +
      l("M699 14.5h34", "#fff", 2.6) +
      l("M740 14.5h16M763 14.5h16M786 14.5h16", "#8fa6bd", 2) +
      ci(876, 14.5, 3.6, "#f5b400");
  o +=
    r(772, 66, 36, 3, "#0c0f13") +
    G(N ? "#8a5f3c" : "#d9a06a", N ? "#5f4029" : "#b67c47", (u) => r(680, 68, 220, 9, u, 1.5)) +
    r(690, 77, 5, 3, "#5f4029") +
    r(885, 77, 5, 3, "#5f4029") +
    r(700, 71, 46, 3.5, "#2a2f37", 1) +
    led(741, 72.7, "#4fe08a", 1);
  // speakers
  const sp = (x) =>
    G("#4a4150", "#241f2a", (u) => r(x, 34, 20, 46, u, 2)) + ci(x + 10, 45, 4.2, "#6d6275") + ci(x + 10, 62, 7.2, "#6d6275") + ci(x + 10, 62, 3.2, "#241f2a") + ci(x + 10, 45, 1.7, "#241f2a");
  o += sp(664) + sp(898) + (!D.playing ? "" : l("M924 44q5 -4 0 -9M929 48q9 -8 0 -17", N ? "#ffb99a" : "#e57a55", 1.5, 'class="bl"'));
  // downloads, coming down to the shelves
  o += G(N ? "#8a5f3c" : "#d9a06a", N ? "#5f4029" : "#b67c47", (u) => r(944, 30, 96, 50, u, 1.5)) + r(947, 33, 90, 20, N ? "#33242a" : "#7d5230") + r(947, 56, 90, 21, N ? "#33242a" : "#7d5230");
  const bk = ["#e5484d", "#2496ed", "#f5b400", "#43a047", "#7f77dd", "#fff", "#1d9e75", "#ef9f27", "#d4537e"];
  o +=
    Array.from({ length: 12 }, (_, i) => r(949 + i * 5.6, 35 + ((i * 5) % 4), 4.8, 18 - ((i * 5) % 4), bk[i % 9], 0.6)).join("") +
    Array.from({ length: 9 }, (_, i) => r(975 + i * 6.7, 59 + ((i * 3) % 4), 5.7, 18 - ((i * 3) % 4), bk[(i + 4) % 9], 0.6)).join("") +
    r(950, 62, 20, 15, "#fff", 1) +
    l("M953 66h14M953 70h9", "#b4a090", 1.2) +
    r(1019, 41, 16, 12, "#0E9AA7", 1);
  if (D.downloads) o += cloud(1027, 14, 0.62) + g(1027, 26, l("M0 -6V6M-4.5 2L0 6.5L4.500 2", N ? "#6fe3ec" : "#0A7680", 2.4), 1, D.downloading ? 'class="bo"' : 'opacity=".55"');
  // lamp and armchair
  o +=
    l("M1112 78V24", N ? "#d5c7b8" : "#7b6656", 2) +
    el(1112, 79, 9, 2, "#7b6656") +
    p("M1101 26L1105 10H1119L1123 26Z", N ? "#ffe3a6" : "#fff6e0", 'stroke="#e6c79a" stroke-width=".7"') +
    glow(1112, 28, 40, "#ffd98a", N ? 0.85 : 0.45);
  o +=
    G("#2aa3ae", "#0b6b75", (u) => p("M1052 80V54Q1052 44 1062 44H1086Q1096 44 1096 54V80H1090V76H1058V80Z", u)) +
    r(1048, 56, 10, 21, "#13929f", 5) +
    r(1090, 56, 10, 21, "#13929f", 5) +
    r(1057, 61, 34, 8, "#5fd0d8", 3);
  return [back, o];
};

/** Sign-ins: the entrance hall. */
export const homelabSceneSignins = (kit, D) => {
  const { N, R, r, ci, p, l, g, t, G, glow, fade, wall, floor, person, esc } = kit;
  const back = wall("#eaf6f6", "#cfe6e8", "#10232b", "#214049") + floor(N ? "#3d5a63" : "#a9c9cd", N ? "#29424a" : "#83a9ae", "#fff");
  let o = "";
  let d = "";
  for (let i = 0; i < 10; i++) d += r(440 + i * 80, 0, 76, 80, "#fff", 0, `opacity="${N ? 0.035 : 0.35}"`);
  d += r(440, 0, R - 440, 4, N ? "#365660" : "#a9cdd1");
  o += fade(d);
  // entrance
  o += g(
    18,
    0,
    r(518, 10, 82, 70, N ? "#4d6b75" : "#8fb3b9", 1.5) +
      G(N ? "#16304a" : "#a8dcf2", N ? "#2b5470" : "#e9f8fd", (u) => r(521, 13, 37, 67, u) + r(560, 13, 37, 67, u)) +
      l("M526 60L548 18M566 60L588 18", "#fff", 2.4, 'opacity=".45"') +
      r(554, 42, 1.8, 12, "#fff") +
      r(562, 42, 1.8, 12, "#fff") +
      r(536, 3, 46, 7.5, "#0A7680", 1.5) +
      l("M552 6.7h12m-3 -2.2l3 2.2 -3 2.2", "#fff", 1.2),
  );
  // visitors
  o += person(634, 80, "#e8853f", "#3b2a20", "#c98f68", 1.05);
  // gates
  const tq = (x, okk) =>
    G(N ? "#d5dfe5" : "#ffffff", N ? "#8a9ca6" : "#c2d1d8", (u) => r(x, 46, 22, 34, u, 3)) +
    r(x - 1, 43, 24, 4.5, "#33434f", 1.5) +
    r(x + 5, 51, 12, 9, okk ? "#1c7d4a" : "#a51f22", 1.5) +
    (okk ? l(`M${x + 8} 55.5l2.200 2.2 4 -4.4`, "#fff", 1.5) : l(`M${x + 8.5} 53l5 5M${x + 13.5} 53l-5 5`, "#fff", 1.5)) +
    glow(x + 11, 42, 16, okk ? "#33d17f" : "#ff3b3b", N ? 0.9 : 0.65) +
    ci(x + 11, 42, 2.5, okk ? "#35d07f" : "#ff4d4d", okk ? "" : 'class="bl"');
  o +=
    tq(650, 1) +
    l("M672 60L692 70", N ? "#c5d2da" : "#7f929d", 3) +
    person(706, 80, "#5b8fe0", "#c9a24a", "#f0c4a0", 1.05) +
    l("M711 56L722 54", "#5b8fe0", 3) +
    r(721, 50, 6, 8, "#fff", 1, 'stroke="#5f7480" stroke-width=".6"') +
    tq(732, 1) +
    l("M754 60H782", N ? "#c5d2da" : "#7f929d", 3);
  if (D.tries)
    o +=
      person(792, 80, "#4a4f5c", "#23262d", "#d9a883", 1.05) +
      p("M786.500 43Q792 36 797.5 43L797 47.5H787Z", "#23262d") +
      r(787.5, 42.5, 9, 2.4, "#11141a", 1) +
      tq(812, 0) +
      l("M834 60H846", "#e5383b", 3) +
      g(
        792,
        20,
        p("M-13 -10H13Q16 -10 16 -7V3Q16 6 13 6H3L0 11L-3 6H-13Q-16 6 -16 3V-7Q-16 -10 -13 -10Z", N ? "#5c2329" : "#fff", 'stroke="#e5383b" stroke-width="1.2"') +
          t(0, 1, `× ${D.tries > 99 ? "99+" : D.tries}`, N ? "#ff9a9c" : "#d42a2d", D.tries > 99 ? 7 : 8.5),
      );
  else o += person(792, 80, "#2aa89a", "#5a3a26", "#e6b48f", 1.05) + tq(812, 1);
  // the login screen and its shield
  o += (N ? glow(930, 40, 80, "#6fe3ec", 0.35) : "") + homelabSsoScene(866);
  // one locker per application
  o +=
    G(N ? "#7f929c" : "#f4f9fa", N ? "#56686f" : "#c6d6da", (u) => r(1020, 8, 92, 72, u, 2)) +
    [0, 1, 2, 3, 4, 5]
      .map((i) => {
        const a = D.apps[i],
          x = 1024 + (i % 3) * 28.6,
          y = 12 + Math.floor(i / 3) * 33;
        return (
          r(x, y, 26.5, 30, N ? "#41535b" : "#fff", 1.5, 'stroke="#9fb6bc" stroke-width=".7"') +
          (a
            ? r(x + 6, y + 5, 14.5, 14.5, a.color, 3) + t(x + 13.25, y + 15.8, esc((a.name.trim()[0] || "?").toUpperCase()), "#fff", 9.5) + l(`M${x + 8} ${y + 24.5}h10`, "#2aa866", 1.8)
            : l(`M${x + 8} ${y + 7}h10M${x + 8} ${y + 11}h10`, N ? "#64777f" : "#c6d6da", 1.3) + ci(x + 13.25, y + 21, 2, N ? "#64777f" : "#c6d6da"))
        );
      })
      .join("");
  return [back, o];
};

/** Settings: the workshop. */
export const homelabSceneSettings = (kit) => {
  const { N, R, r, ci, p, l, g, G, glow, fade, wall, floor, pot, led } = kit;
  const back = wall("#f1f3f0", "#dfe4df", "#20262a", "#343d42") + floor(N ? "#5a656b" : "#b3bcb5", N ? "#3d474c" : "#8d9890", "#fff");
  let o = "";
  let dots = "";
  for (let y = 0; y < 6; y++) for (let i = 0; i < 40; i++) dots += `M${562 + i * 9.5} ${8 + y * 7.6}h.1`;
  o += fade(r(440, 0, R - 440, 3, N ? "#4d5a60" : "#b9c2bb"), 440, 560) + (N ? glow(1000, 26, 120, "#ffd08a", 0.4) : "");
  o += G(N ? "#9b7348" : "#e3bd87", N ? "#7a5836" : "#cfa268", (u) => r(554, 4, 386, 46, u, 2)) + l(dots, N ? "#5c4027" : "#a87c48", 1.5);
  // tools
  const m = N ? "#dfe6ec" : "#6b7986";
  o +=
    g(582, 28, p("M-3 18V-4Q-9 -8 -7 -15L-2 -11H2L7 -15Q9 -8 3 -4V18Q0 21 -3 18Z", m)) +
    g(612, 26, r(-3.5, -1, 7, 20, "#e5484d", 3) + r(-1.3, -17, 2.6, 17, m) + p("M-2.2 -17h4.400l-1 -3h-2.4Z", m)) +
    g(636, 26, r(-3.5, -1, 7, 20, "#f5b400", 3) + r(-1.3, -17, 2.6, 17, m)) +
    g(664, 28, l("M-6 18Q-7 4 0 -3Q7 4 6 18", "#2496ed", 4) + p("M-3.5 -4L-4.5 -15Q0 -19 4.5 -15L3.500 -4Z", m)) +
    g(700, 26, r(-1.8, -8, 3.6, 27, "#b67c47", 1.5) + p("M-13 -17H8Q13 -16 13 -9H-13Z", m));
  // gears
  const gear = (x, y, q, c, k, cl) =>
    g(
      x,
      y,
      `<g class="${cl}">${Array.from({ length: k }, (_, i) => `<rect x="${-q * 0.17}" y="${-q * 1.24}" width="${q * 0.34}" height="${q * 0.5}" rx=".8" fill="${c}" transform="rotate(${(i * 360) / k})"/>`).join("")}${ci(0, 0, q, c)}${ci(0, 0, q * 0.66, "#fff", 'opacity=".25"')}${ci(0, 0, q * 0.32, N ? "#7a5836" : "#d6ab73")}</g>`,
    );
  o += gear(748, 28, 14, "#0E9AA7", 10, "sp") + gear(776, 18, 8.5, "#e8853f", 8, "rs") + gear(774, 39, 7.5, "#5b8fe0", 8, "rs");
  // mixing desk
  o +=
    G("#37424e", "#222a33", (u) => r(804, 8, 124, 38, u, 3)) +
    [0.3, 0.7, 0.5, 0.85, 0.4]
      .map((v, i) => {
        const x = 816 + i * 12;
        return l(`M${x} 14V40`, "#0f151b", 2.6) + l(`M${x} ${40 - v * 24}V40`, "#13b3c0", 2.6) + r(x - 4, 38 - v * 24, 8, 5, "#e9eef3", 1.5);
      })
      .join("") +
    [0, 1, 2]
      .map((i) => r(878, 13 + i * 10, 18, 7.5, i === 1 ? "#5b6876" : "#13a3b0", 3.75) + ci(i === 1 ? 882 : 892, 16.7 + i * 10, 2.9, "#fff") + l(`M902 ${16.7 + i * 10}h18`, "#93a1b0", 1.8))
      .join("");
  // drawers
  o +=
    r(954, 6, 70, 44, N ? "#4e5b63" : "#a7b3ac", 2) +
    Array.from({ length: 12 }, (_, i) => {
      const x = 957 + (i % 4) * 16.2,
        y = 9 + Math.floor(i / 4) * 13.3;
      return r(x, y, 14.5, 11.6, ["#e5484d", "#f5b400", "#2496ed", "#43a047"][(i * 3 + Math.floor(i / 4)) % 4], 1) + r(x + 4, y + 6.5, 6.5, 2.2, "#fff", 1);
    }).join("");
  // workbench
  o +=
    G(N ? "#a87a4c" : "#d9a46c", N ? "#825a35" : "#b98249", (u) => r(560, 60, 552, 6, u, 1)) +
    [570, 824, 1096].map((x) => r(x, 66, 7, 14, N ? "#5c4027" : "#91622f")).join("") +
    r(584, 66, 90, 10, N ? "#6b4c30" : "#a5733c", 1) +
    ci(629, 71, 1.7, "#fff");
  let bench = G("#48525f", "#1e252e", (u) => r(0, 40, 96, 20, u, 2));
  for (let i = 0; i < 4; i++) bench += r(5 + i * 16, 44, 13, 12, "#11171e", 1) + led(8 + i * 16, 53, "#4fe08a", i % 2);
  bench += r(72, 44, 19, 12, "#0f5e68", 1) + l("M75 51l4 -3 3 2 6 -4", "#6fe3ec", 1.1);
  // on the workbench
  o +=
    g(652, 15, bench, 0.75) +
    g(610, 60, p("M-20 0L-14 -4H14L20 0Z", "#4b5866") + r(-12, -11, 9, 8, "#33506e", 1) + r(3, -11, 9, 8, "#33506e", 1) + r(-4, -9, 8, 4, "#c3cdd6") + l("M12 -7H23M23 -11V-3", "#8b98a5", 2));
  o += r(850, 57.4, 44, 2.6, "#8b98a5", 1);
  o += r(906, 53, 34, 7, "#fff", 1) + l("M910 56.5h20", "#b4bfc6", 1.2) + l("M944 59L966 55", "#e5484d", 2.4) + l("M966 55l5 -1", m, 1.5);
  // lamp
  o +=
    r(1070, 56, 24, 4, "#33506e", 2) +
    l("M1082 57V34L1058 20", N ? "#cbd3dc" : "#56616d", 2.6) +
    ci(1082, 34, 2.6, "#33506e") +
    g(1052, 20, p("M-14 10L-2 -8L10 -1L4 13Z", "#0E9AA7")) +
    glow(1040, 40, 38, "#ffe08a", N ? 0.9 : 0.55);
  o += pot(543, 80, 0.9);
  return [back, o];
};

/** Resources: the control room, a screen per machine with its four bars, and the owl that keeps an eye on them. */
export const homelabSceneResources = (kit, D) => {
  const { N, L, R, r, ci, el, p, l, g, G, glow, wall, floor, pot, rack, ko, flow } = kit;
  const wood = N ? "#7a5b3e" : "#b98552",
    leg = N ? "#6d5138" : "#a87645";
  let back = wall("#e9f6f4", "#d2e8e8", "#0e1c2b", "#1a3348");
  for (let x = Math.ceil(L / 50) * 50; x < R; x += 50) back += r(x, 0, 1.2, 80, N ? "#24405a" : "#c6dbe0", 0, 'opacity=".6"');
  back += r(L, 64, R - L, 16, N ? "#16293b" : "#c9dfe3") + floor(N ? "#33495c" : "#9db7bd", N ? "#22364a" : "#7d9aa2", "#fff");
  let o = r(580, 9, 636, 2.4, N ? "#2f5570" : "#a9c8cf") + rack(586, 20, 30, 60) + rack(618, 20, 30, 60, 2) + flow("M648 76H700", "#13b3c0", 1.6);
  // A phone has room for one screen between the status pill and the round button: the last one, the first to look at
  const list = (D.servers || []).slice(kit.phone ? -1 : 0);
  let screens = "";
  list.forEach((s, i) => {
    const x = 932 - (list.length - 1 - i) * 88;
    if (N && s.up) screens += glow(x + 40, 27, 52, "#57cb6a", 0.22);
    screens += l(`M${x + 40} 0V6`, "#6b7885", 2) + r(x, 5, 80, 45, "#26303b", 3) + r(x + 3, 8, 74, 39, s.up ? "#0d1613" : "#1a1f25", 1.5);
    if (!s.up) screens += ko(x + 40, 27, 1.7);
    else
      s.bars.forEach((b, j) => {
        const y = 13 + j * 8.4;
        screens += r(x + 7, y, 8, 3.4, "#8fa59a", 1, 'opacity=".75"') + r(x + 18, y, 54, 3.4, "#24312b", 1) + r(x + 18, y, Math.max(2, 0.54 * b.v), 3.4, { warn: "#ffb84a", crit: "#ff6b6b" }[b.level] || "#57cb6a", 1, j ? "" : 'class="bl"');
      });
  });
  o += kit.phone ? `<g transform="translate(194 0) scale(.8)">${screens}</g>` : screens;
  // the desk
  o +=
    r(700, 63, 268, 3, wood, 1) + r(708, 66, 3, 14, leg) + r(957, 66, 3, 14, leg) +
    r(800, 59, 52, 4, "#3b4552", 1) + l("M804 61h44", "#8fa0b0", 1, 'stroke-dasharray="2 2"') + el(864, 61.5, 4, 2, "#3b4552") +
    r(884, 55, 8, 8, "#0E9AA7", 1.5) + l("M892 57q4 0 4 2.5t-4 2.5", "#0E9AA7", 1.4) + r(724, 60, 30, 3, "#fff", 0.5) + r(727, 57, 26, 3, "#57cb6a", 0.5) +
    l("M932 63v-5", "#6b7885", 1.6) + r(914, 54, 36, 4, "#57cb6a", 2);
  // the owl, past what a phone keeps of the scene: the round button would cover it
  o += g(
    1082,
    80,
    el(0, -1, 17, 2.6, "#000", 'opacity=".18"') + r(-1.5, -26, 3, 26, leg) + r(-15, -27, 30, 3, wood, 1.5) +
      G("#a9784f", "#7b5233", (u) => p("M-13 -40C-13 -58 13 -58 13 -40C13 -30 7 -26 0 -26S-13 -30 -13 -40Z", u)) +
      p("M-12 -51L-13 -60L-5 -55ZM12 -51L13 -60L5 -55Z", "#7b5233") + el(0, -34, 7.5, 7, "#e8cfa8") +
      [-5.6, 5.6].map((x) => ci(x, -46, 5.6, "#fff", 'stroke="#57cb6a" stroke-width="1.6"') + ci(x - 1, -46, 2.5, "#1f2328")).join("") +
      p("M-2 -42H2L0 -38Z", "#f2a63b") + l("M-4 -27v2M-2 -27v2M4 -27v2M2 -27v2", "#f2a63b", 1.2),
  );
  return [back, o + pot(1116, 80, 0.9)];
};
