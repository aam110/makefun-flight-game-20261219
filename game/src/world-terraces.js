'use strict';
/* Thermal Post — world: the terraced rice-field delta. Deterministic hashed
   terrain (same field every flight), the winding river, village roof clusters,
   tree lines, clouds and the five times of day the routes fly in. */
var ThermalPost = window.ThermalPost;

/* Small stable hash so terrain, roofs and trees never swim between frames. */
ThermalPost.hash2 = function hash2(a, b) {
  var h = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return h - Math.floor(h);
};
ThermalPost.clamp = function clamp(v, lo, hi) { return v < lo ? lo : (v > hi ? hi : v); };
ThermalPost.lerp = function lerp(a, b, t) { return a + (b - a) * t; };

/* Sky + light palettes per route time. Dawn is the cover identity. */
ThermalPost.PALETTES = {
  dawn:    { skyTop: '#2e5f7a', skyMid: '#e8906a', skyLow: '#f7c873', sun: '#fff3c4', sunY: 0.62, mist: 'rgba(255,214,170,', hill: '#3d6b66', hillFar: '#7fa3a0', dark: 0 },
  morning: { skyTop: '#3d7ea6', skyMid: '#9fd0dd', skyLow: '#eaf3d8', sun: '#fffbe8', sunY: 0.34, mist: 'rgba(230,245,240,', hill: '#4a7d5c', hillFar: '#8fb8a4', dark: 0 },
  golden:  { skyTop: '#4a5f8f', skyMid: '#e08a52', skyLow: '#f9d976', sun: '#ffe9a8', sunY: 0.70, mist: 'rgba(255,205,150,', hill: '#55663f', hillFar: '#9aa06b', dark: 0.08 },
  storm:   { skyTop: '#2c3542', skyMid: '#5b6a72', skyLow: '#9aa48e', sun: '#d8dcc8', sunY: 0.40, mist: 'rgba(180,190,185,', hill: '#37473f', hillFar: '#66766a', dark: 0.35 },
  night:   { skyTop: '#0a1830', skyMid: '#173a52', skyLow: '#2c5a66', sun: '#f4ecd2', sunY: 0.30, mist: 'rgba(140,180,200,', hill: '#12292e', hillFar: '#274b52', dark: 0.62 }
};

/* The river snakes north through the delta; villages sit on its banks. */
ThermalPost.riverCentreX = function riverCentreX(y) {
  return 430 * Math.sin(y / 780) + 180 * Math.sin(y / 310 + 1.7);
};
ThermalPost.isRiver = function isRiver(x, y) {
  return Math.abs(x - ThermalPost.riverCentreX(y)) < 95 + 40 * Math.sin(y / 520);
};

/* Terrace field colour for a world point: flooded mirror paddies, young green,
   ripe gold, ploughed brown — banded by contour so the steps read from above. */
var TERRACE_GREENS = ['#5da24e', '#6fb457', '#4c8f45', '#7fbf5e', '#93c75f'];
var TERRACE_GOLDS = ['#d9b84a', '#cfa93e', '#e5c95c', '#c29a35'];
var TERRACE_WET = ['#8fc7bd', '#a8d8c8', '#7fb8b4', '#bfe0cf'];
ThermalPost.terraceColour = function terraceColour(x, y, dark) {
  if (ThermalPost.isRiver(x, y)) return dark > 0.4 ? '#1d4a5e' : '#3f8ea6';
  var cellX = Math.floor(x / 150), cellY = Math.floor(y / 150);
  var h = ThermalPost.hash2(cellX, cellY);
  var contour = Math.floor((x * 0.6 + y) / 210) % 3;
  var pick;
  if (h < 0.22) pick = TERRACE_WET[Math.floor(h * 40) % TERRACE_WET.length];
  else if (h < 0.62) pick = TERRACE_GREENS[(Math.floor(h * 90) + contour) % TERRACE_GREENS.length];
  else if (h < 0.88) pick = TERRACE_GOLDS[Math.floor(h * 70) % TERRACE_GOLDS.length];
  else pick = '#8a6a44';
  if (dark > 0.05) pick = ThermalPost.shade(pick, 1 - dark * 0.72);
  return pick;
};

/* Multiply a #rrggbb colour toward night. */
ThermalPost.shade = function shade(hex, f) {
  var n = parseInt(hex.slice(1), 16);
  var r = Math.round(((n >> 16) & 255) * f), g = Math.round(((n >> 8) & 255) * f), b = Math.round((n & 255) * f);
  return 'rgb(' + r + ',' + g + ',' + b + ')';
};

/* Deterministic village roofs: terracotta, teal tin and thatch around a pad. */
ThermalPost.villageHouses = function villageHouses(village) {
  if (village._houses) return village._houses;
  var houses = [], roofs = ['#b5522f', '#c96a3a', '#2e7d7b', '#a8432a', '#d99a3d', '#8a5a34'];
  for (var i = 0; i < village.roofs; i++) {
    var a = ThermalPost.hash2(i * 3 + village.x, village.y) * Math.PI * 2;
    var d = 55 + ThermalPost.hash2(i, village.x - village.y) * 190;
    houses.push({
      x: village.x + Math.cos(a) * d, y: village.y + Math.sin(a) * d * 0.8,
      w: 16 + ThermalPost.hash2(i * 7, village.y) * 20,
      roof: roofs[i % roofs.length], lit: ThermalPost.hash2(i * 11, village.x) > 0.45
    });
  }
  village._houses = houses;
  return houses;
};

/* Tree-line points on a coarse world grid — palms along field bunds. */
ThermalPost.treeAt = function treeAt(cellX, cellY) {
  var h = ThermalPost.hash2(cellX * 1.7, cellY * 2.3);
  if (h < 0.55) return null;
  return {
    x: cellX * 130 + ThermalPost.hash2(cellX, cellY * 5) * 110,
    y: cellY * 130 + ThermalPost.hash2(cellX * 5, cellY) * 110,
    s: 0.7 + h * 0.9, palm: h > 0.82
  };
};

/* Clouds drift on fixed lanes so a staged frame is reproducible. */
ThermalPost.CLOUDS = [];
(function seedClouds() {
  for (var i = 0; i < 46; i++) {
    ThermalPost.CLOUDS.push({
      x: -2600 + ThermalPost.hash2(i, 41) * 5200,
      y: -3400 + ThermalPost.hash2(i, 97) * 3800,
      alt: 330 + ThermalPost.hash2(i, 13) * 260,
      w: 260 + ThermalPost.hash2(i, 29) * 480,
      puff: 4 + Math.floor(ThermalPost.hash2(i, 53) * 5)
    });
  }
})();

/* Birds ride the thermals — tiny chevrons that sell the rising air. */
ThermalPost.thermalBirds = function thermalBirds(thermal, t) {
  var birds = [];
  for (var i = 0; i < 5; i++) {
    var a = t * (0.5 + i * 0.07) + i * 1.37;
    birds.push({
      x: thermal.x + Math.cos(a) * thermal.r * (0.35 + i * 0.11),
      y: thermal.y + Math.sin(a) * thermal.r * (0.35 + i * 0.11),
      alt: 90 + ((t * 14 + i * 47) % 190), flap: Math.sin(t * 9 + i * 2.1)
    });
  }
  return birds;
};
