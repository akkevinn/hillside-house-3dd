import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { PointerLockControls } from 'three/addons/controls/PointerLockControls.js';
import { initBuyList } from './buylist.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RGBELoader } from 'three/addons/loaders/RGBELoader.js';
import { buildHouse, computeLayout, DEFAULTS } from './house.js';
import { ENV } from './facade.js';
import * as TX from './textures.js';
import * as F from './furniture.js';

const { PAL } = F;

/* ============================ renderer / scene (persistent) ============================ */
const canvas = document.getElementById('app');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.0;
renderer.outputColorSpace = THREE.SRGBColorSpace;

const scene = new THREE.Scene();
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;   // neutral fill light
// real outdoor sky (Poly Haven CC0 HDRI) used for REFLECTIONS only — window glass mirrors a
// real sky. Kept off the plaster on purpose: its sunset tint turned the cream walls peach.
new RGBELoader().load('assets/hdri/venice_sunset_1k.hdr', hdr => {
  hdr.mapping = THREE.EquirectangularReflectionMapping;
  ENV.tex = pmrem.fromEquirectangular(hdr).texture; hdr.dispose();
  scene.traverse(o => { const m = o.material; if (m?.userData?.reflective) { m.envMap = ENV.tex; m.needsUpdate = true; } });
}, undefined, e => console.warn('HDRI unavailable, glass keeps the neutral environment', e));

function skyTexture(top, bottom) {
  const c = document.createElement('canvas'); c.width = 4; c.height = 256;
  const g = c.getContext('2d'); const grd = g.createLinearGradient(0, 0, 0, 256);
  grd.addColorStop(0, top); grd.addColorStop(1, bottom); g.fillStyle = grd; g.fillRect(0, 0, 4, 256);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
const skyDay = skyTexture('#8fb6e6', '#dfeaf3'), skyNight = skyTexture('#0a0e1a', '#222a3a');
scene.background = skyDay;

// Two lenses: a narrow ORBIT lens flattens perspective into the architectural
// "dollhouse" look of glossy floor-plan renders; a natural WALK lens is swapped in
// for first-person so it doesn't feel like a telescope. The view presets below were
// framed for the old 52° lens, so DOLLY pushes the camera back to keep that framing.
const ORBIT_FOV = 38, WALK_FOV = 70;
const DOLLY = Math.tan(THREE.MathUtils.degToRad(52) / 2) / Math.tan(THREE.MathUtils.degToRad(ORBIT_FOV) / 2);
const _dv = new THREE.Vector3(), _dt = new THREE.Vector3();
const dollied = (pos, target) => _dv.set(...pos).sub(_dt.set(...target)).multiplyScalar(DOLLY).add(_dt);

const camera = new THREE.PerspectiveCamera(ORBIT_FOV, 1, 0.05, 400);
camera.position.copy(dollied([12, 9, -12], [0, 1.4, 0]));
const orbit = new OrbitControls(camera, canvas);
orbit.enableDamping = true; orbit.dampingFactor = 0.07; orbit.target.set(0, 1.4, 0);
orbit.maxPolarAngle = Math.PI * 0.495; orbit.minDistance = 1.5; orbit.maxDistance = 60; orbit.autoRotateSpeed = 0.5;
orbit.zoomSpeed = 1.6; orbit.zoomToCursor = true;   // easier, cursor-anchored zoom

// the model is mirrored left-right (scale.x = -1) so the interior matches the site plan
const content = new THREE.Group(); content.scale.x = -1; scene.add(content);

const hemi = new THREE.HemisphereLight(0xdcebff, 0x6b5a44, 0.35); scene.add(hemi);
const sun = new THREE.DirectionalLight(0xfff1d8, 2.6);
sun.position.set(8, 19, -15); sun.castShadow = true;
sun.shadow.mapSize.set(4096, 4096); sun.shadow.camera.near = 1; sun.shadow.camera.far = 90;
const sc = 18; Object.assign(sun.shadow.camera, { left: -sc, right: sc, top: sc, bottom: -sc });
sun.shadow.bias = -0.00035; sun.shadow.normalBias = 0.02; sun.shadow.radius = 5; scene.add(sun, sun.target);

/* ============================ textures (persistent) ============================ */
const tex = {
  wood: TX.woodFloor(), tile: TX.tile({ color: '#e9e7e1', grout: '#c2bfb7' }),
  tileBath: TX.tile({ color: '#dfe3e4', grout: '#a9adad' }), wall: TX.wall(),
  grass: TX.grass(), paving: TX.paving(),
  cement: TX.concrete({ color: '#c4c2bb' }), pebbles: TX.pebbles(),
};
tex.wall.repeat.set(3, 3);
// facade: textures are sized in metres (house.js / facade.js give walls world-scale UVs)
const texLoader = new THREE.TextureLoader();
const repeatTex = (url, r) => { const t = texLoader.load(url); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(r, r); t.anisotropy = 8; return t; };
Object.assign(tex, {
  plasterNor: repeatTex('assets/textures/plaster_nor_1k.jpg', 0.6),   // Poly Haven painted_plaster_wall (CC0)
  speckle: TX.speckle(), roof: TX.metalRoof(), carport: TX.groovedConcrete(),
  porchTile: TX.tile({ color: '#dcd5c7', grout: '#b9b2a4' }), plate: TX.numberPlate('27'),
});
// backyard as built: dark-grey 60 cm matte floor tiles (photo)
tex.yardTile = TX.tile({ color: '#5c5d5f', grout: '#47484a' }); tex.yardTile.repeat.set(1 / 1.2, 1 / 1.2);
// inside, as handed over: light warm-grey 60 cm matte tiles (replaces the wood placeholder)
tex.floorTile = TX.tile({ color: '#dcd8d0', grout: '#c6c1b7' });
tex.speckle.repeat.set(1.5, 1.5); tex.roof.repeat.set(4, 1); tex.porchTile.repeat.set(1 / 1.2, 1 / 1.2);

/* ============================ model build / rebuild ============================ */
const params = { ...DEFAULTS };
let model = null;
const VERSIONS = [
  { id: 'default', name: 'Phase 1' },   // the current plan (was "Default")
  { id: 'phase2', name: 'Phase 2' },
  { id: 'phase3', name: 'Phase 3' },
];
// 'newborn' and the old Phase 1 ('gym': gym + nursery upstairs) are archived: kept in code
// (furnish branches) but hidden from the selector.
let version = 'default';
const gymLike = v => v === 'gym' || v === 'newborn' || v === 'phase2';   // versions with the 2F gym/office
const $ = id => document.getElementById(id);
const C = (rect) => [(rect.x0 + rect.x1) / 2, (rect.z0 + rect.z1) / 2];

function disposeGroup(g) { g.traverse(o => { if (o.isMesh) o.geometry?.dispose?.(); }); }

function makeLabel(text) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 64; const g = c.getContext('2d');
  g.fillStyle = 'rgba(18,20,24,0.82)';
  const x = 4, y = 10, w = 248, h = 44, r = 11;
  g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); g.fill();
  g.font = 'bold 26px Inter, system-ui, sans-serif'; g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, 128, 33);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: false, transparent: true }));
  s.scale.set(1.4, 0.35, 1); return s;
}

