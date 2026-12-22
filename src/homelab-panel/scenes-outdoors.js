// The outdoor scenes of the header, one per tab (see scene.js), as scenes-rooms.js does.

/** Docker: the harbour. */
export const homelabSceneContainers = (kit, D) => {
  const { N, L, R, r, ci, p, l, g, G, glow, cloud, sun, moon, sky, ok, ko } = kit;
  const col = ["#e5484d", "#f5b400", "#43a047", "#2496ed", "#7f77dd", "#1d9e75", "#ef9f27", "#d4537e"];
  const box = (x, y, c, w = 24, h = 11) =>
    r(x, y, w, h, c, 0.8) +
    l(Array.from({ length: 5 }, (_, i) => `M${x + 4 + (i * (w - 8)) / 4} ${y + 2}v${h - 4}`).join(""), "#000", 0.9, 'opacity=".2"') +
    r(x, y, w, 1.3, "#fff", 0, 'opacity=".35"');
  const quay = N ? "#6f7c8b" : "#c4ccd4";
  const back =
    sky("#9ed7f4", "#f1fafc") + p("M420 62Q500 50 580 58T760 55T960 60V64H420Z", N ? "#1c3550" : "#b9dbe2") + G(N ? "#25629a" : "#63c2f0", N ? "#143d68" : "#2f93d4", (u) => r(L, 63, R - L, 27, u));
  let o = (N ? moon(772, 18) : sun(655, 17, 10)) + cloud(790, 14, 0.6) + cloud(480, 14, 0.5);
  // lighthouse
  o +=
    (N
      ? G("#ffe9a8", "#ffe9a8", (u) => p("M572 18L760 4V34Z", u, 'opacity=".5" class="bl"'), 1).replace(/(<stop offset="1"[^>]*)\/>/, '$1 stop-opacity="0"/>') + glow(569, 18, 20, "#ffe08a", 0.9)
      : "") +
    G("#fff", "#d6dee6", (u) => p("M562 24H576L580 62H558Z", u)) +
    p("M561.300 32H576.800L577.800 41H560.300ZM559.500 49H578.700L579.500 57H558.700Z", "#e5484d") +
    r(561, 14, 16, 10, "#26384c", 1) +
    r(564, 15.5, 10, 7, "#ffe27a") +
    p("M559 14L569 7L579 14Z", "#c93a3f") +
    p("M540 68Q550 58 562 61T588 60Q598 62 604 68Z", N ? "#33475a" : "#8d9ba6");
  // sailing boat
  o += g(612, 64, p("M-11 0H11L7 5H-7Z", "#c5764a") + r(-0.6, -20, 1.2, 20, "#7a5b3e") + p("M1.500 -19L11 -2H1.500Z", "#fff") + p("M-1.5 -16L-9 -2H-1.5Z", "#ffd9c2"), 0.8, 'class="bo"');
  // the whale
  const cargo = [
    [30, -27, 0],
    [42, -27, 1],
    [54, -27, 2],
    [66, -27, 0],
    [78, -27, 7],
    [42, -36, 5],
    [54, -36, 6],
    [66, -36, 3],
    [54, -45, 4],
  ];
  o += g(
    655,
    67,
    `<g class="bo"><path d="M0 -4C0 -14 14 -18 40 -18H82C90 -18 94 -16 96 -12C100 -16 106 -24 112 -24C110 -18 108 -12 102 -8C98 4 82 12 56 12C24 12 0 8 0 -4Z" fill="#2496ed"/><path d="M4 2C14 8 34 10 56 10C76 10 90 6 98 -2C94 8 80 14 56 14C30 14 10 10 4 2Z" fill="#e8f4fd"/><path d="M6 -10Q14 -16 40 -16H80" stroke="#7cc4fa" stroke-width="1.4" fill="none" stroke-linecap="round"/><circle cx="14" cy="-6" r="2.1" fill="#0b2a4a"/><circle cx="14.7" cy="-6.7" r=".7" fill="#fff"/><path d="M22 0q5 3.5 9 0" stroke="#1b74bf" stroke-width="1.2" fill="none"/>${cargo.map(([a, b, c]) => box(a, b, col[c], 11.4, 9)).join("")}<path d="M20 -19Q18 -27 13 -28M20 -19Q21 -28 26 -29" stroke="#bfe6fb" stroke-width="1.7" fill="none" stroke-linecap="round"/></g>`,
    1.08,
  );
  // quay and crane
  const st = N ? "#c08a2e" : "#f0a52c";
  o +=
    G(quay, N ? "#46525f" : "#8e99a5", (u) => r(842, 66, R - 842, 24, u)) +
    r(842, 66, R - 842, 2.4, N ? "#93a0ae" : "#e9edf1") +
    [0, 1, 2, 3].map((i) => r(850 + i * 92, 71, 9, 11, "#2b333c", 2)).join("");
  o +=
    l("M884 66V12M940 66V12M884 40L940 14M940 40L884 14M884 66L940 40", st, 2.4) +
    l("M800 11H996", st, 3.6) +
    l("M806 9L884 2.5L990 9.5M912 3V11", st, 1.2) +
    r(902, 13, 14, 8, "#33506e", 1) +
    r(904, 14.5, 6, 4, "#bfe6fb") +
    r(822, 12, 12, 4, "#33506e", 1) +
    l("M824 16V26M832 16V26", "#445", 0.8) +
    box(815, 26, "#1d9e75", 26, 12) +
    ok(828, 32, 0.8);
  o += box(954, 55, col[3]) + box(954, 44, col[6]) + box(980, 55, col[2]) + box(980, 44, col[0]) + box(980, 33, col[4]) + box(1006, 55, col[1]) + box(1006, 44, col[7]);
  // the stopped containers, set apart
  const gy = N ? "#6d7a88" : "#aab4bf";
  if (D.stopped) {
    o += box(1044, 55, gy, 26) + ko(1057, 60.5);
    if (D.stopped > 1) o += box(1044, 44, gy, 26) + ko(1057, 49.5);
    o += l("M1038 66V39H1076V66", "#e5383b", 1.1, 'stroke-dasharray="3 2.5"');
  }
  o += g(
    1096,
    66,
    r(-13, -15, 17, 11, "#f0a52c", 1.5) +
      p("M-6 -15V-24H4V-15Z", "#33506e") +
      r(-4, -22, 6, 6, "#bfe6fb") +
      r(5, -26, 2, 24, "#4a5663") +
      r(6, -4, 12, 1.7, "#4a5663") +
      ci(-8, -2.5, 3, "#222") +
      ci(2, -2.5, 3, "#222"),
  );
  const wave = (y, c, e = "") => l(`M${L} ${y}q8 -3 16 0${"t16 0".repeat(Math.max(1, Math.floor((842 - L) / 16) - 1))}`, c, 1.2, e);
  return [back, wave(68, N ? "#5a97c9" : "#c8ecfc") + o + wave(79, N ? "#3b78ac" : "#8fd2f3", 'class="dr"')];
};

