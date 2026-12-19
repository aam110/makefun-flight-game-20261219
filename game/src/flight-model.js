'use strict';
/* Thermal Post — flight model: kite-wing mail plane physics (pitch, roll,
   throttle, stall), thermal lift, crosswind drift, storm turbulence, parcel
   drops under parachute, ring threading, runway landing, crash and repair.
   Keyboard + mouse steering, WebAudio engine and chimes, ?shot= staging. */
var ThermalPost = window.ThermalPost;

ThermalPost.newPlane = function newPlane(route) {
  return {
    x: 0, y: -120, alt: 165, heading: 0, speed: 42, pitch: 0, roll: 0,
    throttle: 0.62, vspeed: 0, fuel: route.fuel, hull: 100,
    parcels: route.parcels, flares: route.flares, lift: 0, inThermal: null,
    windDrift: 0, stall: false, prop: 0
  };
};

ThermalPost.G = null; /* live game state, built by startRoute */

ThermalPost.startRoute = function startRoute(routeId, staged) {
  var route = ThermalPost.ROUTES[routeId - 1] || ThermalPost.ROUTES[0];
  ThermalPost.G = {
    route: route, plane: ThermalPost.newPlane(route),
    state: ThermalPost.newRouteState(route),
    falling: [], flaresLit: [], keys: {}, mouse: null,
    paused: false, frozen: !!staged, t: staged ? staged.t : 0,
    banner: '', bannerT: 0, showResults: false, audio: null, shake: 0
  };
  return ThermalPost.G;
};

/* ---------- input ---------- */
ThermalPost.bindInput = function bindInput(canvas) {
  var G = function () { return ThermalPost.G; };
  window.addEventListener('keydown', function (e) {
    var g = G(); if (!g) return;
    var k = e.key.toLowerCase();
    g.keys[k] = true; g.keys[e.key] = true;
    if (k === ' ') { e.preventDefault(); ThermalPost.dropParcel(); }
    if (k === 'f') ThermalPost.fireFlare();
    if (k === 'p') g.paused = !g.paused;
    if (k === 'r') ThermalPost.startRoute(g.route.id);
    if (k >= '1' && k <= '5') ThermalPost.startRoute(Number(k));
    ThermalPost.ensureAudio();
  });
  window.addEventListener('keyup', function (e) {
    var g = G(); if (!g) return;
    g.keys[e.key.toLowerCase()] = false; g.keys[e.key] = false;
  });
  canvas.addEventListener('mousemove', function (e) {
    var g = G(); if (!g) return;
    var r = canvas.getBoundingClientRect();
    g.mouse = { x: (e.clientX - r.left) / r.width, y: (e.clientY - r.top) / r.height };
  });
  canvas.addEventListener('mousedown', function () { ThermalPost.ensureAudio(); ThermalPost.dropParcel(); });
};

/* ---------- sound: oscillators only, started on first gesture ---------- */
ThermalPost.ensureAudio = function ensureAudio() {
  var g = ThermalPost.G;
  if (!g || g.audio || g.frozen) return;
  try {
    var ctx = new (window.AudioContext || window.webkitAudioContext)();
    var osc = ctx.createOscillator(), gain = ctx.createGain();
    osc.type = 'sawtooth'; osc.frequency.value = 82; gain.gain.value = 0.018;
    osc.connect(gain); gain.connect(ctx.destination); osc.start();
    g.audio = { ctx: ctx, engine: osc, gain: gain };
  } catch (err) { g.audio = null; }
};
ThermalPost.chime = function chime(freq, dur) {
  var g = ThermalPost.G;
  if (!g || !g.audio) return;
  var ctx = g.audio.ctx, o = ctx.createOscillator(), gn = ctx.createGain();
  o.type = 'sine'; o.frequency.value = freq;
  gn.gain.setValueAtTime(0.09, ctx.currentTime);
  gn.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
  o.connect(gn); gn.connect(ctx.destination); o.start(); o.stop(ctx.currentTime + dur);
};

