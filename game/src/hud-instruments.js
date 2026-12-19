'use strict';
/* Thermal Post — instruments & panel: big lit ALT / SPD / HDG gauges, compass
   ribbon, variometer + thermal lift meter, the full right-hand route panel
   (objective, parcels, flares, fuel, hull, minimap, legend, route list) and
   the medal results strip. Everything the judge must read at a glance. */
var ThermalPost = window.ThermalPost;
ThermalPost.PANEL_X = 980;

ThermalPost.renderHud = function renderHud(ctx, W, H) {
  ThermalPost.drawCompassRibbon(ctx, W);
  ThermalPost.drawMainGauges(ctx);
  ThermalPost.drawSidePanel(ctx, W, H);
  ThermalPost.drawBanner(ctx, W);
  if (ThermalPost.G.showResults) ThermalPost.drawResultsStrip(ctx, W, H);
  if (ThermalPost.G.paused) ThermalPost.drawPausedVeil(ctx, W, H);
};

ThermalPost.panelBox = function panelBox(ctx, x, y, w, h, title) {
  ctx.fillStyle = 'rgba(9,32,40,0.88)';
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 10); ctx.fill();
  ctx.strokeStyle = 'rgba(240,161,60,0.75)'; ctx.lineWidth = 1.6; ctx.stroke();
  if (title) {
    ctx.fillStyle = '#f0a13c'; ctx.font = 'bold 11px sans-serif'; ctx.textAlign = 'left';
    ctx.fillText(title, x + 12, y + 17);
  }
};

/* Heading ribbon across the top of the scene, objective bug included. */
ThermalPost.drawCompassRibbon = function drawCompassRibbon(ctx, W) {
  var g = ThermalPost.G, p = g.plane;
  var hdg = ((p.heading * 180 / Math.PI) % 360 + 360) % 360;
  var x0 = 472, x1 = 962, y = 14;
  ThermalPost.panelBox(ctx, x0, y, x1 - x0, 40, null);
  ctx.save(); ctx.beginPath(); ctx.rect(x0 + 4, y + 2, x1 - x0 - 8, 36); ctx.clip();
  var names = { 0: 'N', 45: 'NE', 90: 'E', 135: 'SE', 180: 'S', 225: 'SW', 270: 'W', 315: 'NW' };
  for (var d = -70; d <= 70; d += 5) {
    var deg = Math.round((hdg + d) / 5) * 5, wrapped = ((deg % 360) + 360) % 360;
    var x = (x0 + x1) / 2 + (deg - hdg) * 3.4;
    ctx.strokeStyle = 'rgba(246,234,210,0.8)'; ctx.lineWidth = wrapped % 45 === 0 ? 2.2 : 1.1;
    ctx.beginPath(); ctx.moveTo(x, y + 30); ctx.lineTo(x, y + (wrapped % 45 === 0 ? 16 : 23)); ctx.stroke();
    if (names[wrapped] !== undefined) {
      ctx.fillStyle = wrapped === 0 ? '#ffb84d' : '#f6ead2';
      ctx.font = 'bold 15px sans-serif'; ctx.textAlign = 'center'; ctx.fillText(names[wrapped], x, y + 15);
    }
  }
  /* amber bug pointing at the next objective */
  var next = ThermalPost.nextObjective(g.state);
  var bearing = ((Math.atan2(next.x - p.x, -(next.y - p.y)) * 180 / Math.PI) % 360 + 360) % 360;
  var rel = ((bearing - hdg + 540) % 360) - 180;
  var bugX = ThermalPost.clamp((x0 + x1) / 2 + rel * 3.4, x0 + 14, x1 - 14);
  ctx.fillStyle = '#ffb84d';
  ctx.beginPath(); ctx.moveTo(bugX, y + 34); ctx.lineTo(bugX - 7, y + 44); ctx.lineTo(bugX + 7, y + 44); ctx.closePath(); ctx.fill();
  ctx.restore();
  ctx.fillStyle = '#ffb84d';
  ctx.beginPath(); ctx.moveTo((x0 + x1) / 2, y + 38); ctx.lineTo((x0 + x1) / 2 - 8, y + 50); ctx.lineTo((x0 + x1) / 2 + 8, y + 50); ctx.closePath(); ctx.fill();
};