function furnish(L, floor0, floor1, labels, lights) {
  const FH = L.FH, R = L.rooms;
  const put = (parent, obj, x, z, rotY = 0, y = 0) => { obj.position.set(x, y, z); obj.rotation.y = rotY; parent.add(obj); return obj; };
  const lampAt = (parent, x, y, z, color = 0xffe1b0, dist = 6) => { const p = new THREE.PointLight(color, 0, dist, 2); p.position.set(x, y, z); parent.add(p); lights.push(p); };

  /* --- LANTAI 1 --- */
  // living — no TV (no screens in the living area, for the kids) and no indoor plants for
  // now. An L-sofa with a rug + coffee table sits in the CENTRE of the open living/dining
  // space, away from the entry door and the powder-room door; the strip along the right
  // (entry -> stair foot) and the way to the backyard door stay clear.
  // (Phase 3 is left exactly as it was — the user asked not to change it for now.)
  let [lx, lz] = C(R.living);
  if (version === 'phase3') {
    put(floor0, F.rug(2.2, 1.8, PAL.fabricSand), 1.55, lz + 0.2);
    put(floor0, F.tvWall(1.4), R.living.x0 + 0.16, lz + 0.1, Math.PI / 2);
    put(floor0, F.sofa(1.4, PAL.fabricBlue), R.living.x1 - 0.95, lz - 0.05, -Math.PI / 2);
    put(floor0, F.sofa(1.15, PAL.fabricBlue), 1.38, R.living.z1 - 0.4, Math.PI);
    put(floor0, F.plant(1.5), R.living.x0 + 0.35, R.living.z0 + 0.35);
  } else {
    // Warm Tropical Minimal — the agreed living-room design (the Gemini renders are made from
    // screenshots of exactly this): dark charcoal L-sofa in the middle of the room, round jute
    // rug, light-oak coffee table, rattan pendant; on the left wall an oak sideboard with rattan
    // doors (framed family photos on top) under a botanical print and two floating shelves; black
    // floor lamp; sheer linen curtains at the front window. No TV, no indoor plants.
    // sofa in a DARK charcoal performance fabric — easy to keep clean with small kids
    // sofa group pushed toward the LEFT wall (away from the kitchen side), return arm against the wall
    const sz = R.living.z1 + 0.65, sx = 1.7, oat = 0x3b3c3e;
    put(floor0, F.roundRug(1.1), 1.7, sz - 1.05);
    put(floor0, F.sofa(1.8, oat, 0x48494b), sx, sz, Math.PI);                                       // main sofa, faces the front
    put(floor0, F.sofa(1.15, oat, 0x48494b), 0.55, sz - 1.1, Math.PI / 2);                          // return arm, faces in
    [[sx - 0.55, sz + 0.28, 0xd9cdb8], [sx + 0.05, sz + 0.28, 0xb5653f], [sx + 0.55, sz + 0.28, 0x6b7a4a]]
      .forEach(([x, z, c]) => put(floor0, F.box(0.4, 0.38, 0.12, c), x, z, 0, 0.66));     // throw pillows
    put(floor0, F.box(0.12, 0.38, 0.4, 0xb5653f), 0.23, sz - 1.4, 0, 0.66);
    put(floor0, F.oakCoffeeTable(), 1.85, sz - 1.1);
    put(floor0, F.floorLamp(), 0.4, sz - 0.05, Math.PI / 2);
    put(floor0, F.rattanSideboard(1.3), 0.065 + 0.2, R.living.z0 + 0.75, Math.PI / 2);   // ends just before the sofa's return arm
    put(floor0, F.wallDecor({ led: true }), 0.07, R.living.z0 + 0.75, Math.PI / 2);
    // LIGHTING + STYLING pass (inspiration video: warm layered 3000K LED):
    // cove-light bulkheads on the left, front and back walls of the living/family space,
    // LED strip under the sideboard top and the floating shelves, a large abstract canvas on the
    // left wall above the sofa's return arm, warm lamps (night mode)
    const cY0 = FH - 0.225, lw0 = 0.065, lw1 = L.splitX - 0.065, lz0 = R.living.z0 + 0.065, lz1 = L.zEnc - 0.065;
    put(floor0, F.coveBand(lz1 - lz0, cY0, 0.35), lw0, (lz0 + lz1) / 2, Math.PI / 2);             // left wall, full depth
    put(floor0, F.coveBand(lw1 - lw0, cY0, 0.3), (lw0 + lw1) / 2, lz0, 0);                          // front wall
    put(floor0, F.coveBand(lw1 - lw0, cY0, 0.3), (lw0 + lw1) / 2, lz1, Math.PI);                    // back wall (garden side)
    put(floor0, F.canvasArt(1.0, 0.8, 1.6), 0.065, sz - 1.1, Math.PI / 2);
    put(floor0, F.box(1.2, 0.006, 0.015, 0xffffff, { emissive: 0xffc98a, emissiveIntensity: 1.2, cast: false }), 0.065 + 0.4, R.living.z0 + 0.75, Math.PI / 2, 0.64);
    [[0.5, lz0 + 0.8], [0.5, sz - 1.1], [0.5, lz1 - 0.8], [2.6, lz0 + 0.5], [2.4, lz1 - 0.5]].forEach(([x, z]) => lampAt(floor0, x, cY0 - 0.3, z, 0xffcf96, 3.5));
    lampAt(floor0, 0.75, 1.4, sz - 0.05, 0xffcf96, 2.5);                                            // floor lamp
    const cz = R.living.z0 + 0.065 + 0.04;                                                 // just inside the front wall
    put(floor0, F.sheerCurtain(0.4), 0.95, cz, 0);
    put(floor0, F.sheerCurtain(0.4), 2.2, cz, 0);
  }
  // dining — round table (default); in "New Born Baby" the table is removed and the space
  // becomes a temporary sleeping area for mother + baby (husband uses the sofa as a sofa bed)
  let [dx, dz] = C(R.dining);
  if (version === 'phase2' || version === 'phase3') {
    // dining is extended ~1.5 m into the backyard (open-plan) → a bigger 6-seat table
    put(floor0, F.diningSet(6), R.dining.x0 + 1.55, R.dining.z1 + 0.15, 0);
  } else if (version === 'newborn') {
    // mother's bed + baby crib hug the solid LEFT wall so the kitchen-side opening (right)
    // and the backyard door (back-left) both stay clear to walk through
    put(floor0, F.bed(0.95, 2.0, PAL.fabricSand), R.dining.x0 + 1.0, R.dining.z0 + 1.05, Math.PI / 2);  // mother's single bed, headboard to wall
    put(floor0, F.crib(), R.dining.x0 + 0.66, R.dining.z0 - 0.1, Math.PI / 2);                          // crib tucked against the wall, just in front of the bed
    put(floor0, F.nightstand(), R.dining.x0 + 0.35, R.dining.z0 + 1.95, 0);                             // bedside, clear of the backyard door
  }
  // default / Phase 1: no indoor dining table any more — the family eats at the table in the
  // backyard, so the old dining zone is open space around the centred sofa
  // toilet
  put(floor0, F.toilet(), R.toilet.x1 - 0.25, R.toilet.z1 - 0.4, -Math.PI / 2);
  put(floor0, F.basin(), R.toilet.x0 + 0.45, R.toilet.z1 - 0.3, Math.PI);   // back wall, clear of the door
  // kitchen — counter along the right wall, shortened to leave a gap at its front end
  let [kx, kz] = C(R.kitchen);
  // the under-stair cabinet's door gap is under the stair itself, so the kitchen starts with the
  // fridge (against the right wall, facing the dining) and a full counter runs to the back wall
  const fz0 = R.kitchen.z0 + 0.02, fz1 = fz0 + 0.7, kBack = R.kitchen.z1 - 0.065, kLen = kBack - fz1 - 0.03;
  // minimal low-cost kitchen set (oak top on a black frame, curtain, open shelves) — Phase 3 keeps the old one
  put(floor0, version === 'phase3' ? F.kitchenLinear(kLen) : F.minimalKitchen(kLen), R.kitchen.x1 - 0.34, (fz1 + 0.03 + kBack) / 2, Math.PI / 2);
  put(floor0, F.fridge(), R.kitchen.x1 - 0.065 - 0.36, (fz0 + fz1) / 2, -Math.PI / 2);
  // Phase 2: the kitchen now reaches into the extension → continue the counter along the right wall
  if (version === 'phase2' || version === 'phase3') put(floor0, F.kitchenLinear(1.1), R.kitchen.x1 - 0.34, R.kitchen.z1 + 0.7, Math.PI / 2);
  // carport + greenery
  // car on the left, in front of the window — the right side is the raised porch
  // the user's car: black Toyota Veloz 2024 (4.475 m), reversed in so it FACES THE STREET,
  // tailgate 5 cm off the front wall
  put(floor0, F.veloz(), 1.25, L.zCar - 0.065 - 0.05 - 4.475 / 2, Math.PI);

  // backyard — open lawn with a laundry/camping setup (default/Phase 1) OR the Phase 2 annex
  if (version === 'phase2' || version === 'phase3') {
    // Renovated backyard. LEFT column: kamar → shower → gudang (very back).
    // RIGHT: laundry (kept) + an open Taman that runs to the very back.
    // KAMAR (x0–2.6, z10.9–13.4): bed headboard on the left wall, nightstand + library
    put(floor0, F.bed(1.6, 2.0, PAL.fabricSand), 1.0, 12.15, Math.PI / 2);
    put(floor0, F.nightstand(), 0.32, 11.5, 0);
    put(floor0, F.bookshelf(0.9, 1.7), 2.32, 12.9, -Math.PI / 2);          // library against the divider wall
    // SHOWER (x0–2.6, z13.4–14.4): enclosure in the corner, glass toward the ensuite door
    put(floor0, F.shower(0.9, 0.9), 1.9, 13.95, Math.PI);
    // GUDANG / warehouse (x0–2.6, very back): shelving + crates
    put(floor0, F.bookshelf(1.2, 1.6), 1.0, 15.0, Math.PI);
    put(floor0, F.box(0.55, 0.55, 0.55, PAL.woodMid), 2.0, 14.85, 0, 0.275);
    put(floor0, F.box(0.5, 0.45, 0.5, PAL.woodLight), 0.6, 14.8, 0.3, 0.225);
    // LAUNDRY (x3.6–5) — kept: washer + sink along the right wall
    put(floor0, F.washer(), 4.6, 11.4, Math.PI / 2);
    put(floor0, F.basin(), 4.6, 12.1, Math.PI / 2);
    // TAMAN — open garden (right side) running to the very back.
    // jemuran toward the front; table + chairs by the rear wall so they don't clash with it
    put(floor0, F.jemuran(1.8), 3.7, 13.0, 0);
    put(floor0, F.campTable(), 3.5, 14.2, 0);
    put(floor0, F.campChair(0x4a6075), 3.5, 14.7, Math.PI);
    put(floor0, F.campChair(0x3f6f57), 2.95, 14.2, Math.PI / 2);
    put(floor0, F.plant(1.6), 2.9, 13.1);
    put(floor0, F.plant(1.3), L.W - 0.4, 13.9);
  } else {
    // Default / Phase 1: roofed laundry + dining yard, as in the approved design renders.
    // Everything sits under the roof along the HOUSE rear wall; only the jemuran stands in the
    // 60 cm open strip along the back wall. (Looking from the yard at the house the kitchen
    // side, x near W, is on the left, so the laundry is there, by the kitchen plumbing.)
    const zW = L.zEnc + 0.065, W_ = L.W, yi = W_ - 0.065;
    // laundry corner (kitchen side), as in the render: washer and hand-wash sink side by side
    // against the house wall (sink at the window's end, its tap just below the sill), shelf
    // above the washer, two woven baskets along the side wall next to them
    put(floor0, F.washer(), W_ - 0.4, zW + 0.32, 0);
    put(floor0, F.wallShelf(0.85, 1.5), W_ - 0.45, zW + 0.13, 0);
    put(floor0, F.utilitySink(), 3.75, zW + 0.22, 0);
    // electrics for a wet corner: a waterproof (IP44, flip-cover) socket for the washer and an
    // earth-leakage safety switch (ELCB/RCBO) box on that circuit, both on the side wall
    const wf = yi - 0.025;
    put(floor0, F.box(0.05, 0.13, 0.1, 0x8d9297), wf, zW + 0.55, 0, 1.05);                 // socket body
    put(floor0, F.box(0.012, 0.11, 0.085, 0xdfe6ea), wf - 0.03, zW + 0.55, 0, 1.06);       // clear flip cover
    put(floor0, F.box(0.06, 0.22, 0.14, 0xf2f2f0), wf, zW + 0.9, 0, 1.5);                  // ELCB box
    put(floor0, F.box(0.012, 0.04, 0.03, 0x1d1f22), wf - 0.035, zW + 0.87, 0, 1.6);        // breaker toggle
    put(floor0, F.box(0.012, 0.025, 0.025, 0x2f9e5a), wf - 0.035, zW + 0.94, 0, 1.6);      // test button
    // baskets along the side wall, clear of the washer's door swing
    put(floor0, F.laundryBasket(), yi - 0.24, zW + 1.4, 0);
    put(floor0, F.laundryBasket(0xc29a6a), yi - 0.24, zW + 1.85, 0.4);
    // dining, as in the render: table end against the wall under the window, two chairs per side
    put(floor0, F.sideDiningSet(1.1, 0.8), 2.6, zW + 0.05 + 0.55, 0);
    // jemuran: long, slim stainless drying rack on castors, parallel to the slanted back wall.
    // Home: under the 60 cm open VOID by the back wall (shown). Away: rolled 60 cm forward under
    // the 60 cm SKYLIGHT band (sun, no rain). Lines 18 cm apart, so they sit inside one band.
    const bRot = Math.atan2(L.zBL - L.zBR, L.W), voidD = 0.075 + 0.3;
    // CLEAN back strip, left to right: GUDANG | JEMURAN | PLANTS — nothing hidden behind anything.
    const backZ = x => L.zBL + (L.zBR - L.zBL) * x / W_;               // back-wall centreline at x
    const jX0 = 1.85, jX1 = 4.35, jX = (jX0 + jX1) / 2;                 // jemuran right of the gudang
    put(floor0, F.jemuran(jX1 - jX0, 1.6, { wheels: true, half: 0.18 }), jX, backZ(jX) - voidD, bRot);
    const stripZ = x => backZ(x) - 0.065 - 0.3;
    // GUDANG 1.5 x 1.5 m inside, back-left corner. Its back wall sits on the line where the open
    // void starts, so its rear ~half is under the CLEAR SKYLIGHT (daylight inside, no rain) and the
    // front half under the solid roof. Door faces the house; walls run up to the skylight frame.
    const gOutX = 0.065 + 1.5 + 0.08, gBack = backZ(gOutX) - 0.6 - 0.025;
    put(floor0, F.gudang(1.5, 1.5, FH - 0.03), 0.065, gBack - 0.08 - 1.5);
    // two snake plants at the jemuran's right end, in the open void (sun + rain), in full view
    put(floor0, F.snakePlant(0.85), 4.55, stripZ(4.55));
    put(floor0, F.snakePlant(0.7), 4.8, stripZ(4.8));
    // two round LED ceiling lights under the yard roof
    [[1.6, zW + 2.2], [3.4, zW + 3.6]].forEach(([x, z]) => { put(floor0, F.ceilingLight(FH - 0.22), x, z); lampAt(floor0, x, FH - 0.4, z, 0xfff1dc, 6); });
  }

  /* --- LANTAI 2 --- */
  const [mx, mz] = C(R.master), [b2x, b2z] = C(R.bed2), [b3x, b3z] = C(R.bed3), [hx, hz] = C(R.hall);
  if (version === 'phase3') {
    // master — bed headboard against the FRONT wall, so it never blocks the door (which is in the rear wall)
    put(floor1, F.rug(2.4, 1.9, PAL.fabricSage), 1.7, R.master.z0 + 1.1, 0, FH);
    put(floor1, F.bed(1.8, 2.0, PAL.fabricSand), 1.8, R.master.z0 + 1.05, 0, FH);
    put(floor1, F.nightstand(), 0.65, R.master.z0 + 0.35, 0, FH);
    put(floor1, F.nightstand(), 2.95, R.master.z0 + 0.35, 0, FH);
    put(floor1, F.wardrobe(1.4, 2.2), 0.9, R.master.z1 - 0.32, Math.PI, FH);     // rear wall, left of the door
  } else {
    // MASTER — Warm Tropical Minimal. King bed with its head on the LEFT wall, facing the right
    // wall (ensuite side), never the facade; the storage/charging cabinet behind it is the
    // headboard; no bedside cabinets, NO TV (tried, user dropped it). The wardrobe stands
    // BESIDE the bed: a 1.87 m sliding-door built-in on the rear-left wall (+ the tall
    // column right of the entry door). To fit it in the 3.1 m depth the bed sits 5 cm off the
    // front wall (you get in from the wardrobe side, ~55 cm walkway).
    const M = R.master, face = 0.065;
    const bz = M.z0 + face + 0.05 + 0.95;                          // bed (frame 1.9 wide) 5 cm off the front wall
    put(floor1, F.rug(2.3, 2.3, 0xcdb89a), 1.75, bz + 0.15, 0, FH);
    put(floor1, F.headboardCabinet(2.0, 1.05, { lamps: false, canvas: true }), M.x0 + face + 0.15, bz, Math.PI / 2, FH);
    // lighting (inspiration: warm layered LED): two opal wall sconces either side of the canvas,
    // a cove-light bulkhead round the whole room, warm accent spots
    [-0.8, 0.8].forEach(dzs => { put(floor1, F.wallSconce(), M.x0 + face, bz + dzs, Math.PI / 2, FH + 1.45); lampAt(floor1, M.x0 + face + 0.25, FH + 1.5, bz + dzs, 0xffcf96, 3); });
    const mx0 = M.x0 + face, mx1 = M.x1 - face, mz0 = M.z0 + face, mz1 = M.z1 - face, nx = L.ST.x0 - face, nz = L.ST.z0 - face;
    // (no band on the rear wall: the wardrobe runs to the ceiling there; L2 ceiling = FH - 0.23)
    const cY = FH - 0.23;
    put(floor1, F.coveBand(mx1 - mx0, cY), (mx0 + mx1) / 2, mz0, 0, FH);                     // front wall
    put(floor1, F.coveBand(mz1 - mz0 - 0.6, cY), mx0, (mz0 + mz1 - 0.6) / 2, Math.PI / 2, FH);   // left wall, stops at the wardrobe
    put(floor1, F.coveBand(nz - mz0, cY), mx1, (mz0 + nz) / 2, -Math.PI / 2, FH);            // right wall (to the stairwell)
    [[0.6, 3.4], [0.6, 5.0], [3.3, 3.4], [3.3, 4.8]].forEach(([x, z]) => lampAt(floor1, x, FH + 2.5, z, 0xffcf96, 3.5));
    put(floor1, F.kingBed(), M.x0 + face + 0.3 + 0.01 + 1.05, bz, Math.PI / 2, FH);
    const WH = FH - 0.24;                                          // wardrobe up to the ceiling
    const dA = 2.0 - 0.07, dB = 2.7 + 0.07, sx = L.ST.x0 - face;
    put(floor1, F.oakWardrobe(dA - face, WH, 4, { sliding: true }), (face + dA) / 2, M.z1 - face - 0.3, Math.PI, FH);
    put(floor1, F.oakWardrobe(sx - dB, WH, 2, { sliding: true }), (dB + sx) / 2, M.z1 - face - 0.3, Math.PI, FH);
    // makeup table: right wall between the window corner and the ensuite door, round LED mirror
    // on the wall; you sit facing the wall with the window light on your side
    const vz = M.z0 + face + 0.02 + 0.3;
    put(floor1, F.vanity(0.6), M.x1 - face - 0.21, vz, -Math.PI / 2, FH);
    // sheer linen curtains at the tall window, both drawn to its left side
    put(floor1, F.sheerCurtain(0.3, 2.55), 2.7, M.z0 + face + 0.04, 0, FH);
    put(floor1, F.sheerCurtain(0.15, 2.55), 3.0, M.z0 + face + 0.07, 0, FH);
  }
  // KM/WC 1 (master ensuite)
  put(floor1, F.shower(0.85, 0.95), R.wc1.x1 - 0.5, R.wc1.z0 + 0.55, 0, FH);
  put(floor1, F.toilet(), R.wc1.x1 - 0.45, R.wc1.z1 - 0.5, Math.PI, FH);
  put(floor1, F.basin(), R.wc1.x0 + 0.32, (R.wc1.z0 + R.wc1.z1) / 2, -Math.PI / 2, FH);
  // KM/WC 2 — door is on the right wall, so keep fixtures left/back of it
  put(floor1, F.toilet(), R.wc2.x0 + 0.32, R.wc2.z1 - 0.5, Math.PI / 2, FH);
  put(floor1, F.basin(), R.wc2.x1 - 0.55, R.wc2.z1 - 0.18, Math.PI, FH);   // back wall, clear of the door
  if (version === 'phase3') {
    // KAMAR BAYI (left-front) — bed headboard on the front wall, wardrobe clear of the side door
    put(floor1, F.bed(1.2, 2.0, PAL.fabricSand), R.bed3.x0 + 1.0, R.bed3.z0 + 1.1, 0, FH);
    put(floor1, F.nightstand(), R.bed3.x0 + 1.95, R.bed3.z0 + 0.4, 0, FH);
    put(floor1, F.wardrobe(1.1, 2.0), R.bed3.x1 - 0.28, R.bed3.z1 - 0.7, -Math.PI / 2, FH);      // right wall, at the back (clear of the door)
    put(floor1, F.rug(1.5, 1.2, PAL.fabricSage), R.bed3.x0 + 1.0, R.bed3.z0 + 1.5, 0, FH);
    // GYM & KERJA (left-back) — equipment kept off the side door; work corner at the rear
    put(floor1, F.rug(2.0, 1.6, 0x33373b), R.bed2.x0 + 1.1, R.bed2.z0 + 2.0, 0, FH);
    put(floor1, F.cableMachine(), R.bed2.x0 + 0.35, R.bed2.z0 + 1.5, Math.PI / 2, FH);           // left wall
    put(floor1, F.weightBench(), R.bed2.x0 + 1.15, R.bed2.z0 + 2.1, 0, FH);
    put(floor1, F.dumbbellRack(), R.bed2.x0 + 0.5, R.bed2.z0 + 0.55, 0, FH);
    put(floor1, F.desk(), R.bed2.x0 + 0.5, R.bed2.z1 - 0.6, Math.PI / 2, FH);
    put(floor1, F.officeChair(), R.bed2.x0 + 1.15, R.bed2.z1 - 0.6, -Math.PI / 2, FH);
    put(floor1, F.pullUpTower(), R.bed2.x1 - 0.5, R.bed2.z1 - 0.55, Math.PI, FH);
    // OPEN SHARING / PLAY (right, full depth): TV + sofa in the middle (between the two bedroom
    // doors), game + wardrobe up front, glass-floor lounge at the rear
    const px = (R.play.x0 + R.play.x1) / 2;
    put(floor1, F.tvWall(1.4), R.play.x1 - 0.16, R.play.z0 + 3.5, -Math.PI / 2, FH);             // TV on the outer wall
    put(floor1, F.sofa(1.8, PAL.fabricBlue), R.play.x0 + 0.6, R.play.z0 + 3.5, Math.PI / 2, FH);  // faces the TV, clear of both doors
    put(floor1, F.rug(2.2, 2.0, PAL.fabricSage), px, R.play.z0 + 3.5, 0, FH);
    put(floor1, F.pcTower(), R.play.x1 - 0.5, R.play.z0 + 2.3, 0, FH);                           // game station
    put(floor1, F.wardrobe(1.5, 2.0), R.play.x1 - 0.3, R.play.z0 + 0.95, -Math.PI / 2, FH);       // wardrobe in the sharing area (front corner)
    put(floor1, F.plant(1.4), R.play.x0 + 0.5, R.play.z0 + 0.8, 0, FH);
    // glass-floor lounge over the Taman (rear of the open play) — light armchairs so the floor reads
    put(floor1, F.armchair(PAL.fabricSand), R.glass.x0 + 0.85, R.glass.z0 + 0.95, Math.PI / 4, FH);
    put(floor1, F.armchair(PAL.fabricBlue), R.glass.x1 - 0.85, R.glass.z1 - 0.95, -Math.PI * 0.75, FH);
    put(floor1, F.plant(1.3), R.glass.x1 - 0.42, R.glass.z0 + 0.55, 0, FH);
    put(floor1, F.plant(1.3), R.hall.x0 + 0.45, R.hall.z0 + 0.5, 0, FH);                          // landing greenery
  } else if (gymLike(version)) {
    // KAMAR TIDUR 2 → home gym + work corner
    put(floor1, F.desk(), R.bed2.x0 + 0.4, R.bed2.z1 - 0.7, Math.PI / 2, FH);          // work corner (back-left)
    put(floor1, F.officeChair(), R.bed2.x0 + 1.05, R.bed2.z1 - 0.7, -Math.PI / 2, FH);
    put(floor1, F.pcTower(), R.bed2.x0 + 0.45, R.bed2.z1 - 1.45, 0, FH);
    put(floor1, F.rug(2.0, 1.5, 0x33373b), R.bed2.x0 + 1.45, R.bed2.z0 + 1.35, 0, FH); // gym mat
    put(floor1, F.weightBench(), R.bed2.x0 + 1.3, R.bed2.z0 + 1.3, 0, FH);
    put(floor1, F.dumbbellRack(), R.bed2.x0 + 0.6, R.bed2.z0 + 0.45, 0, FH);
    put(floor1, F.cableMachine(), R.bed2.x1 - 0.35, R.bed2.z0 + 1.55, -Math.PI / 2, FH);
    put(floor1, F.pullUpTower(), R.bed2.x1 - 0.55, R.bed2.z1 - 0.55, Math.PI, FH);
    // KAMAR TIDUR 3 → nursery (crib only in "Gym & Office"; in "New Born Baby" it's moved downstairs)
    put(floor1, F.wardrobe(1.0, 1.7), R.bed3.x0 + 0.32, R.bed3.z0 + 1.0, Math.PI / 2, FH);
    put(floor1, F.rug(1.4, 1.3, PAL.fabricSage), R.bed3.x0 + 1.05, R.bed3.z0 + 1.5, 0, FH);
    if (version === 'gym' || version === 'phase2') put(floor1, F.crib(), R.bed3.x1 - 0.55, R.bed3.z1 - 0.9, 0, FH);
  } else {
    // default — two bedrooms
    put(floor1, F.bed(1.4, 2.0, PAL.fabricBlue), R.bed2.x0 + 1.0, R.bed2.z0 + 1.25, Math.PI / 2, FH);
    put(floor1, F.wardrobe(1.2, 2.1), R.bed2.x1 - 0.32, R.bed2.z1 - 0.9, -Math.PI / 2, FH);
    put(floor1, F.rug(1.6, 1.3, PAL.fabricSand), R.bed2.x0 + 1.1, R.bed2.z0 + 1.25, 0, FH);
    // KAMAR TIDUR 3 → the owner's work station, no bed: oak desk with monitor + laptop on the
    // right (outer) wall, the window to the side so there's no glare on the screen; office
    // chair; PC tower under the desk; a small library (rattan doors below, open shelves above)
    // on the front wall right of the door.
    const b3 = R.bed3, f3 = 0.065, dz = (b3.z0 + b3.z1) / 2 + 0.45;
    put(floor1, F.workDesk(1.4), b3.x1 - f3 - 0.3, dz, -Math.PI / 2, FH);
    put(floor1, F.officeChair(0x3b3c3e), b3.x1 - f3 - 0.95, dz, Math.PI / 2, FH);
    put(floor1, F.pcTower(), b3.x1 - f3 - 0.3, dz + 0.5, Math.PI / 2, FH);
    put(floor1, F.rug(1.2, 1.4, 0xcdb89a), b3.x1 - f3 - 0.75, dz, 0, FH);
    const lx0 = 3.68 + 0.07, lx1 = b3.x1 - f3;
    put(floor1, F.displayShelf(lx1 - lx0, 1.9, { led: true }), (lx0 + lx1) / 2, b3.z0 + f3 + 0.15, 0, FH);
    // lighting + styling (inspiration study): LED-lit floating shelf above the desk, wooden
    // blinds on the rear window, cove-light bulkhead round the room
    put(floor1, F.ledShelf(1.2, 1.55), b3.x1 - f3, dz, -Math.PI / 2, FH);
    put(floor1, F.woodBlinds(1.3, 1.4, 2.3), (L.W - 1.7 + L.W - 0.4) / 2, b3.z1 - f3, Math.PI, FH);
    const kx0 = b3.x0 + f3, kx1 = b3.x1 - f3, kz0 = b3.z0 + f3, kz1 = b3.z1 - f3;
    put(floor1, F.coveBand(kx1 - kx0, FH - 0.23, 0.25), (kx0 + kx1) / 2, kz0, 0, FH);
    put(floor1, F.coveBand(kx1 - kx0, FH - 0.23, 0.25), (kx0 + kx1) / 2, kz1, Math.PI, FH);
    put(floor1, F.coveBand(kz1 - kz0, FH - 0.23, 0.25), kx0, (kz0 + kz1) / 2, Math.PI / 2, FH);
    put(floor1, F.coveBand(kz1 - kz0, FH - 0.23, 0.25), kx1, (kz0 + kz1) / 2, -Math.PI / 2, FH);
    put(floor1, F.ceilingLight(FH - 0.235), (kx0 + kx1) / 2, (kz0 + kz1) / 2, 0, FH);
    [[kx0 + 0.4, kz0 + 0.6], [kx1 - 0.4, kz1 - 0.8]].forEach(([x, z]) => lampAt(floor1, x, FH + 2.5, z, 0xffcf96, 3));
  }

  /* pendants + lamps */
  if (version === 'phase3') [[lx, lz], [dx, dz], [kx, kz]].forEach(([x, z]) => put(floor0, F.pendant(0.6), x, z, 0, FH - 0.06));
  else {
    // one rattan pendant over the sofa + round downlights (no black cone pendants)
    put(floor0, F.rattanPendant(FH - 0.225, 0.6), 1.8, R.living.z1 - 0.45);
    [[2.4, R.living.z0 + 0.6], [1.2, R.dining.z1 - 0.6], [R.kitchen.x0 + 0.5, (R.kitchen.z0 + R.kitchen.z1) / 2]]
      .forEach(([x, z]) => put(floor0, F.ceilingLight(FH - 0.225), x, z));
  }
  const f1Pend = version === 'phase3' ? [[1.8, R.master.z0 + 1.1]] : [];
  if (version !== 'phase3') [[1.75, mz], [3.2, R.master.z0 + 0.7]].forEach(([x, z]) => put(floor1, F.ceilingLight(FH - 0.235), x, z, 0, FH));   // master downlights
  [...f1Pend, [b2x, b2z], ...(version === 'default' ? [] : [[b3x, b3z]]), [hx, hz]].forEach(([x, z]) => put(floor1, F.pendant(0.5), x, z, 0, 2 * FH - 0.06));   // Ruang Kerja (default) uses a flush light + cove instead
  lampAt(floor0, lx, 2.5, lz); lampAt(floor0, dx, 2.5, dz); lampAt(floor0, kx, 2.5, kz);
  lampAt(floor1, mx, FH + 2.4, R.master.z0 + 1.2); lampAt(floor1, b2x, FH + 2.4, b2z); lampAt(floor1, b3x, FH + 2.4, b3z);
  lampAt(floor1, hx, FH + 2.4, hz);
  lampAt(floor1, (R.wc1.x0 + R.wc1.x1) / 2, FH + 2.4, (R.wc1.z0 + R.wc1.z1) / 2, 0xcfe8ff);

  /* labels */
  const gymVer = gymLike(version) || version === 'phase3';
  const b2Label = gymVer ? 'Gym & Kerja' : 'Kamar Tidur 2';
  const b3Label = gymVer ? 'Kamar Bayi' : 'Ruang Kerja';
  const diningLabel = version === 'newborn' ? 'Kamar Ibu & Bayi'
    : (version === 'phase2' || version === 'phase3') ? 'Ruang Makan' : 'Ruang Keluarga';
  const backyardLab = (version === 'phase2' || version === 'phase3')
    ? [['Kamar', 1.0, 12.0, 1.6], ['Shower', 1.9, 13.9, 1.55], ['Gudang', 1.1, 15.0, 1.55],
       ['Laundry', 4.3, 11.5, 1.55], ['Taman', 3.6, 13.0, 1.6]]
    : [['Backyard', L.W / 2, (L.zEnc + L.zBL) / 2, 1.6]];
  const ph3lab = version === 'phase3'
    ? [['Sharing / Play', (R.play.x0 + R.play.x1) / 2, R.play.z0 + 2.2, 4.7],
       ['Lantai Kaca', (R.glass.x0 + R.glass.x1) / 2, (R.glass.z0 + R.glass.z1) / 2, 4.6]]
    : [];
  const lab = [
    ['Carport', L.W / 2, L.zCar - 1.6, 1.5], ['Ruang Tamu', lx, lz, 1.6], [diningLabel, dx, dz, 1.6],
    ['Dapur', kx, kz, 1.6], ['Toilet', (R.toilet.x0 + R.toilet.x1) / 2, (R.toilet.z0 + R.toilet.z1) / 2, 1.55],
    ...backyardLab,
    ['Kamar Tidur 1', mx, mz, 4.7], ['KM/WC 1', (R.wc1.x0 + R.wc1.x1) / 2, (R.wc1.z0 + R.wc1.z1) / 2, 4.6],
    ['KM/WC 2', (R.wc2.x0 + R.wc2.x1) / 2, (R.wc2.z0 + R.wc2.z1) / 2, 4.6], ['Hall', hx, hz, 4.6],
    [b2Label, b2x, b2z, 4.7], [b3Label, b3x, b3z, 4.7],
    ...ph3lab,
  ];
  // labels live in the un-mirrored scene → mirror only their position so the text stays readable
  lab.forEach(([t, x, z, y]) => { const s = makeLabel(t); s.position.set(L.center.cx - x, y, z - L.center.cz); labels.add(s); });
}