/* ---------- actions ---------- */
ThermalPost.dropParcel = function dropParcel() {
  var g = ThermalPost.G, p = g.plane;
  if (g.paused || g.state.finished || p.parcels <= 0) return;
  p.parcels--; g.state.parcelsDropped++;
  g.falling.push({ x: p.x, y: p.y, alt: p.alt - 4, vx: Math.sin(p.heading) * p.speed * 0.55,
    vy: -Math.cos(p.heading) * p.speed * 0.55, sway: Math.random() * 6.28, landed: false, grade: '' });
  ThermalPost.chime(520, 0.18);
};
ThermalPost.fireFlare = function fireFlare() {
  var g = ThermalPost.G, p = g.plane;
  if (g.paused || p.flares <= 0) return;
  p.flares--;
  g.flaresLit.push({ x: p.x + Math.sin(p.heading) * 160, y: p.y - Math.cos(p.heading) * 160, alt: p.alt + 30, life: 9 });
  g.state.score += ThermalPost.SCORE.flareBonus;
  ThermalPost.chime(880, 0.25);
};
ThermalPost.say = function say(text) {
  var g = ThermalPost.G;
  g.banner = text; g.bannerT = 3.2; g.state.message = text; g.state.messageT = 5;
};

/* ---------- the step: one tick of honest little physics ---------- */
ThermalPost.stepFlight = function stepFlight(dt) {
  var g = ThermalPost.G, p = g.plane, s = g.state, route = g.route;
  if (g.paused || g.frozen) return;
  g.t += dt; s.elapsed += dt;
  if (g.bannerT > 0) g.bannerT -= dt;
  if (s.messageT > 0) s.messageT -= dt;

  var pitchIn = (g.keys['arrowup'] || g.keys['w'] ? 1 : 0) - (g.keys['arrowdown'] || g.keys['s'] ? 1 : 0);
  var rollIn = (g.keys['arrowright'] || g.keys['d'] ? 1 : 0) - (g.keys['arrowleft'] || g.keys['a'] ? 1 : 0);
  if (g.mouse) {
    rollIn += ThermalPost.clamp((g.mouse.x - 0.38) * 2.4, -1, 1);
    pitchIn += ThermalPost.clamp((0.46 - g.mouse.y) * 2.0, -1, 1);
  }
  if (g.keys['shift']) p.throttle = ThermalPost.clamp(p.throttle + dt * 0.55, 0, 1);
  if (g.keys['control'] || g.keys['c']) p.throttle = ThermalPost.clamp(p.throttle - dt * 0.55, 0, 1);

  p.roll = ThermalPost.lerp(p.roll, ThermalPost.clamp(rollIn, -1, 1) * 0.85, dt * 3.2);
  p.pitch = ThermalPost.lerp(p.pitch, ThermalPost.clamp(pitchIn, -1, 1) * 0.42, dt * 2.6);
  p.heading += Math.sin(p.roll) * dt * 0.62 * (38 / Math.max(18, p.speed));

  /* engine, drag, gravity trade: throttle climbs, pitch spends speed */
  var targetSpeed = 16 + p.throttle * 46 - p.pitch * 26;
  p.speed = ThermalPost.lerp(p.speed, targetSpeed, dt * 0.55);
  p.stall = p.speed < 19;
  p.vspeed = p.pitch * p.speed * 0.62 + (p.throttle - 0.45) * 3.4 - (p.stall ? 7 : 0);

  /* thermals: spiral columns of rising air over the hot paddies */
  p.lift = 0; p.inThermal = null;
  ThermalPost.THERMALS.forEach(function (th) {
    var d = Math.hypot(p.x - th.x, p.y - th.y);
    if (d < th.r) {
      var core = 1 - d / th.r;
      p.lift = Math.max(p.lift, th.lift * (0.35 + core));
      p.inThermal = th;
    }
  });
  p.vspeed += p.lift;

  /* crosswind + storm turbulence push the little kite sideways */
  var windRad = (route.windFrom - 180) * Math.PI / 180;
  var windX = Math.sin(windRad) * route.wind * 0.514, windY = -Math.cos(windRad) * route.wind * 0.514;
  p.windDrift = route.wind;
  if (route.storm) {
    var sd = Math.hypot(p.x - route.storm.x, p.y - route.storm.y);
    if (sd < route.storm.r) {
      p.vspeed += Math.sin(g.t * 7.3) * 2.6;
      p.roll += Math.sin(g.t * 5.1) * dt * 0.5;
      g.shake = Math.min(1, g.shake + dt * 2);
      if (Math.random() < dt * 0.12) { p.hull -= 2; ThermalPost.say('STORM BUFFET — HULL ' + Math.round(p.hull) + '%'); }
    }
  }
  g.shake = Math.max(0, g.shake - dt * 1.4);

  p.x += (Math.sin(p.heading) * p.speed + windX) * dt;
  p.y += (-Math.cos(p.heading) * p.speed + windY) * dt;
  p.alt += p.vspeed * dt;
  p.prop += dt * (14 + p.throttle * 46);
  p.fuel = Math.max(0, p.fuel - dt * (0.32 + p.throttle * 0.85));
  if (p.fuel <= 0) { p.throttle = 0; if (!s.finished) ThermalPost.say('FUEL EMPTY — GLIDE FOR A THERMAL'); }
  if (g.audio) { g.audio.engine.frequency.value = 62 + p.throttle * 74; g.audio.gain.gain.value = 0.012 + p.throttle * 0.02; }

  ThermalPost.checkRings(); ThermalPost.stepParcels(dt); ThermalPost.checkGround();
  g.flaresLit = g.flaresLit.filter(function (f) { f.life -= dt; f.alt -= dt * 3; return f.life > 0; });
};

