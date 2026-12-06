// house.js — architectural shell, fully derived from a computed layout so the
// model can be rebuilt live when dimensions change. Units = metres.
import * as THREE from 'three';
import { box, mat, PAL } from './furniture.js';
import { buildFacade, facadeMaterials, worldUV } from './facade.js';

export const DEFAULTS = {
  W: 5.0,          // width
  carport: 4.5,    // carport / front depth
  enclosed: 4.9,   // enclosed ground-floor depth (living/dining/kitchen)
  backyardL: 6.41, // backyard depth, left
  backyardR: 5.73, // backyard depth, right  (slanted back wall)
  floorH: 3.0,     // floor-to-floor
  overhang: 1.6,   // how far Lantai 2 cantilevers over the carport
};
export const CONST = { T: 0.13, SLAB: 0.22, YARD_H: 2.6 };

export function computeLayout(p = {}, version = 'default') {
  const P = { ...DEFAULTS, ...p };
  const W = P.W;
  const zCar = P.carport;
  const zEnc = P.carport + P.enclosed;
  const zF2 = Math.max(0.6, P.carport - P.overhang);
  const zBL = zEnc + P.backyardL;
  const zBR = zEnc + P.backyardR;
  const splitX = W * 0.668;
  const FH = P.floorH;
  const ph3 = version === 'phase3';
  // Phase 3 runs Lantai 2 back to the rear wall (straight, to the shorter right rear);
  // every other version keeps the short L2 that sits 80 cm back of the GF rear.
  const f2Back = ph3 ? zBR : zEnc + 0.8;
  // Lantai-2 depth program from the plan: master 3.23 m → 0.92 m landing → bedrooms (rest).
  const masterZ1 = zF2 + 3.23;
  const HALL = 0.92;                    // connecting landing depth = stair landing width
  const bedZ0 = masterZ1 + HALL;
  // Stair (from the plan + the handover video): a steel winder stair with dark wood treads
  // that wraps around ONE centre point in the 1.66 m strip behind the 0.98 m powder room.
  // Start at the back-left (from the dining side), climb toward the front along the open
  // left side, wind along the toilet wall, climb the right wall and arrive at the top onto the
  // landing. ST = the stair box; (cx, cz) = the fan centre = the landing's front-right corner.
  const TOIL = 0.98;
  const stZ0 = zCar + TOIL;
  const ST = { x0: splitX, x1: W, z0: stZ0, z1: bedZ0, cx: splitX + 0.76, cz: masterZ1 };
  const rooms = {
    living:  { x0: 0, x1: splitX, z0: zCar, z1: zCar + P.enclosed * 0.51 },
    dining:  { x0: 0, x1: splitX, z0: zCar + P.enclosed * 0.51, z1: zEnc },
    toilet:  { x0: splitX, x1: W, z0: zCar, z1: stZ0 },
    kitchen: { x0: splitX, x1: W, z0: bedZ0, z1: zEnc },
    master:  { x0: 0, x1: W * 0.8, z0: zF2, z1: masterZ1 },        // (its back-right corner is the stairwell)
    wc1:     { x0: W * 0.8, x1: W, z0: zF2, z1: stZ0 },            // ensuite, ends at the stairwell
    wc2:     { x0: 0, x1: 1.5, z0: masterZ1, z1: bedZ0 },
    hall:    { x0: 1.5, x1: ST.cx, z0: masterZ1, z1: bedZ0 },      // landing — stair arrives at its right edge
  };
  if (ph3) {
    // full second storey: two equal bedrooms stacked on the LEFT, one big OPEN sharing/play
    // area down the RIGHT (full depth); the rear of the play (over the Taman) is a glass floor
    const bX = W * 0.48, midZ = (bedZ0 + f2Back) / 2;
    rooms.bed3  = { x0: 0,  x1: bX, z0: bedZ0, z1: midZ };     // kamar bayi (left-front)
    rooms.bed2  = { x0: 0,  x1: bX, z0: midZ,  z1: f2Back };   // gym & kerja (left-back)
    rooms.play  = { x0: bX, x1: W,  z0: bedZ0, z1: f2Back };   // open sharing / play (right, full depth)
    rooms.glass = { x0: 2.6, x1: W, z0: 12.5,  z1: f2Back };   // glass-floor lounge over the Taman (part of the play)
  } else {
    rooms.bed2 = { x0: 0, x1: W * 0.628, z0: bedZ0, z1: f2Back };
    rooms.bed3 = { x0: W * 0.628, x1: W, z0: bedZ0, z1: f2Back };
  }
  return {
    P, W, zCar, zEnc, zF2, zBL, zBR, splitX, FH, ST, f2Back,
    center: { cx: W / 2, cz: zBL / 2 },
    rooms,
  };
}

/* ---------------------------------------------------------- wall builder */
const { T, SLAB, YARD_H } = CONST;
const glassMat = () => new THREE.MeshPhysicalMaterial({
  color: 0xdff0f5, roughness: 0.04, metalness: 0, transparent: true, opacity: 0.26,
  side: THREE.DoubleSide, envMapIntensity: 1.4,
});
const frameMat = mat(0x2c3034, { metal: 0.6, rough: 0.4 });

