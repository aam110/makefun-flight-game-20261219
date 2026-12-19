'use strict';
/* Thermal Post — chase renderer: pseudo-3D projection over the terraced delta.
   Dawn sky, layered hills, hashed paddy quads, river, villages, spiral thermal
   columns, target rings, storm cell, lit runway and the batik kite-wing mail
   plane in frame, with in-scene callouts naming everything that matters. */
var ThermalPost = window.ThermalPost;
ThermalPost.SCENE_W = 980; /* right 300px belong to the instrument panel */

ThermalPost.projector = function projector(W, H) {
  var g = ThermalPost.G, p = g.plane;
  var cx = ThermalPost.SCENE_W / 2, horizon = 296 + p.pitch * 250;
  var F = 780, cosR = Math.cos(-p.roll * 0.55), sinR = Math.sin(-p.roll * 0.55);
  var fwdX = Math.sin(p.heading), fwdY = -Math.cos(p.heading);
  var rightX = Math.cos(p.heading), rightY = Math.sin(p.heading);
  function rollPt(x, y) {
    var dx = x - cx, dy = y - 370;
    return { x: cx + dx * cosR - dy * sinR, y: 370 + dx * sinR + dy * cosR };
  }
  return {
    cx: cx, horizon: horizon, F: F,
    /* world point -> screen, or null when behind the kite */
    at: function at(x, y, alt) {
      var rx = x - p.x, ry = y - p.y;
      var f = rx * fwdX + ry * fwdY, r = rx * rightX + ry * rightY;
      if (f < 14) return null;
      var s = rollPt(cx + (r / f) * F, horizon + ((p.alt - alt) / f) * F);
      s.f = f; s.r = r; s.scale = F / f;
      return s;
    },
    /* forward/right offset at a height -> screen (for ground mesh) */
    fr: function fr(f, r, alt) {
      var s = rollPt(cx + (r / f) * F, horizon + ((p.alt - alt) / f) * F);
      s.f = f; s.scale = F / f;
      return s;
    },
    worldOf: function worldOf(f, r) {
      return { x: p.x + fwdX * f + rightX * r, y: p.y + fwdY * f + rightY * r };
    }
  };
};

ThermalPost.renderScene = function renderScene(ctx, W, H) {
  var g = ThermalPost.G, pal = ThermalPost.PALETTES[g.route.time];
  var pr = ThermalPost.projector(W, H);
  ctx.save();
  ctx.beginPath(); ctx.rect(0, 0, ThermalPost.SCENE_W, H); ctx.clip();
  if (g.shake > 0) ctx.translate(Math.sin(g.t * 61) * 3 * g.shake, Math.cos(g.t * 53) * 2.4 * g.shake);
  ThermalPost.drawSky(ctx, W, H, pal, pr);
  ThermalPost.drawGround(ctx, W, H, pal, pr);
  ThermalPost.drawEntities(ctx, W, H, pal, pr);
  ThermalPost.drawPlaneShadow(ctx, pr);
  ThermalPost.drawMailPlane(ctx, W, H);
  ThermalPost.drawWeatherFx(ctx, W, H, pal);
  ctx.restore();
  ThermalPost.drawCallouts(ctx, W, H, pr);
};

ThermalPost.drawSky = function drawSky(ctx, W, H, pal, pr) {
  var g = ThermalPost.G, SW = ThermalPost.SCENE_W;
  var grad = ctx.createLinearGradient(0, 0, 0, pr.horizon + 190);
  grad.addColorStop(0, pal.skyTop); grad.addColorStop(0.55, pal.skyMid); grad.addColorStop(1, pal.skyLow);
  ctx.fillStyle = grad; ctx.fillRect(-8, -8, SW + 16, H + 16);
  if (g.route.time === 'night') {
    for (var i = 0; i < 130; i++) {
      var sx = ThermalPost.hash2(i, 7) * SW, sy = ThermalPost.hash2(i, 19) * 300;
      ctx.fillStyle = 'rgba(255,248,220,' + (0.35 + ThermalPost.hash2(i, 3) * 0.6) + ')';
      ctx.fillRect(sx, sy, 2, 2);
    }
  }
  /* sun (or moon) low over the delta, with a halo the mist catches */
  var sunX = SW * 0.70 - Math.sin(g.plane.heading) * 180, sunY = pr.horizon - 150 + pal.sunY * 120;
  var halo = ctx.createRadialGradient(sunX, sunY, 4, sunX, sunY, 240);
  halo.addColorStop(0, 'rgba(255,240,190,0.85)'); halo.addColorStop(0.25, 'rgba(255,205,130,0.35)'); halo.addColorStop(1, 'rgba(255,205,130,0)');
  ctx.fillStyle = halo; ctx.fillRect(sunX - 250, sunY - 250, 500, 500);
  ctx.fillStyle = pal.sun; ctx.beginPath(); ctx.arc(sunX, sunY, g.route.time === 'night' ? 26 : 34, 0, 6.29); ctx.fill();
  if (g.route.time === 'night') { ctx.fillStyle = pal.skyTop; ctx.beginPath(); ctx.arc(sunX + 13, sunY - 7, 22, 0, 6.29); ctx.fill(); }
  /* two hill ridges with a notched silhouette */
  [[pal.hillFar, 26, 0.9], [pal.hill, 52, 1.7]].forEach(function (layer, li) {
    ctx.fillStyle = layer[0]; ctx.beginPath(); ctx.moveTo(-8, pr.horizon + 26);
    for (var x = -8; x <= SW + 8; x += 26) {
      var n = ThermalPost.hash2(Math.floor(x / 26) + li * 40, li * 9) * layer[1]
        + Math.sin((x + g.plane.heading * 300) / 190 * layer[2]) * layer[1] * 0.55;
      ctx.lineTo(x, pr.horizon + 14 - n);
    }
    ctx.lineTo(SW + 8, pr.horizon + 30); ctx.closePath(); ctx.fill();
  });
  /* distant bird strings heading home */
  ctx.strokeStyle = 'rgba(30,45,55,0.75)'; ctx.lineWidth = 2;
  for (var b = 0; b < 9; b++) {
    var bx = 90 + b * 34 + Math.sin(g.t * 0.7 + b) * 6, by = 92 + (b % 3) * 17 + Math.cos(g.t + b * 2) * 4;
    var flap = Math.sin(g.t * 8 + b * 1.9) * 5;
    ctx.beginPath(); ctx.moveTo(bx - 8, by + flap); ctx.lineTo(bx, by); ctx.lineTo(bx + 8, by + flap); ctx.stroke();
  }
  /* mist bands lying on the paddies */
  for (var m = 0; m < 4; m++) {
    var my = pr.horizon + 26 + m * 44;
    var mg = ctx.createLinearGradient(0, my - 16, 0, my + 16);
    mg.addColorStop(0, pal.mist + '0)'); mg.addColorStop(0.5, pal.mist + (0.20 - m * 0.035) + ')'); mg.addColorStop(1, pal.mist + '0)');
    ctx.fillStyle = mg; ctx.fillRect(0, my - 16, SW, 32);
  }
};