function rebuild() {
  // tear down old (house/furniture live under the mirrored `content`; labels stay upright in `scene`)
  if (model) {
    [model.house, model.floor0, model.floor1].forEach(g => { content.remove(g); disposeGroup(g); });
    scene.remove(model.labels); disposeGroup(model.labels);
  }
  const L = computeLayout(params, version);
  const { groups, lights: extLights } = buildHouse(tex, L, version);
  const house = new THREE.Group(); Object.values(groups).forEach(g => house.add(g)); content.add(house);
  const floor0 = new THREE.Group(), floor1 = new THREE.Group();
  [floor0, floor1].forEach(g => { g.position.set(-L.center.cx, 0, -L.center.cz); content.add(g); });
  const labels = new THREE.Group(); scene.add(labels);
  const lights = [];
  furnish(L, floor0, floor1, labels, lights);
  lights.push(...extLights);   // porch downlight

  // tag upper-storey structural pieces for the "Upper level" toggle
  const upperStructure = []; const bb = new THREE.Box3();
  groups.structure.children.concat(groups.wallsExt.children, groups.roof.children).forEach(o => { bb.setFromObject(o); if ((bb.min.y + bb.max.y) / 2 > 2.6) upperStructure.push(o); });

  // collect solid wall segments for walk-mode collision (tagged in house.js `place()`)
  const colliders = []; [house, floor0].forEach(r => r.traverse(o => { if (o.isMesh && o.userData.collide) colliders.push(o); }));   // + built-ins like the backyard gudang
  content.updateMatrixWorld(true);   // so collider world matrices are current for the first raycast

  // ceiling fixtures (cove bands, downlights, pendants): shown only while the camera is below
  // their ceiling, i.e. inside the room (walk mode, eye-level shots). From the top or dollhouse
  // views they're hidden so they never cover the rooms.
  const ceilFix = [];
  [floor0, floor1].forEach(f => f.children.forEach(o => { if (o.userData.ceilY !== undefined) ceilFix.push({ o, y: o.position.y + o.userData.ceilY }); }));
  model = { house, groups, floor0, floor1, labels, lights, upperStructure, colliders, L, ceilFix };
  applyVisibility(); applyTime(); updateLegend();
  orbit.target.set(0, 1.4, 0);
}