function wall(group, axis, fixed, a, b, y0, height, openings = [], material) {
  const wm = material || mat(PAL.wallWhite, { rough: 0.95 });
  const place = (lo, hi, yLo, yHi) => {
    if (hi - lo < 0.002 || yHi - yLo < 0.002) return;
    const len = hi - lo, h = yHi - yLo, mid = (lo + hi) / 2, ym = (yLo + yHi) / 2;
    // world-scale UVs so plaster/noise textures keep a constant size on every segment;
    // `material` may be an array (per-face: [px, nx, py, ny, pz, nz]) for two-sided walls
    const pos = axis === 'x' ? [mid, ym, fixed] : [fixed, ym, mid];
    const geo = worldUV(axis === 'x' ? new THREE.BoxGeometry(len, h, T) : new THREE.BoxGeometry(T, h, len), ...pos);
    const seg = new THREE.Mesh(geo, wm); seg.position.set(...pos); seg.castShadow = seg.receiveShadow = true;
    seg.userData.collide = true;   // solid wall segment — blocks the walker (doorway gaps stay open)
    group.add(seg);
  };
  // clamp openings into the wall span; drop degenerate ones
  const ops = openings.map(o => ({ ...o, from: Math.max(a + 0.18, o.from), to: Math.min(b - 0.18, o.to) }))
    .filter(o => o.to - o.from > 0.35).sort((p, q) => p.from - q.from);
  let cur = a;
  for (const op of ops) {
    place(cur, op.from, y0, y0 + height);
    if (op.sill > 0) place(op.from, op.to, y0, y0 + op.sill);
    if (op.head < height) place(op.from, op.to, y0 + op.head, y0 + height);
    if (op.kind === 'window') {
      const len = op.to - op.from, h = op.head - op.sill, mid = (op.from + op.to) / 2, ym = y0 + (op.sill + op.head) / 2;
      group.add(axis === 'x' ? box(len - 0.07, h - 0.07, 0.025, glassMat(), { pos: [mid, ym, fixed], cast: false })
                             : box(0.025, h - 0.07, len - 0.07, glassMat(), { pos: [fixed, ym, mid], cast: false }));
      const bw = 0.05, f = (w_, h_, d_, x_, y_, z_) => group.add(box(w_, h_, d_, frameMat, { pos: [x_, y_, z_], cast: false }));
      // `panes` (default 2) splits the window into equal panes with vertical mullions
      const panes = Math.max(1, op.panes || 2), mw = panes > 2 ? bw * 0.9 : bw * 0.6;
      const mulls = Array.from({ length: panes - 1 }, (_, i) => op.from + len * (i + 1) / panes);
      if (axis === 'x') { f(len, bw, 0.07, mid, y0 + op.sill + bw / 2, fixed); f(len, bw, 0.07, mid, y0 + op.head - bw / 2, fixed); f(bw, h, 0.07, op.from + bw / 2, ym, fixed); f(bw, h, 0.07, op.to - bw / 2, ym, fixed); mulls.forEach(m => f(mw, h, 0.07, m, ym, fixed)); }
      else { f(0.07, bw, len, fixed, y0 + op.sill + bw / 2, mid); f(0.07, bw, len, fixed, y0 + op.head - bw / 2, mid); f(0.07, h, bw, fixed, ym, op.from + bw / 2); f(0.07, h, bw, fixed, ym, op.to - bw / 2); mulls.forEach(m => f(0.07, h, mw, fixed, ym, m)); }
    } else if (op.kind === 'door') {
      const len = op.to - op.from, mid = (op.from + op.to) / 2, dh = op.head, leaf = mat(PAL.woodMid, { rough: 0.6 });
      group.add(axis === 'x' ? box(len - 0.06, dh - 0.04, 0.04, leaf, { pos: [mid, y0 + dh / 2, fixed] })
                             : box(0.04, dh - 0.04, len - 0.06, leaf, { pos: [fixed, y0 + dh / 2, mid] }));
    }
    cur = op.to;
  }
  place(cur, b, y0, y0 + height);
}

function slab(group, x0, x1, z0, z1, yTop, material) {
  if (x1 - x0 < 0.05 || z1 - z0 < 0.05) return;
  group.add(box(x1 - x0, SLAB, z1 - z0, material || mat(PAL.concrete, { rough: 0.9 }),
    { pos: [(x0 + x1) / 2, yTop - SLAB / 2, (z0 + z1) / 2], cast: false }));
}
function finishFloor(group, x0, x1, z0, z1, y, texture, color = 0xffffff) {
  if (x1 - x0 < 0.05 || z1 - z0 < 0.05) return;
  let map = null;
  if (texture) { map = texture.clone(); map.needsUpdate = true; map.repeat.set(x1 - x0, z1 - z0); }
  const m = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, z1 - z0),
    new THREE.MeshStandardMaterial({ map, color, roughness: 0.7, metalness: 0 }));
  m.rotation.x = -Math.PI / 2; m.position.set((x0 + x1) / 2, y + 0.01, (z0 + z1) / 2); m.receiveShadow = true;
  group.add(m);
}
function ceiling(group, x0, x1, z0, z1, y) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, z1 - z0), mat(0xf3f0ea, { rough: 1 }));
  m.rotation.x = Math.PI / 2; m.position.set((x0 + x1) / 2, y, (z0 + z1) / 2); m.receiveShadow = true;
  group.add(m);
}