/* The paddy mesh: perspective quads coloured by hashed terrace, river carved
   through, contour bunds stroked, speckle so no quadrant sits empty. */
ThermalPost.drawGround = function drawGround(ctx, W, H, pal, pr) {
  var g = ThermalPost.G, rows = [], f = 24;
  while (f < 2900) { rows.push(f); f *= 1.135; }
  var cols = [];
  for (var a = -1.02; a <= 1.02; a += 0.056) cols.push(Math.tan(a));
  for (var ri = rows.length - 2; ri >= 0; ri--) {
    for (var ci = 0; ci < cols.length - 1; ci++) {
      var f0 = rows[ri], f1 = rows[ri + 1];
      var c = pr.worldOf((f0 + f1) / 2, (cols[ci] + cols[ci + 1]) / 2 * (f0 + f1) / 2);
      var p1 = pr.fr(f0, cols[ci] * f0, 0), p2 = pr.fr(f0, cols[ci + 1] * f0, 0);
      var p3 = pr.fr(f1, cols[ci + 1] * f1, 0), p4 = pr.fr(f1, cols[ci] * f1, 0);
      ctx.fillStyle = ThermalPost.terraceColour(c.x, c.y, pal.dark);
      ctx.beginPath(); ctx.moveTo(p1.x, p1.y); ctx.lineTo(p2.x, p2.y); ctx.lineTo(p3.x, p3.y); ctx.lineTo(p4.x, p4.y); ctx.closePath(); ctx.fill();
      if (f0 < 900) {
        ctx.strokeStyle = 'rgba(38,66,40,0.35)'; ctx.lineWidth = 1; ctx.stroke();
        var h = ThermalPost.hash2(Math.floor(c.x / 150), Math.floor(c.y / 150));
        if (h > 0.3 && f0 < 620) {
          ctx.fillStyle = h > 0.78 ? 'rgba(255,240,190,0.5)' : 'rgba(20,60,35,0.4)';
          for (var d = 0; d < 3; d++) {
            var q = pr.fr(f0 + (f1 - f0) * ThermalPost.hash2(ci * 3 + d, ri), (cols[ci] + (cols[ci + 1] - cols[ci]) * ThermalPost.hash2(ri + d, ci)) * f0, 0);
            ctx.fillRect(q.x, q.y, 2.4, 2.4);
          }
        }
      }
    }
  }
  /* river sparkle: sun glints marching down the channel */
  ctx.fillStyle = 'rgba(255,244,200,0.75)';
  for (var s = 0; s < 60; s++) {
    var wy = g.plane.y - 120 - s * 42;
    var wp = pr.at(ThermalPost.riverCentreX(wy) + Math.sin(s * 7.7 + g.t * 2) * 46, wy, 0);
    if (wp && wp.y < H) ctx.fillRect(wp.x, wp.y, Math.max(2, wp.scale * 7), 2);
  }
  ThermalPost.drawTreeLines(ctx, pr, pal);
};

ThermalPost.drawTreeLines = function drawTreeLines(ctx, pr, pal) {
  var g = ThermalPost.G;
  var cx0 = Math.floor((g.plane.x - 1500) / 130), cx1 = Math.floor((g.plane.x + 1500) / 130);
  var cy0 = Math.floor((g.plane.y - 2400) / 130), cy1 = Math.floor((g.plane.y + 300) / 130);
  var drawn = [];
  for (var gx = cx0; gx <= cx1; gx++) for (var gy = cy0; gy <= cy1; gy++) {
    var tree = ThermalPost.treeAt(gx, gy);
    if (!tree || ThermalPost.isRiver(tree.x, tree.y)) continue;
    var sp = pr.at(tree.x, tree.y, 0);
    if (sp && sp.y < 740 && sp.x > -30 && sp.x < ThermalPost.SCENE_W + 30) drawn.push({ sp: sp, tree: tree });
  }
  drawn.sort(function (a, b) { return b.sp.f - a.sp.f; });
  drawn.slice(0, 240).forEach(function (item) {
    var sp = item.sp, hgt = Math.max(3, sp.scale * 15 * item.tree.s);
    ctx.strokeStyle = pal.dark > 0.4 ? '#0e2a22' : '#2c5230'; ctx.lineWidth = Math.max(1, sp.scale * 2.2);
    ctx.beginPath(); ctx.moveTo(sp.x, sp.y); ctx.lineTo(sp.x, sp.y - hgt); ctx.stroke();
    ctx.fillStyle = pal.dark > 0.4 ? '#14402f' : (item.tree.palm ? '#2f7d46' : '#3d8a4a');
    if (item.tree.palm) {
      ctx.lineWidth = Math.max(1, sp.scale * 1.6); ctx.strokeStyle = ctx.fillStyle;
      for (var fr = 0; fr < 5; fr++) {
        var ang = -2.6 + fr * 0.62;
        ctx.beginPath(); ctx.moveTo(sp.x, sp.y - hgt);
        ctx.quadraticCurveTo(sp.x + Math.cos(ang) * hgt * 0.8, sp.y - hgt + Math.sin(ang) * hgt * 0.55 - hgt * 0.24,
          sp.x + Math.cos(ang) * hgt * 1.25, sp.y - hgt + Math.sin(ang) * hgt * 0.4 + hgt * 0.3);
        ctx.stroke();
      }
    } else {
      ctx.beginPath(); ctx.arc(sp.x, sp.y - hgt, hgt * 0.52, 0, 6.29); ctx.fill();
      ctx.beginPath(); ctx.arc(sp.x - hgt * 0.4, sp.y - hgt * 0.72, hgt * 0.36, 0, 6.29); ctx.fill();
    }
  });
};