function updateLegend() {
  let s;
  if (version === 'newborn')
    s = 'Lantai 1: carport · ruang tamu (kasur sofa) · kamar ibu &amp; bayi · dapur · toilet · backyard &nbsp;|&nbsp; Lantai 2: kamar utama · gym &amp; kerja · 2 KM/WC';
  else if (version === 'phase3')
    s = 'Lantai 1: carport · ruang tamu · <b>dapur &amp; ruang makan diperluas</b> · kamar · shower · gudang · laundry · taman (atap kaca) &nbsp;|&nbsp; Lantai 2 (penuh s/d belakang): kamar utama · kamar bayi · gym &amp; kerja · <b>sharing/play terbuka</b> (TV + game + lemari) dengan <b>lantai kaca</b> di atas taman · 2 KM/WC';
  else if (version === 'phase2')
    s = 'Lantai 1: carport · ruang tamu · toilet · <b>dapur &amp; ruang makan diperluas</b> (open-plan, dinding belakang dibongkar) &nbsp;|&nbsp; Backyard: kamar + perpustakaan · shower · laundry · gudang · taman terbuka &nbsp;|&nbsp; Lantai 2: kamar utama · gym &amp; kerja · kamar bayi · 2 KM/WC';
  else if (version === 'gym')
    s = 'Lantai 1: carport · ruang tamu · ruang makan · dapur · toilet · backyard &nbsp;|&nbsp; Lantai 2: kamar utama · gym &amp; kerja · kamar bayi · 2 KM/WC';
  else
    s = 'Lantai 1: carport · ruang tamu &amp; keluarga · dapur · toilet · gudang bawah tangga · backyard beratap (laundry · meja makan · jemuran) &nbsp;|&nbsp; Lantai 2: 3 kamar tidur · 2 KM/WC';
  $('legend').innerHTML = s;
}