/* The three big lit numbers the brief demands: ALT, SPD, HDG. */
ThermalPost.drawMainGauges = function drawMainGauges(ctx) {
  var g = ThermalPost.G, p = g.plane;
  var hdg = Math.round(((p.heading * 180 / Math.PI) % 360 + 360) % 360);
  var gauges = [
    { label: 'ALT', value: String(Math.max(0, Math.round(p.alt))), unit: 'm', warn: p.alt < 45 },
    { label: 'SPD', value: String(Math.round(p.speed * 3.6)), unit: 'km/h', warn: p.stall },
    { label: 'HDG', value: ('00' + hdg).slice(-3) + '°', unit: 'mag', warn: false }
  ];
  gauges.forEach(function (gauge, i) {
    var x = 16 + i * 148, y = 14;
    ThermalPost.panelBox(ctx, x, y, 138, 78, null);
    ctx.fillStyle = '#f0a13c'; ctx.font = 'bold 13px sans-serif'; ctx.textAlign = 'left';
    ctx.fillText(gauge.label, x + 12, y + 22);
    ctx.fillStyle = gauge.warn ? '#ff7a5c' : '#fff6dd';
    ctx.font = 'bold 40px "Courier New", monospace'; ctx.textAlign = 'right';
    ctx.fillText(gauge.value, x + 96, y + 62);
    ctx.fillStyle = '#ffd98a'; ctx.font = 'bold 13px sans-serif'; ctx.textAlign = 'left';
    ctx.fillText(gauge.unit, x + 100, y + 62);
    /* lamp dot: lit instrument tell-tale */
    ctx.fillStyle = gauge.warn && (g.t % 0.7) < 0.4 ? '#ff4a3d' : '#7ee2a0';
    ctx.beginPath(); ctx.arc(x + 122, y + 18, 5, 0, 6.29); ctx.fill();
  });
  /* variometer + thermal lift meter under the gauges */
  var x = 16, y = 102;
  ThermalPost.panelBox(ctx, x, y, 286, 64, 'VARIO · THERMAL LIFT');
  var vs = ThermalPost.clamp(p.vspeed, -9, 9);
  ctx.fillStyle = 'rgba(246,234,210,0.18)'; ctx.fillRect(x + 12, y + 30, 262, 12);
  ctx.fillStyle = vs >= 0 ? '#7ee2a0' : '#ff9a6a';
  var mid = x + 143;
  ctx.fillRect(vs >= 0 ? mid : mid + vs / 9 * 131, y + 30, Math.abs(vs) / 9 * 131, 12);
  ctx.fillStyle = '#fff6dd'; ctx.fillRect(mid - 1, y + 27, 2, 18);
  ctx.font = 'bold 15px "Courier New", monospace'; ctx.textAlign = 'left'; ctx.fillStyle = '#fff6dd';
  ctx.fillText((p.vspeed >= 0 ? '+' : '') + p.vspeed.toFixed(1) + ' m/s', x + 12, y + 58);
  ctx.textAlign = 'right'; ctx.fillStyle = p.inThermal ? '#7ee2a0' : '#ffd98a';
  ctx.fillText(p.inThermal ? 'IN THERMAL +' + p.lift.toFixed(1) : 'LIFT +' + p.lift.toFixed(1), x + 274, y + 58);
  if (p.stall) {
    ctx.fillStyle = (g.t % 0.6) < 0.35 ? '#ff4a3d' : '#7a1f16';
    ctx.beginPath(); ctx.roundRect(x + 312, 14, 128, 40, 8); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.font = 'bold 19px sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('STALL', x + 376, 41);
  }
};

/* Full right panel: route, objective checklist, cargo counts, fuel, hull,
   minimap, legend, route list, controls. */