/** Availability: the airport. */
export const homelabSceneServices = (kit, D) => {
  const { N, L, R, r, ci, p, l, g, t, G, glow, cloud, moon, sky, road, span } = kit;
  const back =
    sky("#bcdcf3", "#fdeee0", "#101a30", "#3a4468") +
    span(p("M0 68Q200 56 400 64T800 60T1216 58V82H0Z", N ? "#26375a" : "#c6d9d4")) +
    G(N ? "#2c4a48" : "#a8d3a4", N ? "#223a3a" : "#86bd88", (u) => r(L, 68, R - L, 14, u)) +
    road(N ? "#3f4a59" : "#8d98a4", N ? "#2b3441" : "#6d7985", 84.5, "20 16");
  let o = (N ? moon(1010, 17) : glow(500, 62, 90, "#ffcf96", 0.7)) + cloud(560, 16, 0.6) + cloud(850, 14, 0.75);
  // a plane landing
  const pl = (x, y, s, c, e) =>
    g(
      x,
      y,
      p("M-24 0Q-26 -5 -18 -5H14Q24 -4 26 0Q22 4 12 4H-16Z", "#fff", 'stroke="#a9b8c8" stroke-width=".5"') +
        p("M-22 -4L-28 -14H-22L-14 -5Z", c) +
        p("M-4 1L-14 10H-7L8 1Z", N ? "#9fb0c4" : "#c3d0dd") +
        [0, 1, 2, 3, 4, 5].map((i) => r(-10 + i * 4, -3, 2, 2, "#3b6b9a", 0.6)).join("") +
        p("M17 -3.5H22L24 -1H17Z", "#3b6b9a"),
      s,
      e,
    );
  o += g(0, 0, l("M560 24L640 33", N ? "#6d84a8" : "#fff", 1.6, 'opacity=".8" stroke-dasharray="7 5"')) + pl(676, 37, 1, "#0E9AA7", 'class="bo"');
  // terminal
  o +=
    G(N ? "#44566f" : "#f4f8fb", N ? "#2f3f55" : "#ccd9e4", (u) => p("M880 50Q960 34 1046 46V72H880Z", u)) +
    l("M880 50Q960 34 1046 46", N ? "#8a9db5" : "#0E9AA7", 2.4) +
    Array.from({ length: 12 }, (_, i) => r(887 + i * 13, 54, 9.5, 12, N ? "#ffdc93" : "#8fc6e8", 1)).join("") +
    r(948, 45, 52, 6.5, "#0A7680", 1.5) +
    t(974, 50.2, "HOMELAB", "#fff", 5.4);
  // radar
  o +=
    l("M852 72L858 46L864 72M855 60h7", N ? "#8fa1b8" : "#7c8c9c", 1.8) +
    g(858, 40, `<g class="sw">${p("M-13 -7Q0 9 13 -7Q0 -2 -13 -7Z", N ? "#d5deea" : "#fff", 'stroke="#7c8c9c" stroke-width=".8"') + l("M0 0V-10", "#7c8c9c", 1.2) + ci(0, -11, 1.8, "#e5484d")}</g>`);
  // control tower
  o +=
    G(N ? "#8494a8" : "#ffffff", N ? "#56667b" : "#c5d2de", (u) => p("M1064 72L1068 32H1092L1096 72Z", u)) +
    p("M1054 14H1106L1098 32H1062Z", N ? "#ffdf98" : "#5fa9d6") +
    l("M1068 14L1071 32M1080 14V32M1092 14L1089 32", N ? "#6b5a34" : "#fff", 1.3) +
    p("M1062 15L1071 15L1068 31L1064 31Z", "#fff", 'opacity=".35"') +
    r(1050, 10, 60, 4.6, N ? "#99a8ba" : "#33506e", 1.5) +
    r(1058, 32, 44, 3, N ? "#99a8ba" : "#33506e", 1) +
    r(1079, -1, 2, 11, "#7c8c9c") +
    ci(1080, 1.5, 2.6, "#e5484d", 'class="bl"') +
    (N ? glow(1080, 22, 44, "#ffdc93", 0.5) : "") +
    [44, 54, 64].map((y) => r(1076, y, 8, 4, N ? "#ffdf98" : "#8fc6e8", 0.8)).join("");
  // one beacon per service
  const lamp = { up: ["#33d17f", "#4fe08a"], down: ["#ff3b3b", "#ff5252"], pending: ["#ffb020", "#ffc24a"], maintenance: ["#ffb020", "#ffc24a"] };
  D.services.slice(0, 8).forEach((st, i, a) => {
    const x = 806 - (a.length - 1 - i) * 38,
      c = lamp[st];
    o +=
      r(x - 1, 54, 2, 24, N ? "#93a3b6" : "#6b7a89") +
      r(x - 4.5, 76, 9, 3, N ? "#5a6a7e" : "#8696a5", 1) +
      (c ? glow(x, 51, N ? 19 : 13, c[0], 0.75) : "") +
      r(x - 5, 46, 10, 9, "#26323f", 2) +
      ci(x, 50.5, 3.2, c ? c[1] : "#6d7883", st === "down" ? 'class="bl"' : "");
  });
  o += pl(806, 72, 0.7, "#ef9f27", "") + ci(800, 77.5, 1.5, "#222") + ci(814, 77.5, 1.5, "#222");
  return [back, o];
};