ThermalPost.checkRings = function checkRings() {
  var g = ThermalPost.G, p = g.plane, s = g.state;
  s.rings.forEach(function (ring) {
    if (ring.threaded) return;
    var d = Math.hypot(p.x - ring.x, p.y - ring.y);
    if (d < 85 && Math.abs(p.alt - ring.alt) < 42) {
      ring.threaded = true; s.ringsThreaded++;
      s.score += ThermalPost.SCORE.ring;
      ThermalPost.say('RING ' + ring.n + ' THREADED +' + ThermalPost.SCORE.ring);
      ThermalPost.chime(1046, 0.3);
    }
  });
};

ThermalPost.stepParcels = function stepParcels(dt) {
  var g = ThermalPost.G, s = g.state;
  g.falling.forEach(function (parcel) {
    if (parcel.landed) return;
    parcel.sway += dt * 1.6;
    parcel.alt -= dt * 11;
    parcel.x += (parcel.vx + Math.sin(parcel.sway) * 3.2) * dt;
    parcel.y += parcel.vy * dt;
    parcel.vx *= (1 - dt * 0.7); parcel.vy *= (1 - dt * 0.7);
    if (parcel.alt <= 0) {
      parcel.alt = 0; parcel.landed = true;
      var best = null, bestD = 1e9;
      s.pads.forEach(function (pad) {
        var d = Math.hypot(parcel.x - pad.x, parcel.y - pad.y);
        if (d < bestD) { bestD = d; best = pad; }
      });
      if (best && !best.delivered && bestD < 260) {
        best.delivered = true;
        var pts = bestD < 70 ? ThermalPost.SCORE.parcelBullseye : (bestD < 150 ? ThermalPost.SCORE.parcelNear : ThermalPost.SCORE.parcelFar);
        best.grade = bestD < 70 ? 'BULLSEYE' : (bestD < 150 ? 'DELIVERED' : 'LONG DROP');
        parcel.grade = best.grade; s.score += pts;
        ThermalPost.say(best.village.name + ' ' + best.grade + ' +' + pts);
        ThermalPost.chime(784, 0.35);
      } else {
        parcel.grade = 'IN THE PADDIES';
        ThermalPost.say('PARCEL DOWN IN THE PADDIES — ' + Math.round(bestD) + ' m FROM PAD');
      }
    }
  });
};

ThermalPost.checkGround = function checkGround() {
  var g = ThermalPost.G, p = g.plane, s = g.state;
  if (s.finished || p.alt > 2) return;
  var rw = ThermalPost.RUNWAY;
  var onStrip = Math.abs(p.x - rw.x) < rw.width && p.y < rw.y + rw.length / 2 && p.y > rw.y - rw.length / 2;
  var gentle = p.speed < 34 && p.vspeed > -6;
  p.alt = Math.max(0, p.alt);
  if (onStrip && gentle) {
    s.landed = true; s.finished = true; g.showResults = true;
    var soft = p.vspeed > -2.5;
    s.score += ThermalPost.SCORE.landing + (soft ? ThermalPost.SCORE.softLanding : 0);
    ThermalPost.say((soft ? 'GREASED IT ON' : 'LANDED') + ' RUNWAY 09 — ROUTE COMPLETE');
    ThermalPost.chime(1318, 0.5);
  } else if (onStrip) {
    p.hull -= 34; p.alt = 26; p.vspeed = 4;
    ThermalPost.say('HARD BOUNCE ON THE STRIP — HULL ' + Math.round(p.hull) + '%');
    if (p.hull <= 0) ThermalPost.crash('AIRFRAME BROKEN ON RUNWAY 09');
  } else {
    ThermalPost.crash(ThermalPost.isRiver(p.x, p.y) ? 'DITCHED IN THE RIVER' : 'DOWN IN THE TERRACES');
  }
};
ThermalPost.crash = function crash(why) {
  var g = ThermalPost.G;
  g.state.crashed = true; g.state.finished = true; g.showResults = true;
  ThermalPost.say(why + ' — PRESS R TO FLY AGAIN');
  ThermalPost.chime(196, 0.6);
};