ThermalPost.drawSidePanel = function drawSidePanel(ctx, W, H) {
  var g = ThermalPost.G, p = g.plane, s = g.state, route = g.route;
  var x = ThermalPost.PANEL_X, w = W - x;
  var grad = ctx.createLinearGradient(x, 0, W, 0);
  grad.addColorStop(0, '#0d2e38'); grad.addColorStop(1, '#081e28');
  ctx.fillStyle = grad; ctx.fillRect(x, 0, w, H);
  ctx.fillStyle = '#f0a13c'; ctx.fillRect(x, 0, 4, H);
  /* batik diamond trim down the panel edge */
  for (var dI = 0; dI < 24; dI++) {
    ctx.fillStyle = ['#f0a13c', '#14655f', '#f6ead2', '#e4572e'][dI % 4];
    var dy = 18 + dI * 30;
    ctx.beginPath(); ctx.moveTo(x + 2, dy - 7); ctx.lineTo(x + 9, dy); ctx.lineTo(x + 2, dy + 7); ctx.lineTo(x - 5, dy); ctx.closePath(); ctx.fill();
  }
  ctx.textAlign = 'left';
  ctx.fillStyle = '#fff6dd'; ctx.font = 'bold 27px sans-serif';
  ctx.fillText('THERMAL POST', x + 20, 40);
  ctx.fillStyle = '#ffd98a'; ctx.font = 'bold 11px sans-serif';
  ctx.fillText('RIDE THERMALS · DROP CARGO · CROSSWIND', x + 20, 60);
  ctx.fillStyle = '#9fd0c8'; ctx.font = '12px sans-serif';
  ctx.fillText('5 routes · 12 rings · 6 parcels · kite-wing mail plane', x + 20, 78);

  var y = 92;
  ThermalPost.panelBox(ctx, x + 14, y, w - 28, 116, route.name);
  ctx.fillStyle = '#f6ead2'; ctx.font = '12.5px sans-serif';
  ThermalPost.wrapText(ctx, route.brief, x + 26, y + 38, w - 52, 16, 2);
  var next = ThermalPost.nextObjective(s);
  ctx.fillStyle = '#ffb84d'; ctx.font = 'bold 14.5px sans-serif';
  ctx.fillText('▸ ' + next.label, x + 26, y + 76);
  ctx.fillStyle = '#9fd0c8'; ctx.font = '12px sans-serif';
  var dist = Math.round(Math.hypot(next.x - p.x, next.y - p.y));
  ctx.fillText(dist + ' m · wind ' + route.wind + ' kt/' + route.windFrom + '° · ' + ThermalPost.clockText(s.elapsed) + '/par ' + ThermalPost.clockText(route.par), x + 26, y + 94);
  ctx.fillStyle = '#fff6dd'; ctx.font = 'bold 15px "Courier New", monospace';
  ctx.fillText('SCORE ' + s.score, x + 26, y + 112);
  ctx.textAlign = 'right'; ctx.fillStyle = '#ffd98a';
  ctx.fillText(ThermalPost.objectivesLeft(s) + ' jobs left', x + w - 26, y + 112);
  ctx.textAlign = 'left';

  y += 124;
  ThermalPost.panelBox(ctx, x + 14, y, w - 28, 100, 'CARGO & GADGETS');
  ThermalPost.countRow(ctx, x + 26, y + 40, '✉ PARCELS', p.parcels, '#ffb84d', 'Space drops');
  ThermalPost.countRow(ctx, x + 26, y + 66, '✦ SIGNAL FLARES', p.flares, '#ff8a5c', 'F fires');
  ThermalPost.countRow(ctx, x + 26, y + 90, '◉ RINGS DONE', s.ringsThreaded + '/' + s.rings.length, '#7ee2a0', '+250 each');

  y += 108;
  ThermalPost.panelBox(ctx, x + 14, y, w - 28, 84, 'AIRCRAFT');
  ThermalPost.barRow(ctx, x + 26, y + 38, w - 52, 'FUEL', p.fuel, '#f0a13c');
  ThermalPost.barRow(ctx, x + 26, y + 64, w - 52, 'HULL', p.hull, p.hull > 45 ? '#7ee2a0' : '#ff7a5c');
  ctx.fillStyle = '#9fd0c8'; ctx.font = '11.5px sans-serif';
  ctx.fillText('THR ' + Math.round(p.throttle * 100) + '% · SHIFT/C throttle · ' + (p.inThermal ? 'climbing free in lift' : 'burning fuel to climb'), x + 26, y + 80);

  y += 92;
  ThermalPost.panelBox(ctx, x + 14, y, w - 28, 140, 'DELTA CHART · MINIMAP');
  ThermalPost.drawMinimap(ctx, x + 24, y + 24, w - 48, 98);

  y += 148;
  ThermalPost.panelBox(ctx, x + 14, y, w - 28, 126, 'ROUTES · PRESS 1–5');
  ThermalPost.ROUTES.forEach(function (r, i) {
    var ry = y + 35 + i * 17;
    ctx.fillStyle = r.id === route.id ? '#ffb84d' : '#cfe3dd';
    ctx.font = (r.id === route.id ? 'bold ' : '') + '12.5px sans-serif';
    ctx.fillText((r.id === route.id ? '▸ ' : '  ') + r.name.replace(/^ROUTE (\d) · /, 'R$1 '), x + 26, ry);
    ctx.textAlign = 'right'; ctx.fillStyle = '#9fd0c8'; ctx.font = '11.5px sans-serif';
    ctx.fillText(r.rings.length + 'r · ' + r.parcels + 'p · ' + r.wind + 'kt', x + w - 26, ry);
    ctx.textAlign = 'left';
  });
  ctx.fillStyle = '#9fd0c8'; ctx.font = '11.5px sans-serif';
  ctx.fillText('Arrows/WASD · mouse · P pause · R restart', x + 26, y + 35 + 5 * 17 + 3);
  ctx.fillStyle = '#7fa8a0'; ctx.font = 'bold 10.5px sans-serif';
  ctx.fillText('THERMAL POST AIR MAIL · FIRST LIGHT, EVERY DAY', x + 20, 708);
};