/** Reverse proxy: the toll. */
export const homelabSceneProxy = (kit, D) => {
  const { N, r, ci, p, l, g, t, G, cloud, sun, moon, sky, road, hills, person, flow, cut, esc } = kit;
  const back =
    sky("#a5dbec", "#f0faf3", "#0f2030", "#27545d") + hills(N ? "#1d4148" : "#bfe2c8", N ? "#1a3a3c" : "#a0d3a8") + road(N ? "#465160" : "#8a95a1", N ? "#2f3946" : "#69747f", 85.5, "16 14");
  let o = (N ? moon(780, 15) : sun(780, 15, 8)) + cloud(890, 16, 0.6);
  // the Internet
  o += g(556, 24, cloud(0, 0, 1.15) + g(0, -2, ci(0, 0, 9, "#0E9AA7") + l("M-9 0H9M0 -9V9M0 -9Q-8 0 0 9M0 -9Q8 0 0 9M-7.5 -4.7H7.500M-7.5 4.7H7.500", "#fff", 0.9)));
  o += flow("M556 36V68", "#0E9AA7", 2.2);
  // gantry, with the first proxied names
  const m = N ? "#8a9aad" : "#7b8997";
  o +=
    r(588, 14, 3.6, 66, m) +
    r(746, 14, 3.6, 66, m) +
    r(586, 12, 166, 2.6, m) +
    r(586, 19, 166, 1.6, m) +
    l(Array.from({ length: 14 }, (_, i) => `M${590 + i * 11.5} ${i % 2 ? 19 : 14}L${601.5 + i * 11.5} ${i % 2 ? 14 : 19}`).join(""), m, 0.9);
  const sg = (x, s) =>
    r(x, 20, 46, 21, "#1766b0", 2) +
    r(x + 1, 21, 44, 19, "none", 1.5, 'stroke="#fff" stroke-width=".9"') +
    (s ? t(x + 23, 29.5, esc(cut(s, 9)), "#fff", 7) : "") +
    l(`M${x + 23} ${s ? 32 : 25}v${s ? 5.5 : 11}m-2.5 -2.5l2.500 2.5 2.5 -2.5`, "#fff", 1.5);
  o += [0, 1, 2].map((i) => sg(596 + i * 50, D.names[i])).join("");
  // the toll booth: proxy and TLS
  o +=
    G(N ? "#d6dfe8" : "#ffffff", N ? "#94a3b4" : "#d3dee7", (u) => r(806, 34, 46, 46, u, 2)) +
    r(800, 28, 58, 7, "#0A7680", 2) +
    t(829, 33.5, "PROXY", "#fff", 5.6) +
    r(812, 40, 34, 16, N ? "#ffdf98" : "#8fd0ea", 1) +
    person(829, 68, "#0E9AA7", "#4a3328", "#d9a27c", 0.62) +
    r(806, 56, 46, 24, N ? "#aebac8" : "#e9eff4") +
    r(806, 56, 46, 2, "#0A7680");
  o += g(829, 70, p("M0 -9L8 -6V0Q8 7 0 10Q-8 7 -8 0V-6Z", "#13a3b0") + r(-3.5, -1, 7, 5.6, "#fff", 1) + l("M-2 -1v-1.7a2 2 0 0 1 4 0V-1", "#fff", 1.3));
  o +=
    r(862, 58, 7, 22, "#f0a52c", 1) +
    g(865, 61, r(0, -2, 52, 3.6, "#fff", 1.5) + [0, 1, 2, 3].map((i) => r(4 + i * 13, -2, 6.5, 3.6, "#e5383b")).join("")).replace("translate(865 61)", `translate(865 61) rotate(${D.up ? -52 : 0})`) +
    ci(865.5, 55, 2.4, D.up ? "#35d07f" : "#ff4d4d", D.up ? "" : 'class="bl"');
  // the services behind it
  const hs = (x, h, c, rf, ic, s) =>
    G(N ? "#59687a" : c, N ? "#3c4a5b" : c, (u) => r(x, 80 - h, 40, h, u, 1.5)) +
    p(`M${x - 3} ${80 - h}L${x + 20} ${68 - h}L${x + 43} ${80 - h}Z`, rf) +
    ic +
    r(x + 15, 67, 10, 13, N ? "#ffdf98" : "#6e5443", 1) +
    t(x + 20, 64, s, N ? "#fff" : "#28323e", 5.4);
  const icon = {
    photo: (x, y) => g(x, y, r(-8, -6, 16, 12, "#fff", 1.5, 'stroke="#8c98a5" stroke-width=".9"') + p("M-6.5 4L-2 -2L1 1.5L3 -.5L6.500 4Z", "#43a047") + ci(3.5, -2.7, 1.5, "#f5b400"), 0.85),
    cloud: (x, y) => g(x, y, p("M-7 4a3.500 3.5 0 0 1 0 -7a5 5 0 0 1 9.5 -1a4 4 0 0 1 2 8Z", "#fff", 'stroke="#4a86cf" stroke-width=".8"')),
    media: (x, y) => g(x, y, r(-9, -6, 18, 12, "#28323e", 1.5) + p("M-2.5 -3.5L4 0L-2.5 3.5Z", "#fff"), 0.8),
    home: (x, y) => g(x, y, p("M0 -6L7 .5H4.500V6H-4.5V.5H-7Z", "#18a0dc")),
    other: (x, y) => g(x, y, r(-7, -5, 14, 10, "#fff", 1.5, 'stroke="#8c98a5" stroke-width=".9"') + l("M-4 -2H4M-4 1.5H1", "#0E9AA7", 1.2)),
  };
  const kind = (s, i) =>
    !s
      ? ["photo", "cloud", "media"][i]
      : /photo|immich|image|pic/i.test(s)
        ? "photo"
        : /cloud|nas|file|drive/i.test(s)
          ? "cloud"
          : /media|tv|jelly|plex|emby|video|film/i.test(s)
            ? "media"
            : /^(ha|home|hass)/i.test(s)
              ? "home"
              : "other";
  [
    [930, 40, "#fff3df", "#ef8f4c"],
    [988, 46, "#e4f0fb", "#4a86cf"],
    [1046, 37, "#efe8fb", "#8a6fd1"],
  ].forEach(([x, h, c, rf], i) => {
    const s = D.names[i];
    if (D.names.length && !s) return;
    o += hs(x, h, c, rf, icon[kind(s, i)](x + 20, 91 - h), s ? esc(cut(s, 8)) : "");
  });
  // requests
  const car = (x, c, e = "") =>
    g(
      x,
      85,
      p("M-15 -2V-7Q-14 -9 -10 -9L-6 -15H5L10 -9Q15 -8.5 15 -5V-2Z", c) +
        p("M-8 -9.5L-5 -13.5H-.5V-9.5ZM1 -9.5V-13.5H4L7.500 -9.5Z", N ? "#ffe9b8" : "#dff2fb") +
        ci(-8, -2, 3, "#222") +
        ci(8, -2, 3, "#222") +
        ci(-8, -2, 1.2, "#ccd") +
        ci(8, -2, 1.2, "#ccd") +
        (N ? p("M15 -6L30 -9V-1Z", "#ffe9a8", 'opacity=".5"') : ""),
      1,
      e,
    );
  return [back, o + car(560, "#e5484d") + car(664, "#5b8fe0") + car(778, "#f5b400") + (D.up ? car(900, "#2aa89a") : "")];
};

