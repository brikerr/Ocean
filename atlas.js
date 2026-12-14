/* ============================================================
   ATLAS OF THE DEEP: one long descent from the surface to the trench.
   Marine life, record dives and historic vessels placed at their true
   depths on a piecewise depth scale. Plates come from atlas-plates.js.
   Reads the page's globals when present: state, oceanLab.
   Exposes window.OceanAtlas = { entries, goTo, depthAt }.
   ============================================================ */
(function () {
  'use strict';
  var PL = window.ATLAS_PLATES || {};
  var reduce = matchMedia('(prefers-reduced-motion: reduce)');

  // ---------- Entries (ids match the 3D prototype's CREATURES where they overlap) ----------
  // kind: plate | note. size in metres (body length; wingspan for manta). rec: a record dive below the usual depth.
  var E = [
    { id: 'turtle', kind: 'plate', name: 'Green sea turtle', sub: 'Chelonia mydas', depth: 30, size: 1.1, fact: 'Grazes seagrass in the sunlit shallows; most dives stay above 40 m.' },
    { id: 'scuba-limit', kind: 'note', name: 'Recreational scuba limit', depth: 40, fact: 'Below 40 m, nitrogen narcosis and long decompression stops take over.' },
    { id: 'penguin', kind: 'plate', name: 'Emperor penguin', sub: 'Aptenodytes forsteri', depth: 60, size: 1.2, rec: 564, recLabel: 'Deepest dive', fact: 'Hunts fish and krill under the sea ice, holding its breath for over 20 minutes.' },
    { id: 'tuna', kind: 'plate', name: 'Yellowfin tuna', sub: 'Thunnus albacares', depth: 90, size: 2, fact: 'A surface-layer sprinter that keeps mostly above the thermocline.' },
    { id: 'manta', kind: 'plate', name: 'Giant manta ray', sub: 'Mobula birostris', depth: 150, size: 7, sizeLabel: '7 m wide', fact: 'Filter-feeds near the surface, yet tagged mantas have dived past 1,000 m.' },
    { id: 'one-percent', kind: 'note', name: '1% of sunlight left', depth: 200, fact: 'Photosynthesis stops here. The twilight zone begins.' },
    { id: 'freedive', kind: 'note', name: 'Deepest free dive', when: 'Herbert Nitsch · 2007', depth: 214, fact: 'One breath, riding a weighted sled down and a lift bag back up.' },
    { id: 'uboat', kind: 'plate', event: true, name: 'WWII submarine', sub: 'Type VII U-boat · 1940s', depth: 250, meta: 'Depth comparison', sizeLabel: '250 m', fact: 'An illustration of a wartime submarine in the twilight zone. The depth is illustrative.' },
    { id: 'scuba', kind: 'plate', event: true, name: 'Deepest scuba dive', sub: 'Ahmed Gabr · 18 Sep 2014', depth: 332, meta: 'Record depth', sizeLabel: '332.35 m', fact: 'In the Red Sea off Dahab, Egypt, Ahmed Gabr reached 332.35 m. The descent took about 12 minutes and the return took nearly 14 hours.' },
    { id: 'narwhal', kind: 'plate', name: 'Narwhal', sub: 'Monodon monoceros', depth: 450, size: 4.5, fact: 'The tusk is a tooth. In winter it dives to the floor of Baffin Bay, often past 1,500 m.' },
    { id: 'lantern', kind: 'plate', name: 'Lanternfish', sub: 'Family Myctophidae', depth: 550, size: 0.08, fact: 'Hides at 400–700 m by day and rises to feed at night: the largest migration on Earth.' },
    { id: 'vampire', kind: 'plate', name: 'Vampire squid', sub: 'Vampyroteuthis infernalis', depth: 750, size: 0.3, fact: 'Lives in the oxygen minimum zone and lights its arm tips to confuse predators.' },
    { id: 'squid', kind: 'plate', name: 'Giant squid', sub: 'Architeuthis dux', depth: 800, size: 12, fact: 'First filmed alive in its own habitat in 2012. Its eyes are the size of dinner plates.' },
    { id: 'bathysphere', kind: 'plate', event: true, name: 'The Bathysphere', sub: 'Beebe and Barton · 15 Aug 1934', depth: 923, size: 1.45, sizeLabel: '1.45 m across', fact: 'Half a mile down: the first people to watch deep-sea life alive, through a quartz window.' },
    { id: 'last-light', kind: 'note', name: 'The last of the sunlight', depth: 1000, fact: 'Below here, every glimmer of light is made by something alive.' },
    { id: 'shark', kind: 'plate', name: 'Greenland shark', sub: 'Somniosus microcephalus', depth: 1100, size: 5, fact: 'Cruises cold water to 2,200 m at walking pace and may live 400 years.' },
    { id: 'whale', kind: 'plate', name: 'Sperm whale', sub: 'Physeter macrocephalus', depth: 1200, size: 16, rec: 2250, recLabel: 'Record dive', fact: 'Hunts squid in total darkness, finding them by sound.' },
    { id: 'jelly', kind: 'plate', name: 'Atolla jellyfish', sub: 'Atolla wyvillei', depth: 1400, size: 0.15, fact: 'A ring of blue light may attract a larger predator and interrupt an attack.' },
    { id: 'angler', kind: 'plate', name: 'Humpback anglerfish', sub: 'Melanocetus johnsonii', depth: 2000, size: 0.18, fact: 'Lures prey with a glowing tip full of bacteria.' },
    { id: 'worms', kind: 'plate', name: 'Giant tube worms', sub: 'Riftia pachyptila', depth: 2500, size: 2, fact: 'No mouth and no gut: bacteria inside them live off the vent chemicals.' },
    { id: 'gulper', kind: 'plate', name: 'Gulper eel', sub: 'Eurypharynx pelecanoides', depth: 2600, size: 0.75, fact: 'A mouth bigger than its body, and a glowing tail tip.' },
    { id: 'beaked', kind: 'note', name: 'Deepest dive by a mammal', when: 'Cuvier’s beaked whale · 2014', depth: 2992, fact: 'Tagged off California in 2014. In 2020 another stayed down 3 hours 42 minutes on one breath.' },
    { id: 'titanic', kind: 'plate', event: true, name: 'RMS Titanic', sub: 'Bow section · found 1985', depth: 3800, size: 269, sizeLabel: '269 m ship', fact: 'Settled upright on the abyssal plain, 600 m from her stern.' },
    { id: 'dumbo', kind: 'plate', name: 'Dumbo octopus', sub: 'Grimpoteuthis sp.', depth: 3900, size: 0.25, rec: 6957, recLabel: 'Deepest octopus filmed', fact: 'Flaps ear-like fins to hover just above the seafloor.' },
    { id: 'abyssal-plain', kind: 'note', name: 'The abyssal plain', depth: 4000, fact: 'Most of the seafloor on Earth lies between 3,000 and 6,000 m, in total darkness.' },
    { id: 'grenadier', kind: 'plate', name: 'Abyssal grenadier', sub: 'Coryphaenoides armatus', depth: 4800, size: 1, fact: 'A rattail scavenger, among the first to arrive at anything that sinks.' },
    { id: 'alvin', kind: 'plate', event: true, name: 'DSV Alvin', sub: 'Research submersible · 1964–', depth: 6500, size: 7, sizeLabel: '7 m', fact: 'Rated to 6,500 m since 2022. In 1986 it took the first people to see the Titanic.' },
    { id: 'roberts', kind: 'plate', event: true, name: 'USS Samuel B. Roberts', sub: 'Deepest known shipwreck · found 2022', depth: 6865, size: 93, sizeLabel: '93 m ship', fact: 'A destroyer escort sunk off Samar in 1944, found by Victor Vescovo in Limiting Factor.' },
    { id: 'snail', kind: 'plate', name: 'Hadal snailfish', sub: 'Pseudoliparis swirei', depth: 7800, size: 0.25, rec: 8336, recLabel: 'Deepest fish filmed, a related snailfish (2022)', fact: 'Soft, scaleless and translucent: built for crushing pressure, not against it. Known to about 8,000 m.' },
    { id: 'amphipod', kind: 'plate', name: 'Trench amphipod', sub: 'Hirondellea gigas', depth: 10500, size: 0.04, fact: 'Scavenges the floor of the Mariana Trench and can digest sunken wood.' },
    { id: 'cameron', kind: 'note', name: 'First solo dive to the bottom', when: 'James Cameron · 2012', depth: 10908, fact: 'Deepsea Challenger, a vertical sub he helped design.' },
    { id: 'trieste', kind: 'plate', event: true, name: 'Trieste', sub: 'Bathyscaphe · 23 Jan 1960', depth: 10916, size: 18, sizeLabel: '18 m', fact: 'Piccard and Walsh reached the floor of the Challenger Deep, the first people ever.' },
    { id: 'vescovo', kind: 'note', name: 'Limiting Factor', when: 'Victor Vescovo · 2019', depth: 10925, fact: 'The first sub built to dive the deepest point again and again.' },
    { id: 'challenger', kind: 'note', name: 'Challenger Deep', depth: 10935, fact: 'The deepest known point on Earth, in the Mariana Trench.' }
  ];
  var LANDMARKS = [
    { name: 'Eiffel Tower', depth: 330 },
    { name: 'Burj Khalifa', depth: 828 },
    { name: 'Grand Canyon', depth: 1857, verb: 'deep' },
    { name: 'Mount Everest', depth: 8849, note: 'Its summit would still be 2 km under water' }
  ];
  var ZONES = [
    { n: 1, a: 0, b: 200, name: 'Epipelagic', nick: 'The sunlight zone' },
    { n: 2, a: 200, b: 1000, name: 'Mesopelagic', nick: 'The twilight zone' },
    { n: 3, a: 1000, b: 4000, name: 'Bathypelagic', nick: 'The midnight zone' },
    { n: 4, a: 4000, b: 6000, name: 'Abyssopelagic', nick: 'The abyss' },
    { n: 5, a: 6000, b: 11000, name: 'Hadal', nick: 'The trenches' }
  ];
  var FLOOR = 11000;
  // Depth scale: piecewise, so the busy upper ocean gets room and the trench still reads as far.
  var BK = [0, 200, 1000, 4000, 6000, 11000], FR = [0, 0.13, 0.43, 0.70, 0.78, 1];
  function frac(z) { for (var i = 0; i < 5; i++) if (z <= BK[i + 1] || i === 4) return FR[i] + (FR[i + 1] - FR[i]) * Math.min(1, Math.max(0, (z - BK[i]) / (BK[i + 1] - BK[i]))); return 1; }
  function unfrac(f) { for (var i = 0; i < 5; i++) if (f <= FR[i + 1] || i === 4) return BK[i] + (BK[i + 1] - BK[i]) * Math.min(1, Math.max(0, (f - FR[i]) / (FR[i + 1] - FR[i]))); return FLOOR; }
  function zoneOf(z) { for (var i = 0; i < 5; i++) if (z < ZONES[i].b) return ZONES[i]; return ZONES[4]; }
  // Same pressure model as lab.js sample().P
  function atm(z) { return 1 + z / 10.06 + 2.2e-7 * z * z; }
  function fmtM(z) { return Math.round(z).toLocaleString('en-US') + ' m'; }
  // House style for ranges: 200–1,000 m (closed en dash, unit once, en-US separators)
  function fmtR(a, b) { return Math.round(a).toLocaleString('en-US') + '–' + fmtM(b); }
  // Wrap units so uppercase labels keep them lowercase (.u in type.css)
  function U(html) { return String(html).replace(/(\d)\s?(km|cm|m)\b/g, '$1<span class="u"> $2</span>'); }
  function fmtSize(e) {
    if (e.sizeLabel) return e.sizeLabel;
    var s = e.size; if (s == null) return '';
    return s < 1 ? '~' + Math.round(s * 100) + ' cm' : '~' + (s % 1 ? s.toFixed(1) : s) + ' m';
  }

  // ---------- Colour of the water at depth ----------
  function hex(c) { c = c.replace('#', ''); if (c.length === 3) c = c.replace(/./g, '$&$&'); return [parseInt(c.slice(0, 2), 16), parseInt(c.slice(2, 4), 16), parseInt(c.slice(4, 6), 16)]; }
  function rgbStr(a) { return 'rgb(' + a.map(Math.round).join(',') + ')'; }
  function lin(v) { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }
  function lum(a) { return 0.2126 * lin(a[0]) + 0.7152 * lin(a[1]) + 0.0722 * lin(a[2]); }
  function contrast(a, b) { var x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); }
  var INK_L = hex('#12324a'), INK_D = hex('#cfe2f0');
  function parseColor(s) { s = (s || '').trim(); if (s[0] === '#') return hex(s); var m = s.match(/\d+(\.\d+)?/g); return m ? m.slice(0, 3).map(Number) : [244, 248, 252]; }
  var stops = [];
  function buildStops() {
    // The water's own colour, independent of any theme: sunlit at the top, black at the bottom.
    var list = [[0, '#e4eef5'], [120, '#d3e5f0'], [350, '#94b9cf'], [700, '#3e6d8c'], [1000, '#1c3b53'], [2000, '#10263a'], [4000, '#0a1826'], [11000, '#040a11']];
    stops = list.map(function (s) { return { z: s[0], c: hex(s[1]) }; });
  }
  function colorAt(z) {
    for (var i = 0; i < stops.length - 1; i++) {
      var a = stops[i], b = stops[i + 1];
      if (z <= b.z) { var t = (z - a.z) / (b.z - a.z); return a.c.map(function (v, k) { return v + (b.c[k] - v) * t; }); }
    }
    return stops[stops.length - 1].c;
  }
  // ---------- Ink that keeps its contrast at every depth ----------
  // Each role starts from its palette colour and is pushed toward near-black or white
  // until it clears its WCAG target against every water colour the element sits on.
  var EXT_D = [0, 5, 11], EXT_L = [255, 255, 255];
  var ROLES = {
    text:  { d: hex('#0a1a2a'), l: hex('#e8f1f8'), t: 7 },
    t2:    { d: hex('#2e5574'), l: hex('#a6c1d5'), t: 4.6 },
    muted: { d: hex('#47708f'), l: hex('#7299b5'), t: 4.6 },
    ink:   { d: hex('#12324a'), l: hex('#cfe2f0'), t: 4.5 }
  };
  function mixc(a, b, t) { return a.map(function (v, k) { return v + (b[k] - v) * t; }); }
  function minC(c, bgs) { var m = 99; bgs.forEach(function (b) { m = Math.min(m, contrast(c, b)); }); return m; }
  function solve(base, ext, bgs, target) {
    if (minC(base, bgs) >= target) return base;
    if (minC(ext, bgs) < target) return ext;
    var lo = 0, hi = 1;
    for (var i = 0; i < 10; i++) { var m = (lo + hi) / 2; if (minC(mixc(base, ext, m), bgs) >= target) hi = m; else lo = m; }
    return mixc(base, ext, hi);
  }
  function inksFor(z0, z1) {
    var bgs = [];
    for (var k = 0; k <= 6; k++) bgs.push(colorAt(z0 + (z1 - z0) * k / 6));
    var light = minC(EXT_L, bgs) > minC(EXT_D, bgs);
    var out = { light: light };
    Object.keys(ROLES).forEach(function (r) { var R = ROLES[r]; out[r] = rgbStr(solve(light ? R.l : R.d, light ? EXT_L : EXT_D, bgs, R.t)); });
    return out;
  }
  function applyInks(el, k) {
    var st = el.style;
    ['a', 'l', 'd'].forEach(function (p) {
      st.setProperty('--' + p + '-text', k.text); st.setProperty('--' + p + '-t2', k.t2);
      st.setProperty('--' + p + '-muted', k.muted); st.setProperty('--' + p + '-ink', k.ink);
    });
    el.classList.toggle('on-dark', k.light);
  }
  function inkByBox(el) {
    var tr = track.getBoundingClientRect(), r = el.getBoundingClientRect();
    var z0 = unfrac(Math.max(0, Math.min(1, (r.top - tr.top) / H))), z1 = unfrac(Math.max(0, Math.min(1, (r.bottom - tr.top) / H)));
    applyInks(el, inksFor(z0, Math.max(z0, z1)));
  }
  function inkAt(el, z) { applyInks(el, inksFor(Math.max(0, z - 15), z + 15)); }

  function isDarkAt(z) { var c = colorAt(z); return contrast(c, INK_D) > contrast(c, INK_L); }

  // ---------- DOM ----------
  var sec, track, leaders, hud, canvas, ctx, items = [], recs = [], ticks = [], zoneEls = [], lmEls = [], zrEls = [];
  var H = 9000, W = 1200, mobile = false;
  var NS = 'http://www.w3.org/2000/svg';

  function plateSVG(id) {
    var f = PL[id]; if (!f) return '';
    return '<svg class="at-plate" viewBox="0 0 240 160" aria-hidden="true">' + f() + '</svg>';
  }
  function build() {
    sec = document.getElementById('atlas'); if (!sec) return false;
    track = sec.querySelector('.at-track');
    hud = sec.querySelector('.at-hud');
    var html = '';
    E.forEach(function (e) {
      var head = '<div class="at-depth"><span>' + fmtM(e.depth) + '</span>' + (e.kind === 'plate' ? '<span class="at-zone">' + zoneOf(e.depth).name + '</span>' : '') + '</div>';
      if (e.kind === 'plate') {
        html += '<article class="at-item at-plateitem' + (e.event ? ' at-event' : '') + '" id="atlas-' + e.id + '" data-id="' + e.id + '">' +
          '<div class="at-art">' + plateSVG(e.id) + '</div>' +
          '<div class="at-cap">' + head + '<h3>' + e.name + '</h3><p class="at-sub">' + e.sub + '</p><p class="at-fact">' + e.fact + '</p>' +
          '<div class="at-meta"><span>' + (e.meta || (e.event ? 'Event' : 'Size')) + '</span><span>' + U(fmtSize(e)) + '</span></div></div></article>';
      } else {
        html += '<article class="at-item at-note" id="atlas-' + e.id + '" data-id="' + e.id + '">' + head +
          '<h3>' + e.name + '</h3>' + (e.when ? '<p class="at-sub">' + e.when + '</p>' : '') + '<p class="at-fact">' + e.fact + '</p></article>';
      }
    });
    ZONES.forEach(function (z) { html += '<div class="at-zread" data-z="' + z.n + '"></div>'; });
    ZONES.forEach(function (z) {
      html += '<div class="at-zoneblock" data-z="' + z.n + '"><div class="at-zonelabel"><span class="at-zn">0' + z.n + ' · ' + z.name + '</span><span class="at-znick">' + z.nick + '</span><span class="at-zr">' + fmtR(z.a, z.b === 11000 ? 10935 : z.b) + '</span></div></div>';
    });
    [0, 50, 100, 200, 300, 500, 750, 1000, 1500, 2000, 3000, 4000, 5000, 6000, 7000, 8000, 9000, 10000].forEach(function (d) {
      html += '<div class="at-tick" data-d="' + d + '"><span>' + (d >= 1000 ? (d / 1000) + ' km' : d + ' m') + '</span></div>';
    });
    E.filter(function (e) { return e.rec; }).forEach(function (e) {
      html += '<div class="at-rec" data-id="' + e.id + '"><b>' + e.recLabel + '</b> ' + fmtM(e.rec) + '</div>';
    });
    LANDMARKS.forEach(function (l, i) {
      html += '<div class="at-lm" data-i="' + i + '"><div class="at-lmbar"></div><div class="at-lmlabel"><b>' + l.name + '</b>' + fmtM(l.depth) + (l.verb ? ' ' + l.verb : '') + (l.note ? '<i>' + l.note + '</i>' : '') + '</div></div>';
    });
    html += '<div class="at-floor"><span>Challenger Deep · ' + U('10,935 m') + ' · about 1,100 atm</span><div class="at-floorbtns"><button class="at-btn at-surface" type="button"><span class="material-symbols-outlined" aria-hidden="true">north</span>Back to the surface</button><a class="at-tocol" href="#instruments"><span>Explore the water column in 3D</span><i></i></a></div></div>';
    track.insertAdjacentHTML('beforeend', html);
    leaders = document.createElementNS(NS, 'svg'); leaders.setAttribute('class', 'at-leaders'); leaders.setAttribute('aria-hidden', 'true'); track.insertBefore(leaders, track.firstChild);
    items = [].slice.call(track.querySelectorAll('.at-item')).map(function (el, i) { return { el: el, e: E[i] }; });
    recs = [].slice.call(track.querySelectorAll('.at-rec'));
    ticks = [].slice.call(track.querySelectorAll('.at-tick'));
    zoneEls = [].slice.call(track.querySelectorAll('.at-zoneblock'));
    lmEls = [].slice.call(track.querySelectorAll('.at-lm'));
    zrEls = [].slice.call(track.querySelectorAll('.at-zread'));
    canvas = sec.querySelector('.at-sparks'); ctx = canvas.getContext('2d');
    return true;
  }

  function yOf(z) { return frac(z) * H; }

  // ---------- Zone readouts: the instruments' numbers, unfolding at each boundary ----------
  function rng(a, b, d, unit) { var lo = Math.min(a, b), hi = Math.max(a, b); function f(v) { return v.toFixed(d).replace('-', '−'); } return (f(lo) === f(hi) ? f(lo) : f(lo) + '–' + f(hi)) + unit; }
  function fillReadouts() {
    var mode = window.state && state.activeMode || 'tropical';
    var names = { tropical: 'Tropical', polar: 'Polar', upwelling: 'Upwelling', ventField: 'Vent field' };
    zrEls.forEach(function (el, i) {
      var z = ZONES[i], b = z.b === 11000 ? 10935 : z.b;
      var T = [], O = [], C = [];
      for (var k = 0; k <= 24; k++) { var d = z.a + (b - z.a) * k / 24; var s = window.oceanLab ? oceanLab.sample(mode, d) : { T: 4, O: 4, C: 1500, L: 0, P: atm(d) }; T.push(s.T); O.push(s.O); C.push(s.C); }
      var top = window.oceanLab ? oceanLab.sample(mode, z.a) : { L: 0 };
      var L = top.L >= 1 ? Math.round(top.L) + '%' : top.L >= 1e-4 ? top.L.toPrecision(1) + '%' : 'none';
      var mm = function (a) { return [Math.min.apply(null, a), Math.max.apply(null, a)]; };
      var t = mm(T), o = mm(O), c = mm(C);
      el.innerHTML = '<div class="at-zrhead"><span>Zone ' + z.n + ' · ' + z.name + '</span><span>' + U(fmtR(z.a, b)) + ' · ' + names[mode] + '</span></div>' +
        '<dl>' +
        '<div><dt>Temperature</dt><dd>' + rng(t[0], t[1], 1, ' °C') + '</dd></div>' +
        '<div><dt>Oxygen</dt><dd>' + rng(o[0], o[1], 1, ' ml/L') + '</dd></div>' +
        '<div><dt>Pressure</dt><dd>' + Math.round(atm(z.a)).toLocaleString('en-US') + '–' + Math.round(atm(b)).toLocaleString('en-US') + ' atm</dd></div>' +
        '<div><dt>Light at top</dt><dd>' + L + '</dd></div>' +
        '<div><dt>Sound speed</dt><dd>' + Math.round(c[0]).toLocaleString('en-US') + '–' + Math.round(c[1]).toLocaleString('en-US') + ' m/s</dd></div>' +
        '</dl>';
    });
  }

  // ---------- Layout ----------
  function layout() {
    W = track.clientWidth;
    mobile = W < 760;
    // Descent length follows the width up to 1240px only, so a wide screen gets a wider
    // ocean, not a longer scroll (the tour's glide is timed to this length).
    H = mobile ? 15000 : Math.max(8600, Math.round(Math.min(W, 1240) * 7.4));
    var spine = mobile ? 30 : Math.round(W / 2);
    // On wide screens the plates grow a little and stand further off the spine
    var itemW = mobile ? Math.min(W - 98, 380) : Math.min(W > 1300 ? 340 : 300, Math.round(W * 0.25));
    var off = mobile ? 26 : Math.round(Math.max(92, Math.min(150, W * 0.085)));
    track.style.setProperty('--spine', spine + 'px');
    track.style.setProperty('--itemw', itemW + 'px');
    // Measure
    items.forEach(function (it) { it.el.style.width = (it.e.kind === 'note' ? Math.round(itemW * 0.86) : itemW) + 'px'; });
    items.forEach(function (it) { it.h = it.el.offsetHeight; it.anchor = it.e.kind === 'plate' ? Math.round(it.el.querySelector('.at-art').offsetHeight / 2) : 10; });
    // Zone readouts sit across the spine at each boundary; items flow around them.
    // Each entry stays inside its own zone: below its zone's readout and above the next
    // one. Entries alternate sides but take the other side when that keeps them nearer
    // their depth; when a zone is too crowded for that, the next readout moves down.
    var zrW = mobile ? W - 44 : Math.min(640, W - 80), zrH = [], obst = [];
    zrEls.forEach(function (el, i) { el.style.width = zrW + 'px'; zrH[i] = el.offsetHeight; });
    function zrDefault(i) { return i === 0 ? 70 : yOf(ZONES[i].a) + 22; }
    function placeZr(i, y) {
      zrEls[i].style.transform = 'translate(' + (mobile ? 22 : Math.round((W - zrW) / 2)) + 'px,' + y + 'px)';
      zrEls[i].dataset.depth = ZONES[i].a + 60;
      obst[i] = [y - 26, y + zrH[i] + 26];
    }
    function zi(z) { for (var i = 0; i < 5; i++) if (z < ZONES[i].b) return i; return 4; }
    // Record labels sit across the spine from their entry; keep that column clear around them
    var sideObst = { l: [], r: [] };
    function hits(top, h, list) { return list.find(function (o) { return top < o[1] && top + h > o[0]; }); }
    function clear(top, h, s) {
      var all = obst.concat(sideObst[s]);
      for (var g = 0; g < 12; g++) { var hit = hits(top, h, all); if (!hit) return top; top = hit[1]; }
      return top;
    }
    var bottom = H - 40, gap = mobile ? 44 : 56, last = 'l', lowest = 0;
    var byZone = [[], [], [], [], []];
    items.forEach(function (it) { it.want = yOf(it.e.depth) - it.anchor; byZone[zi(it.e.depth)].push(it); });
    for (var i = 0; i < 5; i++) {
      placeZr(i, Math.max(zrDefault(i), i ? lowest + 30 : 0));
      var floorY = i < 4 ? zrDefault(i + 1) - 26 : bottom, ceilY = obst[i][1];
      var list = byZone[i], prev = { l: ceilY, r: ceilY };
      list.forEach(function (it) {
        var over = function (t) { return Math.max(0, t + it.h - floorY); };
        var pick = mobile ? 'r' : (last === 'l' ? 'r' : 'l');
        var top = clear(Math.max(it.want, prev[pick]), it.h, pick);
        if (!mobile) {
          var o = pick === 'l' ? 'r' : 'l', top2 = clear(Math.max(it.want, prev[o]), it.h, o);
          if (over(top2) < over(top) || (over(top2) === over(top) && top2 < top - 120)) { pick = o; top = top2; }
        }
        it.side = pick; it.top = top; last = pick; prev[pick] = top + it.h + gap;
        if (it.e.rec) { var yr = yOf(it.e.rec); sideObst[mobile ? 'r' : (pick === 'l' ? 'r' : 'l')].push([yr - 22, yr + 22]); }
      });
      // Bottom-up: lift entries that would cross into the next zone, keeping their order.
      // If they no longer fit between the two readouts, keep them where they were.
      var saved = list.map(function (it) { return it.top; }), ok = true;
      ['l', 'r'].forEach(function (s) {
        var lim = floorY;
        for (var k = list.length - 1; k >= 0; k--) {
          var it = list[k]; if (it.side !== s) continue;
          if (it.top + it.h > lim) { it.top = lim - it.h; if (it.top < ceilY || hits(it.top, it.h, sideObst[s])) ok = false; }
          lim = it.top - gap;
        }
      });
      if (!ok) list.forEach(function (it, k) { it.top = saved[k]; });
      lowest = ceilY;
      list.forEach(function (it) { lowest = Math.max(lowest, it.top + it.h); });
    }
    var maxB = 0;
    items.forEach(function (it) {
      var x = it.side === 'r' ? spine + off : spine - off - it.el.offsetWidth;
      it.x = x; it.el.style.transform = 'translate(' + x + 'px,' + it.top + 'px)';
      it.el.classList.toggle('at-left', it.side === 'l');
      maxB = Math.max(maxB, it.top + it.h);
    });
    trackH = Math.max(H, maxB + 80); track.style.height = trackH + 'px';
    // Leaders + record bars
    var d = '', dots = '', rd = '';
    items.forEach(function (it) {
      var y0 = yOf(it.e.depth), y1 = it.top + it.anchor, dir = it.side === 'r' ? 1 : -1;
      var xa = spine + dir * 5, xb = spine + dir * (off * 0.42), xe = it.side === 'r' ? it.x - 8 : it.x + it.el.offsetWidth + 8;
      if (it.e.kind === 'plate') xe = it.side === 'r' ? it.x + 4 : it.x + it.el.offsetWidth - 4;
      d += 'M' + xa + ',' + y0.toFixed(1) + ' L' + xb + ',' + y0.toFixed(1) + ' L' + (xb + dir * 10) + ',' + y1.toFixed(1) + ' L' + xe + ',' + y1.toFixed(1) + ' ';
      dots += '<circle class="at-dot" cx="' + spine + '" cy="' + y0.toFixed(1) + '" r="3"/>';
      if (it.e.rec) {
        var yr = yOf(it.e.rec), xr = spine + dir * -9;
        rd += '<path class="at-recbar" d="M' + xr + ',' + y0.toFixed(1) + ' L' + xr + ',' + yr.toFixed(1) + '"/><circle class="at-recdot" cx="' + xr + '" cy="' + yr.toFixed(1) + '" r="2.2"/>';
        var lab = track.querySelector('.at-rec[data-id="' + it.e.id + '"]');
        lab.style.transform = 'translate(' + (it.side === 'r' ? (mobile ? spine + 18 : spine - 16) : spine + 16) + 'px,' + (yr - 8) + 'px)';
        lab.classList.toggle('at-left', !mobile && it.side === 'r');
        lab.dataset.depth = it.e.rec;
      }
    });
    leaders.setAttribute('width', W); leaders.setAttribute('height', track.offsetHeight);
    leaders.innerHTML = '<path class="at-spine" d="M' + spine + ',0 L' + spine + ',' + H + '"/><path class="at-lead" d="' + d + '"/>' + rd + dots;
    // A left-hand entry's leader leaves the spine right where a tick label sits at its depth; the entry
    // already shows that depth, so the tick keeps its mark and drops the label.
    ticks.forEach(function (t) {
      var z = +t.dataset.d, y = yOf(z); t.style.transform = 'translate(' + spine + 'px,' + y + 'px)'; t.dataset.depth = z;
      t.classList.toggle('at-tick-quiet', items.some(function (it) { return it.side === 'l' && Math.abs(yOf(it.e.depth) - y) < 12; }));
    });
    zoneEls.forEach(function (zb, i) { var z = ZONES[i]; zb.style.top = yOf(z.a) + 'px'; zb.style.height = (yOf(z.b) - yOf(z.a)) + 'px'; zb.dataset.depth = z.a + 1; });
    lmEls.forEach(function (lm, i) { var l = LANDMARKS[i]; lm.style.height = yOf(l.depth) + 'px'; lm.style.right = (mobile ? 6 + i * 10 : 22 + i * 26) + 'px'; lm.dataset.depth = l.depth; });
    track.querySelector('.at-floor').style.top = H + 'px';
    paint();
  }

  // ---------- Colour pass: water gradient + ink per element ----------
  var glowRGB = null;
  function paint() {
    buildStops();
    // the sparks' glow colour: read once per paint, not every frame
    glowRGB = hex(getComputedStyle(sec).getPropertyValue('--a-glow-dark').trim() || '#78f0c8');
    var g = [];
    for (var z = 0; z <= FLOOR; z += (z < 1000 ? 100 : 500)) g.push(rgbStr(colorAt(z)) + ' ' + yOf(z).toFixed(0) + 'px');
    track.parentNode.style.background = 'linear-gradient(to bottom,' + g.join(',') + ')';
    track.style.setProperty('--floorc', rgbStr(stops[stops.length - 1].c));
    sec.style.setProperty('--topc', rgbStr(stops[0].c));
    // Ink each part of an entry for the water right behind it, so a tall entry that
    // straddles the mid-tones still reads end to end.
    items.forEach(function (it) {
      inkByBox(it.el);
      [].forEach.call(it.el.querySelectorAll('.at-art, .at-depth, h3, .at-sub, .at-fact, .at-meta, .at-cap > *'), function (c) { inkByBox(c); });
    });
    // Record labels sit on a chip of the water's colour, so a passing leader goes behind them
    recs.forEach(function (r) { var z = +r.dataset.depth || 0; inkAt(r, z); r.style.background = rgbStr(colorAt(z)); });
    ticks.forEach(function (t) { inkAt(t, +t.dataset.depth); });
    lmEls.forEach(function (l) { inkAt(l, +l.dataset.depth); });
    zoneEls.forEach(function (zb) { zb.__inkZ = null; });
    // Each readout gets a backing in the water's own colour, so the spine and leaders
    // pass behind its figures instead of striking through them.
    zrEls.forEach(function (el) {
      inkByBox(el);
      var tr = track.getBoundingClientRect(), r = el.getBoundingClientRect(), cs = [];
      for (var k = 0; k <= 2; k++) cs.push(rgbStr(colorAt(unfrac(Math.max(0, Math.min(1, (r.top - 6 + (r.height + 14) * k / 2 - tr.top) / H))))));
      el.style.setProperty('--zr-bg', 'linear-gradient(to bottom,' + cs.join(',') + ')');
    });
    buildMini();
    updateHud(true);
  }

  // ---------- Depth under the viewport centre ----------
  function trackTop() { return track.getBoundingClientRect().top + scrollY; }
  function depthAtPageY(py) { var f = (py - trackTop()) / H; return unfrac(Math.max(0, Math.min(1, f))); }
  function depthAt(clientY) { return depthAtPageY(clientY + scrollY); }

  var hudEls = {};
  var startBand = function () {}; // set by wireHud: (re)starts the title's light band
  var metaTheme = document.querySelector('meta[name="theme-color"]');
  var lastHud = '';
  // The gauge's numbers roll toward the depth you've scrolled to rather than jumping.
  var heroSecEl = document.getElementById('surface');
  var hudTarget = 0, hudShown = 0, hudRaf = 0, hudT = 0;
  function renderHudNums(z) {
    z = Math.min(z, 10935); // the scale runs on to 11 km; the ocean stops at the Challenger Deep
    var mode = window.state && state.activeMode || 'tropical';
    var smp = window.oceanLab ? oceanLab.sample(mode, z) : { T: 4, L: 100 * Math.exp(-z / 43.4), P: atm(z) };
    hudEls.depth.textContent = fmtM(z);
    hudEls.press.textContent = Math.round(smp.P).toLocaleString('en-US') + ' atm';
    hudEls.temp.textContent = smp.T.toFixed(1).replace('-', '−') + ' °C';
    hudEls.light.textContent = smp.L >= 1 ? Math.round(smp.L) + '%' : smp.L >= 0.001 ? smp.L.toPrecision(1) + '%' : (z < 1000 ? 'trace' : 'none');
  }
  function tickHud(ts) {
    var dt = hudT ? Math.min(0.1, (ts - hudT) / 1000) : 0.016; hudT = ts;
    var d = hudTarget - hudShown;
    hudShown += d * (1 - Math.exp(-dt * 7));
    if (Math.abs(d) < 0.6) hudShown = hudTarget;
    renderHudNums(hudShown);
    if (hudShown !== hudTarget) hudRaf = requestAnimationFrame(tickHud); else { hudRaf = 0; hudT = 0; }
  }
  // --water / --chrome-ink sit on <html>, so every write restyles the whole page:
  // only write when the value actually changes.
  var rootVars = {};
  function setRootVar(k, v) { if (rootVars[k] !== v) { rootVars[k] = v; document.documentElement.style.setProperty(k, v); } }
  // All geometry is read first, then everything is written, so one call costs
  // at most one layout (it used to interleave reads and writes several times).
  function updateHud(force) {
    if (!hud) return;
    // ---- reads ----
    var r = track.getBoundingClientRect(); trackPageTop = r.top + scrollY;
    var dAt = function (y) { return unfrac(Math.max(0, Math.min(1, (y - r.top) / H))); }; // == depthAt(y), without re-reading the track
    var cy = innerHeight * 0.5;
    var z = r.top > cy ? 0 : dAt(cy);
    var key = Math.round(z) + '|' + (window.state ? state.activeMode : '');
    var sr = sec.getBoundingClientRect();
    var heroB = heroSecEl ? heroSecEl.getBoundingClientRect().bottom : 0, inHero = heroB > 68;
    var fades = zrEls.map(function (el, i) {
      var next = zoneEls[i + 1];
      var nt = next ? next.getBoundingClientRect().top : Infinity;
      return Math.max(0, Math.min(1, (nt - innerHeight * 0.35) / (innerHeight * 0.3))).toFixed(3);
    });
    // Zone labels are sticky: measure the ones near the screen now, ink them below.
    var labs = [];
    zoneEls.forEach(function (zb) {
      var lab = zb.firstElementChild; if (!lab) return;
      var lr = lab.getBoundingClientRect(); if (lr.bottom < -50 || lr.top > innerHeight + 50) return;
      labs.push({ zb: zb, lr: lr, zr: zb.getBoundingClientRect() });
    });
    // ---- writes ----
    var deepNow = isDarkAt(z), inWater = sr.top < 70 && sr.bottom > 68;
    hud.classList.toggle('gone', sr.bottom < 260);
    var root = document.documentElement;
    root.classList.toggle('chrome-water', inWater || inHero);
    root.classList.toggle('chrome-deep', inWater && !inHero && deepNow);
    if (inHero && !inWater) { setRootVar('--water', '#f1f6fa'); setRootVar('--chrome-ink', '#0a1a2a'); }
    zrEls.forEach(function (el, i) { el.style.setProperty('--zf', fades[i]); });
    if (!force && key === lastHud) return; lastHud = key;
    hudTarget = z; hudEls.zone.textContent = zoneOf(z).nick;
    if (reduce.matches || force) { hudShown = z; renderHudNums(z); } else if (!hudRaf) hudRaf = requestAnimationFrame(tickHud);
    hudEls.bar.style.transform = 'scaleX(' + frac(z) + ')';
    applyInks(hud, inksFor(Math.max(0, z - 25), z + 25));
    var wc = rgbStr(colorAt(z)); setRootVar('--water', wc);
    if (metaTheme && metaTheme.__c !== wc) { metaTheme.__c = wc; metaTheme.setAttribute('content', wc); } // browser chrome follows the water
    var zt = Math.max(0, dAt(34)); setRootVar('--chrome-ink', inksFor(Math.max(0, zt - 30), zt + 30).text);
    moveMini(z);
    labs.forEach(function (o) {
      var zb = o.zb, lr = o.lr, zr = o.zr;
      // The outgoing label fades as the next zone's label slides up to replace it.
      zb.style.setProperty('--zf', Math.max(0, Math.min(1, (zr.bottom - lr.bottom - 24) / 180)).toFixed(3));
      var za = dAt(lr.top), zbm = dAt(lr.bottom);
      if (zb.__inkZ != null && Math.abs(za - zb.__inkZ) < 6) return;
      zb.__inkZ = za; applyInks(zb, inksFor(za, Math.max(za, zbm)));
    });
    hud.style.setProperty('--hudbg', rgbStr(colorAt(z)));
  }

  // ---------- Mini 3D column in the gauge: where you are in the whole descent ----------
  var mini = null;
  var MX = 6, MY = 10, MW = 22, MH = 50, DX = 12, DY = -6;
  function buildMini() {
    var svg = hud && hud.querySelector('[data-h="mini"]'); if (!svg) return;
    var o = '';
    for (var i = 0; i < 5; i++) {
      var y0 = MY + FR[i] * MH, y1 = MY + FR[i + 1] * MH, c = rgbStr(colorAt((BK[i] + BK[i + 1]) / 2));
      o += '<path fill="' + c + '" d="M' + MX + ',' + y0 + 'h' + MW + 'V' + y1 + 'H' + MX + 'Z"/>';
      o += '<path fill="' + c + '" opacity=".78" d="M' + (MX + MW) + ',' + y0 + 'l' + DX + ',' + DY + 'V' + (y1 + DY) + 'l' + (-DX) + ',' + (-DY) + 'Z"/>';
    }
    o += '<path class="mn-top" d="M' + MX + ',' + MY + 'l' + DX + ',' + DY + 'h' + MW + 'l' + (-DX) + ',' + (-DY) + 'Z"/>';
    o += '<path class="mn-edge" d="M' + MX + ',' + MY + 'V' + (MY + MH) + 'h' + MW + 'V' + MY + 'M' + (MX + MW) + ',' + (MY + MH) + 'l' + DX + ',' + DY + 'V' + (MY + DY) + '"/>';
    for (var k = 1; k < 5; k++) { var yk = MY + FR[k] * MH; o += '<path class="mn-zone" d="M' + MX + ',' + yk + 'h' + MW + 'l' + DX + ',' + DY + '"/>'; }
    o += '<g class="mn-mark"><path class="mn-plane" d="M' + (MX - 3) + ',0 h' + (MW + 6) + ' l' + DX + ',' + DY + ' h' + (-(MW + 6)) + 'Z"/><circle class="mn-dot" cx="' + (MX - 3) + '" cy="0" r="2.2"/></g>';
    svg.innerHTML = o;
    mini = svg.querySelector('.mn-mark');
  }
  function moveMini(z) { if (mini) mini.setAttribute('transform', 'translate(0,' + (MY + frac(z) * MH).toFixed(2) + ')'); }

  // ---------- Depth decides light or dark: the surface is light, everything below is dark ----------
  var heroEl = null;
  function depthTheme() {
    if (!window.state || typeof window.setTheme !== 'function') return;
    heroEl = heroEl || document.getElementById('instruments');
    // Light at the surface, dark once the instruments (on the seafloor) come into view
    // Depth sets the colour now; the page chrome stays dark (no theme swap, so no flash
    // when the instruments arrive). The hero and atlas paint their own water.
    // Set the attribute directly: setTheme() also rewrites the URL, which used to wipe #hash deep links on load.
    if (!state.isDark) {
      state.isDark = true; document.documentElement.setAttribute('data-theme', 'dark');
      var ti = document.getElementById('themeIcon'); if (ti) ti.textContent = 'dark_mode';
      if (typeof window.applyPalette === 'function') applyPalette();
    }
    var ins = document.getElementById('instruments');
    if (ins) document.documentElement.classList.toggle('over-inst', ins.getBoundingClientRect().top < 70);
  }

  // Where to scroll for an entry: centre the screen on its depth on the spine, so the
  // gauge reads the entry's own depth and zone; shift only as far as it takes to keep
  // the card (or its first 380 px) on screen, and never out of the entry's zone.
  function scrollFor(it) {
    var c = yOf(it.e.depth), half = innerHeight / 2, t = it.top, b = it.top + Math.min(it.h, 380);
    if (b > c + half - 40) c = b - half + 40;
    if (t < c - half + 110) c = t + half - 110;
    var z = ZONES[zoneOf(it.e.depth).n - 1];
    c = Math.max(yOf(z.a) + 2, Math.min(yOf(Math.min(z.b, 10935)) - 2, c));
    return trackTop() + c - viewMid();
  }
  // A slow, eased glide to an entry (used by the guided tour).
  var glide = null;
  function cancelGlide() { glide = null; }
  // Middle of what the reader can see: below the pinned depth gauge, not the raw viewport centre.
  function viewMid() {
    var hb = 68;
    if (hud && hud.parentNode) { var t = parseFloat(getComputedStyle(hud.parentNode).top); if (!isNaN(t)) hb = Math.max(hb, t + hud.offsetHeight); }
    hb = Math.min(hb, innerHeight * 0.5);
    return hb + (innerHeight - hb) * 0.5;
  }
  function glideTo(target, ms) {
    var it = typeof target === 'string' ? items.find(function (x) { return x.e.id === target; }) : null;
    var y = it ? scrollFor(it) : (typeof target === 'number' ? target : trackTop() - 100);
    stopDive();
    var y0 = scrollY, t0 = performance.now(), d = reduce.matches ? 0 : (ms || 2600);
    var id = {}; glide = id;
    (function step(t) {
      if (glide !== id) return;
      var k = d ? Math.min(1, (t - t0) / d) : 1, e = k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
      window.scrollTo({ top: y0 + (y - y0) * e, behavior: 'instant' });
      if (k < 1) requestAnimationFrame(step); else if (it) flash(it);
    })(t0);
  }

  // ---------- Navigation ----------
  function toWaterline() {
    var hero = document.getElementById('surface');
    var y = hero ? hero.getBoundingClientRect().bottom + scrollY - Math.min(190, innerHeight * 0.22) : 0;
    scrollToY(Math.max(0, y), true);
  }
  function scrollToY(y, smooth) { window.scrollTo({ top: y, behavior: smooth && !reduce.matches ? 'smooth' : 'instant' }); }
  function goTo(target) {
    if (!track) return;
    var it = null;
    if (typeof target === 'string') it = items.find(function (x) { return x.e.id === target; });
    else {
      var best = Infinity;
      items.forEach(function (x) { var dd = Math.abs(Math.log((x.e.depth + 20) / (target + 20))); if (dd < best) { best = dd; it = x; } });
    }
    if (!it) return;
    stopDive(); cancelGlide();
    scrollToY(scrollFor(it), true);
    flash(it);
  }
  function flash(it) {
    it.el.classList.remove('at-flash'); void it.el.offsetWidth; it.el.classList.add('at-flash');
    setTimeout(function () { it.el.classList.remove('at-flash'); }, 2600);
  }
  var lastPick = -1;
  function surprise() {
    var pool = items.map(function (x, i) { return i; }).filter(function (i) { return i !== lastPick; });
    var i = pool[Math.floor(Math.random() * pool.length)]; lastPick = i;
    goTo(items[i].e.id);
  }

  // ---------- Dive mode: a slow, steady descent ----------
  var dive = { on: false, last: 0 };
  function startDive() {
    // Reduced motion: Dive steps to the next entry down, one press at a time
    if (reduce.matches) {
      var cz = depthAt(innerHeight * 0.5), nx = null;
      items.forEach(function (x) { if (x.e.depth > cz + 5 && (!nx || x.e.depth < nx.e.depth)) nx = x; });
      if (nx) goTo(nx.e.id);
      return;
    }
    var r = track.getBoundingClientRect();
    if (r.bottom < innerHeight * 0.7 || r.top > innerHeight * 0.5) scrollToY(trackTop() - innerHeight * 0.5 + 20, false);
    dive.on = true; dive.last = 0; sec.classList.add('diving');
    hudEls.dive.querySelector('.lbl').textContent = 'Pause';
    hudEls.dive.querySelector('.material-symbols-outlined').textContent = 'pause';
    requestAnimationFrame(diveStep);
  }
  function stopDive() {
    if (!dive.on) return;
    dive.on = false; sec.classList.remove('diving');
    hudEls.dive.querySelector('.lbl').textContent = 'Dive';
    hudEls.dive.querySelector('.material-symbols-outlined').textContent = 'south';
  }
  var diveAcc = 0;
  function diveStep(t) {
    if (!dive.on) return;
    if (dive.last) {
      var dt = Math.min(64, t - dive.last), r = track.getBoundingClientRect();
      if (r.bottom - innerHeight * 0.5 <= 4) { stopDive(); hudEls.dive.querySelector('.lbl').textContent = 'Dive again'; return; }
      // Ease in at the surface, a touch faster through the long empty abyss.
      var z = depthAt(innerHeight * 0.5), v = (z < 1000 ? 95 : z < 6000 ? 120 : 105) * (reduce.matches ? 0 : 1);
      diveAcc += v * dt / 1000;
      var step = Math.floor(diveAcc); if (step) { diveAcc -= step; window.scrollBy({ top: step, behavior: 'instant' }); }
      if (reduce.matches) { stopDive(); return; }
      if (Math.random() < 0.04 && z > 250) spawn(Math.random() * innerWidth, innerHeight * (0.2 + Math.random() * 0.6), 1 + Math.random() * 3);
    }
    dive.last = t;
    requestAnimationFrame(diveStep);
  }

  // ---------- Sparks (bioluminescence stirred by the pointer) and marine snow ----------
  var sparks = [], snow = [], visible = false, dpr = 1;
  var vw = 0, vh = 0;
  function sizeCanvas() { vw = innerWidth; vh = innerHeight; dpr = Math.min(2, devicePixelRatio || 1); canvas.width = innerWidth * dpr; canvas.height = innerHeight * dpr; canvas.style.width = innerWidth + 'px'; canvas.style.height = innerHeight + 'px'; }
  function spawn(x, y, n) {
    if (reduce.matches) return;
    for (var i = 0; i < n; i++) sparks.push({ x: x + (Math.random() - 0.5) * 28, y: y + (Math.random() - 0.5) * 28, life: 1, max: 0.8 + Math.random() * 1.4, r: 0.8 + Math.random() * 1.6, vy: -4 - Math.random() * 6, vx: (Math.random() - 0.5) * 6, t: 0 });
    if (sparks.length > 260) sparks.splice(0, sparks.length - 260);
  }
  function initSnow() { snow = []; for (var i = 0; i < 70; i++) snow.push({ x: Math.random() * innerWidth, y: Math.random() * innerHeight, r: 0.4 + Math.random() * 1.1, v: 6 + Math.random() * 12, w: Math.random() * 6.28 }); }
  var lastT = 0;
  // One loop for the HUD and the sparks/snow. It runs while the atlas track is on
  // screen (snow drifts) or when a scroll has marked the HUD dirty, and otherwise
  // stops; scrolls, the track's IntersectionObserver and tab visibility restart it.
  var frameRaf = 0, hudDirty = false;
  var trackPageTop = 0, trackH = 0; // refreshed by every updateHud (scroll, layout, resize), so frame() reads no layout
  function kickFrame() { if (!frameRaf && !document.hidden) frameRaf = requestAnimationFrame(frame); }
  function frame(t) {
    frameRaf = 0;
    if (hudDirty) { hudDirty = false; depthTheme(); updateHud(false); }
    if (!visible || reduce.matches) { if (ctx && lastT) { ctx.clearRect(0, 0, canvas.width, canvas.height); lastT = 0; } return; }
    kickFrame();
    var dt = lastT ? Math.min(0.05, (t - lastT) / 1000) : 0.016; lastT = t;
    // innerWidth/innerHeight can force a layout in Chrome; use the sizes cached by sizeCanvas
    var tTop = trackPageTop - scrollY, tr = { top: tTop, bottom: tTop + trackH };
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, vw, vh);
    var gc = glowRGB || [120, 240, 200];
    // marine snow: only visible where the water is dark
    snow.forEach(function (s) {
      s.y += s.v * dt; s.w += dt * 0.6; s.x += Math.sin(s.w) * 4 * dt;
      if (s.y > vh) { s.y = -4; s.x = Math.random() * vw; }
      if (s.y < tr.top || s.y > tr.bottom) return;
      var z = unfrac(Math.max(0, Math.min(1, (s.y - tTop) / H))); if (z < 300) return; // == depthAt(s.y)
      var a = Math.min(1, (z - 300) / 700) * 0.35;
      ctx.fillStyle = 'rgba(215,230,240,' + a + ')';
      ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, 6.283); ctx.fill();
    });
    for (var i = sparks.length - 1; i >= 0; i--) {
      var s = sparks[i]; s.t += dt;
      var k = s.t / s.max; if (k >= 1) { sparks.splice(i, 1); continue; }
      s.x += s.vx * dt; s.y += s.vy * dt;
      var a = (k < 0.12 ? k / 0.12 : 1 - (k - 0.12) / 0.88);
      a = a * a;
      var rr = s.r * 7;
      var grd = ctx.createRadialGradient(s.x, s.y, 0, s.x, s.y, rr);
      grd.addColorStop(0, 'rgba(' + gc.join(',') + ',' + (0.9 * a) + ')');
      grd.addColorStop(0.25, 'rgba(' + gc.join(',') + ',' + (0.35 * a) + ')');
      grd.addColorStop(1, 'rgba(' + gc.join(',') + ',0)');
      ctx.fillStyle = grd; ctx.beginPath(); ctx.arc(s.x, s.y, rr, 0, 6.283); ctx.fill();
    }
  }
  var lastMove = 0, lastPt = null;
  function onMove(e) {
    if (!visible || reduce.matches) return;
    var now = performance.now();
    if (now - lastMove < 24) return; lastMove = now;
    var z = depthAt(e.clientY);
    if (z < 220) return;
    var sp = lastPt ? Math.hypot(e.clientX - lastPt[0], e.clientY - lastPt[1]) : 0; lastPt = [e.clientX, e.clientY];
    var n = Math.min(4, Math.round(sp / 18)) * Math.min(1, (z - 220) / 500);
    if (Math.random() < n % 1) n = Math.ceil(n); else n = Math.floor(n);
    if (n > 0) spawn(e.clientX, e.clientY, n);
  }
  // On touch screens a finger mostly scrolls, so scrolling itself stirs the dark water,
  // and a tap lights a small burst where it lands
  var coarse = matchMedia('(pointer: coarse)'), lastSY = null, lastScrollSpawn = 0;
  function onScrollSpark() {
    if (!coarse.matches || !visible || reduce.matches) { lastSY = scrollY; return; }
    var now = performance.now(), dy = lastSY == null ? 0 : Math.abs(scrollY - lastSY);
    if (now - lastScrollSpawn < 40) return;
    lastScrollSpawn = now; lastSY = scrollY;
    var k = Math.min(3, dy / 60);
    for (var i = 0; i < 3 && k > 0; i++, k--) {
      if (Math.random() > Math.min(1, k)) continue;
      var x = innerWidth * (0.1 + 0.8 * Math.random()), y = innerHeight * (0.3 + 0.4 * Math.random());
      var z = depthAt(y); if (z < 220) continue;
      spawn(x, y, Math.max(1, Math.round(2 * Math.min(1, (z - 220) / 500))));
    }
  }
  function onTouchSpark(e) {
    if (!visible || reduce.matches || !e.touches || !e.touches[0]) return;
    var t = e.touches[0], z = depthAt(t.clientY); if (z < 220) return;
    spawn(t.clientX, t.clientY, Math.round(3 + 4 * Math.min(1, (z - 220) / 500)));
  }

  // ---------- Animation: only the plates on screen move ----------
  function rollCard(el) {
    if (!window.rollNumbers) return;
    var i = zrEls.indexOf(el), prev = i > 0 ? zrEls[i - 1] : null;
    [].forEach.call(el.querySelectorAll('dd'), function (dd, k) {
      var p = prev && prev.querySelectorAll('dd')[k];
      window.rollNumbers(dd, { from: p ? [p.textContent] : null, dur: 1300, delay: 250 + k * 110 });
    });
  }
  function setupObservers() {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (en) { en.target.classList.toggle('live', en.isIntersecting); });
    }, { rootMargin: '0px' }); // only plates actually on screen animate
    // Reveal each entry once it is well inside the screen, so it unfolds in front of you
    var rio = new IntersectionObserver(function (es) {
      es.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add('seen'); rio.unobserve(en.target); } });
    }, { rootMargin: '0px 0px -14% 0px' });
    items.forEach(function (it) { rio.observe(it.el); });
    items.forEach(function (it, i) {
      it.el.style.setProperty('--ph', (-(i * 1.37) % 7).toFixed(2) + 's');
      io.observe(it.el);
    });
    var zio = new IntersectionObserver(function (es) { es.forEach(function (en) { if (en.isIntersecting && !en.target.classList.contains('seen')) { en.target.classList.add('seen'); rollCard(en.target); } }); }, { rootMargin: '0px 0px -12% 0px' });
    zrEls.forEach(function (el) { zio.observe(el); });
    new IntersectionObserver(function (es) { visible = es[0].isIntersecting; if (canvas) canvas.style.display = visible ? '' : 'none'; if (!visible) stopDive(); kickFrame(); }, { rootMargin: '0px' }).observe(track);
  }

  // ---------- Links from the main view ----------
  var RECORD_MAP = { 40: 'scuba-limit', 250: 'uboat', 332: 'scuba', 2250: 'whale', 3800: 'titanic', 6500: 'alvin', 8336: 'snail', 10916: 'trieste' };
  function markAt(e) {
    var cv = document.getElementById('extraction'); if (!cv || !window.state || !state.recordMarks) return null;
    var r = cv.getBoundingClientRect(), mx = e.clientX - r.left, my = e.clientY - r.top;
    for (var i = 0; i < state.recordMarks.length; i++) { var m = state.recordMarks[i]; if (mx >= m.x0 - 4 && mx <= m.x1 + 4 && my >= m.y0 && my <= m.y1) return m; }
    return null;
  }
  function wireMain() {
    var cv = document.getElementById('extraction');
    if (cv) {
      cv.addEventListener('mousemove', function (e) { if (window.tour && tour.active) return; var m = markAt(e); cv.classList.toggle('at-hot', !!m); });
      cv.addEventListener('click', function (e) {
        if (window.tour && tour.active) return;
        var m = markAt(e); if (!m) return;
        e.stopImmediatePropagation();
        goTo(RECORD_MAP[m.depth] || m.depth);
      }, true);
    }
    document.addEventListener('click', function (e) {
      var a = e.target.closest('[data-atlas-depth], [data-atlas-id]'); if (!a) return;
      e.preventDefault();
      if (window.oceanLab && oceanLab.closeInspector) oceanLab.closeInspector();
      goTo(a.dataset.atlasId || +a.dataset.atlasDepth);
    });
  }

  // ---------- HUD wiring ----------
  function wireHud() {
    ['depth', 'zone', 'press', 'temp', 'light', 'bar', 'dive', 'surprise', 'lm'].forEach(function (k) { hudEls[k] = hud.querySelector('[data-h="' + k + '"]'); });
    hudEls.dive.addEventListener('click', function () { dive.on ? stopDive() : startDive(); });
    // Hero motion (refraction, caustics, gulls, sun shafts) only runs while the hero is on screen.
    var heroSec = document.getElementById('surface'), hf = null;
    // ?title=wave tries a variable-font wave (Newsreader italic: weight + optical size per letter)
    var tq = new URLSearchParams(location.search).get('title');
    if (tq) { try { sessionStorage.setItem('oceanTitle', tq); } catch (e) {} }
    else { try { tq = sessionStorage.getItem('oceanTitle'); } catch (e) {} }
    if (tq === 'wave' && heroSec) {
      var fl = document.createElement('link'); fl.rel = 'stylesheet';
      fl.href = 'https://fonts.googleapis.com/css2?family=Newsreader:ital,opsz,wght@1,6..72,200..800&display=swap';
      document.head.appendChild(fl); heroSec.classList.add('title-wave');
      if (document.fonts) document.fonts.load('italic 300 96px Newsreader').then(function () { measureTitle && measureTitle(); });
    }
    var hw = document.querySelector('.ht-words');
    if (hw && !hw.querySelector('.ht-ch')) hw.innerHTML = hw.textContent.split('').map(function (ch, i) { return '<span class="ht-ch" style="--i:' + i + '">' + ch + '</span>'; }).join('');
    var titleW = 0; // cached by measureTitle so bandTick never reads layout
    function measureTitle() {
      if (!hw) return;
      var r = hw.getBoundingClientRect(); titleW = r.width; hw.style.setProperty('--tw', Math.round(r.width) + 'px');
      [].forEach.call(hw.querySelectorAll('.ht-ch'), function (c) { c.style.setProperty('--x', (c.getBoundingClientRect().left - r.left).toFixed(1) + 'px'); });
    }
    measureTitle(); addEventListener('resize', measureTitle);
    // Drift the light band across the title: 6.5 s across, then 4.5 s of rest
    // Runs only while the hero is on screen; the hero's observer restarts it.
    var bandT0 = performance.now(), bandRaf = 0;
    function bandTick(t) {
      bandRaf = 0;
      if (!hw || !heroSec || heroSec.classList.contains('paused') || reduce.matches || document.hidden) return;
      var p = ((t - bandT0) % 11000) / 6500, tw = titleW;
      var e = p >= 1 ? 1 : (p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2);
      hw.style.setProperty('--band', (-180 + e * (tw + 360)).toFixed(1) + 'px');
      bandRaf = requestAnimationFrame(bandTick);
    }
    startBand = function () { if (!bandRaf) bandRaf = requestAnimationFrame(bandTick); };
    startBand();
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(measureTitle);
    if (heroSec) new IntersectionObserver(function (es) {
      var on = es[0].isIntersecting && !reduce.matches;
      heroSec.classList.toggle('paused', !on);
      if (on) startBand();
      if (hf && hf.pauseAnimations) { if (on) hf.unpauseAnimations(); else hf.pauseAnimations(); }
    }).observe(heroSec);
    var hd = document.getElementById('heroDive'); if (hd) hd.addEventListener('click', function () { if (!dive.on) startDive(); });
    track.addEventListener('click', function (e) {
      var a = e.target.closest('.at-zrlink'); if (!a) return;
      e.preventDefault(); stopDive();
      var inst = document.getElementById('instruments'); if (inst) inst.scrollIntoView({ behavior: reduce.matches ? 'auto' : 'smooth' });
      if (window.state) { state.hoveredPhase = +a.dataset.zone; }
      setTimeout(function () { if (window.oceanLab) oceanLab.openInspector(+a.dataset.zone); }, reduce.matches ? 0 : 700);
    });
    track.querySelector('.at-surface').addEventListener('click', function () { toWaterline(); });
    // Every "back up" link lands at the waterline: the wave and the gauge just below it
    document.querySelectorAll('a.back-up, a.lab-link[href="#atlas"]').forEach(function (a) {
      a.addEventListener('click', function (e) { e.preventDefault(); toWaterline(); });
    });
    hudEls.lm.addEventListener('click', function () {
      var on = !sec.classList.contains('show-lm'); sec.classList.toggle('show-lm', on); hudEls.lm.setAttribute('aria-pressed', on);
    });
    ['wheel', 'touchstart', 'keydown'].forEach(function (ev) { addEventListener(ev, function (e) { if (dive.on && !(e.target.closest && e.target.closest('.at-hud'))) stopDive(); }, { passive: true }); });
    // The reader scrolling takes over from any glide (tour or jump) still in flight
    var scrollKeys = { ArrowUp: 1, ArrowDown: 1, PageUp: 1, PageDown: 1, Home: 1, End: 1, ' ': 1 };
    addEventListener('wheel', cancelGlide, { passive: true });
    addEventListener('touchstart', function (e) { if (!(e.target.closest && e.target.closest('.tour-controls, .tour-btn-fixed'))) cancelGlide(); }, { passive: true });
    addEventListener('keydown', function (e) { if (scrollKeys[e.key] && !e.defaultPrevented) cancelGlide(); });
  }

  // ---------- Init ----------
  function init() {
    if (!build()) return;
    wireHud(); wireMain(); setupObservers();
    sizeCanvas(); initSnow();
    fillReadouts();
    layout();
    // Resizing re-lays out the atlas (its height follows the width), so remember where the reader is
    // (a depth in the atlas, or a section below it) and put them back there afterwards.
    var anchor = null, anchorT = 0, resizing = false;
    function takeAnchor() {
      var mid = innerHeight * 0.5, r = track.getBoundingClientRect();
      anchor = null;
      if (r.top > mid) return;
      if (r.top + H >= mid) anchor = { depth: depthAt(mid) };
      else {
        var els = document.querySelectorAll('#instruments, #instruments .viz, #lab, #lab > *'), pick = null;
        for (var i = 0; i < els.length; i++) { var b = els[i].getBoundingClientRect(); if (b.height && b.top <= 80 && b.bottom > 80) pick = { el: els[i], top: b.top }; }
        anchor = pick;
      }
      if (anchor) anchor.w = innerWidth;
    }
    function restoreAnchor() {
      // Width only: phones change innerHeight as the URL bar slides, and that must not fight the scroll
      if (!anchor || anchor.w === innerWidth) return;
      var y = anchor.el ? scrollY + anchor.el.getBoundingClientRect().top - anchor.top : trackTop() + yOf(anchor.depth) - innerHeight * 0.5;
      window.scrollTo({ top: Math.max(0, y), behavior: 'instant' });
      anchor.w = innerWidth;
    }
    addEventListener('resize', function () {
      resizing = true; clearTimeout(anchorT);
      clearTimeout(init.t); init.t = setTimeout(function () { sizeCanvas(); layout(); restoreAnchor(); resizing = false; }, 120);
    });
    addEventListener('pointermove', onMove, { passive: true });
    addEventListener('scroll', function () {
      hudDirty = true; kickFrame();
      if (!resizing) { clearTimeout(anchorT); anchorT = setTimeout(takeAnchor, 150); }
    }, { passive: true });
    addEventListener('scroll', onScrollSpark, { passive: true });
    sec.addEventListener('touchstart', onTouchSpark, { passive: true });
    if (coarse.matches) [].forEach.call(document.querySelectorAll('.hero-how li'), function (li) {
      var tn = li.lastChild; if (tn && tn.nodeType === 3 && /move (or drag )?through the dark/.test(tn.nodeValue)) tn.nodeValue = tn.nodeValue.replace(/move (or drag )?through the dark/, 'scroll or tap in the dark');
    });
    takeAnchor();
    depthTheme();
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(layout);
    var key = '';
    var modeKey = '';
    function poll() {
      var k = window.state ? state.isDark + '|' + state.palette : ''; if (k !== key) { var first = !key; key = k; if (!first) paint(); }
      var m = window.state ? state.activeMode : ''; if (m !== modeKey) { var f2 = !modeKey; modeKey = m; fillReadouts(); if (!f2) layout(); }
    }
    var pollT = setInterval(poll, 400);
    // A hidden tab stops the poll and the loops; coming back catches up at once.
    document.addEventListener('visibilitychange', function () {
      clearInterval(pollT); pollT = 0;
      if (document.hidden) return;
      poll(); pollT = setInterval(poll, 400);
      hudDirty = true; kickFrame(); startBand();
    });
    kickFrame();
    if (/^#atlas-/.test(location.hash)) setTimeout(function () { goTo(location.hash.slice(7)); }, 600);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();

  window.OceanAtlas = { stopDive: stopDive, entries: E, toWaterline: toWaterline, goTo: goTo, glideTo: glideTo, cancelGlide: cancelGlide, top: function () { return trackTop(); }, depthAt: function (y) { return depthAt(y); }, zones: ZONES, waterAt: function (z) { return colorAt(z).map(Math.round); } };
})();