/* ============================ visibility / time ============================ */
function applyVisibility() {
  if (!model) return;
  model.groups.roof.visible = $('roof').checked && $('upper').checked;
  model.groups.wallsExt.visible = $('walls').checked;
  model.labels.visible = $('labels').checked;
  model.floor1.visible = $('upper').checked;
  model.upperStructure.forEach(o => o.visible = $('upper').checked);
  $('roof').disabled = !$('upper').checked;
}
let night = false;
function applyTime() {
  if (night) {
    scene.background = skyNight; scene.fog = new THREE.Fog(0x0a0e1a, 28, 90);
    sun.intensity = 0.12; sun.color.set(0x3a4a6a); hemi.intensity = 0.12; renderer.toneMappingExposure = 1.1;
    model?.lights.forEach(l => l.intensity = l.color.getHex() === 0xcfe8ff ? 9 : 14);
  } else {
    scene.background = skyDay; scene.fog = new THREE.Fog(0xcfe0f0, 50, 130);
    // warmer, softer, slightly brighter daylight — the airy, evenly-lit look of glossy renders
    sun.intensity = 2.4; sun.color.set(0xfff3e0); hemi.intensity = 0.5; renderer.toneMappingExposure = 1.06;
    model?.lights.forEach(l => l.intensity = 0);
  }
}