/* ------------------------------------------------- winder stair (plan + video) */
// Treads fan out from one centre point C (= the landing's front-right corner) and are clipped
// by the stair box, so every tread is a polygon: C -> where its front ray meets the box -> any
// box corners it wraps -> where its back ray meets the box. 11 treads + the landing = 12 risers
// of 0.25 m (plan: "+0.25"). Open steel frame like the real stair (white square tube, dark
// treads); the treads over the right side are closed underneath as a custom storage cabinet,
// entirely under the stair, with a pair of doors facing the kitchen; the 0.6 m in front of them is under the stair.
function buildWinderStair(group, L, FH) {
  const S = L.ST, C = { x: S.cx, z: S.cz };
  const R = { x0: S.x0, x1: S.x1 - T / 2, z0: S.z0 + T / 2, z1: S.z1 };
  const N = 11, rise = FH / (N + 1), TH = 0.04;
  const A0 = THREE.MathUtils.degToRad(125), A1 = THREE.MathUtils.degToRad(450), step = (A1 - A0) / N;
  const steel = mat(0xf2f2f0, { rough: 0.45, metal: 0.3 });
  const wood = mat(0x4a2c22, { rough: 0.55 });
  const board = mat(0xeeece6, { rough: 0.9 });
  const hit = a => {
    const dx = Math.cos(a), dz = Math.sin(a); let t = Infinity;
    if (dx > 1e-6) t = Math.min(t, (R.x1 - C.x) / dx); if (dx < -1e-6) t = Math.min(t, (R.x0 - C.x) / dx);
    if (dz > 1e-6) t = Math.min(t, (R.z1 - C.z) / dz); if (dz < -1e-6) t = Math.min(t, (R.z0 - C.z) / dz);
    return { x: C.x + dx * t, z: C.z + dz * t };
  };
  const corners = [[R.x0, R.z0], [R.x1, R.z0], [R.x1, R.z1], [R.x0, R.z1]].map(([x, z]) => ({ x, z, a: Math.atan2(z - C.z, x - C.x) }));
  const outline = (a, b) => {           // boundary points from angle a to b (a < b, unwrapped)
    const pts = [hit(a)];
    const cs = [];
    corners.forEach(c => { let ca = c.a; while (ca < a) ca += Math.PI * 2; if (ca < b) cs.push({ ...c, a: ca }); });
    cs.sort((p, q) => p.a - q.a).forEach(c => pts.push({ x: c.x, z: c.z }));
    pts.push(hit(b)); return pts;
  };
  const prism = (pts, y0, y1, m) => {   // vertical prism over a plan polygon (x, z)
    const sh = new THREE.Shape(); sh.moveTo(pts[0].x, -pts[0].z); pts.slice(1).forEach(p => sh.lineTo(p.x, -p.z)); sh.closePath();
    const me = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: y1 - y0, bevelEnabled: false }), m);
    me.rotation.x = -Math.PI / 2; me.position.y = y0; me.castShadow = me.receiveShadow = true; group.add(me); return me;
  };
  const tube = (p, q, y, s = 0.04) => {  // horizontal steel tube between two plan points
    const len = Math.hypot(q.x - p.x, q.z - p.z); if (len < 0.02) return;
    const m = box(len, s, s, steel, { pos: [(p.x + q.x) / 2, y, (p.z + q.z) / 2] });
    m.rotation.y = -Math.atan2(q.z - p.z, q.x - p.x); group.add(m);
  };
  const CAB_Z = R.z1 - 0.6;
  const clipZ = (pts, zc) => {          // keep the part of a plan polygon with z <= zc
    const out = [];
    for (let i = 0; i < pts.length; i++) {
      const p = pts[i], q = pts[(i + 1) % pts.length], pin = p.z <= zc, qin = q.z <= zc;
      if (pin) out.push(p);
      if (pin !== qin) { const t = (zc - p.z) / (q.z - p.z); out.push({ x: p.x + (q.x - p.x) * t, z: zc }); }
    }
    return out;
  };
  const post = (p, y0, y1, s = 0.04) => { if (y1 - y0 > 0.01) group.add(box(s, y1 - y0, s, steel, { pos: [p.x, (y0 + y1) / 2, p.z] })); };

  for (let k = 0; k < N; k++) {
    const a = A0 + k * step, b = a + step, top = (k + 1) * rise;
    const out = outline(a, b), poly = [C, ...out];
    prism(poly, top - TH, top, wood);                                        // tread
    tube(C, out[0], top - TH - 0.02);                                         // nosing frame
    for (let i = 0; i < out.length - 1; i++) tube(out[i], out[i + 1], top - TH - 0.02);   // outer frame
    post(out[0], k * rise, top - TH);                                         // zig-zag stringer post
    // under-stair storage: close the treads over the right side down to the floor, but only
    // up to CAB_Z: the last 0.6 m under the top treads stays open (still ~2.1 m headroom) as
    // the space in front of the cabinet doors, so the kitchen keeps its full length
    if (a >= THREE.MathUtils.degToRad(270)) {
      const cp = clipZ(poly, CAB_Z);
      if (cp.length >= 3) { const blk = prism(cp, 0, top - TH - 0.045, board); blk.userData.collide = true; }
    }
  }
  post(C, 0, FH + 0.95, 0.06);                                                // centre newel

  // storage door: a pair of narrow doors on the cabinet's kitchen-side face (CAB_Z, 0.6 m in
  // from the back of the stair), facing the fridge; each leaf swings < 0.4 m
  const dx0 = C.x + 0.1, dx1 = R.x1 - 0.06, dzf = CAB_Z + 0.02, dm = (dx0 + dx1) / 2;
  const leaf = mat(0xd9cdb8, { rough: 0.6 }), knob = mat(0x2b2d30, { metal: 0.5 });
  group.add(box(dm - dx0 - 0.005, 2.0, 0.03, leaf, { pos: [(dx0 + dm) / 2, 1.02, dzf] }));
  group.add(box(dx1 - dm - 0.005, 2.0, 0.03, leaf, { pos: [(dm + dx1) / 2, 1.02, dzf] }));
  [dm - 0.05, dm + 0.05].forEach(x => group.add(box(0.025, 0.14, 0.025, knob, { pos: [x, 1.02, dzf + 0.03] })));

  // handrails on the open edges: down the left side (to the living/dining) and along the back
  // over the kitchen. Rail = 0.9 m above the tread at each frame post, with balusters.
  const railAt = (pts) => {
    for (let i = 0; i < pts.length; i++) {
      post(pts[i], pts[i].y - 0.9, pts[i].y, 0.03);
      if (i) {
        const p = pts[i - 1], q = pts[i], len = Math.hypot(q.x - p.x, q.y - p.y, q.z - p.z);
        const m = box(len, 0.045, 0.045, steel, { pos: [(p.x + q.x) / 2, (p.y + q.y) / 2, (p.z + q.z) / 2] });
        const dir = new THREE.Vector3(q.x - p.x, q.y - p.y, q.z - p.z).normalize();
        m.quaternion.setFromUnitVectors(new THREE.Vector3(1, 0, 0), dir); group.add(m);
      }
    }
  };
  const edgePts = (onEdge) => {
    const pts = [];
    for (let k = 0; k < N; k++) {
      const a = A0 + k * step, top = (k + 1) * rise;
      outline(a, a + step).forEach(p => { if (onEdge(p)) pts.push({ x: p.x, z: p.z, y: top + 0.9 }); });
    }
    return pts;
  };
  const left = edgePts(p => Math.abs(p.x - R.x0) < 1e-3).sort((p, q) => q.z - p.z);
  railAt(left);
  const back = edgePts(p => Math.abs(p.z - R.z1) < 1e-3 && p.x > C.x + 0.05).sort((p, q) => q.x - p.x);
  railAt([...back, { x: C.x + 0.06, z: R.z1, y: FH + 0.9 }]);
  // Lantai 2 guard along the landing's front edge (well in front of it, over the first steps)
  railAt([{ x: R.x0 + 0.05, z: C.z + 0.03, y: FH + 0.95 }, { x: C.x, z: C.z + 0.03, y: FH + 0.95 }]);
  for (let x = R.x0 + 0.2; x < C.x - 0.05; x += 0.14) post({ x, z: C.z + 0.03 }, FH, FH + 0.95, 0.02);
}