/* Everything standing in the world, far to near so overlap reads right. */
ThermalPost.drawEntities = function drawEntities(ctx, W, H, pal, pr) {
  var g = ThermalPost.G, jobs = [];
  function job(x, y, fn) { var sp = pr.at(x, y, 0); if (sp) jobs.push({ f: sp.f, fn: fn }); }
  ThermalPost.VILLAGES.forEach(function (v) { job(v.x, v.y, function () { ThermalPost.drawVillage(ctx, pr, pal, v); }); });
  job(ThermalPost.RUNWAY.x, ThermalPost.RUNWAY.y, function () { ThermalPost.drawRunway(ctx, pr, pal); });
  ThermalPost.THERMALS.forEach(function (th) { job(th.x, th.y, function () { ThermalPost.drawThermal(ctx, pr, pal, th); }); });
  if (g.route.storm) job(g.route.storm.x, g.route.storm.y, function () { ThermalPost.drawStormCell(ctx, pr, pal); });
  ThermalPost.CLOUDS.forEach(function (cl) {
    var sp = pr.at(cl.x, cl.y, cl.alt);
    if (sp && sp.f < 3200) jobs.push({ f: sp.f, fn: function () { ThermalPost.drawCloud(ctx, pr, pal, cl); } });
  });
  g.state.rings.forEach(function (ring) { job(ring.x, ring.y, function () { ThermalPost.drawRing(ctx, pr, ring); }); });
  g.falling.forEach(function (parcel) { job(parcel.x, parcel.y, function () { ThermalPost.drawParcel(ctx, pr, parcel); }); });
  g.flaresLit.forEach(function (flare) { job(flare.x, flare.y, function () { ThermalPost.drawFlare(ctx, pr, flare); }); });
  jobs.sort(function (a, b) { return b.f - a.f; });
  jobs.forEach(function (j) { j.fn(); });
};

ThermalPost.drawVillage = function drawVillage(ctx, pr, pal, village) {
  var g = ThermalPost.G, centre = pr.at(village.x, village.y, 0);
  if (!centre || centre.f > 2800) return;
  var pad = g.state.pads.filter(function (pd) { return pd.village === village; })[0];
  /* parcel pad: mown circle, target rings, windsock flag */
  var prr = Math.max(4, centre.scale * 62);
  ctx.fillStyle = pad && pad.delivered ? 'rgba(120,220,140,0.5)' : 'rgba(246,234,210,0.55)';
  ctx.beginPath(); ctx.ellipse(centre.x, centre.y, prr, prr * 0.34, 0, 0, 6.29); ctx.fill();
  ctx.strokeStyle = pad && pad.delivered ? '#7ee2a0' : '#e4572e'; ctx.lineWidth = Math.max(1.4, centre.scale * 3);
  [1, 0.62, 0.3].forEach(function (k) {
    ctx.beginPath(); ctx.ellipse(centre.x, centre.y, prr * k, prr * 0.34 * k, 0, 0, 6.29); ctx.stroke();
  });
  var houses = ThermalPost.villageHouses(village).map(function (h) { return { h: h, sp: pr.at(h.x, h.y, 0) }; })
    .filter(function (o) { return o.sp; }).sort(function (a, b) { return b.sp.f - a.sp.f; });
  houses.forEach(function (o) {
    var w = Math.max(2.5, o.sp.scale * o.h.w), hh = w * 0.62;
    ctx.fillStyle = pal.dark > 0.4 ? '#4a3b30' : '#e8dcc2';
    ctx.fillRect(o.sp.x - w / 2, o.sp.y - hh * 0.55, w, hh * 0.55);
    ctx.fillStyle = ThermalPost.shade(o.h.roof, 1 - pal.dark * 0.55);
    ctx.beginPath(); ctx.moveTo(o.sp.x - w * 0.62, o.sp.y - hh * 0.55); ctx.lineTo(o.sp.x, o.sp.y - hh * 1.25);
    ctx.lineTo(o.sp.x + w * 0.62, o.sp.y - hh * 0.55); ctx.closePath(); ctx.fill();
    if ((pal.dark > 0.05 || g.route.time === 'dawn') && o.h.lit && w > 5) {
      ctx.fillStyle = '#ffd98a'; ctx.fillRect(o.sp.x - w * 0.16, o.sp.y - hh * 0.4, Math.max(2, w * 0.2), Math.max(2, hh * 0.24));
    }
  });
  if (centre.f < 1900) ThermalPost.label(ctx, centre.x, centre.y - Math.max(16, centre.scale * 66), village.name, pad ? (pad.delivered ? '✓ ' + pad.grade : 'PARCEL PAD') : 'VILLAGE');
};

ThermalPost.drawRunway = function drawRunway(ctx, pr, pal) {
  var rw = ThermalPost.RUNWAY, g = ThermalPost.G;
  var near = pr.at(rw.x, rw.y + rw.length / 2, 0), far = pr.at(rw.x, rw.y - rw.length / 2, 0);
  if (!near || !far) return;
  var nl = pr.at(rw.x - rw.width, rw.y + rw.length / 2, 0), nr = pr.at(rw.x + rw.width, rw.y + rw.length / 2, 0);
  var fl = pr.at(rw.x - rw.width, rw.y - rw.length / 2, 0), fr2 = pr.at(rw.x + rw.width, rw.y - rw.length / 2, 0);
  if (!nl || !nr || !fl || !fr2) return;
  ctx.fillStyle = pal.dark > 0.4 ? '#232a30' : '#3c444a';
  ctx.beginPath(); ctx.moveTo(nl.x, nl.y); ctx.lineTo(nr.x, nr.y); ctx.lineTo(fr2.x, fr2.y); ctx.lineTo(fl.x, fl.y); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#f6ead2'; ctx.lineWidth = Math.max(1.2, near.scale * 2.4);
  ctx.beginPath(); ctx.moveTo(nl.x, nl.y); ctx.lineTo(fl.x, fl.y); ctx.moveTo(nr.x, nr.y); ctx.lineTo(fr2.x, fr2.y); ctx.stroke();
  /* centreline dashes + threshold piano keys */
  ctx.fillStyle = '#fff6dd';
  for (var i = 0; i < 12; i++) {
    var y0 = rw.y + rw.length / 2 - 60 - i * 62;
    var a = pr.at(rw.x, y0, 0), b = pr.at(rw.x, y0 - 34, 0);
    if (a && b) { ctx.lineWidth = Math.max(1.4, a.scale * 3.4); ctx.strokeStyle = '#fff6dd'; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); }
  }
  for (var k = -2; k <= 2; k++) {
    var t1 = pr.at(rw.x + k * 13, rw.y + rw.length / 2 - 16, 0), t2 = pr.at(rw.x + k * 13, rw.y + rw.length / 2 - 78, 0);
    if (t1 && t2) { ctx.lineWidth = Math.max(1.6, t1.scale * 5); ctx.beginPath(); ctx.moveTo(t1.x, t1.y); ctx.lineTo(t2.x, t2.y); ctx.stroke(); }
  }
  /* edge lights + approach strobes: the strip glows at dawn and night */
  for (var e = 0; e <= 14; e++) {
    var ey = rw.y + rw.length / 2 - e * (rw.length / 14);
    [-1, 1].forEach(function (side) {
      var lp = pr.at(rw.x + side * (rw.width + 7), ey, 2);
      if (!lp) return;
      var glow = ctx.createRadialGradient(lp.x, lp.y, 0, lp.x, lp.y, Math.max(5, lp.scale * 15));
      glow.addColorStop(0, 'rgba(255,214,120,0.95)'); glow.addColorStop(1, 'rgba(255,214,120,0)');
      ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(lp.x, lp.y, Math.max(5, lp.scale * 15), 0, 6.29); ctx.fill();
      ctx.fillStyle = '#ffe9a8'; ctx.beginPath(); ctx.arc(lp.x, lp.y, Math.max(1.6, lp.scale * 2.6), 0, 6.29); ctx.fill();
    });
  }
  /* PAPI lights beside the threshold */
  for (var pp = 0; pp < 4; pp++) {
    var pap = pr.at(rw.x - rw.width - 26 - pp * 9, rw.y + rw.length / 2 - 150, 3);
    if (pap) { ctx.fillStyle = pp < 2 ? '#ff5a4a' : '#ffffff'; ctx.beginPath(); ctx.arc(pap.x, pap.y, Math.max(2, pap.scale * 3.4), 0, 6.29); ctx.fill(); }
  }
  /* windsock telling the crosswind truth */
  var sock = pr.at(rw.x + rw.width + 60, rw.y + rw.length / 2 - 90, 0);
  if (sock) {
    var sh = Math.max(8, sock.scale * 26), blow = Math.sin(g.t * 3.1) * 0.16 + g.route.wind / 34;
    ctx.strokeStyle = '#d8d8d8'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(sock.x, sock.y); ctx.lineTo(sock.x, sock.y - sh); ctx.stroke();
    ctx.fillStyle = '#e4572e';
    ctx.beginPath(); ctx.moveTo(sock.x, sock.y - sh);
    ctx.lineTo(sock.x + Math.cos(blow) * sh * 1.15, sock.y - sh + Math.sin(blow) * sh * 0.5 + 3);
    ctx.lineTo(sock.x, sock.y - sh + sh * 0.22); ctx.closePath(); ctx.fill();
  }
  if (near.f < 2400) ThermalPost.label(ctx, far.x, far.y - Math.max(14, far.scale * 40), 'RUNWAY 09', 'KERTA STRIP · LAND HERE');
};