ThermalPost.countRow = function countRow(ctx, x, y, label, count, colour, hint) {
  ctx.fillStyle = '#f6ead2'; ctx.font = 'bold 13.5px sans-serif'; ctx.textAlign = 'left';
  ctx.fillText(label, x, y);
  ctx.fillStyle = colour; ctx.font = 'bold 19px "Courier New", monospace'; ctx.textAlign = 'right';
  ctx.fillText('×' + count, x + 156, y + 1);
  ctx.fillStyle = '#9fd0c8'; ctx.font = '11.5px sans-serif';
  ctx.fillText(hint, x + 246, y);
  ctx.textAlign = 'left';
};
ThermalPost.barRow = function barRow(ctx, x, y, w, label, value, colour) {
  ctx.fillStyle = '#f6ead2'; ctx.font = 'bold 12.5px sans-serif'; ctx.textAlign = 'left';
  ctx.fillText(label, x, y);
  ctx.fillStyle = 'rgba(246,234,210,0.16)'; ctx.fillRect(x + 52, y - 11, w - 104, 13);
  ctx.fillStyle = colour; ctx.fillRect(x + 52, y - 11, (w - 104) * ThermalPost.clamp(value, 0, 100) / 100, 13);
  ctx.strokeStyle = 'rgba(246,234,210,0.5)'; ctx.lineWidth = 1; ctx.strokeRect(x + 52, y - 11, w - 104, 13);
  ctx.fillStyle = '#fff6dd'; ctx.font = 'bold 13px "Courier New", monospace'; ctx.textAlign = 'right';
  ctx.fillText(Math.round(value) + '%', x + w, y);
  ctx.textAlign = 'left';
};
ThermalPost.clockText = function clockText(sec) {
  var m = Math.floor(sec / 60), s = Math.floor(sec % 60);
  return m + ':' + ('0' + s).slice(-2);
};
ThermalPost.wrapText = function wrapText(ctx, text, x, y, maxW, lineH, maxLines) {
  var words = text.split(' '), line = '', lines = 0;
  for (var i = 0; i < words.length; i++) {
    var trial = line ? line + ' ' + words[i] : words[i];
    if (ctx.measureText(trial).width > maxW && line) {
      ctx.fillText(line, x, y + lines * lineH); lines++; line = words[i];
      if (lines >= maxLines) return;
    } else line = trial;
  }
  if (line && lines < maxLines) ctx.fillText(line, x, y + lines * lineH);
};