/* ============================ UI ============================ */
$('roof').onchange = applyVisibility;
$('walls').onchange = applyVisibility;
$('upper').onchange = applyVisibility;
$('labels').onchange = applyVisibility;
$('night').onchange = e => { night = e.target.checked; applyTime(); };
$('rotate').onchange = e => orbit.autoRotate = e.target.checked;

// design version selector
const verSel = $('version');
VERSIONS.forEach(v => { const o = document.createElement('option'); o.value = v.id; o.textContent = v.name; verSel.appendChild(o); });
verSel.value = version;
verSel.onchange = e => { version = e.target.value; rebuild(); };

// collapsible control panel — keep the 3D view clear, especially on mobile
$('panelClose').onclick = () => document.body.classList.add('panel-collapsed');
$('panelOpen').onclick = () => document.body.classList.remove('panel-collapsed');
if (innerWidth < 760) document.body.classList.add('panel-collapsed');   // start hidden on small screens

// dimension sliders -> live rebuild (throttled to one per frame)
let pending = false;
function scheduleRebuild() { if (pending) return; pending = true; requestAnimationFrame(() => { pending = false; rebuild(); }); }
const dimInputs = [
  ['dW', 'W', v => v], ['dCar', 'carport', v => v], ['dEnc', 'enclosed', v => v],
  ['dBack', 'backyardL', v => v], ['dFH', 'floorH', v => v],
];
dimInputs.forEach(([id, key]) => {
  const el = $(id); if (!el) return;
  const out = $(id + 'v');
  el.value = params[key];
  if (out) out.textContent = (+params[key]).toFixed(key === 'W' || key === 'floorH' ? 1 : 2) + ' m';
  el.addEventListener('input', () => {
    params[key] = parseFloat(el.value);
    if (key === 'backyardL') params.backyardR = Math.max(2, params.backyardL - 0.68);
    if (out) out.textContent = params[key].toFixed(key === 'W' || key === 'floorH' ? 1 : 2) + ' m';
    scheduleRebuild();
  });
});
$('dReset').onclick = () => {
  Object.assign(params, DEFAULTS);
  dimInputs.forEach(([id, key]) => { const el = $(id), out = $(id + 'v'); if (el) el.value = params[key]; if (out) out.textContent = (+params[key]).toFixed(key === 'W' || key === 'floorH' ? 1 : 2) + ' m'; });
  rebuild();
};