/** Network: the street and its fibres. */
export const homelabSceneNetwork = (kit, D) => {
  const { N, L, R, r, ci, el, p, l, g, G, fade, cloud, moon, sky, tree, led, ko, flow } = kit;
  const back =
    sky("#b5d9f7", "#f3f7ff", "#111a36", "#344b86") +
    G(N ? "#4a3d36" : "#d6b893", N ? "#33291f" : "#b08d63", (u) => p(`M${L} 72H430C500 72 500 57 552 57H${R}V90H${L}Z`, u)) +
    l(`M${L} 72H430C500 72 500 57 552 57H${R}`, N ? "#4d7a5a" : "#8ccb92", 2.6) +
    Array.from({ length: Math.ceil((R - L) / 36) }, (_, i) => {
      const x = Math.round(L) + 18 + i * 36;
      return el(x, (x < 540 ? 77 : 64) + ((i * 17) % (x < 540 ? 10 : 22)), 3 + (i % 3), 1.7, "#000", 'opacity=".09"');
    }).join("");
  let o = (N ? moon(700, 16) : "") + cloud(560, 18, 0.6) + cloud(800, 15, 0.6);
  o += fade(p("M440 58V36h22V26h26V40h18V30h30V44h20V22h16V44h26V34h30V46h24V28h22V46h30V36h34V48h24V32h22V48h40V38h30V48h26V30h20V46h40V36h30V48h30V34h24V46h40V58Z", N ? "#263a68" : "#c5d9f0"));
  // links
  const ac = N ? "#6fe3ec" : "#0E9AA7";
  o += [
    ["M604 44Q680 0 752 34", 0],
    ["M752 34Q822 -6 892 36", 0.5],
    ["M892 36Q980 -4 1070 12", 1],
  ]
    .map(([q]) => l(q, ac, 1.2, 'opacity=".45"') + (D.up ? flow(q, ac, 2) : ""))
    .join("");
  const h = (x, w, ht, c, rf) => {
    let q =
      G(c, N ? "#4d4a5c" : c, (u) => r(x, 56 - ht, w, ht, N ? "#5a5a70" : u, 1)) +
      p(`M${x - 5} ${56 - ht}L${x + w / 2} ${42 - ht}L${x + w + 5} ${56 - ht}Z`, rf) +
      r(x + w / 2 - 4, 45, 8, 11, "#6b4a35", 1);
    for (const a of [5, w - 13]) q += r(x + a, 60 - ht, 8, 7, N ? "#ffdc93" : "#8fc6e8", 0.8, 'stroke="#fff" stroke-width=".9"');
    return q + g(x + w / 2, 36 - ht, [3, 6.5, 10].map((k, i) => l(`M${-k} ${-k * 0.75}Q0 ${-k * 1.6} ${k} ${-k * 0.75}`, ac, 1.7, `class="wv" style="--d:${i * 0.25}s"`)).join("") + ci(0, 0, 1.7, ac));
  };
  o += h(580, 48, 26, "#fff3df", "#d9705a") + h(730, 44, 24, "#e4f0fb", "#4a86cf") + h(866, 52, 26, "#fbe6dc", "#5a9a72");
  // mast
  o +=
    l("M1060 56L1067 4H1073L1080 56M1062 44L1078 34M1078 44L1062 34M1064 30L1076 22M1076 30L1064 22M1066 18L1074 12", N ? "#c5d0e0" : "#5f6f82", 1.7) +
    r(1061, 6, 5, 12, N ? "#e8eef6" : "#fff", 1, 'stroke="#5f6f82" stroke-width=".7"') +
    r(1074, 6, 5, 12, N ? "#e8eef6" : "#fff", 1, 'stroke="#5f6f82" stroke-width=".7"') +
    ci(1070, 2, 2.3, "#e5484d", 'class="bl"') +
    [0, 1].map((i) => l(`M${1084 + i * 6} ${5 - i * 3}Q${1090 + i * 8} 12 ${1084 + i * 6} ${19 + i * 3}`, ac, 1.7, `class="wv" style="--d:${i * 0.3}s"`)).join("");
  // the street cabinet: box, switch, cables
  o +=
    G(N ? "#aebccd" : "#f2f6fa", N ? "#76869a" : "#c3cfdb", (u) => r(956, 14, 70, 42, u, 2)) +
    r(959, 17, 64, 36, "#1e2833", 1) +
    r(962, 20, 58, 8.5, "#3f4c5b", 1) +
    Array.from({ length: 8 }, (_, i) => r(965 + i * 6.2, 22.5, 4.6, 3.8, "#111820", 0.5) + ci(967.3 + i * 6.2, 21.3, 0.8, i === 6 ? "#ffb84a" : "#4fe08a", i % 3 ? "" : 'class="bl"')).join("") +
    r(962, 40, 27, 10, "#fff", 2) +
    led(966, 45, "#13b3c0", 1) +
    l("M970 45h14", "#c3cfdb", 1.3) +
    r(993, 40, 27, 10, "#3f4c5b", 1.5) +
    led(997, 45, "#4fe08a", 1) +
    led(1001, 45, "#4fe08a") +
    l("M1006 45h10", "#8391a0", 1.2) +
    ["#ff9d3b", "#5b8fe0", "#f2c744", "#2aa866", "#d4537e"].map((c, i) => l(`M${967.3 + i * 6.2} 26.5Q${966 + i * 7} 34 ${972 + i * 9.5} 40`, c, 1.3)).join("") +
    p("M1026 14L1040 10V52L1026 56Z", N ? "#8c9cb0" : "#dbe4ec", 'stroke="#9aa9b8" stroke-width=".6"');
  o += tree(690, 56, 0.72) + tree(836, 56, 0.6) + tree(1128, 56, 0.85) + tree(552, 56, 0.7);
  // Under the ground: a light runs through the fibres while data flows
  const du = (q, c, run = true) => l(q, N ? "#1b1613" : "#6b543b", 5) + l(q, c, 2.4) + (run ? l(q, "#fff", 1.5, `stroke-dasharray="2 16"${D.busy ? ' class="fs"' : ""}`) : "");
  o +=
    du(`M${L} 80H978V57`, D.up ? "#ff9d3b" : "#e5383b", D.up) +
    du("M604 57V72H990V57", "#5b8fe0") +
    du("M752 57V66H1002V57", "#2aa866") +
    du("M892 57V62H966V57", "#d4537e") +
    du("M1070 57V72H1014V57", "#f2c744") +
    du(`M${R} 80H1020V57`, "#38c7d3");
  return [back, o + (D.up ? "" : ko(660, 80, 1.3))];
};