export function buildHouse(textures = {}, L, version = 'default') {
  L = L || computeLayout();
  const TEX = textures;
  const { W, zCar, zEnc, zF2, zBL, zBR, splitX, FH, ST, f2Back } = L;
  const X0 = 0, X1 = W;
  // Phase 2 breaks the rear wall and pushes the dining/kitchen ~1.5 m into the
  // backyard (open-plan). gfBack = the conditioned ground floor's new rear line.
  const ph3 = version === 'phase3';
  const ph2 = version === 'phase2' || ph3;   // Phase 3 reuses the Phase 2 ground floor (annex)
  const gfBack = ph2 ? zEnc + 1.5 : zEnc;
  // Default + Phase 1: the backyard gets a roof (flush with the Lantai 2 floor); Lantai 2 unchanged
  const yardRoof = version === 'default' || version === 'gym';
  const groups = { structure: new THREE.Group(), wallsExt: new THREE.Group(), roof: new THREE.Group(), grounds: new THREE.Group() };

  const extMat = mat(PAL.wallWhite, { rough: 0.95 }); if (TEX.wall) extMat.map = TEX.wall;
  const intMat = mat(0xeae3d6, { rough: 0.95 });
  // street facade (from the photo of the real house): cream/taupe outside, plain wall inside.
  // BoxGeometry face order is [px, nx, py, ny, pz, nz]; the street side of an x-wall is -z (nz).
  const FM = facadeMaterials(TEX);
  const frontMat = [FM.cream, FM.cream, FM.cream, FM.cream, extMat, FM.cream];

  /* lot + grass */
  const lotMat = new THREE.MeshStandardMaterial({ map: TEX.grass || null, color: 0x84a05a, roughness: 1 });
  if (TEX.grass) TEX.grass.repeat.set(16, 24);
  const lot = new THREE.Mesh(new THREE.PlaneGeometry(28, Math.max(40, zBL + 12)), lotMat);
  lot.rotation.x = -Math.PI / 2; lot.position.set(W / 2, -0.03, zBL / 2); lot.receiveShadow = true;
  groups.grounds.add(lot);

  /* slabs */
  slab(groups.structure, X0, X1, 0, gfBack, 0.0, mat(0xb6b3ab, { rough: 0.9 }));
  if (ph2) {
    // Phase 2 renovated backyard. LEFT column = kamar → shower → gudang (very back, same
    // width as kamar/shower). RIGHT = laundry (kept) + an open Taman that runs to the very back.
    const bedR = 2.6, kmrB = 13.4, shB = 14.4, lndR = 3.6, wetB = 12.5;
    finishFloor(groups.grounds, X0, bedR, gfBack, kmrB, 0.0, TEX.wood);        // kamar
    finishFloor(groups.grounds, X0, bedR, kmrB, shB, 0.0, TEX.tileBath);       // shower
    finishFloor(groups.grounds, X0, bedR, shB, zBL, 0.0, TEX.tile);            // gudang (deepest, left)
    finishFloor(groups.grounds, lndR, X1, gfBack, wetB, 0.0, TEX.tile);        // laundry (kept)
    finishFloor(groups.grounds, bedR, lndR, gfBack, wetB, 0.0, TEX.paving);    // garden strip beside laundry
    finishFloor(groups.grounds, bedR, X1, wetB, wetB + 1.0, 0.0, TEX.paving);  // garden patio behind laundry
    finishFloor(groups.grounds, bedR, X1, wetB + 1.0, zBR, 0.0, TEX.grass);    // garden lawn to the back
    finishFloor(groups.grounds, bedR, 3.8, zBR, zBL, 0.0, TEX.grass);          // garden, deeper-left
  } else if (yardRoof) {
    // as built (photo): dark-grey 60 cm matte floor tiles over the whole yard, cut to the
    // slanted back wall, with a stainless floor drain in the back-right corner
    const sh = new THREE.Shape();
    sh.moveTo(X0, -zEnc); sh.lineTo(X1, -zEnc); sh.lineTo(X1, -zBR); sh.lineTo(X0, -zBL); sh.closePath();
    const map = TEX.yardTile || null;
    const fl = new THREE.Mesh(new THREE.ShapeGeometry(sh), new THREE.MeshStandardMaterial({ map, color: 0xffffff, roughness: 0.75 }));
    fl.rotation.x = -Math.PI / 2; fl.position.y = 0.01; fl.receiveShadow = true;
    groups.grounds.add(fl);
    // drainage: a stainless floor drain between the washer and the hand-wash sink (washer
    // hose + splashes); the long slot drain under the open strip is added with the roof below
    groups.grounds.add(box(0.12, 0.006, 0.12, mat(0xb8bdc2, { metal: 0.8, rough: 0.3 }), { pos: [X1 - 0.85, 0.013, zEnc + 0.065 + 0.5], cast: false }));
  } else {
    // dry tropical garden: cemented yard with pebble planting beds along the two side walls
    finishFloor(groups.grounds, X0, X1, zEnc, zBL, 0.0, TEX.cement);              // cement base
    finishFloor(groups.grounds, X0, 0.9, zEnc + 2.5, zBL, 0.0, TEX.pebbles);      // left planting bed
    finishFloor(groups.grounds, X1 - 0.9, X1, zEnc + 2.5, zBR, 0.0, TEX.pebbles); // right planting bed
  }
  const f2m = mat(0xcaa46f, { rough: 0.85 });
  // Lantai 2 floor = everything except the stairwell. The well is the stair box minus the
  // landing's right part (x splitX..cx over the first steps), so it's built from 4 rectangles.
  const f2Pieces = zBack => [
    [X0, X1, zF2, ST.z0],                 // front band (master + KM/WC 1)
    [X0, ST.x0, ST.z0, zBack],            // left of the stair
    [ST.x0, ST.cx, ST.cz, ST.z1],         // landing over the first steps
    [ST.x0, X1, ST.z1, zBack],            // behind the stair (bedrooms)
  ];
  if (ph3) {
    // full L2 slab to the rear, but leave the glass-floor room (over the Taman) open in the slab
    const gr = L.rooms.glass, rz = gr.z0;
    f2Pieces(rz).forEach(([a, b, c, d]) => slab(groups.structure, a, b, c, d, FH, f2m));
    slab(groups.structure, X0, gr.x0, rz, f2Back, FH, f2m);           // left-of-glass back floor (gym + play, solid)
  } else {
    f2Pieces(f2Back).forEach(([a, b, c, d]) => slab(groups.structure, a, b, c, d, FH, f2m));
  }
  slab(groups.roof, X0, X1, zF2, f2Back, 2 * FH, mat(0xd6d2c8, { rough: 0.9 }));

  /* finishes */
  // ground floor: light warm-grey tiles throughout, as handed over (Phase 3 keeps its old finishes)
  finishFloor(groups.structure, X0, splitX, zCar, gfBack, 0, ph3 ? TEX.wood : (TEX.floorTile || TEX.tile));
  finishFloor(groups.structure, splitX, X1, zCar, gfBack, 0, ph3 ? TEX.tile : (TEX.floorTile || TEX.tile));
  // the extension reaches 1.5 m back; its rear 0.7 m sticks out past the L2 floor → roof it at FH
  if (ph2) slab(groups.structure, X0, X1, f2Back, gfBack, FH, mat(0xcaa46f, { rough: 0.85 }));
  if (ph3) {
    const gr = L.rooms.glass, rz = gr.z0;
    f2Pieces(rz).forEach(([a, b, c, d]) => finishFloor(groups.structure, a, b, c, d, FH, TEX.wood));
    finishFloor(groups.structure, X0, gr.x0, rz, f2Back, FH, TEX.wood);   // left-of-glass back floor
    // glass floor over the Taman — see-through to the garden, sealed so no one can fall
    groups.structure.add(box(gr.x1 - gr.x0 - 0.14, 0.04, gr.z1 - gr.z0 - 0.14, glassMat(),
      { pos: [(gr.x0 + gr.x1) / 2, FH - 0.02, (gr.z0 + gr.z1) / 2], cast: false, receive: false }));
  } else {
    f2Pieces(f2Back).forEach(([a, b, c, d]) => finishFloor(groups.structure, a, b, c, d, FH, TEX.wood));
  }
  finishFloor(groups.structure, L.rooms.wc1.x0, X1, L.rooms.wc1.z0, L.rooms.wc1.z1, FH, TEX.tileBath);
  finishFloor(groups.structure, L.rooms.wc2.x0, L.rooms.wc2.x1, L.rooms.wc2.z0, L.rooms.wc2.z1, FH, TEX.tileBath);
  finishFloor(groups.grounds, X0, X1, 0, zCar, 0, TEX.carport || TEX.paving);   // grooved concrete carport
  // ground-floor ceiling, open over the stairwell
  [[X0, X1, zCar, ST.z0], [X0, ST.x0, ST.z0, gfBack], [ST.x0, ST.cx, ST.cz, ST.z1], [ST.x0, X1, ST.z1, gfBack]]
    .forEach(([a, b, c, d]) => ceiling(groups.structure, a, b, c, d, FH - SLAB - 0.005));   // under the slab, not inside it
  ceiling(groups.structure, X0, X1, zF2, f2Back, 2 * FH - SLAB - 0.005);

  /* ===== GROUND walls ===== */
  // openings only — frames, glass and the door leaf are built by facade.js
  wall(groups.wallsExt, 'x', zCar, X0, X1, 0, FH, [
    { from: 0.85, to: 2.3, sill: 0.95, head: 2.45 },   // window (left, as seen from the street)
    { from: 2.5, to: 3.2, sill: 0, head: 2.4 },        // front door, right of the house-number pier
  ], frontMat);
  if (ph2) {
    // back wall pushed out to gfBack; doors dining→kamar, kitchen→taman (garden), kitchen→laundry
    wall(groups.wallsExt, 'x', gfBack, X0, X1, 0, FH, [
      { from: 0.7, to: 1.5, sill: 0, head: 2.1, kind: 'door' },
      { from: 2.75, to: 3.45, sill: 0, head: 2.1, kind: 'door' },
      { from: 3.9, to: 4.6, sill: 0, head: 2.1, kind: 'door' },
    ], extMat);
  } else {
    wall(groups.wallsExt, 'x', zEnc, X0, X1, 0, FH, [
      { from: 0.7, to: 1.6, sill: 0, head: 2.2, kind: 'door' },       // backyard door on the left (swapped)
      // as built (photo): a black-framed window of 4 equal panes (sill ~1.1 m, head ~2.5 m).
      // It stops at x 4.0, clear of the kitchen counter on the right wall (x 4.36-4.96),
      // so the counter never runs into the window.
      { from: 2.0, to: 4.0, sill: 1.1, head: 2.5, kind: 'window', panes: 4 },
    ], extMat);
  }
  // side walls are solid — windows only on front & back faces (extended to gfBack in Phase 2)
  wall(groups.wallsExt, 'z', X0, zCar, gfBack, 0, FH, [], extMat);
  wall(groups.wallsExt, 'z', X1, zCar, gfBack, 0, FH, [], extMat);
  // partitions —
  // powder room (0.98 m deep, plan): door in the living|toilet partition at its back end,
  // next to the foot of the stair. Behind it the stair is open to the living/dining on its
  // left side; the old wall between stair and kitchen is gone (the under-stair storage closes it).
  wall(groups.structure, 'z', splitX, zCar, L.rooms.toilet.z1, 0, FH, [
    { from: zCar + 0.3, to: zCar + 0.9, sill: 0, head: 2.05, kind: 'door' },
  ], intMat);
  // toilet back wall (solid) — the stair winds along its far side
  wall(groups.structure, 'x', L.rooms.toilet.z1, splitX, X1, 0, FH, [], intMat);

  /* ===== FLOOR 2 walls ===== */
  const y2 = FH;
  wall(groups.wallsExt, 'x', zF2, X0, X1, y2, FH, [
    { from: 2.84, to: 3.9, sill: 0.08, head: 2.15 },   // floor-to-ceiling window (master)
    { from: 4.25, to: 4.7, sill: 0.75, head: 1.55 },   // narrow KM/WC 1 window
  ], frontMat);
  wall(groups.wallsExt, 'x', f2Back, X0, X1, y2, FH, [
    { from: 0.6, to: 2.2, sill: 0.9, head: 2.3, kind: 'window' },
    { from: W - 1.7, to: W - 0.4, sill: 0.9, head: 2.3, kind: 'window' },
  ], extMat);
  // side walls solid (windows only front & back); left/right extend to the deeper rear
  wall(groups.wallsExt, 'z', X0, zF2, f2Back, y2, FH, [], extMat);
  wall(groups.wallsExt, 'z', X1, zF2, f2Back, y2, FH, [], extMat);
  // F2 partitions — a central landing (where the stair arrives) with doors to
  // the master bedroom, KM/WC 2, bedroom 2 and bedroom 3. KM/WC 1 is the master ensuite.
  // bZ = the landing's rear edge (= bedZ0). Use bed3.z0, which equals bedZ0 in every version
  // (bed2.z0 differs in Phase 3, where bed2 is the rear bedroom — using it ran the KM/WC 2
  // wall back through the child bedroom).
  const mb = L.rooms.master, w2 = L.rooms.wc2, b3 = L.rooms.bed3, mZ = mb.z1, bZ = L.rooms.bed3.z0;
  // master ↔ ensuite (KM/WC 1); the ensuite stops at the stairwell (plan: 2.18 m deep)
  wall(groups.structure, 'z', mb.x1, zF2, ST.z0, y2, FH, [
    { from: zF2 + 0.7, to: zF2 + 1.3, sill: 0, head: 2.05, kind: 'door' },
  ], intMat);
  // master / KM-WC 1  ↔  stairwell: across the front of the well, then down its left side
  wall(groups.structure, 'x', ST.z0, ST.x0, X1, y2, FH, [], intMat);
  wall(groups.structure, 'z', ST.x0, ST.z0, mZ, y2, FH, [], intMat);
  // master rear wall to the landing (left of the well) — door from the landing into the master
  wall(groups.structure, 'x', mZ, X0, ST.x0, y2, FH, [
    { from: 2.0, to: 2.7, sill: 0, head: 2.1, kind: 'door' },
  ], intMat);
  // KM/WC 2 ↔ landing (wall span is only the 0.92 m landing depth — keep the door inside it)
  wall(groups.structure, 'z', w2.x1, mZ, bZ, y2, FH, [
    { from: mZ + 0.18, to: mZ + 0.78, sill: 0, head: 2.05, kind: 'door' },
  ], intMat);
  if (ph3) {
    // bedrooms (x0..bX) on the left, one OPEN play area (x>bX) on the right
    const bX = L.rooms.bed3.x1, bz0 = L.rooms.bed3.z0, midZ = L.rooms.bed2.z0;
    // bedroom fronts + KM/WC 2 back wall (encloses the toilet); the play stays open to the landing
    wall(groups.structure, 'x', bz0, X0, bX, y2, FH, [], intMat);
    // play | bedrooms — a door into each bedroom
    wall(groups.structure, 'z', bX, bz0, f2Back, y2, FH, [
      { from: bz0 + 1.2, to: bz0 + 1.9, sill: 0, head: 2.1, kind: 'door' },   // → kamar bayi
      { from: midZ + 1.2, to: midZ + 1.9, sill: 0, head: 2.1, kind: 'door' }, // → gym & kerja
    ], intMat);
    // kamar bayi ↔ gym divider (the play area itself has no internal walls)
    wall(groups.structure, 'x', midZ, X0, bX, y2, FH, [], intMat);
  } else {
    // landing rear wall (hall / wc2  ↔  bed 2 / bed 3) — doors into both bedrooms, both reached
    // from the landing strip left of the stair void
    wall(groups.structure, 'x', bZ, X0, X1, y2, FH, [
      { from: 1.85, to: 2.5, sill: 0, head: 2.1, kind: 'door' },    // → bedroom 2
      { from: 3.2, to: 3.68, sill: 0, head: 2.1, kind: 'door' },    // → bedroom 3
    ], intMat);
    // bedroom 2 ↔ bedroom 3 divider
    wall(groups.structure, 'z', b3.x0, bZ, f2Back, y2, FH, [], intMat);
  }

  /* ===== winder stair (steel frame + dark wood treads) + under-stair storage ===== */
  buildWinderStair(groups.structure, L, FH);

  /* ===== boundary / garden walls ===== */
  // backyard walls: plain white paint, as built (photo); warm plaster in the older versions
  const gmat = mat(yardRoof ? 0xf3f3f0 : PAL.wallWarm, { rough: 0.95 }); if (TEX.wall) gmat.map = TEX.wall;
  // (front-yard boundary — low wall + breeze-block panel — is built by facade.js)
  // Phase 3 backyard is two-storey, so its side + rear walls run full height to carry the L2
  // (raised to full storey height when the backyard is roofed, so the walls carry the roof)
  const ybh = (ph3 || yardRoof) ? FH : YARD_H, bwmat = ph3 ? extMat : gmat;
  wall(groups.wallsExt, 'z', X0, gfBack, zBL, 0, ybh, [], bwmat);
  wall(groups.wallsExt, 'z', X1, gfBack, zBR, 0, ybh, [], bwmat);
  const dx = W, dz = zBR - zBL, backLen = Math.hypot(dx, dz), backRot = -Math.atan2(dz, dx);
  // the roofed yard's back wall runs up to roof level too, so the ONLY openings are the void
  // + skylight bands in the roof along it (sun + air come straight down, not over the wall)
  const back = box(backLen, ybh, T, bwmat, { pos: [W / 2, ybh / 2, (zBL + zBR) / 2] });
  back.rotation.y = backRot; groups.wallsExt.add(back);

  /* ===== Default / Phase 1: roofed backyard ===== */
  if (yardRoof) {
    // The yard roof has THREE bands, front to back:
    //  1. solid concrete roof from the rear of Lantai 2 (top flush with the Lantai 2 floor),
    //  2. a 60 cm SKYLIGHT band (clear polycarbonate on a black aluminium frame): sun through,
    //     rain out — the jemuran rolls under it when nobody is home,
    //  3. the last 60 cm along the slanted back wall: an open VOID (sun, air AND rain), closed
    //     only by a security grille — the jemuran's spot when someone is home.
    // Lives in `structure` (not `roof`) so it shows in the default dollhouse view.
    const VOID = 0.6, SKY = 0.6, GAP = VOID + SKY;
    const sh = new THREE.Shape();
    sh.moveTo(X0, -f2Back); sh.lineTo(X1, -f2Back); sh.lineTo(X1, -(zBR - GAP)); sh.lineTo(X0, -(zBL - GAP)); sh.closePath();
    const rs = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: SLAB, bevelEnabled: false }), mat(0xd6d2c8, { rough: 0.9 }));
    rs.rotation.x = -Math.PI / 2;          // shape (x, -z) → floor plan; extrude → up
    rs.position.y = FH - SLAB; rs.castShadow = rs.receiveShadow = true;
    groups.structure.add(rs);

    // Bands in a frame that follows the slanted back wall (local x = along the wall, local
    // z = across the band, +z toward the wall). d0..d1 = distance from the back-wall centreline.
    const ang = -Math.atan2(zBR - zBL, X1 - X0), sLen = Math.hypot(X1 - X0, zBR - zBL) - T;
    const zMid = (zBL + zBR) / 2, cosA = Math.cos(ang);
    const band = (y, d0, d1) => { const g = new THREE.Group(); g.position.set((X0 + X1) / 2, y, zMid - (d0 + d1) / 2 * cosA); g.rotation.y = ang; groups.structure.add(g); g.dep = (d1 - d0) * cosA; return g; };
    const black = mat(0x1d1f22, { metal: 0.5, rough: 0.45 }), inox = mat(0xb8bdc2, { metal: 0.8, rough: 0.3 });
    // 2. skylight: clear polycarbonate, a slight fall toward the void, on a black aluminium frame
    const sk = band(FH - 0.01, VOID, GAP), skD = sk.dep;
    const poly = box(sLen, 0.012, skD, mat(0xe4f1f7, { rough: 0.12, metal: 0.05, opacity: 0.32, side: THREE.DoubleSide }), { pos: [0, 0.006, 0], cast: false, receive: false });
    poly.rotation.x = -0.05; sk.add(poly);
    [-skD / 2 + 0.02, skD / 2 - 0.02].forEach(z => sk.add(box(sLen, 0.05, 0.04, black, { pos: [0, -0.02, z] })));
    for (let x = -sLen / 2 + 0.02; x <= sLen / 2; x += sLen / 6) sk.add(box(0.04, 0.045, skD, black, { pos: [Math.min(x, sLen / 2 - 0.02), -0.02, 0] }));
    // drip edge / small gutter lip under the skylight's low edge (it sheds into the void)
    band(FH - 0.07, VOID, VOID + 0.03).add(box(sLen, 0.05, 0.03, black));
    // 3. open void: security grille (teralis) at roof level — sun, air and rain come through,
    // people and cats don't
    const gr = band(FH - 0.03, T / 2, VOID), gD = gr.dep;
    [-gD / 2 + 0.02, 0, gD / 2 - 0.02].forEach(z => gr.add(box(sLen, 0.04, 0.03, black, { pos: [0, 0, z] })));
    for (let x = -sLen / 2 + 0.06; x <= sLen / 2 - 0.05; x += 0.12) gr.add(box(0.016, 0.03, gD - 0.03, black, { pos: [x, 0, 0], cast: false }));
    // long stainless slot drain on the floor along the back wall (the void floor falls to it)
    const dr = band(0.012, T / 2, VOID), dD = dr.dep;
    dr.add(box(sLen - 0.2, 0.006, 0.1, inox, { pos: [0, 0, dD / 2 - 0.1], cast: false }));
    for (let x = -sLen / 2 + 0.15; x < sLen / 2 - 0.12; x += 0.05) dr.add(box(0.012, 0.008, 0.08, mat(0x55585c), { pos: [x, 0.001, dD / 2 - 0.1], cast: false }));
  }

  /* ===== Phase 2 backyard: left column (kamar/shower/gudang) + laundry + open Taman ===== */
  if (ph2) {
    const bedR = 2.6, kmrB = 13.4, shB = 14.4, lndR = 3.6, wetB = 12.5, gudB = 15.25;
    const h = ph3 ? FH : YARD_H;   // Phase 3: full-height annex (L2 floor is its ceiling)
    const door = (from, to) => ({ from, to, sill: 0, head: 2.05, kind: 'door' });
    // left column internal walls (stacked front→back: kamar, shower, gudang)
    wall(groups.structure, 'x', kmrB, X0, bedR, 0, h, [door(0.45, 1.05)], intMat);  // kamar | shower (ensuite door)
    wall(groups.structure, 'x', shB, X0, bedR, 0, h, [], intMat);                   // shower | gudang (solid)
    // column divider: left rooms | open Taman, with doors kamar→taman and gudang→taman
    wall(groups.structure, 'z', bedR, gfBack, gudB, 0, h, [door(11.4, 12.0), door(14.6, 15.1)], intMat);
    // laundry box (right-front): door to the Taman strip, solid at the back
    wall(groups.structure, 'z', lndR, gfBack, wetB, 0, h, [door(11.4, 12.0)], intMat); // laundry | taman strip
    wall(groups.structure, 'x', wetB, lndR, X1, 0, h, [], intMat);                     // laundry | taman back (solid)
    if (!ph3) {
      // single-storey annex roofs (Phase 2 only — in Phase 3 the L2 floor is the ceiling)
      const rmat = mat(0xd6d2c8, { rough: 0.9 });
      slab(groups.roof, X0, bedR, gfBack, zBL, h + SLAB, rmat);    // roof over the left column, to the rear wall
      slab(groups.roof, lndR, X1, gfBack, wetB, h + SLAB, rmat);   // roof over the laundry; Taman open
    }
  }

  /* ===== street facade + pitched roof (the real house front) ===== */
  // Lantai 2 is a true cantilever over the carport (no columns), as built.
  const lights = buildFacade(groups, L, FM, TEX, version);

  // centre on origin
  const { cx, cz } = L.center;
  Object.values(groups).forEach(g => { g.position.x -= cx; g.position.z -= cz; });
  return { groups, L, lights };
}