let flying = false;
function flyTo(pos, target) {
  if (fp.enabled) exitFP();
  const p0 = camera.position.clone(), t0 = orbit.target.clone(), p1 = dollied(pos, target).clone(), t1 = new THREE.Vector3(...target); let t = 0;
  flying = true;   // pause orbit.update() so it doesn't fight the animation
  (function a() {
    t = Math.min(1, t + 1 / 54);
    const e = t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
    camera.position.lerpVectors(p0, p1, e); orbit.target.lerpVectors(t0, t1, e); camera.lookAt(orbit.target);
    if (t < 1) requestAnimationFrame(a); else flying = false;
  })();
}
$('vIso').onclick = () => flyTo([12, 9, -12], [0, 1.4, 0]);
$('vTop').onclick = () => flyTo([0.01, 26, 0.1], [0, 0, 0]);
$('vFront').onclick = () => flyTo([0, 4.5, -17], [0, 3, -2]);
$('vSide').onclick = () => flyTo([18, 5, 0], [0, 3, 0]);
// eye-level from the front-left, like standing in the street (turns the roof on)
$('vStreet').onclick = () => { $('roof').checked = true; $('upper').checked = true; $('labels').checked = false; applyVisibility(); flyTo([1.7, 3.0, -12.4], [-0.1, 2.9, -3.6]); };