/* ---------- deterministic staged frames for the four screenshots ---------- */
ThermalPost.stageShot = function stageShot(n) {
  var g;
  if (n === 1) { /* cover: dawn chase, thermal + ring + runway ahead */
    g = ThermalPost.startRoute(1, { t: 26 });
    Object.assign(g.plane, { x: -255, y: -395, alt: 172, heading: 0.05, speed: 47, pitch: 0.06, roll: -0.22, throttle: 0.72, fuel: 88, hull: 100, parcels: 2, flares: 3, lift: 3.2 });
    g.plane.inThermal = ThermalPost.THERMALS[0];
    g.state.score = 250; g.state.rings[0].threaded = true; g.state.ringsThreaded = 1; g.state.elapsed = 64;
    g.banner = 'RING 1 THREADED +250'; g.bannerT = 3;
  } else if (n === 2) { /* parcel away over terraces + village */
    g = ThermalPost.startRoute(3, { t: 41 });
    Object.assign(g.plane, { x: -470, y: -880, alt: 196, heading: -0.30, speed: 44, pitch: 0.02, roll: 0.30, throttle: 0.66, fuel: 74, hull: 96, parcels: 2, flares: 4, lift: 1.8 });
    g.state.score = 900; g.state.rings[0].threaded = true; g.state.rings[1].threaded = true; g.state.ringsThreaded = 2;
    g.state.pads[0].delivered = false; g.state.elapsed = 128; g.state.parcelsDropped = 1;
    g.falling.push({ x: -600, y: -1100, alt: 158, vx: -6, vy: -12, sway: 1.2, landed: false, grade: '' });
    g.banner = 'PARCEL AWAY — SUKAMAJU PAD BELOW'; g.bannerT = 3;
  } else if (n === 3) { /* storm cell crosswind rings */
    g = ThermalPost.startRoute(4, { t: 58 });
    Object.assign(g.plane, { x: -140, y: -640, alt: 200, heading: 0.38, speed: 52, pitch: 0.10, roll: -0.48, throttle: 0.88, fuel: 61, hull: 82, parcels: 2, flares: 4, lift: 0.6 });
    g.state.score = 650; g.state.rings[0].threaded = true; g.state.ringsThreaded = 1; g.state.elapsed = 172;
    g.flaresLit.push({ x: 30, y: -1020, alt: 235, life: 7 });
    g.shake = 0.5; g.banner = 'CROSSWIND 16 kt — STORM CELL KIDUL'; g.bannerT = 3;
  } else { /* night final approach + results strip */
    g = ThermalPost.startRoute(5, { t: 73 });
    Object.assign(g.plane, { x: -125, y: -1680, alt: 96, heading: 0.11, speed: 33, pitch: -0.10, roll: 0.10, throttle: 0.34, fuel: 38, hull: 91, parcels: 0, flares: 3, lift: 0 });
    g.state.score = 1850; g.state.rings.forEach(function (r) { r.threaded = true; });
    g.state.ringsThreaded = 4; g.state.pads.forEach(function (pd) { pd.delivered = true; pd.grade = 'DELIVERED'; });
    g.state.parcelsDropped = 3; g.state.elapsed = 226; g.showResults = true; g.state.landed = false;
    g.flaresLit.push({ x: -150, y: -2050, alt: 130, life: 8 });
    g.flaresLit.push({ x: 170, y: -2180, alt: 105, life: 6 });
    g.banner = 'FINAL — RUNWAY 09 LIT, CROSSWIND 12 kt'; g.bannerT = 3;
  }
  return g;
};

/* ---------- boot + main loop ---------- */
ThermalPost.boot = function boot(canvas) {
  var ctx = canvas.getContext('2d');
  var shot = new URLSearchParams(window.location.search).get('shot');
  if (shot) ThermalPost.stageShot(Math.max(1, Math.min(4, Number(shot) || 1)));
  else ThermalPost.startRoute(1);
  ThermalPost.bindInput(canvas);
  var last = performance.now();
  function frame(now) {
    var dt = Math.min(0.05, (now - last) / 1000); last = now;
    ThermalPost.stepFlight(dt);
    ThermalPost.renderScene(ctx, canvas.width, canvas.height);
    ThermalPost.renderHud(ctx, canvas.width, canvas.height);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
};
