/* ============================================================
   THE LAB — deep-dive section and zone inspector for Ocean Depths
   Representative profiles are modelled (simplified analytic fits to
   typical climatology), not observations. Sound speed uses Mackenzie
   (1981); density uses a linear sigma-theta approximation.
   Reads the page's globals: state, modeConfigs.
   ============================================================ */
(function () {
  'use strict';
  var NS = 'http://www.w3.org/2000/svg';
  var MODES = ['tropical', 'polar', 'upwelling', 'ventField'];
  var MODE_NAMES = { tropical: 'Tropical', polar: 'Polar', upwelling: 'Upwelling', ventField: 'Vent field' };

  function g(z, mu, sd) { return Math.exp(-Math.pow((z - mu) / sd, 2)); }

  // ---------- Representative profiles (z in metres) ----------
  var PROFILES = {
    tropical: {
      zEu: 200,
      T: function (z) { return 1.5 + 8 * Math.exp(-z / 900) + 8.75 * (1 - Math.tanh((z - 150) / 60)) + Math.max(0, z - 4000) * 0.00012; },
      S: function (z) { return 34.68 + 0.6 * Math.exp(-z / 150) + 0.4 * g(z, 120, 60) - 0.25 * g(z, 800, 250); },
      O: function (z) { return 4.4 + 0.2 * Math.exp(-z / 50) - 3.6 * g(z, 450, 230); }
    },
    polar: {
      zEu: 60,
      T: function (z) { return -0.9 - 0.8 * Math.exp(-z / 80) + 1.5 * g(z, 400, 180); },
      S: function (z) { return 34.9 - 1.4 * Math.exp(-z / 70); },
      O: function (z) { return 6.5 + 1.3 * Math.exp(-z / 150) - 0.4 * g(z, 400, 200); }
    },
    upwelling: {
      zEu: 40,
      T: function (z) { return 1.6 + 7.5 * Math.exp(-z / 600) + 3 * (1 - Math.tanh((z - 40) / 30)) + Math.max(0, z - 4000) * 0.00012; },
      S: function (z) { return 34.65 - 0.15 * Math.exp(-z / 100) - 0.15 * g(z, 700, 250); },
      O: function (z) { return 3.9 + 1.3 * Math.exp(-z / 40) - 3.8 * g(z, 350, 220); }
    },
    ventField: {
      zEu: 180,
      plume: 2200, ridge: 2500,
      T: function (z) { return 1.7 + 7 * Math.exp(-z / 900) + 7.5 * (1 - Math.tanh((z - 130) / 60)) + 0.12 * g(z, 2200, 180); },
      S: function (z) { return 34.6 + 0.5 * Math.exp(-z / 120) - 0.15 * g(z, 700, 250); },
      O: function (z) { return 3.4 + 1.2 * Math.exp(-z / 80) - 2.4 * g(z, 700, 300) + Math.max(0, z - 1500) * 0.00008; }
    }
  };

  function soundSpeed(T, S, D) {
    return 1448.96 + 4.591 * T - 5.304e-2 * T * T + 2.374e-4 * T * T * T + 1.340 * (S - 35) +
      1.630e-2 * D + 1.675e-7 * D * D - 1.025e-2 * T * (S - 35) - 7.139e-13 * T * D * D * D;
  }
  function sigma(T, S) { return 28.1 - 0.0735 * T - 0.00469 * T * T + (0.802 - 0.002 * T) * (S - 35); }

  function sample(mode, z) {
    var p = PROFILES[mode];
    var T = p.T(z), S = p.S(z), O = Math.max(0.05, p.O(z));
    return {
      z: z, T: T, S: S, O: O,
      L: 100 * Math.exp(-z * Math.log(100) / p.zEu),
      C: soundSpeed(T, S, z),
      D: sigma(T, S),
      // ~1 atm per 10 m, plus a small term for seawater compressing and g rising with depth
      // (about 1,114 atm at the Challenger Deep; the Five Deeps CTD measured ~1,112 atm).
      P: 1 + z / 10.06 + 2.2e-7 * z * z
    };
  }

  // ---------- Depth axis: piecewise by the mode's zone boundaries ----------
  var ZONE_W = [0.2, 0.2, 0.24, 0.16, 0.2];
  function zoneDepths(mode) {
    var c = modeConfigs[mode];
    return [0, c.depth1, c.depth2, c.depth3, c.depth4, c.depth5];
  }
  function depthToFrac(z, zd) {
    var acc = 0;
    for (var i = 0; i < 5; i++) {
      if (z <= zd[i + 1] || i === 4) return acc + ZONE_W[i] * Math.min(1, (z - zd[i]) / (zd[i + 1] - zd[i]));
      acc += ZONE_W[i];
    }
    return 1;
  }
  function fracToDepth(f, zd) {
    var acc = 0;
    for (var i = 0; i < 5; i++) {
      if (f <= acc + ZONE_W[i] || i === 4) return zd[i] + (zd[i + 1] - zd[i]) * Math.min(1, (f - acc) / ZONE_W[i]);
      acc += ZONE_W[i];
    }
    return zd[5];
  }
  function profileSamples(mode, zd) {
    var out = [];
    for (var k = 0; k <= 240; k++) out.push(sample(mode, fracToDepth(k / 240, zd)));
    return out;
  }

  // ---------- Formatting ----------
  function fmtDepth(z) { return z >= 1000 ? (z / 1000).toFixed(z >= 10000 ? 1 : (z % 1000 ? 1 : 0)).replace(/\.0$/, '') + ' km' : Math.round(z) + ' m'; }
  // House style: 200–1,000 m (closed en dash, unit once, en-US separators); the 11 km floor is the Challenger Deep.
  function fmtRange(a, b) {
    a = Math.round(a); b = Math.min(10935, Math.round(b));
    return a.toLocaleString('en-US') + '\u2013' + b.toLocaleString('en-US') + ' m';
  }
  function fmtNum(v, d) { return v.toFixed(d).replace('-', '−'); }
  function fmtLight(v) {
    if (v < 1.5e-10) return '< 10⁻¹⁰%';
    if (v >= 1) return v.toFixed(v >= 10 ? 0 : 1) + '%';
    if (v >= 1e-4) return v.toPrecision(1) + '%';
    var e = Math.floor(Math.log10(v));
    return '10' + String(e).replace('-', '⁻').replace(/\d/g, function (d) { return '⁰¹²³⁴⁵⁶⁷⁸⁹'[d]; }) + '%';
  }

  var PANELS = [
    { key: 'T', title: 'Temperature', unit: '°C', fmt: function (v) { return fmtNum(v, 1); } },
    { key: 'S', title: 'Salinity', unit: 'psu', fmt: function (v) { return fmtNum(v, 2); } },
    { key: 'O', title: 'Oxygen', unit: 'ml/L', fmt: function (v) { return fmtNum(v, 1); } },
    { key: 'L', title: 'Light', unit: '% of surface, log', unitShort: '% surf., log', fmt: fmtLight, log: true },
    { key: 'C', title: 'Sound speed', unit: 'm/s', fmt: function (v) { return Math.round(v).toString(); } },
    { key: 'D', title: 'Density', unit: 'σθ kg/m³', fmt: function (v) { return fmtNum(v, 2); } }
  ];
  var LOG_MIN = 1e-10;

  // ---------- SVG helpers ----------
  function el(tag, attrs, parent) {
    var n = document.createElementNS(NS, tag);
    for (var k in attrs) n.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(n);
    return n;
  }
  function txt(str, attrs, parent) { var t = el('text', attrs, parent); t.textContent = str; return t; }
  function niceTicks(lo, hi, n) {
    var span = hi - lo, step = Math.pow(10, Math.floor(Math.log10(span / n)));
    var err = span / n / step;
    if (err >= 7.5) step *= 10; else if (err >= 3.5) step *= 5; else if (err >= 1.5) step *= 2;
    var out = [];
    for (var v = Math.ceil(lo / step) * step; v <= hi + 1e-9; v += step) out.push(+v.toFixed(6));
    return out;
  }

  // ---------- Annotations (computed, not hand-placed) ----------
  function features(mode, samples) {
    var f = [];
    function argExtreme(fn) {
      var best = null, bv = -Infinity;
      for (var i = 1; i < samples.length - 1; i++) {
        var v = fn(i); if (v > bv) { bv = v; best = i; }
      }
      return best;
    }
    var ti = argExtreme(function (i) { var a = samples[i - 1], b = samples[i + 1]; return (a.T - b.T) / (b.z - a.z + 1e-6) * (samples[i].z > 20 ? 1 : 0); });
    if (mode !== 'polar') f.push({ key: 'T', i: ti, label: 'Thermocline' });
    else {
      var hi = argExtreme(function (i) { var a = samples[i - 1], b = samples[i + 1]; return samples[i].z < 10 ? -1 : (b.S - a.S) / (b.z - a.z + 1e-6); });
      f.push({ key: 'S', i: hi, label: 'Halocline' });
      var wi = argExtreme(function (i) { return samples[i].z > 150 ? samples[i].T : -99; });
      f.push({ key: 'T', i: wi, label: 'Atlantic layer' });
    }
    var oi = argExtreme(function (i) { return -samples[i].O; });
    if (samples[oi].O < 2.5) f.push({ key: 'O', i: oi, label: samples[oi].O < 1 ? 'Oxygen minimum zone' : 'Oxygen minimum' });
    var li = 0; while (li < samples.length - 1 && samples[li].L > 1) li++;
    f.push({ key: 'L', i: li, label: '1% light' });
    var vi = li; while (vi < samples.length - 1 && samples[vi].L > 1e-8) vi++;
    if (vi < samples.length - 1) f.push({ key: 'L', i: vi, label: 'Limit of animal vision' });
    var ci = argExtreme(function (i) { return -samples[i].C; });
    f.push({ key: 'C', i: ci, label: samples[ci].z < 120 ? 'Surface sound duct' : 'SOFAR axis' });
    var di = argExtreme(function (i) { var a = samples[i - 1], b = samples[i + 1]; return samples[i].z < 10 ? -1 : (b.D - a.D) / (b.z - a.z + 1e-6); });
    f.push({ key: 'D', i: di, label: 'Pycnocline' });
    return f;
  }

  // ============================================================
  // PROFILE STRIP
  // ============================================================
  var prof = { pinned: null };
  var ts = { place: null };

  function drawProfiles() {
    var host = document.getElementById('labProfiles');
    if (!host) return;
    var W = host.clientWidth || 900;
    var narrow = W < 640, tiny = W < 480;
    // Phones: 2 columns x 3 rows, so each panel is wide enough for its labels
    var cols = tiny ? 2 : narrow ? 3 : 6, rows = Math.ceil(PANELS.length / cols);
    var padL = narrow ? 8 : 118, padR = 8, gap = narrow ? (tiny ? 18 : 14) : 30;
    var headH = 44, footH = 26, plotH = tiny ? 280 : narrow ? 320 : 500;
    var cellW = (W - padL - padR - gap * (cols - 1)) / cols;
    var cellH = headH + plotH + footH;
    var H = rows * cellH + (rows - 1) * 22;

    var mode = state.activeMode, zd = zoneDepths(mode);
    var cur = profileSamples(mode, zd);
    var ghosts = MODES.filter(function (m) { return m !== mode; }).map(function (m) { return { mode: m, s: profileSamples(m, zd) }; });
    var feats = features(mode, cur);

    host.innerHTML = '';
    var svg = el('svg', { width: W, height: H, viewBox: '0 0 ' + W + ' ' + H, class: 'lab-svg wipe-down' + FRESH, role: 'img',
      'aria-label': 'Vertical profiles of temperature, salinity, oxygen, light, sound speed and density for ' + MODE_NAMES[mode] + ' conditions' }, host);
    var geom = [];

    PANELS.forEach(function (p, pi) {
      var col = pi % cols, row = Math.floor(pi / cols);
      var x0 = padL + col * (cellW + gap), y0 = row * (cellH + 22);
      var py0 = y0 + headH, py1 = py0 + plotH;
      var all = cur.concat.apply(cur, ghosts.map(function (gh) { return gh.s; }));
      var lo, hi, xs;
      if (p.log) {
        lo = Math.log10(LOG_MIN); hi = 2;
        xs = function (v) { return x0 + (Math.log10(Math.max(LOG_MIN, v)) - lo) / (hi - lo) * cellW; };
      } else {
        lo = Infinity; hi = -Infinity;
        all.forEach(function (d) { lo = Math.min(lo, d[p.key]); hi = Math.max(hi, d[p.key]); });
        var pad = (hi - lo) * 0.06; lo -= pad; hi += pad;
        xs = function (v) { return x0 + (v - lo) / (hi - lo) * cellW; };
      }
      var ys = function (z) { return py0 + depthToFrac(z, zd) * plotH; };
      geom.push({ p: p, xs: xs, ys: ys, x0: x0, py0: py0, py1: py1, cellW: cellW });

      var gp = el('g', {}, svg);
      // zone bands
      for (var zi = 0; zi < 5; zi++) {
        el('rect', { x: x0, y: ys(zd[zi]), width: cellW, height: ys(zd[zi + 1]) - ys(zd[zi]),
          class: zi % 2 ? 'lab-band alt' : 'lab-band' }, gp);
      }
      // grid + ticks
      var ticks = p.log ? [-8, -4, 0, 2] : niceTicks(lo, hi, cellW < (narrow ? 170 : 110) ? 2 : 3);
      // Drop a tick whose label would come within 12 px of the one before it
      var lastR = -Infinity;
      ticks.forEach(function (t) {
        var x = p.log ? x0 + (t - lo) / (hi - lo) * cellW : xs(t);
        if (x < x0 - 0.5 || x > x0 + cellW + 0.5) return;
        var label = p.log ? (t >= 0 ? Math.pow(10, t) + '' : '10' + String(t).replace('-', '⁻').replace(/\d/g, function (d) { return '⁰¹²³⁴⁵⁶⁷⁸⁹'[d]; })) : fmtNum(t, Math.abs(t) < 10 && t % 1 ? 1 : (p.key === 'S' && t % 1 ? 1 : 0));
        var anchor = x - x0 < 12 ? 'start' : x0 + cellW - x < 12 ? 'end' : 'middle', w = label.length * 5.6;
        var l = anchor === 'start' ? x : anchor === 'end' ? x - w : x - w / 2;
        if (l < lastR + 12) return;
        lastR = l + w;
        el('line', { x1: x, x2: x, y1: py0, y2: py1, class: 'lab-grid' }, gp);
        txt(label, { x: x, y: py1 + 15, class: 'lab-tick', 'text-anchor': anchor }, gp);
      });
      el('line', { x1: x0, x2: x0 + cellW, y1: py1, y2: py1, class: 'lab-axis' }, gp);
      // header
      txt(p.title, { x: x0, y: y0 + 14, class: 'lab-ptitle' }, gp);
      txt(narrow && p.unitShort ? p.unitShort : p.unit, { x: x0, y: y0 + 28, class: 'lab-punit' }, gp);

      // ghost profiles
      ghosts.forEach(function (gh) {
        el('path', { d: pathFor(gh.s, p.key, xs, ys), class: 'lab-ghost', 'data-g': gh.mode }, gp);
      });
      // area + current profile
      var line = pathFor(cur, p.key, xs, ys);
      el('path', { d: line + 'L' + x0 + ',' + ys(cur[cur.length - 1].z) + 'L' + x0 + ',' + ys(0) + 'Z', class: 'lab-area' }, gp);
      el('path', { d: line, class: 'lab-line draw', pathLength: 1 }, gp);

      // feature annotations for this panel
      feats.filter(function (f) { return f.key === p.key; }).forEach(function (f) {
        var d = cur[f.i], fx = xs(d[p.key]), fy = ys(d.z);
        el('circle', { cx: fx, cy: fy, r: 3.5, class: 'lab-feat' }, gp);
        var right = fx < x0 + cellW * 0.55;
        // Keep the label inside its panel: flip sides when it would run past the edge
        var lw = f.label.length * (narrow ? 6.4 : 5.8);
        if (right && fx + 10 + lw > x0 + cellW + padR && fx - 10 - lw >= x0) right = false;
        else if (!right && fx - 10 - lw < x0 && fx + 10 + lw <= x0 + cellW + padR) right = true;
        txt(f.label, { x: right ? fx + 10 : fx - 10, y: fy - 5, class: 'lab-flabel', 'text-anchor': right ? 'start' : 'end' }, gp);
        // Label the depth from the finer search the column uses, so both read the same figure
        var fd = featureDepths(mode).filter(function (x) { return x.label === f.label && x.key === f.key; })[0];
        txt(fmtDepth(fd ? fd.depth : d.z), { x: right ? fx + 10 : fx - 10, y: fy + 9, class: 'lab-fdepth', 'text-anchor': right ? 'start' : 'end' }, gp);
      });

      // depth labels on the first panel of each row
      if (col === 0 && !narrow) {
        var names = modeConfigs[mode].zoneNames;
        for (var zj = 0; zj < 5; zj++) {
          var my = (ys(zd[zj]) + ys(zd[zj + 1])) / 2;
          txt(names[zj], { x: x0 - 14, y: my - 2, class: 'lab-zname', 'text-anchor': 'end' }, gp);
          txt(fmtRange(zd[zj], zd[zj + 1]), { x: x0 - 14, y: my + 11, class: 'lab-zrange', 'text-anchor': 'end' }, gp);
        }
      }
      if (col === 0 && narrow) {
        for (var zk = 1; zk <= 5; zk++) {
          txt(fmtDepth(zd[zk]), { x: x0 + 3, y: ys(zd[zk]) - 3, class: 'lab-zrange' }, gp);
        }
      }
      // vent field: plume + ridge crest
      var pr = PROFILES[mode];
      if (pr.plume) {
        el('line', { x1: x0, x2: x0 + cellW, y1: ys(pr.plume), y2: ys(pr.plume), class: 'lab-marker' }, gp);
        el('line', { x1: x0, x2: x0 + cellW, y1: ys(pr.ridge), y2: ys(pr.ridge), class: 'lab-floor' }, gp);
        if (pi === 0) {
          txt('Hydrothermal plume', { x: x0 + cellW - 2, y: ys(pr.plume) - 4, class: 'lab-flabel', 'text-anchor': 'end' }, gp);
          txt('Ridge crest', { x: x0 + cellW - 2, y: ys(pr.ridge) + 12, class: 'lab-fdepth', 'text-anchor': 'end' }, gp);
        }
      }
    });

    // crosshair layer
    var cross = el('g', { class: 'lab-cross', style: 'display:none' }, svg);
    var hline = el('line', { class: 'lab-hline' }, cross);
    var dots = geom.map(function () { return el('circle', { r: 4, class: 'lab-dot' }, cross); });
    var vals = geom.map(function () { return el('text', { class: 'lab-val' }, cross); });
    var hit = el('rect', { x: 0, y: 0, width: W, height: H, fill: 'transparent', style: 'cursor:crosshair' }, svg);

    // Ghost lines: hover to identify, click to switch conditions
    var ghostLabel = el('text', { class: 'lab-ghostlabel', style: 'display:none' }, svg);
    geom.forEach(function (gm) {
      ghosts.forEach(function (gh) {
        var hp = el('path', { d: pathFor(gh.s, gm.p.key, gm.xs, gm.ys), class: 'lab-ghost hit', 'data-mode': gh.mode }, svg);
        hp.addEventListener('mouseenter', function () {
          svg.querySelectorAll('.lab-ghost[data-g="' + gh.mode + '"]').forEach(function (n) { n.classList.add('hot'); });
          ghostLabel.style.display = '';
        });
        hp.addEventListener('mousemove', function (e) {
          var r = svg.getBoundingClientRect();
          ghostLabel.setAttribute('x', e.clientX - r.left + 10); ghostLabel.setAttribute('y', e.clientY - r.top - 10);
          ghostLabel.textContent = MODE_NAMES[gh.mode] + ' · click to switch';
          onMove(e);
        });
        hp.addEventListener('mouseleave', function () {
          svg.querySelectorAll('.lab-ghost.hot').forEach(function (n) { n.classList.remove('hot'); });
          ghostLabel.style.display = 'none';
        });
        hp.addEventListener('click', function () {
          var b = document.querySelector('#modeToggle .gbtn[data-mode="' + gh.mode + '"]'); if (b) b.click();
        });
      });
    });

    function show(z, fromTS) {
      if (prof.pinned != null && fromTS !== 'pin') return;
      var s = sample(mode, z);
      if (fromTS !== true && ts.place) ts.place(z);
      cross.style.display = '';
      geom.forEach(function (gm, i) {
        var y = gm.ys(z);
        var x = gm.xs(s[gm.p.key]);
        dots[i].setAttribute('cx', x); dots[i].setAttribute('cy', y);
        var right = x < gm.x0 + gm.cellW * 0.6;
        vals[i].setAttribute('x', right ? x + 8 : x - 8);
        vals[i].setAttribute('y', y - 7);
        vals[i].setAttribute('text-anchor', right ? 'start' : 'end');
        vals[i].textContent = gm.p.fmt(s[gm.p.key]);
      });
      if (!narrow) {
        var y0 = geom[0].ys(z);
        hline.setAttribute('x1', geom[0].x0); hline.setAttribute('x2', W - padR);
        hline.setAttribute('y1', y0); hline.setAttribute('y2', y0);
      } else hline.setAttribute('x2', hline.getAttribute('x1'));
      setReadout(s, prof.pinned != null);
      lastZ = z;
    }
    var lastZ = null;
    function hide() {
      if (prof.pinned != null) return;
      cross.style.display = 'none'; setReadout(null);
      if (ts.place) ts.place(null);
    }
    function onMove(e) {
      var r = svg.getBoundingClientRect();
      var px = (e.touches ? e.touches[0].clientX : e.clientX) - r.left;
      var py = (e.touches ? e.touches[0].clientY : e.clientY) - r.top;
      var gm = geom[0];
      if (narrow) {
        // pick the row under the pointer
        geom.forEach(function (gx) { if (py >= gx.py0 - 10 && py <= gx.py1 + 10) gm = gx; });
      }
      var f = (py - gm.py0) / (gm.py1 - gm.py0);
      if (f < 0 || f > 1) { hide(); return; }
      show(fracToDepth(f, zd));
    }
    hit.addEventListener('mousemove', onMove);
    hit.addEventListener('touchmove', function (e) { onMove(e); e.preventDefault(); }, { passive: false });
    hit.addEventListener('mouseleave', hide);
    // Click to pin the crosshair at a depth; click again to release
    hit.addEventListener('click', function () {
      if (prof.pinned != null) { prof.pinned = null; svg.classList.remove('lab-pinned'); if (lastZ != null) show(lastZ); return; }
      if (lastZ == null) return;
      prof.pinned = lastZ; svg.classList.add('lab-pinned'); show(lastZ, 'pin');
    });
    prof.show = show; prof.hide = hide;
    if (prof.pinned != null) { svg.classList.add('lab-pinned'); show(Math.min(prof.pinned, zd[5]), 'pin'); }
    else setReadout(null);
  }

  function pathFor(samples, key, xs, ys) {
    var d = '';
    samples.forEach(function (s, i) {
      var v = key === 'L' ? Math.max(LOG_MIN, s.L) : s[key];
      d += (i ? 'L' : 'M') + xs(v).toFixed(1) + ',' + ys(s.z).toFixed(1);
    });
    return d;
  }

  function setReadout(s, pinned) {
    var r = document.getElementById('labReadout');
    if (!r) return;
    if (!s) {
      r.innerHTML = '<span class="lab-hint">' + (matchMedia('(hover: none)').matches ? 'Touch to read any depth &middot; tap to pin &middot; tap a faint line to switch conditions' : 'Hover to read any depth &middot; click to pin &middot; click a faint line to switch conditions') + '</span>';
      return;
    }
    r.innerHTML = (pinned ? '<span class="lab-pin">Pinned</span>' : '') + '<span><b>' + fmtDepth(s.z) + '</b></span>' +
      '<span>Pressure <b>' + Math.round(s.P).toLocaleString('en-US') + ' atm</b></span>' +
      PANELS.map(function (p) { return '<span>' + p.title + ' <b>' + p.fmt(s[p.key]) + '</b></span>'; }).join('');
  }

  // ============================================================
  // MIGRATION HEATMAP (modelled acoustic backscatter of the
  // deep scattering layer over 24 hours)
  // ============================================================
  var MIG = {
    tropical: { day: 480, night: 60, amp: 1.0, resident: 0.25 },
    polar: { day: 260, night: 120, amp: 0.35, resident: 0.4 },
    upwelling: { day: 320, night: 40, amp: 1.0, resident: 0.2 },
    ventField: { day: 520, night: 70, amp: 0.9, resident: 0.25 }
  };
  function sigm(x) { return 1 / (1 + Math.exp(-x)); }
  function migDepth(m, h) {
    var c = MIG[m];
    var dayness = sigm((h - 6.2) * 2.2) * sigm((18.2 - h) * 2.2);
    return c.night + (c.day - c.night) * dayness;
  }
  function backscatter(m, h, z) {
    var c = MIG[m], center = migDepth(m, h);
    var mig = c.amp * Math.exp(-Math.pow((z - center) / 70, 2));
    var res = c.resident * Math.exp(-Math.pow((z - (c.day + 120)) / 110, 2));
    var surf = 0.18 * Math.exp(-z / 40);
    return Math.min(1, mig + res + surf);
  }

  function drawMigration() {
    var host = document.getElementById('labMigration');
    if (!host) return;
    var W = host.clientWidth || 420, H = 340;
    var padL = 46, padR = 10, padT = 22, padB = 26;
    var pw = W - padL - padR, ph = H - padT - padB;
    var mode = state.activeMode, zMax = 1000;
    host.innerHTML = '';
    var svg = el('svg', { width: W, height: H, viewBox: '0 0 ' + W + ' ' + H, class: 'lab-svg' + FRESH, role: 'img',
      'aria-label': 'Heatmap of where migrating animals sit across a 24-hour day' }, host);
    var nx = 192, ny = 160;
    var cv = document.createElement('canvas'); cv.width = nx; cv.height = ny;
    var cx2 = cv.getContext('2d'), img = cx2.createImageData(nx, ny);
    var col = getComputedStyle(document.documentElement).getPropertyValue('--primary').trim() || '#1A6B8A';
    var probe = document.createElement('canvas').getContext('2d'); probe.fillStyle = col;
    var hex = probe.fillStyle, rgb = [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)];
    for (var j = 0; j < ny; j++) {
      for (var i = 0; i < nx; i++) {
        var v = backscatter(mode, (i + 0.5) / nx * 24, (j + 0.5) / ny * zMax);
        var o = (j * nx + i) * 4;
        img.data[o] = rgb[0]; img.data[o + 1] = rgb[1]; img.data[o + 2] = rgb[2];
        img.data[o + 3] = Math.round(255 * 0.92 * Math.pow(v, 1.3));
      }
    }
    cx2.putImageData(img, 0, 0);
    el('image', { href: cv.toDataURL(), x: padL, y: padT, width: pw, height: ph, preserveAspectRatio: 'none' }, svg);
    // night shading bars on top axis
    [[0, 6.2], [18.2, 24]].forEach(function (r) {
      el('rect', { x: padL + r[0] / 24 * pw, y: padT - 8, width: (r[1] - r[0]) / 24 * pw, height: 4, class: 'lab-night' }, svg);
    });
    txt('night', { x: padL + 2, y: padT - 11, class: 'lab-tick' }, svg);
    txt('day', { x: padL + 12.2 / 24 * pw, y: padT - 11, class: 'lab-tick', 'text-anchor': 'middle' }, svg);
    // axes
    [0, 6, 12, 18, 24].forEach(function (h) {
      var x = padL + h / 24 * pw;
      txt((h < 10 ? '0' : '') + h + ':00', { x: x, y: H - 8, class: 'lab-tick', 'text-anchor': h === 0 ? 'start' : h === 24 ? 'end' : 'middle' }, svg);
    });
    [0, 250, 500, 750, 1000].forEach(function (z) {
      var y = padT + z / zMax * ph;
      el('line', { x1: padL - 4, x2: padL, y1: y, y2: y, class: 'lab-axis' }, svg);
      txt(fmtDepth(z), { x: padL - 7, y: y + 3, class: 'lab-tick', 'text-anchor': 'end' }, svg);
    });
    // DSL centre line
    var d = '';
    for (var k = 0; k <= 96; k++) { var hh = k / 96 * 24; d += (k ? 'L' : 'M') + (padL + hh / 24 * pw).toFixed(1) + ',' + (padT + migDepth(mode, hh) / zMax * ph).toFixed(1); }
    el('path', { d: d, class: 'lab-dsl' }, svg);
    var mid = padT + migDepth(mode, 12) / zMax * ph;
    var dslLabel = txt('Deep scattering layer', { x: padL + pw / 2, y: mid - 16, class: 'lab-flabel', 'text-anchor': 'middle' }, svg);

    // "now" marker synced to the column's day/night cycle
    var now = el('line', { y1: padT, y2: padT + ph, class: 'lab-now', style: 'display:none' }, svg);
    MIGNOW = function () {
      if (!state.showMigration) { now.style.display = 'none'; return; }
      var phi = (state.migrationTime * 0.16) % (2 * Math.PI);
      var hour = ((12 + (phi - Math.PI / 2) / (2 * Math.PI) * 24) % 24 + 24) % 24;
      var x = (padL + hour / 24 * pw).toFixed(1);
      if (now.style.display) now.style.display = '';
      if (now.getAttribute('x1') !== x) { now.setAttribute('x1', x); now.setAttribute('x2', x); }
    };
    // hover
    var tip = document.getElementById('labMigTip');
    // Scrubber: hover previews a moment, click or drag pins it
    var scrub = el('g', { style: 'display:none' }, svg);
    var sLine = el('line', { y1: padT, y2: padT + ph, class: 'lab-scrub' }, scrub);
    var sKnob = el('circle', { r: 5, class: 'lab-scrubknob' }, scrub);
    var sLab = el('text', { class: 'lab-val', 'text-anchor': 'middle' }, scrub);
    svg.appendChild(dslLabel); // above the time cursor and scrubber, which pass behind its halo
    var hit = el('rect', { x: padL, y: padT, width: pw, height: ph, fill: 'transparent', style: 'cursor:ew-resize' }, svg);
    function hhmm(h) { var hh = Math.floor(h), mm = Math.floor((h - hh) * 60); return (hh < 10 ? '0' : '') + hh + ':' + (mm < 10 ? '0' : '') + mm; }
    function place(h, z) {
      var x = padL + h / 24 * pw, cz = migDepth(mode, h), y = padT + cz / zMax * ph;
      scrub.style.display = '';
      sLine.setAttribute('x1', x); sLine.setAttribute('x2', x);
      sKnob.setAttribute('cx', x); sKnob.setAttribute('cy', y);
      sLab.setAttribute('x', Math.max(padL + 20, Math.min(padL + pw - 20, x))); sLab.setAttribute('y', padT + ph - 8);
      sLab.textContent = hhmm(h);
      var zz = z == null ? cz : z;
      tip.innerHTML = '<span>' + (MIG_PIN.h != null ? '<span class="lab-pin">Pinned</span> ' : '') + '<b>' + hhmm(h) + '</b> &middot; layer centre <b>' + fmtDepth(cz) + '</b>' +
        (z != null ? ' &middot; at ' + fmtDepth(zz) + ' density <b>' + Math.round(backscatter(mode, h, zz) * 100) + '</b>' : '') +
        ' &middot; ' + (h > 6.2 && h < 18.2 ? 'hiding in the dark from visual predators' : 'risen to feed near the surface') + '</span>';
    }
    function idle() {
      if (MIG_PIN.h != null) { place(MIG_PIN.h, null); return; }
      scrub.style.display = 'none';
      tip.innerHTML = '<span class="lab-hint">' + (matchMedia('(hover: none)').matches ? 'Drag to scrub through the day &middot; tap to pin a time' : 'Hover to scrub through the day &middot; click or drag to pin a time') + '</span>';
    }
    var dragging = false;
    function at(e) {
      var r = svg.getBoundingClientRect(), cx = (e.touches ? e.touches[0].clientX : e.clientX), cy = (e.touches ? e.touches[0].clientY : e.clientY);
      return { h: Math.max(0, Math.min(24, (cx - r.left - padL) / pw * 24)), z: Math.max(0, Math.min(zMax, (cy - r.top - padT) / ph * zMax)) };
    }
    hit.addEventListener('mousedown', function (e) { dragging = true; var a = at(e); MIG_PIN.h = a.h; place(a.h, a.z); });
    window.addEventListener('mouseup', function () { dragging = false; });
    hit.addEventListener('mousemove', function (e) {
      var a = at(e);
      if (dragging) MIG_PIN.h = a.h;
      place(MIG_PIN.h != null && !dragging ? MIG_PIN.h : a.h, a.z);
    });
    hit.addEventListener('dblclick', function () { MIG_PIN.h = null; idle(); });
    hit.addEventListener('touchmove', function (e) { var a = at(e); MIG_PIN.h = a.h; place(a.h, a.z); e.preventDefault(); }, { passive: false });
    hit.addEventListener('mouseleave', idle);
    idle();
  }
  var MIG_PIN = { h: null };
  var MIGNOW = function () {};

  // ============================================================
  // T–S DIAGRAM
  // ============================================================
  var WATER_MASSES = [
    { name: 'Tropical surface', S: 35.3, T: 26, side: -1, dy: -15 },
    { name: 'Antarctic Intermediate', S: 34.3, T: 4.5, side: -1 },
    { name: 'North Atlantic Deep', S: 34.95, T: 2.8, side: 1 },
    { name: 'Antarctic Bottom', S: 34.66, T: -0.3, side: 1 },
    { name: 'Arctic surface', S: 33.5, T: -1.5, side: 1 }
  ];
  function drawTS() {
    var host = document.getElementById('labTS');
    if (!host) return;
    var W = host.clientWidth || 420, H = 340;
    var padL = 40, padR = 12, padT = 14, padB = 30;
    var pw = W - padL - padR, ph = H - padT - padB;
    var sLo = 33.0, sHi = 35.8, tLo = -2.5, tHi = 29;
    var xs = function (s) { return padL + (s - sLo) / (sHi - sLo) * pw; };
    var ys = function (t) { return padT + (tHi - t) / (tHi - tLo) * ph; };
    var mode = state.activeMode, zd = zoneDepths(mode);
    host.innerHTML = '';
    var svg = el('svg', { width: W, height: H, viewBox: '0 0 ' + W + ' ' + H, class: 'lab-svg' + FRESH, role: 'img',
      'aria-label': 'Temperature–salinity diagram with density contours and named water masses' }, host);
    // isopycnals: solve S for each T at fixed sigma
    [22, 24, 26, 27, 28].forEach(function (sg) {
      var d = '', first = true, lastX, lastY;
      for (var t = tLo; t <= tHi; t += 0.5) {
        var s = 35 + (sg - (28.1 - 0.0735 * t - 0.00469 * t * t)) / (0.802 - 0.002 * t);
        if (s < sLo || s > sHi) continue;
        lastX = xs(s); lastY = ys(t);
        d += (first ? 'M' : 'L') + lastX.toFixed(1) + ',' + lastY.toFixed(1); first = false;
      }
      if (d) {
        el('path', { d: d, class: 'lab-iso' }, svg);
        txt('σ ' + sg, { x: lastX - 3, y: lastY + 11, class: 'lab-tick', 'text-anchor': 'end' }, svg);
      }
    });
    // axes
    niceTicks(sLo, sHi, 5).forEach(function (s) {
      txt(s.toFixed(1), { x: xs(s), y: H - 12, class: 'lab-tick', 'text-anchor': 'middle' }, svg);
    });
    txt('Salinity (psu)', { x: padL + pw, y: H - 1, class: 'lab-punit', 'text-anchor': 'end' }, svg);
    txt('Temperature (°C)', { x: padL + 4, y: padT + 4, class: 'lab-punit', 'text-anchor': 'start' }, svg);
    [0, 10, 20].forEach(function (t) {
      txt(t + '°', { x: padL - 6, y: ys(t) + 3, class: 'lab-tick', 'text-anchor': 'end' }, svg);
    });
    el('line', { x1: padL, x2: padL + pw, y1: padT + ph, y2: padT + ph, class: 'lab-axis' }, svg);
    // water masses
    var wmLabels = [];
    WATER_MASSES.forEach(function (wm) {
      el('circle', { cx: xs(wm.S), cy: ys(wm.T), r: 10, class: 'lab-wm' }, svg);
      // Flip a label to the other side of its circle when it would run off the chart
      var side = wm.side, wl = wm.name.length * 5.6, cx = xs(wm.S);
      if (side > 0 && cx + 14 + wl > W - 2) side = -1; else if (side < 0 && cx - 14 - wl < 2) side = 1;
      wmLabels.push(txt(wm.name, { x: cx + side * 14, y: ys(wm.T) + 3.5 + (wm.dy || 0), class: 'lab-wmlabel', 'text-anchor': side > 0 ? 'start' : 'end' }, svg));
    });
    // ghost + current curves
    MODES.forEach(function (m) {
      if (m === mode) return;
      var s = profileSamples(m, zoneDepths(m));
      el('path', { d: s.map(function (p, i) { return (i ? 'L' : 'M') + xs(p.S).toFixed(1) + ',' + ys(p.T).toFixed(1); }).join(''), class: 'lab-ghost' }, svg);
    });
    var cur = profileSamples(mode, zd);
    var curD = cur.map(function (p, i) { return (i ? 'L' : 'M') + xs(p.S).toFixed(1) + ',' + ys(p.T).toFixed(1); }).join('');
    el('path', { d: curD, class: 'lab-line draw', pathLength: 1 }, svg);
    wmLabels.forEach(function (n) { svg.appendChild(n); }); // names sit above the curves, on a halo
    // linked marker: follows the profile crosshair, and hovering the curve drives it
    var mk = el('circle', { r: 5.5, class: 'lab-tsmark', style: 'display:none' }, svg);
    var mkLabel = el('text', { class: 'lab-val', style: 'display:none' }, svg);
    ts.place = function (z) {
      if (z == null) { mk.style.display = 'none'; mkLabel.style.display = 'none'; return; }
      var p = sample(mode, z), x = xs(p.S), y = ys(p.T);
      mk.style.display = ''; mk.setAttribute('cx', x); mk.setAttribute('cy', y);
      mkLabel.style.display = ''; mkLabel.setAttribute('x', x + 9); mkLabel.setAttribute('y', y - 8);
      mkLabel.textContent = fmtDepth(z);
    };
    var curHit = el('path', { d: curD, class: 'lab-curvehit' }, svg);
    curHit.addEventListener('mousemove', function (e) {
      var r = svg.getBoundingClientRect(), px = e.clientX - r.left, py = e.clientY - r.top, best = null, bd = 1e9;
      cur.forEach(function (p) { var d = Math.pow(xs(p.S) - px, 2) + Math.pow(ys(p.T) - py, 2); if (d < bd) { bd = d; best = p; } });
      if (!best) return;
      ts.place(best.z);
      if (prof.show && prof.pinned == null) prof.show(best.z, true);
    });
    curHit.addEventListener('mouseleave', function () { if (prof.pinned == null) { ts.place(null); if (prof.hide) prof.hide(); } });
    curHit.addEventListener('click', function () {
      var a = document.getElementById('labProfiles'); if (a) a.scrollIntoView({ behavior: 'smooth', block: 'center' });
    });
    // depth markers along the curve at zone boundaries
    zd.forEach(function (z, i) {
      if (i === 5) return;
      var p = sample(mode, z);
      el('circle', { cx: xs(p.S), cy: ys(p.T), r: 3.5, class: 'lab-feat' }, svg);
      if (i === 1) txt(fmtDepth(z), { x: xs(p.S) - 7, y: ys(p.T) - 6, class: 'lab-fdepth', 'text-anchor': 'end' }, svg);
    });
  }

  // ============================================================
  // INSPECTOR (side panel on zone click)
  // ============================================================
  var inspector = { open: 0 };
  function zoneStats(mode, zi) {
    var zd = zoneDepths(mode), a = zd[zi - 1], b = Math.min(zd[zi], 10935); // the 11 km floor is the Challenger Deep
    var pts = [];
    for (var k = 0; k <= 60; k++) pts.push(sample(mode, a + (b - a) * k / 60));
    function range(key) {
      var lo = Infinity, hi = -Infinity;
      pts.forEach(function (p) { lo = Math.min(lo, p[key]); hi = Math.max(hi, p[key]); });
      return [lo, hi];
    }
    return { a: a, b: b, pts: pts, T: range('T'), S: range('S'), O: range('O'), C: range('C'), P: [pts[0].P, pts[pts.length - 1].P], L: [pts[0].L, pts[pts.length - 1].L] };
  }
  function spark(pts, key, w, h) {
    var lo = Infinity, hi = -Infinity;
    pts.forEach(function (p) { lo = Math.min(lo, p[key]); hi = Math.max(hi, p[key]); });
    if (hi - lo < 1e-6) { hi += 0.5; lo -= 0.5; }
    var d = pts.map(function (p, i) {
      var x = 2 + (p[key] - lo) / (hi - lo) * (w - 4), y = 2 + i / (pts.length - 1) * (h - 4);
      return (i ? 'L' : 'M') + x.toFixed(1) + ',' + y.toFixed(1);
    }).join('');
    return '<svg width="' + w + '" height="' + h + '" class="insp-spark"><path d="' + d + '"/></svg>';
  }
  function openInspector(zi) {
    var box = document.getElementById('inspector');
    if (!box || !zi) return;
    inspector.open = zi; startWatch();
    var wasOpen = box.classList.contains('open'), prevZone = inspector.shown;
    // Opened from the keyboard: remember the trigger and move focus into the panel
    var ae = document.activeElement, kbd = !wasOpen && inspector.kbd && ae && ae !== document.body && !box.contains(ae);
    var hadFocus = box.contains(ae);
    if (kbd) inspector.trigger = ae; else if (!wasOpen) inspector.trigger = null;
    inspector.shown = zi;
    var mode = state.activeMode, cfg = modeConfigs[mode], info = cfg.phaseInfo[zi];
    var st = zoneStats(mode, zi);
    function r(v, d) { var lo = fmtNum(v[0], d), hi = fmtNum(v[1], d); return lo === hi ? lo : lo + '–' + hi; }
    var rows = [
      ['Temperature', r(st.T, 1) + ' °C', spark(st.pts, 'T', 64, 40)],
      ['Oxygen', r(st.O, 1) + ' ml/L', spark(st.pts, 'O', 64, 40)],
      ['Salinity', r(st.S, 2) + ' psu', spark(st.pts, 'S', 64, 40)],
      ['Sound speed', Math.round(st.C[0]).toLocaleString('en-US') + '–' + Math.round(st.C[1]).toLocaleString('en-US') + ' m/s', spark(st.pts, 'C', 64, 40)],
      ['Pressure', Math.round(st.P[0]).toLocaleString('en-US') + '–' + Math.round(st.P[1]).toLocaleString('en-US') + ' atm', ''],
      ['Light at top', fmtLight(st.L[0]), '']
    ];
    box.innerHTML =
      '<button class="insp-close" aria-label="Close inspector"><span class="material-symbols-outlined" aria-hidden="true">close</span></button>' +
      '<div class="eyebrow">Zone ' + zi + ' &middot; ' + fmtRange(st.a, st.b).replace(' m', '<span class="u"> m</span>') + '</div>' +
      '<h3 id="inspTitle" tabindex="-1">' + info.title.split(' — ')[0] + '</h3>' +
      '<p class="insp-sub">' + (info.title.split(' — ')[1] || '') + ' &middot; ' + MODE_NAMES[mode] + '</p>' +
      '<dl class="insp-metrics">' + rows.map(function (row) {
        return '<div><dt>' + row[0] + '</dt><dd>' + row[1] + (row[2] ? '<span class="insp-sparkwrap" aria-hidden="true">' + row[2] + '</span>' : '') + '</dd></div>';
      }).join('') + '</dl>' +
      '<ul class="insp-items">' + info.items.slice(0, 3).map(function (t) { return '<li>' + t + '</li>'; }).join('') + '</ul>' +
      '<div class="insp-links"><a href="#lab" class="insp-link">Full profiles in the lab <span class="material-symbols-outlined" aria-hidden="true">south</span></a>' +
      '<a href="#atlas" class="insp-link" data-atlas-depth="' + Math.round(st.a + (st.b - st.a) * 0.25) + '">Who lives here <span class="material-symbols-outlined" aria-hidden="true">north</span></a></div>';
    box.classList.add('open'); box.inert = false;
    box.setAttribute('aria-labelledby', 'inspTitle');
    document.body.classList.add('inspector-open');
    box.querySelector('.insp-close').addEventListener('click', closeInspector);
    // Announce only the zone title, and only when it changes (not on every redraw)
    var ann = document.getElementById('inspStatus');
    if (ann && (!wasOpen || prevZone !== zi)) ann.textContent = 'Inspector: ' + box.querySelector('h3').textContent;
    if (kbd || hadFocus) box.querySelector('h3').focus({ preventScroll: true });
  }
  function closeInspector() {
    var box = document.getElementById('inspector');
    inspector.open = 0; inspector.shown = 0;
    if (!box) return;
    var hadFocus = box.contains(document.activeElement);
    box.classList.remove('open'); box.inert = true;
    document.body.classList.remove('inspector-open');
    var t = inspector.trigger; inspector.trigger = null;
    if (hadFocus) {
      if (t && t.isConnected && getComputedStyle(t).visibility !== 'hidden') t.focus({ preventScroll: true });
      else { var c = document.getElementById('canvasContainer'); if (c) { c.tabIndex = -1; c.focus({ preventScroll: true }); } }
    }
  }

  // ============================================================
  // WIRING
  // ============================================================
  var FRESH = '';
  function drawAll(fresh) {
    FRESH = fresh ? ' fresh' : '';
    var mode = state.activeMode;
    var name = document.getElementById('labModeName');
    if (name) name.textContent = MODE_NAMES[mode];
    drawProfiles(); drawMigration(); drawTS();
    if (inspector.open) openInspector(inspector.open);
  }
  var lastKey = '';
  // Redraws on a mode change and moves the migration "now" marker. It only loops
  // while the lab is near the screen or the inspector is open; the lab's observer
  // and openInspector restart it, and it catches up on any change when it does.
  var watchRaf = 0, labNear = false;
  function watch() {
    watchRaf = 0;
    var key = state.activeMode + '|' + state.palette + '|' + state.isDark;
    if (key !== lastKey) { var first = !lastKey; lastKey = key; drawAll(!first); }
    MIGNOW();
    if ((labNear || inspector.open) && !document.hidden) watchRaf = requestAnimationFrame(watch);
  }
  function startWatch() { if (!watchRaf && lastKey) watchRaf = requestAnimationFrame(watch); }

  function init() {
    var canvas = document.getElementById('extraction');
    canvas.addEventListener('click', function () {
      if (typeof tour !== 'undefined' && tour.active) return;
      if (state.hoveredPhase > 0) { openInspector(state.hoveredPhase); var pt = document.getElementById('phaseTooltip'); if (pt) pt.classList.remove('visible'); }
      else closeInspector();
    });
    document.addEventListener('keydown', function (e) { inspector.kbd = true; if (e.key === 'Escape') closeInspector(); }, true);
    document.addEventListener('pointerdown', function () { inspector.kbd = false; }, true);
    // On phones the inspector is a bottom sheet: put it away once the column scrolls out of view
    var cc = document.getElementById('canvasContainer'), sheet = matchMedia('(max-width: 700px)');
    if (cc && 'IntersectionObserver' in window) new IntersectionObserver(function (es) {
      if (!es[0].isIntersecting && sheet.matches && inspector.open) closeInspector();
    }).observe(cc);
    var rt;
    window.addEventListener('resize', function () { clearTimeout(rt); rt = setTimeout(function () { drawAll(false); }, 120); });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { drawAll(false); });
    setupReveal();
    var lab = document.getElementById('lab');
    if (lab && 'IntersectionObserver' in window) {
      new IntersectionObserver(function (es) { labNear = es[0].isIntersecting; if (labNear) startWatch(); }, { rootMargin: '100% 0px' }).observe(lab);
    } else labNear = true;
    document.addEventListener('visibilitychange', function () { if (!document.hidden) startWatch(); });
    // First draw of the charts (about 10,000 px below the fold) waits for an idle moment
    var first = function () { if (!lastKey) watch(); };
    if (window.requestIdleCallback) requestIdleCallback(first, { timeout: 1500 }); else setTimeout(first, 200);
  }
  function setupReveal() {
    var lab = document.getElementById('lab');
    if (!lab || !('IntersectionObserver' in window) || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    lab.classList.add('lab-reveal');
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { if (e.isIntersecting) { var row = e.target.parentElement && e.target.parentElement.classList.contains('lab-row') ? e.target.parentElement.children : [e.target]; Array.prototype.forEach.call(row, function (n) { n.classList.add('in'); io.unobserve(n); }); } });
    }, { threshold: 0.15, rootMargin: '0px 0px -6% 0px' });
    lab.querySelectorAll('.lab-head, .lab-card').forEach(function (n) { io.observe(n); });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();

  // Feature depths (thermocline, light limits, SOFAR...) for the 3D slice's labels
  var featCache = {};
  function featureDepths(mode) {
    if (featCache[mode]) return featCache[mode];
    var s = [];
    for (var z = 0; z <= 3000; z += (z < 400 ? 2 : 10)) { var p = sample(mode, z); p.z = z; s.push(p); }
    return (featCache[mode] = features(mode, s).map(function (f) { return { label: f.label, depth: s[f.i].z, key: f.key }; }));
  }
  window.oceanLab = { openZone: function () { return inspector.open; }, sample: sample, openInspector: openInspector, closeInspector: closeInspector, featureDepths: featureDepths };
})();