/* ============================ first-person ============================ */
const fp = new PointerLockControls(camera, canvas); fp.enabled = false;
const keys = {}; addEventListener('keydown', e => keys[e.code] = true); addEventListener('keyup', e => keys[e.code] = false);
const vel = new THREE.Vector3(); let savedCam = null, walkLevel = 0;
// --- walk-mode wall collision (axis-separated raycasts → slide along walls) ---
const PLAYER_R = 0.28;                       // keep this far off any wall
const PROBE_Y = [0.5, 1.5];                  // sample knee + chest height so low walls also block
const _ray = new THREE.Raycaster(); _ray.far = 4;
const _dir = new THREE.Vector3(), _org = new THREE.Vector3();
// can the walker move `d` metres along world axis ('x' or 'z') from (x,z) at level y0?
function axisClear(x, z, y0, axis, d) {
  if (!model?.colliders.length || d === 0) return true;
  const s = Math.sign(d), reach = Math.abs(d) + PLAYER_R;
  _dir.set(axis === 'x' ? s : 0, 0, axis === 'z' ? s : 0);
  for (const dy of PROBE_Y) {
    _org.set(x, y0 + dy, z); _ray.set(_org, _dir); _ray.far = reach;
    if (_ray.intersectObjects(model.colliders, false).length) return false;
  }
  return true;
}
// Look around by CLICK-AND-DRAG only (no pointer lock): moving the pointer alone never turns
// the camera. PointerLockControls is kept just for its moveForward/moveRight helpers.
const look = new THREE.Euler(0, 0, 0, 'YXZ'); let dragging = false, lastX = 0, lastY = 0;
canvas.addEventListener('pointerdown', e => { if (!fp.enabled) return; dragging = true; lastX = e.clientX; lastY = e.clientY; canvas.setPointerCapture(e.pointerId); });
canvas.addEventListener('pointermove', e => {
  if (!fp.enabled || !dragging) return;
  look.setFromQuaternion(camera.quaternion);
  look.y -= (e.clientX - lastX) * 0.004; look.x -= (e.clientY - lastY) * 0.004;
  look.x = THREE.MathUtils.clamp(look.x, -1.3, 1.3);
  camera.quaternion.setFromEuler(look); lastX = e.clientX; lastY = e.clientY;
});
const endDrag = e => { dragging = false; try { canvas.releasePointerCapture(e.pointerId); } catch (_) {} };
canvas.addEventListener('pointerup', endDrag); canvas.addEventListener('pointercancel', endDrag);
// local floor-plan (x, z) → world (the model is mirrored in x)
const toWorld = (x, z) => [model.L.center.cx - x, z - model.L.center.cz];
// Switch floor and stand at the stairs: Lantai 2 → on the landing where the stair arrives,
// Lantai 1 → in the family area at the foot of the stair. Shows the upper floor when going up.
function goLevel(n) {
  if (!fp.enabled || !model) return;
  walkLevel = n;
  if (n === 1 && !$('upper').checked) { $('upper').checked = true; applyVisibility(); }
  const R = model.L.rooms;
  const [x, z] = n === 1 ? toWorld((R.hall.x0 + R.hall.x1) / 2, (R.hall.z0 + R.hall.z1) / 2)
                         : toWorld(model.L.splitX - 0.5, model.L.ST.z1 + 1.35);   // clear of the sofa
  camera.position.set(x, 1.65 + n * model.L.FH, z); vel.set(0, 0, 0);
  $('fpL1').classList.toggle('on', n === 0); $('fpL2').classList.toggle('on', n === 1);
}
function enterFP() {
  savedCam = { p: camera.position.clone(), t: orbit.target.clone() }; orbit.enabled = false;
  walkLevel = 0;
  const [lx, lz] = C(model.L.rooms.living);
  camera.position.set(model.L.center.cx - lx, 1.65, lz - model.L.center.cz);   // mirrored x
  camera.fov = WALK_FOV; camera.updateProjectionMatrix();   // natural lens for first-person
  camera.rotation.set(0, Math.PI, 0, 'YXZ'); fp.enabled = true; $('fpHint').style.display = 'block'; if ($('legend')) $('legend').style.display = 'none';
  $('fpL1').classList.add('on'); $('fpL2').classList.remove('on');
}
function exitFP() { fp.enabled = false; dragging = false; orbit.enabled = true; camera.fov = ORBIT_FOV; camera.updateProjectionMatrix(); if (savedCam) { camera.position.copy(savedCam.p); orbit.target.copy(savedCam.t); } $('fpHint').style.display = 'none'; if ($('legend')) $('legend').style.display = ''; $('walk').checked = false; }
$('walk').onchange = e => e.target.checked ? enterFP() : exitFP();
$('fpL1').onclick = () => goLevel(0); $('fpL2').onclick = () => goLevel(1); $('fpExit').onclick = () => exitFP();
addEventListener('keydown', e => {
  if (!fp.enabled) return;
  if (e.code === 'Escape') exitFP();
  else if (e.code === 'KeyE') goLevel(1);
  else if (e.code === 'KeyQ') goLevel(0);
});

/* ============================ loop ============================ */
function resize() { renderer.setSize(innerWidth, innerHeight, false); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); composer?.setSize(innerWidth, innerHeight); }

/* ============================ ambient occlusion (GTAO) ============================
   Soft contact shadows where walls meet floors and under furniture. Loaded via guarded
   dynamic import: if any postprocessing file is missing, composer stays null and the loop
   falls back to a plain render — the app never breaks, AO just won't be there. Toggleable. */
let composer = null, aoEnabled = true;
try {
  const [{ EffectComposer }, { RenderPass }, { GTAOPass }, { OutputPass }] = await Promise.all([
    import('three/addons/postprocessing/EffectComposer.js'),
    import('three/addons/postprocessing/RenderPass.js'),
    import('three/addons/postprocessing/GTAOPass.js'),
    import('three/addons/postprocessing/OutputPass.js'),
  ]);
  composer = new EffectComposer(renderer);
  composer.setPixelRatio(Math.min(devicePixelRatio, 2));
  composer.setSize(innerWidth, innerHeight);
  composer.addPass(new RenderPass(scene, camera));
  const gtao = new GTAOPass(scene, camera, innerWidth, innerHeight);
  gtao.output = GTAOPass.OUTPUT.Default;
  // subtle — rooms are small (5 m), so a short radius keeps AO to corners/contacts, not whole walls
  gtao.updateGtaoMaterial({ radius: 0.4, distanceExponent: 1, thickness: 1, scale: 1,
    samples: 16, distanceFallOff: 1, screenSpaceRadius: false });
  gtao.updatePdMaterial({ lumaPhi: 10, depthPhi: 2, normalPhi: 3, radius: 4,
    radiusExponent: 1, rings: 2, samples: 16 });
  composer.addPass(gtao);
  composer.addPass(new OutputPass());   // tone-map + sRGB at the end (reads renderer exposure)
} catch (e) {
  console.warn('Ambient occlusion unavailable — rendering without it:', e);
  composer = null;
}
const aoBox = $('ao');
if (aoBox) { aoBox.disabled = !composer; aoBox.checked = !!composer; aoBox.onchange = e => aoEnabled = e.target.checked; }

addEventListener('resize', resize); resize();
initBuyList();   // Budget → Buy list drawer (hidden until the button is pressed)

const clock = new THREE.Clock();
function tick() {
  const dt = Math.min(clock.getDelta(), 0.05);
  if (fp.enabled && model) {
    vel.x -= vel.x * 10 * dt; vel.z -= vel.z * 10 * dt;
    const fwd = (keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0);
    const str = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0);
    vel.z -= fwd * 19 * dt; vel.x -= str * 19 * dt;
    const o = fp.getObject();
    const ox = o.position.x, oz = o.position.z, baseY = walkLevel * model.L.FH;
    fp.moveRight(-vel.x * dt); fp.moveForward(-vel.z * dt);   // candidate move (camera-local → world XZ)
    const dx = o.position.x - ox, dz = o.position.z - oz;
    o.position.x = ox; o.position.z = oz;                    // revert, then re-apply per axis if clear (wall slide)
    if (axisClear(ox, oz, baseY, 'x', dx)) o.position.x = ox + dx;
    if (axisClear(o.position.x, oz, baseY, 'z', dz)) o.position.z = oz + dz;
    o.position.y = 1.65 + walkLevel * model.L.FH;
    // backstop: never leave the building footprint even if a wall is missing
    o.position.x = THREE.MathUtils.clamp(o.position.x, -model.L.W / 2 + 0.35, model.L.W / 2 - 0.35);
    o.position.z = THREE.MathUtils.clamp(o.position.z, -model.L.center.cz + 0.5, model.L.zBL - model.L.center.cz - 0.5);
  } else if (!flying) orbit.update();
  if (model?.ceilFix) { const cy = camera.position.y; for (const c of model.ceilFix) c.o.visible = cy < c.y - 0.02; }
  sun.target.position.set(0, 1, 0);
  if (composer && aoEnabled) {
    try { composer.render(); }                 // never let an AO failure freeze the loop
    catch (e) { console.warn('AO render failed — disabling:', e); composer = null; renderer.render(scene, camera); }
  } else renderer.render(scene, camera);
  requestAnimationFrame(tick);
}

rebuild();
tick();
window.__scene = scene; window.__camera = camera; window.__orbit = orbit;
