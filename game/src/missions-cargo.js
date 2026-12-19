'use strict';
/* Thermal Post — missions & cargo: the 5 named mail routes over the terraced
   river delta, their rings, village parcel pads, thermals, storm cells and the
   home runway. Pure data + scoring rules; the flight model flies it. */
var ThermalPost = window.ThermalPost || {};
window.ThermalPost = ThermalPost;

/* World units are metres. Heading 0 = north (toward -y). The delta runs
   north from the home strip; every route is a job loop: thread the rings,
   drop parachute parcels on the named village pads, ride thermals for lift,
   then land back on Runway 09 in whatever crosswind the route deals you. */
ThermalPost.RUNWAY = { x: 0, y: -2350, heading: 0, length: 820, width: 46, name: 'RUNWAY 09 · KERTA STRIP' };

ThermalPost.VILLAGES = [
  { name: 'SUKAMAJU',  x: -620, y: -1050, roofs: 26, pad: 'SUKAMAJU PAD' },
  { name: 'CIBIRU',    x:  540, y: -1280, roofs: 22, pad: 'CIBIRU PAD' },
  { name: 'TANJUNG',   x: -380, y: -1680, roofs: 30, pad: 'TANJUNG PAD' },
  { name: 'KERTASARI', x:  760, y: -1850, roofs: 24, pad: 'KERTASARI PAD' },
  { name: 'LEMBANG',   x: -900, y: -2050, roofs: 20, pad: 'LEMBANG PAD' },
  { name: 'CIWIDEY',   x:  240, y: -2050, roofs: 28, pad: 'CIWIDEY PAD' }
];

ThermalPost.THERMALS = [
  { name: 'THERMAL A · SAWAH',   x: -300, y: -820,  r: 210, lift: 3.4 },
  { name: 'THERMAL B · SUNGAI',  x:  420, y: -1150, r: 240, lift: 4.1 },
  { name: 'THERMAL C · BUKIT',   x: -120, y: -1520, r: 200, lift: 3.0 },
  { name: 'THERMAL D · DELTA',   x:  620, y: -1720, r: 260, lift: 4.6 },
  { name: 'THERMAL E · KAMPUNG', x: -700, y: -1900, r: 220, lift: 3.7 }
];

ThermalPost.ROUTES = [
  { id: 1, name: 'ROUTE 1 · DAWN POST', time: 'dawn', wind: 4, windFrom: 270, fuel: 100, parcels: 2, flares: 3,
    brief: 'First light over the terraces. Two parcels, gentle air.',
    rings: [ { x: -160, y: -700, alt: 150 }, { x: -420, y: -980, alt: 170 }, { x: -60, y: -1300, alt: 160 } ],
    drops: [0, 2], storm: null, par: 150 },
  { id: 2, name: 'ROUTE 2 · TERRACE RINGS', time: 'morning', wind: 7, windFrom: 250, fuel: 95, parcels: 2, flares: 3,
    brief: 'Thread the terrace rings low, then climb a thermal home.',
    rings: [ { x: 220, y: -650, alt: 120 }, { x: 480, y: -950, alt: 140 }, { x: 180, y: -1250, alt: 180 }, { x: -240, y: -1500, alt: 150 } ],
    drops: [1, 5], storm: null, par: 180 },
  { id: 3, name: 'ROUTE 3 · RIVER VILLAGES', time: 'golden', wind: 10, windFrom: 290, fuel: 90, parcels: 3, flares: 4,
    brief: 'Three river villages wait for mail. Mind the crosswind.',
    rings: [ { x: -300, y: -760, alt: 160 }, { x: 60, y: -1120, alt: 140 }, { x: 520, y: -1450, alt: 170 }, { x: 120, y: -1780, alt: 150 } ],
    drops: [0, 1, 3], storm: null, par: 210 },
  { id: 4, name: 'ROUTE 4 · STORM CELL', time: 'storm', wind: 16, windFrom: 240, fuel: 85, parcels: 2, flares: 5,
    brief: 'A storm cell sits on the delta. Rings in the rain, hard landing.',
    rings: [ { x: -200, y: -720, alt: 190 }, { x: 260, y: -1050, alt: 210 }, { x: -80, y: -1420, alt: 180 }, { x: 340, y: -1720, alt: 200 } ],
    drops: [2, 4], storm: { x: 180, y: -1250, r: 620, name: 'STORM CELL KIDUL' }, par: 240 },
  { id: 5, name: 'ROUTE 5 · NIGHT LANDING', time: 'night', wind: 12, windFrom: 280, fuel: 80, parcels: 3, flares: 6,
    brief: 'Last post by lantern light. Flares up, eyes on the strip.',
    rings: [ { x: 160, y: -700, alt: 170 }, { x: -320, y: -1080, alt: 150 }, { x: 300, y: -1480, alt: 190 }, { x: -40, y: -1850, alt: 160 } ],
    drops: [5, 3, 0], storm: null, par: 230 }
];

ThermalPost.SCORE = { ring: 250, parcelBullseye: 400, parcelNear: 200, parcelFar: 60, landing: 500, softLanding: 250, flareBonus: 25 };

/* Medal ladder shown on the results strip after a route. */
ThermalPost.medalForScore = function medalForScore(score, route) {
  if (score >= 2100) return { medal: 'GOLD POSTWING', stars: 3 };
  if (score >= 1500) return { medal: 'SILVER POSTWING', stars: 2 };
  if (score >= 900) return { medal: 'BRONZE POSTWING', stars: 1 };
  return { medal: 'ROUTE FLOWN', stars: 0 };
};

/* Fresh per-route objective state: every ring, pad and the landing tracked. */
ThermalPost.newRouteState = function newRouteState(route) {
  return {
    route: route,
    rings: route.rings.map(function (r, i) { return { x: r.x, y: r.y, alt: r.alt, n: i + 1, threaded: false }; }),
    pads: route.drops.map(function (vi) {
      var v = ThermalPost.VILLAGES[vi];
      return { village: v, x: v.x, y: v.y, delivered: false, grade: '' };
    }),
    landed: false, crashed: false, finished: false, score: 0, elapsed: 0,
    parcelsDropped: 0, ringsThreaded: 0, message: route.brief, messageT: 6
  };
};

ThermalPost.objectivesLeft = function objectivesLeft(state) {
  var left = 0;
  state.rings.forEach(function (r) { if (!r.threaded) left++; });
  state.pads.forEach(function (p) { if (!p.delivered) left++; });
  if (!state.landed) left++;
  return left;
};

ThermalPost.nextObjective = function nextObjective(state) {
  for (var i = 0; i < state.rings.length; i++)
    if (!state.rings[i].threaded) return { kind: 'ring', label: 'THREAD RING ' + state.rings[i].n, x: state.rings[i].x, y: state.rings[i].y, alt: state.rings[i].alt };
  for (var j = 0; j < state.pads.length; j++)
    if (!state.pads[j].delivered) return { kind: 'pad', label: 'DROP ON ' + state.pads[j].village.pad, x: state.pads[j].x, y: state.pads[j].y, alt: 0 };
  return { kind: 'runway', label: 'LAND ' + ThermalPost.RUNWAY.name, x: ThermalPost.RUNWAY.x, y: ThermalPost.RUNWAY.y, alt: 0 };
};