ThermalPost.drawThermal = function drawThermal(ctx, pr, pal, thermal) {
  var g = ThermalPost.G, base = pr.at(thermal.x, thermal.y, 0);
  if (!base || base.f > 2600) return;
  var top = pr.at(thermal.x, thermal.y, 330);
  var wBase = Math.max(8, base.scale * thermal.r * 0.82);
  /* translucent rising column */
  var grad = ctx.createLinearGradient(0, top.y, 0, base.y);
  grad.addColorStop(0, 'rgba(255,196,96,0)'); grad.addColorStop(0.5, 'rgba(255,196,96,0.20)'); grad.addColorStop(1, 'rgba(255,170,70,0.30)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(base.x - wBase, base.y); ctx.lineTo(top.x - wBase * 0.42, top.y);
  ctx.lineTo(top.x + wBase * 0.42, top.y); ctx.lineTo(base.x + wBase, base.y); ctx.closePath(); ctx.fill();
  /* spiral rings climbing the column */
  for (var i = 0; i < 9; i++) {
    var frac = ((g.t * 0.14 + i / 9) % 1);
    var yy = ThermalPost.lerp(base.y, top.y, frac);
    var ww = ThermalPost.lerp(wBase, wBase * 0.42, frac);
    var sway = Math.sin(g.t * 1.4 + frac * 9) * ww * 0.18;
    ctx.strokeStyle = 'rgba(255,222,150,' + (0.75 - frac * 0.45) + ')';
    ctx.lineWidth = Math.max(1.4, base.scale * 3.2);
    ctx.beginPath(); ctx.ellipse(base.x + sway, yy, ww, ww * 0.20, 0, Math.PI * 0.08, Math.PI * 0.92); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,240,200,' + (0.4 - frac * 0.25) + ')';
    ctx.beginPath(); ctx.ellipse(base.x + sway, yy, ww, ww * 0.20, 0, Math.PI * 1.08, Math.PI * 1.92); ctx.stroke();
  }
  /* rising seed motes */
  ctx.fillStyle = 'rgba(255,236,180,0.9)';
  for (var m = 0; m < 16; m++) {
    var mf = (ThermalPost.hash2(m, thermal.x) + g.t * 0.09) % 1;
    var ang = mf * 12 + m * 2.4;
    ctx.fillRect(base.x + Math.cos(ang) * wBase * (0.7 - mf * 0.3), ThermalPost.lerp(base.y, top.y, mf), 2.6, 2.6);
  }
  /* birds circling in the lift */
  ctx.strokeStyle = 'rgba(40,50,55,0.9)'; ctx.lineWidth = 2;
  ThermalPost.thermalBirds(thermal, g.t).forEach(function (bird) {
    var bp = pr.at(bird.x, bird.y, bird.alt);
    if (!bp) return;
    var bw = Math.max(4, bp.scale * 9), flap = bird.flap * bw * 0.4;
    ctx.beginPath(); ctx.moveTo(bp.x - bw, bp.y + flap); ctx.lineTo(bp.x, bp.y); ctx.lineTo(bp.x + bw, bp.y + flap); ctx.stroke();
  });
  if (base.f < 1900) ThermalPost.label(ctx, top.x, top.y - 12, thermal.name, '+' + thermal.lift.toFixed(1) + ' m/s LIFT');
};