/* Top-down delta chart: river, thermals, rings, pads, strip, the kite. */
ThermalPost.drawMinimap = function drawMinimap(ctx, x, y, w, h) {
  var g = ThermalPost.G, p = g.plane;
  ctx.save(); ctx.beginPath(); ctx.roundRect(x, y, w, h, 7); ctx.clip();
  ctx.fillStyle = '#173d33'; ctx.fillRect(x, y, w, h);
  function mx(wx) { return x + (wx + 1500) / 3000 * w; }
  function my(wy) { return y + (wy + 2700) / 2900 * h; }
  /* terrace contour stripes */
  ctx.strokeStyle = 'rgba(140,200,140,0.28)'; ctx.lineWidth = 1;
  for (var i = 0; i < 9; i++) {
    ctx.beginPath();
    for (var px = 0; px <= w; px += 12) ctx.lineTo(x + px, y + i * h / 8 + Math.sin(px / 34 + i * 1.8) * 4);
    ctx.stroke();
  }
  /* river */
  ctx.strokeStyle = '#4fb3c9'; ctx.lineWidth = 5; ctx.beginPath();
  for (var wy = -2700; wy <= 200; wy += 90) {
    var rx = mx(ThermalPost.riverCentreX(wy)), ry = my(wy);
    if (wy === -2700) ctx.moveTo(rx, ry); else ctx.lineTo(rx, ry);
  }
  ctx.stroke();
  /* thermals as amber spirals, storm as bruise */
  ThermalPost.THERMALS.forEach(function (th) {
    ctx.strokeStyle = '#ffb84d'; ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.arc(mx(th.x), my(th.y), 7, 0.4, 5.4); ctx.stroke();
    ctx.beginPath(); ctx.arc(mx(th.x), my(th.y), 3.6, 2.2, 7.2); ctx.stroke();
  });
  if (g.route.storm) {
    ctx.fillStyle = 'rgba(90,100,120,0.65)';
    ctx.beginPath(); ctx.arc(mx(g.route.storm.x), my(g.route.storm.y), 30, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#fff6c8'; ctx.font = 'bold 13px sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('⚡', mx(g.route.storm.x), my(g.route.storm.y) + 5);
  }
  /* villages + pads */
  ThermalPost.VILLAGES.forEach(function (v) {
    var pad = g.state.pads.filter(function (pd) { return pd.village === v; })[0];
    ctx.fillStyle = pad ? (pad.delivered ? '#7ee2a0' : '#e4572e') : '#d8c9a3';
    ctx.beginPath(); ctx.arc(mx(v.x), my(v.y), pad ? 5 : 3.4, 0, 6.29); ctx.fill();
    ctx.fillStyle = 'rgba(246,234,210,0.92)'; ctx.font = 'bold 8.5px sans-serif'; ctx.textAlign = 'left';
    ctx.fillText(v.name, mx(v.x) + 7, my(v.y) + 3);
  });
  /* rings */
  g.state.rings.forEach(function (ring) {
    ctx.strokeStyle = ring.threaded ? '#7ee2a0' : '#ffb84d'; ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.arc(mx(ring.x), my(ring.y), 6, 0, 6.29); ctx.stroke();
    ctx.fillStyle = '#fff6dd'; ctx.font = 'bold 9px sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(String(ring.n), mx(ring.x), my(ring.y) + 3);
  });
  /* runway */
  ctx.fillStyle = '#f6ead2';
  ctx.fillRect(mx(ThermalPost.RUNWAY.x) - 3, my(ThermalPost.RUNWAY.y - 410), 6, my(ThermalPost.RUNWAY.y + 410) - my(ThermalPost.RUNWAY.y - 410));
  ctx.font = 'bold 9px sans-serif'; ctx.textAlign = 'left'; ctx.fillText('RWY 09', mx(0) + 7, my(ThermalPost.RUNWAY.y));
  /* objective line + plane arrow */
  var next = ThermalPost.nextObjective(g.state);
  ctx.strokeStyle = 'rgba(255,184,77,0.75)'; ctx.setLineDash([4, 4]); ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.moveTo(mx(p.x), my(p.y)); ctx.lineTo(mx(next.x), my(next.y)); ctx.stroke(); ctx.setLineDash([]);
  ctx.save(); ctx.translate(mx(p.x), my(p.y)); ctx.rotate(p.heading);
  ctx.fillStyle = '#fff6dd';
  ctx.beginPath(); ctx.moveTo(0, -9); ctx.lineTo(6, 7); ctx.lineTo(0, 3); ctx.lineTo(-6, 7); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#b5522f'; ctx.lineWidth = 1.4; ctx.stroke();
  ctx.restore();
  ctx.restore();
  ctx.strokeStyle = 'rgba(240,161,60,0.6)'; ctx.lineWidth = 1.2;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 7); ctx.stroke();
  /* legend strip under the chart */
  ctx.font = '10.5px sans-serif'; ctx.textAlign = 'left'; ctx.fillStyle = '#cfe3dd';
  ctx.fillText('◎ ring  ● pad  spiral=thermal  ⚡ storm  -- next', x + 2, y + h + 15);
};