ThermalPost.drawRing = function drawRing(ctx, pr, ring) {
  var g = ThermalPost.G, sp = pr.at(ring.x, ring.y, ring.alt);
  if (!sp || sp.f > 2800) return;
  var r = Math.min(148, Math.max(9, sp.scale * 52));
  var next = ThermalPost.nextObjective(g.state);
  var isNext = next.kind === 'ring' && next.x === ring.x && next.y === ring.y;
  var pulse = isNext ? 1 + Math.sin(g.t * 4.2) * 0.05 : 1;
  r *= pulse;
  var glow = ctx.createRadialGradient(sp.x, sp.y, r * 0.4, sp.x, sp.y, r * 1.7);
  glow.addColorStop(0, ring.threaded ? 'rgba(126,226,160,0.30)' : 'rgba(255,190,80,0.34)');
  glow.addColorStop(1, 'rgba(255,190,80,0)');
  ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(sp.x, sp.y, r * 1.7, 0, 6.29); ctx.fill();
  ctx.lineWidth = Math.max(3, sp.scale * 7);
  ctx.strokeStyle = ring.threaded ? '#7ee2a0' : (isNext ? '#ffb84d' : '#e8dcc2');
  ctx.beginPath(); ctx.arc(sp.x, sp.y, r, 0, 6.29); ctx.stroke();
  ctx.lineWidth = Math.max(1.6, sp.scale * 3);
  ctx.strokeStyle = ring.threaded ? '#2e7d4f' : '#b5522f';
  ctx.beginPath(); ctx.arc(sp.x, sp.y, r * 0.86, 0, 6.29); ctx.stroke();
  /* batik diamonds studding the hoop + rotating chevrons */
  for (var i = 0; i < 12; i++) {
    var a = i / 12 * 6.283 + g.t * (isNext ? 0.5 : 0.12);
    var dx = sp.x + Math.cos(a) * r, dy = sp.y + Math.sin(a) * r, ds = Math.max(2.4, sp.scale * 5);
    ctx.fillStyle = i % 2 ? '#14655f' : '#f6ead2';
    ctx.beginPath(); ctx.moveTo(dx, dy - ds); ctx.lineTo(dx + ds, dy); ctx.lineTo(dx, dy + ds); ctx.lineTo(dx - ds, dy); ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = ring.threaded ? '#7ee2a0' : '#ffb84d';
  for (var c = 0; c < 3; c++) {
    var cy = sp.y - r * 0.34 + c * r * 0.34 + Math.sin(g.t * 5 - c) * 2;
    var cw = r * 0.30;
    ctx.beginPath(); ctx.moveTo(sp.x - cw, cy); ctx.lineTo(sp.x, cy + r * 0.18); ctx.lineTo(sp.x + cw, cy);
    ctx.lineTo(sp.x + cw, cy + r * 0.11); ctx.lineTo(sp.x, cy + r * 0.29); ctx.lineTo(sp.x - cw, cy + r * 0.11); ctx.closePath(); ctx.fill();
  }
  /* guide beam to the ground so altitude reads at a glance */
  var foot = pr.at(ring.x, ring.y, 0);
  if (foot) {
    ctx.strokeStyle = 'rgba(255,214,140,0.4)'; ctx.setLineDash([5, 7]); ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(sp.x, sp.y + r); ctx.lineTo(foot.x, foot.y); ctx.stroke(); ctx.setLineDash([]);
  }
  ThermalPost.label(ctx, sp.x, sp.y - r - 14, 'RING ' + ring.n + (ring.threaded ? ' ✓' : ''), ring.alt + ' m · ' + Math.round(sp.f) + ' m');
};

ThermalPost.drawStormCell = function drawStormCell(ctx, pr, pal) {
  var g = ThermalPost.G, storm = g.route.storm;
  var top = pr.at(storm.x, storm.y, 355), base = pr.at(storm.x, storm.y, 0);
  if (!top || !base) return;
  var w = Math.max(60, top.scale * storm.r * 0.95);
  /* rain shaft */
  ctx.fillStyle = 'rgba(150,175,190,0.12)';
  ctx.beginPath(); ctx.moveTo(top.x - w * 0.72, top.y + w * 0.16); ctx.lineTo(top.x + w * 0.72, top.y + w * 0.16);
  ctx.lineTo(base.x + w * 0.9, base.y); ctx.lineTo(base.x - w * 0.9, base.y); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(200,225,240,0.55)'; ctx.lineWidth = 1.4;
  for (var i = 0; i < 70; i++) {
    var rx = top.x - w * 0.8 + ThermalPost.hash2(i, 31) * w * 1.6;
    var ry = top.y + w * 0.2 + ((ThermalPost.hash2(i, 47) + g.t * 0.55) % 1) * (base.y - top.y);
    ctx.beginPath(); ctx.moveTo(rx, ry); ctx.lineTo(rx - 7, ry + 20); ctx.stroke();
  }
  /* anvil cloud mass, bruised purple-grey with lit edges */
  for (var pI = 0; pI < 15; pI++) {
    var px = top.x + (ThermalPost.hash2(pI, 61) - 0.5) * w * 1.7;
    var py = top.y + (ThermalPost.hash2(pI, 71) - 0.5) * w * 0.34;
    var prr = w * (0.20 + ThermalPost.hash2(pI, 83) * 0.22);
    var cg = ctx.createRadialGradient(px, py - prr * 0.3, prr * 0.1, px, py, prr);
    cg.addColorStop(0, '#6b7683'); cg.addColorStop(0.65, '#454f5c'); cg.addColorStop(1, 'rgba(52,60,72,0)');
    ctx.fillStyle = cg; ctx.beginPath(); ctx.arc(px, py, prr, 0, 6.29); ctx.fill();
  }
  /* lightning fork, strobing on a fixed beat */
  if ((g.t % 2.7) < 0.16) {
    ctx.strokeStyle = '#fff6c8'; ctx.lineWidth = 3.4; ctx.shadowColor = '#ffe98a'; ctx.shadowBlur = 18;
    var lx = top.x + w * 0.18, ly = top.y + w * 0.18;
    ctx.beginPath(); ctx.moveTo(lx, ly);
    for (var seg = 0; seg < 6; seg++) { lx += (ThermalPost.hash2(seg, Math.floor(g.t)) - 0.5) * 46; ly += (base.y - top.y) / 6.4; ctx.lineTo(lx, ly); }
    ctx.stroke(); ctx.shadowBlur = 0;
  }
};

ThermalPost.drawCloud = function drawCloud(ctx, pr, pal, cloud) {
  var g = ThermalPost.G, sp = pr.at(cloud.x + Math.sin(g.t * 0.02 + cloud.y) * 30, cloud.y, cloud.alt);
  if (!sp) return;
  var w = Math.max(16, sp.scale * cloud.w);
  for (var i = 0; i < cloud.puff; i++) {
    var px = sp.x + (i - cloud.puff / 2) * w * 0.20;
    var py = sp.y + Math.sin(i * 2.3 + cloud.x) * w * 0.045;
    var prr = w * (0.17 + ThermalPost.hash2(i, cloud.x) * 0.10);
    var cg = ctx.createRadialGradient(px, py - prr * 0.35, prr * 0.1, px, py, prr);
    var lit = g.route.time === 'night' ? 'rgba(120,150,175,' : (g.route.time === 'storm' ? 'rgba(150,160,168,' : 'rgba(255,238,214,');
    cg.addColorStop(0, lit + '0.92)'); cg.addColorStop(0.7, lit + '0.55)'); cg.addColorStop(1, lit + '0)');
    ctx.fillStyle = cg; ctx.beginPath(); ctx.arc(px, py, prr, 0, 6.29); ctx.fill();
  }
};

ThermalPost.drawParcel = function drawParcel(ctx, pr, parcel) {
  var g = ThermalPost.G, sp = pr.at(parcel.x, parcel.y, Math.max(0, parcel.alt));
  if (!sp) return;
  var s = Math.min(36, Math.max(5, sp.scale * 15));
  if (!parcel.landed) {
    /* dotted drift line to the touchdown cross */
    var foot = pr.at(parcel.x + parcel.vx * 2.2, parcel.y + parcel.vy * 2.2, 0);
    if (foot) {
      ctx.strokeStyle = 'rgba(255,240,200,0.8)'; ctx.setLineDash([4, 6]); ctx.lineWidth = 1.8;
      ctx.beginPath(); ctx.moveTo(sp.x, sp.y); ctx.lineTo(foot.x, foot.y); ctx.stroke(); ctx.setLineDash([]);
      ctx.strokeStyle = '#ffb84d'; ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.moveTo(foot.x - 9, foot.y - 4); ctx.lineTo(foot.x + 9, foot.y + 4);
      ctx.moveTo(foot.x + 9, foot.y - 4); ctx.lineTo(foot.x - 9, foot.y + 4); ctx.stroke();
    }
    /* striped parachute canopy */
    for (var i = 0; i < 6; i++) {
      ctx.fillStyle = i % 2 ? '#e4572e' : '#f6ead2';
      ctx.beginPath();
      ctx.arc(sp.x, sp.y - s * 1.5, s * 1.55, Math.PI + i * Math.PI / 6, Math.PI + (i + 1) * Math.PI / 6);
      ctx.lineTo(sp.x, sp.y - s * 1.5); ctx.closePath(); ctx.fill();
    }
    ctx.strokeStyle = 'rgba(60,45,30,0.85)'; ctx.lineWidth = 1.4;
    [-1.45, -0.5, 0.5, 1.45].forEach(function (k) {
      ctx.beginPath(); ctx.moveTo(sp.x + k * s, sp.y - s * 1.5); ctx.lineTo(sp.x, sp.y - s * 0.2); ctx.stroke();
    });
  }
  /* the mail box itself, stencilled POST */
  ctx.fillStyle = '#b07a3f'; ctx.fillRect(sp.x - s * 0.55, sp.y - s * 0.2, s * 1.1, s * 0.85);
  ctx.strokeStyle = '#6e4a22'; ctx.lineWidth = 1.6; ctx.strokeRect(sp.x - s * 0.55, sp.y - s * 0.2, s * 1.1, s * 0.85);
  ctx.beginPath(); ctx.moveTo(sp.x - s * 0.55, sp.y + s * 0.22); ctx.lineTo(sp.x + s * 0.55, sp.y + s * 0.22); ctx.stroke();
  if (s > 9) { ctx.fillStyle = '#fff6dd'; ctx.font = 'bold ' + Math.round(s * 0.52) + 'px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('POST', sp.x, sp.y + s * 0.55); }
  if (parcel.landed && parcel.grade) ThermalPost.label(ctx, sp.x, sp.y - s * 1.5, parcel.grade, 'PARCEL DOWN');
  else if (!parcel.landed) ThermalPost.label(ctx, sp.x + s * 2.4, sp.y - s * 2.2, 'PARCEL AWAY', Math.round(parcel.alt) + ' m · DRIFTING');
};

ThermalPost.drawFlare = function drawFlare(ctx, pr, flare) {
  var sp = pr.at(flare.x, flare.y, flare.alt);
  if (!sp) return;
  var r = Math.max(10, sp.scale * 46);
  var glow = ctx.createRadialGradient(sp.x, sp.y, 0, sp.x, sp.y, r * 2.6);
  glow.addColorStop(0, 'rgba(255,120,70,0.95)'); glow.addColorStop(0.3, 'rgba(255,90,60,0.4)'); glow.addColorStop(1, 'rgba(255,90,60,0)');
  ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(sp.x, sp.y, r * 2.6, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#fff1d6'; ctx.beginPath(); ctx.arc(sp.x, sp.y, Math.max(2.4, sp.scale * 4), 0, 6.29); ctx.fill();
  ctx.strokeStyle = 'rgba(255,180,140,0.7)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(sp.x, sp.y); ctx.quadraticCurveTo(sp.x - r * 0.5, sp.y - r * 1.1, sp.x - r * 1.2, sp.y - r * 1.7); ctx.stroke();
  ThermalPost.label(ctx, sp.x + r, sp.y - r, 'SIGNAL FLARE', Math.ceil(flare.life) + ' s BURN');
};

/* ---------- the kite-wing mail plane, centre frame ---------- */
ThermalPost.drawPlaneShadow = function drawPlaneShadow(ctx, pr) {
  var g = ThermalPost.G, p = g.plane;
  var sp = pr.fr(120, -p.alt * 0.35, 0);
  var w = ThermalPost.clamp(230 - p.alt * 0.55, 60, 210);
  ctx.fillStyle = 'rgba(18,40,32,0.34)';
  ctx.beginPath(); ctx.ellipse(sp.x, sp.y, w, w * 0.16, 0, 0, 6.29); ctx.fill();
  ctx.beginPath(); ctx.ellipse(sp.x, sp.y, w * 0.16, w * 0.42, 0, 0, 6.29); ctx.fill();
};

ThermalPost.drawMailPlane = function drawMailPlane(ctx, W, H) {
  var g = ThermalPost.G, p = g.plane;
  var cx = ThermalPost.SCENE_W / 2, cy = 478 + Math.sin(g.t * 2.1) * 3 - p.pitch * 46;
  ctx.save(); ctx.translate(cx, cy); ctx.rotate(p.roll * 0.72);
  var span = 356, chord = 74;
  /* slipstream ribbons off the wingtips */
  ctx.strokeStyle = 'rgba(255,246,221,0.5)'; ctx.lineWidth = 2.4;
  [-1, 1].forEach(function (side) {
    ctx.beginPath(); ctx.moveTo(side * span / 2, 6);
    ctx.quadraticCurveTo(side * (span / 2 + 26), 44 + Math.sin(g.t * 6 + side) * 5, side * (span / 2 - 8), 104);
    ctx.stroke();
  });
  /* main kite wing: swept, batik-diamond pattern in teal / amber / cream */
  function wingPath() {
    ctx.beginPath();
    ctx.moveTo(-span / 2, 16); ctx.quadraticCurveTo(-span * 0.28, -chord * 0.62, 0, -chord * 0.55);
    ctx.quadraticCurveTo(span * 0.28, -chord * 0.62, span / 2, 16);
    ctx.quadraticCurveTo(span * 0.30, chord * 0.42, 0, chord * 0.40);
    ctx.quadraticCurveTo(-span * 0.30, chord * 0.42, -span / 2, 16);
    ctx.closePath();
  }
  wingPath(); ctx.fillStyle = '#14655f'; ctx.fill();
  ctx.save(); wingPath(); ctx.clip();
  var diamondCols = ['#f0a13c', '#f6ead2', '#0d4a4a', '#e4572e'];
  for (var row = 0; row < 4; row++) for (var col = 0; col < 13; col++) {
    var dx = -span / 2 + 18 + col * 28 + (row % 2) * 14, dy = -chord * 0.52 + row * 24;
    ctx.fillStyle = diamondCols[(col + row * 2) % 4];
    ctx.beginPath(); ctx.moveTo(dx, dy - 11); ctx.lineTo(dx + 13, dy); ctx.lineTo(dx, dy + 11); ctx.lineTo(dx - 13, dy); ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(20,60,58,0.85)';
    ctx.beginPath(); ctx.arc(dx, dy, 2.6, 0, 6.29); ctx.fill();
  }
  var sheen = ctx.createLinearGradient(-span / 2, -40, span / 2, 40);
  sheen.addColorStop(0, 'rgba(255,220,160,0.28)'); sheen.addColorStop(0.5, 'rgba(255,220,160,0)'); sheen.addColorStop(1, 'rgba(10,40,44,0.30)');
  ctx.fillStyle = sheen; ctx.fillRect(-span / 2, -chord, span, chord * 2);
  ctx.restore();
  wingPath(); ctx.strokeStyle = '#0a3838'; ctx.lineWidth = 3; ctx.stroke();
  /* aileron hinge lines + registration on the wing */
  ctx.strokeStyle = 'rgba(10,56,56,0.7)'; ctx.lineWidth = 2;
  [-1, 1].forEach(function (side) {
    ctx.beginPath(); ctx.moveTo(side * span * 0.20, chord * 0.34); ctx.lineTo(side * span * 0.46, 14); ctx.stroke();
  });
  ctx.fillStyle = '#f6ead2'; ctx.font = 'bold 17px sans-serif'; ctx.textAlign = 'center';
  ctx.fillText('PK-POST', span * 0.30, 12);
  /* nav lights: red port, green starboard, white strobe */
  var blink = (g.t % 1.1) < 0.12;
  ctx.fillStyle = '#ff4a3d'; ctx.beginPath(); ctx.arc(-span / 2 + 3, 15, 5.5, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#3ddc74'; ctx.beginPath(); ctx.arc(span / 2 - 3, 15, 5.5, 0, 6.29); ctx.fill();
  if (blink) { ctx.fillStyle = 'rgba(255,255,255,0.95)'; ctx.beginPath(); ctx.arc(0, 96, 6, 0, 6.29); ctx.fill(); }
  /* fuselage: cream teardrop, teal cheatline, glass canopy with pilot */
  var fus = ctx.createLinearGradient(-26, 0, 26, 0);
  fus.addColorStop(0, '#c9b48c'); fus.addColorStop(0.5, '#f6ead2'); fus.addColorStop(1, '#b39b6e');
  ctx.fillStyle = fus;
  ctx.beginPath();
  ctx.moveTo(0, -118); ctx.quadraticCurveTo(27, -70, 25, 6); ctx.quadraticCurveTo(22, 74, 7, 104);
  ctx.lineTo(-7, 104); ctx.quadraticCurveTo(-22, 74, -25, 6); ctx.quadraticCurveTo(-27, -70, 0, -118);
  ctx.closePath(); ctx.fill(); ctx.strokeStyle = '#8a6f45'; ctx.lineWidth = 2.4; ctx.stroke();
  ctx.fillStyle = '#14655f'; ctx.fillRect(-24, -6, 48, 10);
  ctx.fillStyle = '#f0a13c'; ctx.fillRect(-24, 4, 48, 4);
  /* canopy + pilot head + scarf streaming */
  ctx.fillStyle = 'rgba(140,210,225,0.92)';
  ctx.beginPath(); ctx.ellipse(0, -38, 17, 30, 0, 0, 6.29); ctx.fill();
  ctx.strokeStyle = '#0d4a4a'; ctx.lineWidth = 2.4; ctx.stroke();
  ctx.fillStyle = '#8a5a3b'; ctx.beginPath(); ctx.arc(0, -44, 8.5, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#5a3a22'; ctx.beginPath(); ctx.arc(0, -49, 8.5, Math.PI, 6.29); ctx.fill();
  ctx.strokeStyle = '#e4572e'; ctx.lineWidth = 5; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(6, -36);
  ctx.quadraticCurveTo(26, -18 + Math.sin(g.t * 9) * 5, 40, 6 + Math.cos(g.t * 7.4) * 7); ctx.stroke();
  ctx.lineCap = 'butt';
  /* mail sacks + slung parcel under the wing */
  ctx.fillStyle = '#a8432a';
  ctx.beginPath(); ctx.ellipse(-34, 30, 15, 11, 0.4, 0, 6.29); ctx.fill();
  ctx.beginPath(); ctx.ellipse(34, 30, 15, 11, -0.4, 0, 6.29); ctx.fill();
  if (p.parcels > 0) {
    ctx.strokeStyle = 'rgba(60,45,30,0.9)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(-14, 34); ctx.lineTo(0, 58); ctx.moveTo(14, 34); ctx.lineTo(0, 58); ctx.stroke();
    ctx.fillStyle = '#b07a3f'; ctx.fillRect(-15, 58, 30, 22);
    ctx.strokeStyle = '#6e4a22'; ctx.strokeRect(-15, 58, 30, 22);
    ctx.fillStyle = '#fff6dd'; ctx.font = 'bold 10px sans-serif'; ctx.fillText('POST', 0, 73);
  }
  /* tailplane + fin with post horn roundel */
  ctx.fillStyle = '#14655f';
  ctx.beginPath(); ctx.moveTo(-72, 108); ctx.lineTo(0, 88); ctx.lineTo(72, 108); ctx.lineTo(58, 122); ctx.lineTo(-58, 122); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#0a3838'; ctx.lineWidth = 2.4; ctx.stroke();
  ctx.fillStyle = '#f0a13c';
  ctx.beginPath(); ctx.moveTo(0, 62); ctx.lineTo(9, 112); ctx.lineTo(-9, 112); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#f6ead2'; ctx.beginPath(); ctx.arc(0, 94, 8, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#b5522f'; ctx.font = 'bold 11px sans-serif'; ctx.fillText('✉', 0, 98);
  /* propeller disc ahead of the nose */
  ctx.save(); ctx.translate(0, -122);
  ctx.fillStyle = 'rgba(240,240,230,0.20)';
  ctx.beginPath(); ctx.ellipse(0, 0, 62, 13, 0, 0, 6.29); ctx.fill();
  ctx.strokeStyle = 'rgba(90,70,45,0.75)'; ctx.lineWidth = 5;
  for (var bl = 0; bl < 2; bl++) {
    var ba = p.prop + bl * Math.PI;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(ba) * 58, Math.sin(ba) * 11); ctx.stroke();
  }
  ctx.fillStyle = '#8a6f45'; ctx.beginPath(); ctx.arc(0, 0, 6, 0, 6.29); ctx.fill();
  ctx.restore();
  ctx.restore();
};

/* Rain + wind streaks + speed lines when the delta weather turns. */
ThermalPost.drawWeatherFx = function drawWeatherFx(ctx, W, H, pal) {
  var g = ThermalPost.G, SW = ThermalPost.SCENE_W;
  if (g.route.time === 'storm') {
    ctx.strokeStyle = 'rgba(205,228,242,0.5)'; ctx.lineWidth = 1.6;
    for (var i = 0; i < 130; i++) {
      var rx = ThermalPost.hash2(i, 101) * (SW + 120) - 60;
      var ry = ((ThermalPost.hash2(i, 103) + g.t * 0.85) % 1) * (H + 60) - 30;
      ctx.beginPath(); ctx.moveTo(rx, ry); ctx.lineTo(rx - 11, ry + 30); ctx.stroke();
    }
  }
  if (g.plane.speed > 46) {
    ctx.strokeStyle = 'rgba(255,248,226,0.4)'; ctx.lineWidth = 2;
    for (var s = 0; s < 16; s++) {
      var ang = ThermalPost.hash2(s, 107) * 6.28, rad = 240 + ((g.t * 260 + s * 61) % 260);
      var x1 = SW / 2 + Math.cos(ang) * rad, y1 = 380 + Math.sin(ang) * rad * 0.62;
      ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x1 + Math.cos(ang) * 30, y1 + Math.sin(ang) * 19); ctx.stroke();
    }
  }
  /* vignette to seat the frame */
  var vg = ctx.createRadialGradient(SW / 2, 370, 330, SW / 2, 370, 760);
  vg.addColorStop(0, 'rgba(8,24,30,0)'); vg.addColorStop(1, 'rgba(8,24,30,0.34)');
  ctx.fillStyle = vg; ctx.fillRect(0, 0, SW, H);
};

/* Small dark name plate used for villages, rings, thermals, the strip. */
ThermalPost.label = function label(ctx, x, y, title, sub) {
  ctx.font = 'bold 13px sans-serif';
  var w = Math.max(ctx.measureText(title).width, sub ? ctx.measureText(sub).width * 0.82 : 0) + 18;
  x = ThermalPost.clamp(x, w / 2 + 4, ThermalPost.SCENE_W - w / 2 - 4);
  y = ThermalPost.clamp(y, 82, 700);
  ctx.fillStyle = 'rgba(10,34,40,0.78)';
  ctx.beginPath(); ctx.roundRect(x - w / 2, y - 17, w, sub ? 36 : 24, 7); ctx.fill();
  ctx.strokeStyle = 'rgba(240,161,60,0.85)'; ctx.lineWidth = 1.4; ctx.stroke();
  ctx.fillStyle = '#fff3d6'; ctx.textAlign = 'center'; ctx.fillText(title, x, y);
  if (sub) { ctx.font = 'bold 10.5px sans-serif'; ctx.fillStyle = '#ffd98a'; ctx.fillText(sub, x, y + 14); }
};

/* Leader-line callouts: 3–5 per frame naming the live systems. */
ThermalPost.drawCallouts = function drawCallouts(ctx, W, H, pr) {
  var g = ThermalPost.G, p = g.plane, notes = [];
  function note(x, y, alt, title, sub, side) {
    var sp = pr.at(x, y, alt);
    if (sp && sp.f < 2400 && sp.x > 30 && sp.x < ThermalPost.SCENE_W - 30 && sp.y > 40 && sp.y < 690)
      notes.push({ sp: sp, title: title, sub: sub, side: side || 1 });
  }
  var next = ThermalPost.nextObjective(g.state);
  note(next.x, next.y, next.alt || 40, '▸ ' + next.label, next.kind === 'ring' ? 'NEXT OBJECTIVE' : 'SPACE = DROP · F = FLARE', 1);
  var nearThermal = null, nd = 1e9;
  ThermalPost.THERMALS.forEach(function (th) {
    var d = Math.hypot(p.x - th.x, p.y - th.y);
    if (d < nd) { nd = d; nearThermal = th; }
  });
  if (nearThermal) note(nearThermal.x, nearThermal.y, 300, 'THERMAL +' + nearThermal.lift.toFixed(1) + ' m/s', p.inThermal ? 'IN THE LIFT NOW' : 'CIRCLE TO CLIMB FREE', -1);
  if (next.kind !== 'runway') note(ThermalPost.RUNWAY.x, ThermalPost.RUNWAY.y, 30, 'RUNWAY 09', 'CROSSWIND ' + g.route.wind + ' kt FROM ' + g.route.windFrom + '°', 1);
  var pad = g.state.pads.filter(function (pd) { return !pd.delivered; })[0];
  if (pad) note(pad.x, pad.y, 60, pad.village.pad, 'PARCELS ×' + p.parcels + ' ABOARD', -1);
  if (g.route.storm) note(g.route.storm.x, g.route.storm.y, 430, g.route.storm.name, 'TURBULENCE · HULL RISK', 1);
  notes.slice(0, 5).forEach(function (n, i) {
    var tx = ThermalPost.clamp(n.sp.x + n.side * 128, 92, ThermalPost.SCENE_W - 92);
    var ty = ThermalPost.clamp(n.sp.y - 66 - (i % 2) * 30, 44, 640);
    ctx.strokeStyle = 'rgba(255,217,138,0.9)'; ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.moveTo(n.sp.x, n.sp.y); ctx.lineTo(tx, ty + 12); ctx.stroke();
    ctx.fillStyle = '#ffd98a'; ctx.beginPath(); ctx.arc(n.sp.x, n.sp.y, 3.6, 0, 6.29); ctx.fill();
    ThermalPost.label(ctx, tx, ty, n.title, n.sub);
  });
};