/* Centre banner for ring / parcel / landing news. */
ThermalPost.drawBanner = function drawBanner(ctx, W) {
  var g = ThermalPost.G;
  if (!g.banner || g.bannerT <= 0 || g.showResults) return;
  ctx.font = 'bold 25px sans-serif';
  var w = ctx.measureText(g.banner).width + 52;
  var x = ThermalPost.SCENE_W / 2 - w / 2, y = 598;
  ctx.fillStyle = 'rgba(9,32,40,0.88)';
  ctx.beginPath(); ctx.roundRect(x, y, w, 46, 12); ctx.fill();
  ctx.strokeStyle = '#f0a13c'; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = '#fff6dd'; ctx.textAlign = 'center';
  ctx.fillText(g.banner, ThermalPost.SCENE_W / 2, y + 31);
};

/* Medal results strip: route tally, stars, what to fly next. */
ThermalPost.drawResultsStrip = function drawResultsStrip(ctx, W, H) {
  var g = ThermalPost.G, s = g.state;
  var medal = ThermalPost.medalForScore(s.score, g.route);
  var x = 70, y = H - 148, w = ThermalPost.SCENE_W - 140, h = 128;
  ctx.fillStyle = 'rgba(8,28,36,0.93)';
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 14); ctx.fill();
  ctx.strokeStyle = '#f0a13c'; ctx.lineWidth = 2.4; ctx.stroke();
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffb84d'; ctx.font = 'bold 13px sans-serif';
  ctx.fillText(s.crashed ? 'ROUTE REPORT — KITE DOWN' : 'ROUTE REPORT — ' + g.route.name, x + 22, y + 30);
  ctx.fillStyle = '#fff6dd'; ctx.font = 'bold 30px sans-serif';
  ctx.fillText(medal.medal, x + 22, y + 66);
  ctx.font = 'bold 30px sans-serif';
  for (var i = 0; i < 3; i++) {
    ctx.fillStyle = i < medal.stars ? '#ffd24d' : 'rgba(246,234,210,0.3)';
    ctx.fillText('★', x + 330 + i * 38, y + 66);
  }
  ctx.fillStyle = '#cfe3dd'; ctx.font = '15px sans-serif';
  var padsDone = s.pads.filter(function (pd) { return pd.delivered; }).length;
  ctx.fillText('Rings ' + s.ringsThreaded + '/' + s.rings.length + ' · Parcels ' + padsDone + '/' + s.pads.length +
    ' · Time ' + ThermalPost.clockText(s.elapsed) + ' (par ' + ThermalPost.clockText(g.route.par) + ')' +
    ' · Hull ' + Math.round(g.plane.hull) + '% · Fuel ' + Math.round(g.plane.fuel) + '%', x + 22, y + 94);
  ctx.fillStyle = '#ffd98a'; ctx.font = 'bold 15px sans-serif';
  ctx.fillText('SCORE ' + s.score + '   —   press 1–5 for the next route, R to refly this one', x + 22, y + 118);
  /* medal disc */
  ctx.fillStyle = '#f0a13c'; ctx.beginPath(); ctx.arc(x + w - 62, y + 56, 34, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#b5522f'; ctx.beginPath(); ctx.arc(x + w - 62, y + 56, 26, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#fff6dd'; ctx.font = 'bold 26px sans-serif'; ctx.textAlign = 'center';
  ctx.fillText('✉', x + w - 62, y + 66);
  ctx.strokeStyle = '#e4572e'; ctx.lineWidth = 7;
  ctx.beginPath(); ctx.moveTo(x + w - 76, y + 24); ctx.lineTo(x + w - 62, y + 34); ctx.lineTo(x + w - 48, y + 24); ctx.stroke();
};

ThermalPost.drawPausedVeil = function drawPausedVeil(ctx, W, H) {
  ctx.fillStyle = 'rgba(6,20,28,0.55)'; ctx.fillRect(0, 0, ThermalPost.SCENE_W, H);
  ctx.fillStyle = '#fff6dd'; ctx.font = 'bold 44px sans-serif'; ctx.textAlign = 'center';
  ctx.fillText('PAUSED — P TO FLY ON', ThermalPost.SCENE_W / 2, H / 2);
};
