// furniture.js — a small library of furniture & fixtures built from primitives.
// Every factory returns a THREE.Group whose local origin sits on the floor (y=0),
// centered on the footprint, so callers just set group.position.
import * as THREE from 'three';

/* ---------------------------------------------------------------- palette */
export const PAL = {
  wallWhite: 0xf4f1ea,
  wallWarm:  0xe9e2d4,
  floorWood: 0xb5895c,
  floorWood2:0x8a6440,
  floorTile: 0xe7e7e2,
  concrete:  0xcfcdc7,
  woodDark:  0x5a3d28,
  woodMid:   0x8a5a36,
  woodLight: 0xc9a673,
  fabricBlue:0x4a6075,
  fabricSage:0x7c8a6a,
  fabricSand:0xc9b79c,
  charcoal:  0x33373b,
  cream:     0xede6d8,
  green:     0x4f7a4a,
  greenDk:   0x355f33,
  steel:     0xb8bdc2,
  glass:     0x9fc3d6,
  black:     0x1c1d1f,
  gold:      0xc9a24a,
  terracotta:0xb1573a,
};

/* ------------------------------------------------------------- primitives */
export function mat(color, o = {}) {
  return new THREE.MeshStandardMaterial({
    color,
    roughness: o.rough ?? 0.85,
    metalness: o.metal ?? 0.0,
    transparent: o.opacity != null,
    opacity: o.opacity ?? 1,
    emissive: o.emissive ?? 0x000000,
    emissiveIntensity: o.emissiveIntensity ?? 1,
    side: o.side ?? THREE.FrontSide,
  });
}

export function box(w, h, d, color, o = {}) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), color.isMaterial ? color : mat(color, o));
  m.castShadow = o.cast ?? true;
  m.receiveShadow = o.receive ?? true;
  if (o.pos) m.position.set(o.pos[0], o.pos[1], o.pos[2]);
  return m;
}

export function cyl(rt, rb, h, color, o = {}) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, o.seg ?? 20), color.isMaterial ? color : mat(color, o));
  m.castShadow = o.cast ?? true;
  m.receiveShadow = o.receive ?? true;
  if (o.pos) m.position.set(o.pos[0], o.pos[1], o.pos[2]);
  return m;
}

function G(...children) { const g = new THREE.Group(); children.forEach(c => c && g.add(c)); return g; }
// mark a ceiling fixture (cove band, downlight, pendant): main.js hides it whenever the camera is
// above that ceiling (top / dollhouse views), so it never covers the room seen from above
function tagCeil(ceilY, g) { g.userData.ceilY = ceilY; return g; }

/* ------------------------------------------------------------------ rug */
export function rug(w, d, color) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), mat(color, { rough: 0.95 }));
  m.rotation.x = -Math.PI / 2;
  m.position.y = 0.012;
  m.receiveShadow = true;
  return G(m);
}

/* ----------------------------------------------------------------- sofa */
export function sofa(len = 2.2, color = PAL.fabricBlue, cushion = PAL.cream) {
  const g = G();
  const depth = 0.95, seatH = 0.42, armW = 0.18;
  g.add(box(len, 0.16, depth, color, { pos: [0, 0.20, 0], rough: 0.95 }));            // base
  g.add(box(len, 0.55, 0.18, color, { pos: [0, 0.50, -depth / 2 + 0.09], rough: 0.95 })); // back
  g.add(box(armW, 0.5, depth, color, { pos: [-len / 2 + armW / 2, 0.42, 0], rough: 0.95 }));
  g.add(box(armW, 0.5, depth, color, { pos: [len / 2 - armW / 2, 0.42, 0], rough: 0.95 }));
  const seats = Math.max(2, Math.round(len / 0.9));
  const sw = (len - armW * 2) / seats;
  for (let i = 0; i < seats; i++) {
    const x = -len / 2 + armW + sw * (i + 0.5);
    g.add(box(sw - 0.04, 0.16, depth - 0.22, cushion, { pos: [x, 0.36, 0.05], rough: 0.95 })); // cushion
    g.add(box(sw - 0.06, 0.36, 0.12, cushion, { pos: [x, 0.55, -depth / 2 + 0.2], rough: 0.95 })); // back pillow
  }
  // little feet
  [[-len/2+0.1,0.07,depth/2-0.1],[len/2-0.1,0.07,depth/2-0.1],[-len/2+0.1,0.07,-depth/2+0.1],[len/2-0.1,0.07,-depth/2+0.1]]
    .forEach(p => g.add(cyl(0.03,0.03,0.14,PAL.woodDark,{pos:p,seg:8})));
  return g;
}

export function armchair(color = PAL.fabricSage) {
  const g = sofa(0.95, color);
  return g;
}

/* --------------------------------------------------------- coffee table */
export function coffeeTable() {
  const g = G();
  g.add(box(1.1, 0.06, 0.6, PAL.woodMid, { pos: [0, 0.42, 0] }));
  [[-0.5,0.21,-0.25],[0.5,0.21,-0.25],[-0.5,0.21,0.25],[0.5,0.21,0.25]]
    .forEach(p => g.add(box(0.06, 0.42, 0.06, PAL.woodDark, { pos: p })));
  return g;
}

/* ------------------------------------------------------ TV console + TV */
export function tvWall(w = 2.0) {
  const g = G();
  g.add(box(w, 0.4, 0.4, PAL.woodDark, { pos: [0, 0.25, 0] })); // console
  // TV
  const tv = box(1.4, 0.8, 0.05, PAL.black, { pos: [0, 1.35, -0.05], rough: 0.4 });
  g.add(tv);
  g.add(box(1.32, 0.72, 0.02, 0x0a1c2a, { pos: [0, 1.35, -0.02], rough: 0.2, emissive: 0x14324a, emissiveIntensity: 0.6 }));
  return g;
}

/* ------------------------------------------------- dining table + chairs */
export function diningSet(seats = 6) {
  const g = G();
  const len = seats >= 6 ? 1.9 : 1.3, w = 0.9, topH = 0.75;
  g.add(box(len, 0.06, w, PAL.woodMid, { pos: [0, topH, 0] }));
  [[-len/2+0.12,topH/2,-w/2+0.12],[len/2-0.12,topH/2,-w/2+0.12],[-len/2+0.12,topH/2,w/2-0.12],[len/2-0.12,topH/2,w/2-0.12]]
    .forEach(p => g.add(box(0.07, topH, 0.07, PAL.woodDark, { pos: p })));
  const perSide = Math.ceil(seats / 2);
  for (let s = 0; s < perSide; s++) {
    const x = -len / 2 + (len / (perSide)) * (s + 0.5);
    [1, -1].forEach(dir => {
      if (s * 2 + (dir < 0 ? 1 : 0) >= seats && perSide * 2 > seats && dir < 0) return;
      const ch = chair();
      ch.position.set(x, 0, dir * (w / 2 + 0.28));
      ch.rotation.y = dir > 0 ? Math.PI : 0;
      g.add(ch);
    });
  }
  return g;
}

export function chair(color = PAL.woodLight) {
  const g = G();
  g.add(box(0.42, 0.05, 0.42, color, { pos: [0, 0.46, 0] }));         // seat
  g.add(box(0.42, 0.42, 0.05, color, { pos: [0, 0.68, -0.18] }));     // back
  [[-0.18,0.23,-0.18],[0.18,0.23,-0.18],[-0.18,0.23,0.18],[0.18,0.23,0.18]]
    .forEach(p => g.add(box(0.04, 0.46, 0.04, PAL.woodDark, { pos: p })));
  return g;
}

// Round pedestal dining table + chairs — saves space vs a rectangular table.
export function roundDiningSet(seats = 4, r = 0.6) {
  const g = G();
  const topH = 0.75;
  g.add(cyl(r, r, 0.05, mat(PAL.woodMid, { rough: 0.6 }), { pos: [0, topH, 0], seg: 28 }));        // round top
  g.add(cyl(0.07, 0.09, topH - 0.05, mat(PAL.woodDark), { pos: [0, (topH - 0.05) / 2, 0], seg: 12 })); // pedestal
  g.add(cyl(0.28, 0.28, 0.04, mat(PAL.woodDark), { pos: [0, 0.02, 0], seg: 20 }));                  // base foot
  for (let i = 0; i < seats; i++) {
    const a = (i / seats) * Math.PI * 2;
    const ch = chair();
    ch.position.set(Math.cos(a) * (r + 0.32), 0, Math.sin(a) * (r + 0.32));
    ch.rotation.y = Math.atan2(-Math.cos(a), -Math.sin(a));   // face the centre
    g.add(ch);
  }
  return g;
}

/* -------------------------------------------------------------- kitchen */
// L-shaped run along -x wall and back +z wall. Returns group anchored at corner.
export function kitchen() {
  const g = G();
  const ctH = 0.9, ctD = 0.6;
  const counterMat = mat(0x2c2f33, { rough: 0.5 });   // dark stone top
  const cabMat = mat(0xdfd8c8, { rough: 0.7 });        // cabinet doors
  // run A: length 3 along z
  const aLen = 3.0;
  g.add(box(ctD, 0.05, aLen, counterMat, { pos: [0, ctH, aLen / 2] }));
  g.add(box(ctD - 0.04, ctH - 0.05, aLen - 0.02, cabMat, { pos: [0, (ctH - 0.05) / 2, aLen / 2] }));
  // run B: length 1.6 along x
  const bLen = 1.8;
  g.add(box(bLen, 0.05, ctD, counterMat, { pos: [bLen / 2 + ctD / 2 - 0.001, ctH, ctD / 2] }));
  g.add(box(bLen, ctH - 0.05, ctD - 0.04, cabMat, { pos: [bLen / 2 + ctD / 2, (ctH - 0.05) / 2, ctD / 2] }));
  // sink
  g.add(box(0.5, 0.06, 0.4, PAL.steel, { pos: [0, ctH + 0.005, 1.0], rough: 0.3, metal: 0.8 }));
  g.add(box(0.46, 0.12, 0.36, 0x111316, { pos: [0, ctH - 0.04, 1.0] }));
  g.add(cyl(0.02, 0.02, 0.28, PAL.steel, { pos: [0.12, ctH + 0.16, 1.0], metal: 0.9, rough: 0.2 })); // faucet
  // stove
  g.add(box(0.55, 0.04, 0.5, 0x111316, { pos: [0, ctH + 0.02, 2.2], rough: 0.3 }));
  [[-0.12,2.08],[0.12,2.08],[-0.12,2.32],[0.12,2.32]].forEach(p =>
    g.add(cyl(0.07, 0.07, 0.02, 0x222428, { pos: [p[0], ctH + 0.05, p[1]], seg: 16 })));
  // range hood
  g.add(box(0.6, 0.25, 0.5, PAL.steel, { pos: [0, 1.95, 2.2], metal: 0.6, rough: 0.4 }));
  g.add(box(0.3, 0.45, 0.3, PAL.steel, { pos: [0, 2.3, 2.2], metal: 0.6, rough: 0.4 }));
  // upper cabinets along z run
  g.add(box(0.35, 0.7, aLen, cabMat, { pos: [-0.1, 1.95, aLen / 2] }));
  // backsplash
  g.add(box(0.02, 0.5, aLen, 0xeceae3, { pos: [-ctD / 2 + 0.01, ctH + 0.27, aLen / 2] }));
  return g;
}

// Linear kitchen run along local +X, depth 0.6, opening toward -Z (back at +Z, put against wall).
export function kitchenLinear(len = 2.4, { sinkAt = 0.35, stoveAt = 0.72, sinkW = 0.46, stoveW = 0.55 } = {}) {
  const g = G();
  const ctH = 0.9, ctD = 0.6;
  const counterMat = mat(0x2b2e33, { rough: 0.35, metal: 0.1 });
  const cabMat = mat(0xe7e1d3, { rough: 0.55 });
  g.add(box(len, ctH - 0.05, ctD - 0.04, cabMat, { pos: [0, (ctH - 0.05) / 2, 0.0] }));      // base cabinet
  g.add(box(len, 0.05, ctD, counterMat, { pos: [0, ctH, 0] }));                                // top
  g.add(box(len, 0.6, 0.32, cabMat, { pos: [0, 1.95, 0.14] }));                                // upper cabinets (back)
  g.add(box(len, 0.5, 0.02, mat(0xeceae3, { rough: 0.4 }), { pos: [0, ctH + 0.27, 0.29] }));   // backsplash
  // sink
  const sx = -len / 2 + sinkAt * len;
  g.add(box(sinkW, 0.05, 0.36, PAL.steel, { pos: [sx, ctH + 0.006, -0.03], metal: 0.85, rough: 0.25 }));
  g.add(box(sinkW - 0.06, 0.1, 0.3, 0x111316, { pos: [sx, ctH - 0.05, -0.03] }));
  g.add(cyl(0.018, 0.018, 0.26, PAL.steel, { pos: [sx, ctH + 0.15, 0.12], metal: 0.9, rough: 0.2 }));
  // stove
  const vx = -len / 2 + stoveAt * len;
  g.add(box(stoveW, 0.03, 0.5, 0x121417, { pos: [vx, ctH + 0.02, -0.02], rough: 0.25, metal: 0.2 }));
  [[-0.12, -0.12], [0.12, -0.12], [-0.12, 0.12], [0.12, 0.12]].forEach(p =>
    g.add(cyl(0.07, 0.07, 0.015, 0x26292d, { pos: [vx + p[0], ctH + 0.04, -0.02 + p[1]], seg: 16 })));
  g.add(box(stoveW + 0.05, 0.18, 0.42, PAL.steel, { pos: [vx, 1.62, 0.05], metal: 0.6, rough: 0.35 })); // hood
  return g;
}

export function washer() {
  const g = G();
  g.add(box(0.62, 0.85, 0.6, 0xeef0f2, { pos: [0, 0.42, 0], rough: 0.4, metal: 0.2 }));
  // round door on the FRONT face: cylinders are y-axis by default, so turn them to face +z
  const ring = cyl(0.18, 0.18, 0.03, 0x2a2c2f, { pos: [0, 0.5, 0.31], seg: 24, rough: 0.2 }); ring.rotation.x = Math.PI / 2; g.add(ring);
  const win = cyl(0.13, 0.13, 0.04, 0x6fa0c0, { pos: [0, 0.5, 0.32], seg: 24, rough: 0.05, metal: 0.3, opacity: 0.5 }); win.rotation.x = Math.PI / 2; g.add(win);
  return g;
}

export function fridge() {
  const g = G();
  g.add(box(0.7, 1.8, 0.7, 0xd7d9db, { pos: [0, 0.9, 0], metal: 0.5, rough: 0.35 }));
  g.add(box(0.04, 0.5, 0.04, 0x8a8d90, { pos: [0.3, 1.3, 0.36], metal: 0.7 }));
  g.add(box(0.04, 0.4, 0.04, 0x8a8d90, { pos: [0.3, 0.6, 0.36], metal: 0.7 }));
  return g;
}

/* ------------------------------------------------------------------ bed */
export function bed(w = 1.6, l = 2.0, color = PAL.fabricSand) {
  const g = G();
  g.add(box(w + 0.1, 0.3, l + 0.1, PAL.woodDark, { pos: [0, 0.2, 0] }));        // frame
  g.add(box(w, 0.22, l, PAL.cream, { pos: [0, 0.42, 0], rough: 0.95 }));        // mattress
  g.add(box(w, 0.12, l * 0.7, color, { pos: [0, 0.56, l * 0.12], rough: 0.97 }));// duvet
  g.add(box(w + 0.12, 0.9, 0.12, color, { pos: [0, 0.65, -l / 2 - 0.02], rough: 0.95 })); // headboard
  // pillows
  const pw = (w - 0.18) / 2;
  [-1, 1].forEach(s => g.add(box(pw, 0.14, 0.42, PAL.wallWhite, { pos: [s * (pw / 2 + 0.03), 0.6, -l / 2 + 0.34], rough: 0.97 })));
  return g;
}

export function nightstand(withLamp = true) {
  const g = G();
  g.add(box(0.45, 0.45, 0.4, PAL.woodMid, { pos: [0, 0.225, 0] }));
  if (withLamp) {
    g.add(cyl(0.03, 0.05, 0.28, PAL.woodDark, { pos: [0, 0.59, 0], seg: 10 }));
    g.add(cyl(0.12, 0.09, 0.16, 0xf2e4c0, { pos: [0, 0.78, 0], seg: 14, emissive: 0xffd9a0, emissiveIntensity: 0.5 }));
  }
  return g;
}

export function wardrobe(w = 1.6, h = 2.2) {
  const g = G();
  g.add(box(w, h, 0.6, PAL.woodLight, { pos: [0, h / 2, 0] }));
  for (let i = 0; i < Math.round(w / 0.5); i++) {
    const x = -w / 2 + (w / Math.round(w / 0.5)) * (i + 0.5);
    g.add(box(0.02, h - 0.1, 0.02, PAL.woodDark, { pos: [x + 0.18, h / 2, 0.31] }));
    g.add(box((w / Math.round(w/0.5)) - 0.03, h - 0.06, 0.01, 0x000000, { pos: [x, h/2, 0.301], opacity: 0.06 }));
  }
  return g;
}

export function desk() {
  const g = G();
  g.add(box(1.3, 0.05, 0.6, PAL.woodLight, { pos: [0, 0.74, 0] }));
  g.add(box(0.05, 0.74, 0.55, PAL.woodDark, { pos: [-0.6, 0.37, 0] }));
  g.add(box(0.45, 0.74, 0.55, PAL.woodMid, { pos: [0.42, 0.37, 0] })); // drawer block
  // monitor
  g.add(box(0.55, 0.34, 0.03, PAL.black, { pos: [0, 1.05, -0.18], rough: 0.3 }));
  g.add(box(0.5, 0.29, 0.01, 0x0a1c2a, { pos: [0, 1.05, -0.165], emissive: 0x16384f, emissiveIntensity: 0.5 }));
  g.add(cyl(0.06, 0.08, 0.12, 0x444, { pos: [0, 0.84, -0.18], seg: 12 }));
  return g;
}

export function officeChair(color = PAL.charcoal) {
  const g = G();
  g.add(cyl(0.03, 0.03, 0.46, 0x222, { pos: [0, 0.23, 0], seg: 10 }));
  g.add(box(0.46, 0.08, 0.46, color, { pos: [0, 0.48, 0], rough: 0.9 }));
  g.add(box(0.46, 0.5, 0.08, color, { pos: [0, 0.74, -0.2], rough: 0.9 }));
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    const leg = box(0.26, 0.04, 0.05, 0x222222, { pos: [Math.cos(a) * 0.16, 0.04, Math.sin(a) * 0.16] });
    leg.rotation.y = -a;
    g.add(leg);
  }
  return g;
}

export function bookshelf(w = 1.0, h = 1.9) {
  const g = G();
  g.add(box(w, h, 0.3, PAL.woodMid, { pos: [0, h / 2, 0] }));
  const shelves = 4;
  for (let s = 1; s < shelves; s++) {
    const y = (h / shelves) * s;
    g.add(box(w - 0.08, 0.03, 0.28, PAL.woodDark, { pos: [0, y, 0.01] }));
    // books
    let x = -w / 2 + 0.08;
    while (x < w / 2 - 0.12) {
      const bw = 0.03 + Math.abs(Math.sin(x * 53.1)) * 0.05;
      const bh = 0.18 + Math.abs(Math.cos(x * 31.7)) * 0.08;
      const col = [PAL.terracotta, PAL.fabricBlue, PAL.green, PAL.gold, PAL.charcoal, PAL.cream][Math.floor(Math.abs(Math.sin(x*97))*6)%6];
      g.add(box(bw, bh, 0.22, col, { pos: [x + bw / 2, y + bh / 2 + 0.015, 0.02] }));
      x += bw + 0.005;
    }
  }
  return g;
}

/* ------------------------------------------------------------- plants */
export function plant(h = 1.3) {
  const g = G();
  g.add(cyl(0.18, 0.14, 0.32, PAL.terracotta, { pos: [0, 0.16, 0], seg: 16 }));
  g.add(cyl(0.16, 0.16, 0.04, 0x3a2a1c, { pos: [0, 0.32, 0], seg: 16 }));
  const trunkH = h * 0.45;
  g.add(cyl(0.035, 0.05, trunkH, PAL.woodDark, { pos: [0, 0.32 + trunkH / 2, 0], seg: 8 }));
  // foliage clusters
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2;
    const r = 0.12 + (i % 3) * 0.07;
    const yy = 0.32 + trunkH + (i % 4) * 0.12;
    const s = new THREE.Mesh(new THREE.IcosahedronGeometry(0.2 + (i % 3) * 0.05, 0), mat(i % 2 ? PAL.green : PAL.greenDk, { rough: 1 }));
    s.position.set(Math.cos(a) * r, yy, Math.sin(a) * r);
    s.castShadow = true;
    g.add(s);
  }
  return g;
}

/* ------------------------------------------------------ bathroom fixtures */
export function toilet() {
  const g = G();
  g.add(box(0.36, 0.4, 0.55, PAL.wallWhite, { pos: [0, 0.2, 0.02], rough: 0.3 }));
  g.add(cyl(0.2, 0.18, 0.12, PAL.wallWhite, { pos: [0, 0.46, 0.1], seg: 18, rough: 0.3 }));
  g.add(box(0.36, 0.42, 0.18, PAL.wallWhite, { pos: [0, 0.46, -0.24], rough: 0.3 })); // tank
  return g;
}

export function basin() {
  const g = G();
  g.add(box(0.6, 0.55, 0.45, PAL.woodMid, { pos: [0, 0.42, 0] }));         // vanity
  g.add(box(0.66, 0.06, 0.5, 0x2c2f33, { pos: [0, 0.72, 0], rough: 0.4 })); // top
  g.add(cyl(0.16, 0.18, 0.1, PAL.wallWhite, { pos: [0, 0.78, 0], seg: 18, rough: 0.2 }));
  g.add(cyl(0.015, 0.015, 0.18, PAL.steel, { pos: [0, 0.86, -0.1], metal: 0.9, rough: 0.2 }));
  g.add(box(0.5, 0.7, 0.03, PAL.glass, { pos: [0, 1.35, -0.22], metal: 0.1, rough: 0.05, opacity: 0.5 })); // mirror
  return g;
}

export function shower(w = 1.0, d = 0.9) {
  const g = G();
  const h = 2.0;
  g.add(box(w, 0.04, d, 0xdedede, { pos: [0, 0.02, 0], rough: 0.4 })); // tray
  const glassMat = mat(PAL.glass, { opacity: 0.22, rough: 0.05, metal: 0.1, side: THREE.DoubleSide });
  g.add(box(0.02, h, d, glassMat, { pos: [w / 2, h / 2, 0], cast: false }));
  g.add(box(w, h, 0.02, glassMat, { pos: [0, h / 2, d / 2], cast: false }));
  g.add(cyl(0.06, 0.06, 0.04, PAL.steel, { pos: [0, h - 0.2, -d / 2 + 0.1], metal: 0.9, rough: 0.2, seg: 14 })); // head
  return g;
}

/* ---------------------------------------------------------------- stairs */
// Straight flight rising along +z. Origin at bottom-front-center.
export function stairs(steps = 16, rise = 0.1875, going = 0.25, width = 1.0) {
  const g = G();
  const stepMat = mat(PAL.woodMid, { rough: 0.7 });
  for (let i = 0; i < steps; i++) {
    g.add(box(width, rise, going, stepMat, { pos: [0, rise * (i + 0.5), going * (i + 0.5)] }));
    // riser face
    g.add(box(width, rise, 0.02, mat(PAL.woodLight, { rough: 0.8 }), { pos: [0, rise * (i + 0.5), going * i + 0.01] }));
  }
  const len = steps * going, hgt = steps * rise;
  // sloped handrail on the open side (+x)
  const railH = 0.95;
  const rail = box(0.05, 0.05, Math.hypot(len, hgt), mat(PAL.woodDark));
  rail.position.set(width / 2 - 0.04, railH + hgt / 2, len / 2);
  rail.rotation.x = -Math.atan2(hgt, len);
  g.add(rail);
  for (let i = 0; i < steps; i += 2) {
    g.add(cyl(0.018, 0.018, railH, mat(PAL.charcoal, { metal: 0.6, rough: 0.4 }),
      { pos: [width / 2 - 0.04, rise * (i + 1) + railH / 2, going * (i + 0.5)], seg: 8 }));
  }
  return g;
}

/* --------------------------------------------------- winder / spiral stair */
function link(p1, p2, r, material) {
  const d = new THREE.Vector3().subVectors(p2, p1), len = d.length();
  const c = cyl(r, r, len, material, { seg: 6, cast: true });
  c.position.copy(p1).addScaledVector(d, 0.5);
  c.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize());
  return c;
}
// Winder staircase turning around a central newel (matches the fan stair in the plan).
export function spiralStair({ r0 = 0.12, r1 = 0.78, rise = 3.0, steps = 15, a0 = Math.PI * 0.5, sweep = Math.PI * 1.5, dir = 1 } = {}) {
  const g = G();
  const riseStep = rise / steps;
  const treadMat = mat(PAL.woodMid, { rough: 0.5 });
  const railMat = mat(PAL.woodDark, { rough: 0.4 });
  const postMat = mat(PAL.charcoal, { metal: 0.5, rough: 0.4 });
  const rMid = (r0 + r1) / 2, radial = r1 - r0;
  const railTop = [];
  for (let i = 0; i < steps; i++) {
    const ang = a0 + dir * (sweep / steps) * i;
    const arc = rMid * (sweep / steps);
    const y = riseStep * (i + 1);
    const t = box(radial, 0.05, arc * 1.08, treadMat);
    t.position.set(Math.cos(ang) * rMid, y, Math.sin(ang) * rMid);
    t.rotation.y = -ang; g.add(t);
    // riser
    const rsr = box(radial, riseStep, 0.02, mat(PAL.woodLight, { rough: 0.6 }));
    rsr.position.set(Math.cos(ang) * rMid, y - riseStep / 2, Math.sin(ang) * rMid);
    rsr.rotation.y = -ang; g.add(rsr);
    // baluster
    const top = new THREE.Vector3(Math.cos(ang) * r1, y + 0.9, Math.sin(ang) * r1);
    g.add(link(new THREE.Vector3(top.x, y, top.z), top, 0.016, postMat));
    railTop.push(top);
  }
  for (let i = 0; i < railTop.length - 1; i++) g.add(link(railTop[i], railTop[i + 1], 0.026, railMat));
  g.add(cyl(r0, r0, rise, mat(PAL.woodDark, { rough: 0.45 }), { seg: 18, pos: [0, rise / 2, 0] }));
  return g;
}

/* ---------------------------------------------------------------- railing */
export function railing(length, height = 1.0, axis = 'x') {
  const g = G();
  const postMat = mat(PAL.charcoal, { metal: 0.5, rough: 0.5 });
  const n = Math.max(2, Math.round(length / 0.18));
  for (let i = 0; i <= n; i++) {
    const t = -length / 2 + (length / n) * i;
    const p = cyl(0.012, 0.012, height, postMat, { seg: 6 });
    p.position.set(axis === 'x' ? t : 0, height / 2, axis === 'z' ? t : 0);
    g.add(p);
  }
  const top = box(axis === 'x' ? length : 0.05, 0.05, axis === 'z' ? length : 0.05, mat(PAL.woodMid));
  top.position.y = height;
  g.add(top);
  return g;
}

/* ------------------------------------------------------------ ceiling lamp */
export function pendant(drop = 0.5) {
  const g = G();
  g.add(cyl(0.005, 0.005, drop, 0x222, { pos: [0, -drop / 2, 0], seg: 6, cast: false }));
  g.add(cyl(0.16, 0.05, 0.2, 0x2a2c2f, { pos: [0, -drop - 0.1, 0], seg: 18, rough: 0.5 }));
  g.add(cyl(0.05, 0.05, 0.02, 0xffe9b0, { pos: [0, -drop - 0.19, 0], seg: 16, emissive: 0xffe9b0, emissiveIntensity: 1.2, cast: false }));
  g.userData.ceilY = 0;          // ceiling fixture: hidden when the camera looks down from above it
  return g;
}

/* ----------------------------------------------------------------- a car */
export function car(color = 0x7a8a99) {
  const g = G();
  const body = mat(color, { metal: 0.4, rough: 0.35 });
  g.add(box(1.75, 0.5, 4.3, body, { pos: [0, 0.55, 0] }));
  g.add(box(1.6, 0.5, 2.3, body, { pos: [0, 1.0, -0.1] }));
  g.add(box(1.5, 0.42, 2.0, 0x101418, { pos: [0, 1.02, -0.1], opacity: 0.7, rough: 0.1 }));
  [[-0.78,-1.4],[0.78,-1.4],[-0.78,1.4],[0.78,1.4]].forEach(p => {
    const w = cyl(0.34, 0.34, 0.22, 0x1a1a1a, { seg: 18, rough: 0.8 });
    w.rotation.z = Math.PI / 2; w.position.set(p[0], 0.34, p[1]); g.add(w);
  });
  g.add(box(0.3, 0.12, 0.05, 0xfff3c0, { pos: [-0.6, 0.6, 2.15], emissive: 0xfff0b0, emissiveIntensity: 0.6 }));
  g.add(box(0.3, 0.12, 0.05, 0xfff3c0, { pos: [0.6, 0.6, 2.15], emissive: 0xfff0b0, emissiveIntensity: 0.6 }));
  return g;
}

/* --------------------------------------------------------- framed artwork */
export function art(w = 0.8, h = 1.1, color = 0x6a7f8a) {
  const g = G();
  g.add(box(w + 0.06, h + 0.06, 0.03, PAL.woodDark, { pos: [0, 0, 0] }));
  g.add(box(w, h, 0.01, color, { pos: [0, 0, 0.02], rough: 0.6 }));
  return g;
}

/* ===================== outdoor / backyard ===================== */

// Temporary canopy: 4 posts + a canvas roof (covers the laundry/utility area).
export function canopy(w = 2.6, d = 2.2, h = 2.2, color = 0xdacbab) {
  const g = G();
  const post = mat(0x8d9197, { metal: 0.5, rough: 0.5 });
  [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) =>
    g.add(cyl(0.04, 0.04, h, post, { pos: [sx * (w / 2 - 0.06), h / 2, sz * (d / 2 - 0.06)], seg: 8 })));
  g.add(box(w, 0.05, d, mat(color, { rough: 0.9, side: THREE.DoubleSide }), { pos: [0, h + 0.03, 0] }));  // canvas roof
  g.add(box(w, 0.14, 0.03, mat(0xc7b690, { rough: 0.9 }), { pos: [0, h - 0.05, d / 2 - 0.02] }));          // front valance
  return g;
}

// Jemuran — clothesline between two posts, with a few hanging clothes.
export function jemuran(w = 2.2, h = 1.6, { wheels = false, half = 0.18 } = {}) {   // half = line spacing from the centre
  const g = G();
  const post = mat(0xb8bdc2, { metal: 0.4, rough: 0.5 });
  g.add(cyl(0.03, 0.03, h, post, { pos: [-w / 2, h / 2, 0], seg: 8 }));
  g.add(cyl(0.03, 0.03, h, post, { pos: [w / 2, h / 2, 0], seg: 8 }));
  g.add(box(0.05, 0.05, 2 * half + 0.14, post, { pos: [-w / 2, h, 0] }));
  g.add(box(0.05, 0.05, 2 * half + 0.14, post, { pos: [w / 2, h, 0] }));
  const lineMat = mat(0xeeeeee, { rough: 0.8 });
  [-half, 0, half].forEach(dz => [h - 0.04, h - 0.22].forEach(yy => {
    const l = cyl(0.006, 0.006, w, lineMat, { seg: 4, cast: false });
    l.rotation.z = Math.PI / 2; l.position.set(0, yy, dz); g.add(l);
  }));
  const cols = [0x6fa0c0, 0xd98c6a, 0xeae4d8, 0x7c8a6a];
  [-0.6, -0.1, 0.4, 0.85].forEach((x, i) => {
    const c = box(0.42, 0.55, 0.02, mat(cols[i % 4], { rough: 0.95, side: THREE.DoubleSide }));
    c.position.set(x, h - 0.32, ((i % 3) - 1) * half); g.add(c);
  });
  if (!wheels) return g;
  // on lockable castors: a foot bar under each end with two wheels, so it can be rolled
  // under the roof in seconds when it rains
  const o = G(); g.position.y = 0.075; o.add(g);
  const foot = mat(0x1d1f22, { metal: 0.5, rough: 0.45 }), tyre = mat(0x141414, { rough: 0.8 });
  [-w / 2, w / 2].forEach(x => {
    o.add(box(0.05, 0.03, 2 * half + 0.2, foot, { pos: [x, 0.075, 0] }));
    [-(half + 0.06), half + 0.06].forEach(z => { const wh = cyl(0.035, 0.035, 0.025, tyre, { pos: [x, 0.035, z], seg: 14 }); wh.rotation.z = Math.PI / 2; o.add(wh); });
  });
  return o;
}

// Folding camping chair (X-frame + fabric seat/back).
export function campChair(color = 0x3f6f57) {
  const g = G();
  const frame = mat(0x2a2c2f, { metal: 0.5, rough: 0.45 });
  const fab = mat(color, { rough: 0.95, side: THREE.DoubleSide });
  g.add(box(0.5, 0.04, 0.46, fab, { pos: [0, 0.42, 0] }));                                  // seat
  const back = box(0.5, 0.5, 0.04, fab, { pos: [0, 0.66, -0.21] }); back.rotation.x = -0.2; g.add(back);
  [-0.24, 0.24].forEach(sx => {                                                              // side X-frames
    const a = cyl(0.018, 0.018, 0.62, frame, { seg: 6 }); a.position.set(sx, 0.3, 0); a.rotation.x = 0.6; g.add(a);
    const b = cyl(0.018, 0.018, 0.62, frame, { seg: 6 }); b.position.set(sx, 0.3, 0); b.rotation.x = -0.6; g.add(b);
  });
  [-0.26, 0.26].forEach(sx => g.add(box(0.035, 0.035, 0.42, frame, { pos: [sx, 0.6, 0.02] })));  // armrests
  return g;
}

// Folding camping table.
export function campTable() {
  const g = G();
  const top = mat(0xc7ccd1, { metal: 0.3, rough: 0.5 });
  const leg = mat(0x2a2c2f, { metal: 0.5, rough: 0.45 });
  g.add(box(1.0, 0.05, 0.6, top, { pos: [0, 0.52, 0] }));
  [-0.4, 0.4].forEach(sx => {
    const a = cyl(0.02, 0.02, 0.72, leg, { seg: 6 }); a.position.set(sx, 0.26, 0); a.rotation.x = 0.7; g.add(a);
    const b = cyl(0.02, 0.02, 0.72, leg, { seg: 6 }); b.position.set(sx, 0.26, 0); b.rotation.x = -0.7; g.add(b);
  });
  return g;
}

/* ===================== gym & nursery ===================== */
const hbar = (len, r, material, x, y, z) => {     // horizontal bar along x
  const c = cyl(r, r, len, material, { seg: 8 }); c.rotation.z = Math.PI / 2; c.position.set(x, y, z); return c;
};

export function weightBench(color = 0x7a3030) {
  const g = G();
  const pad = mat(color, { rough: 0.85 }), frame = mat(0x3a3d42, { metal: 0.55, rough: 0.4 });
  g.add(box(0.34, 0.12, 1.15, pad, { pos: [0, 0.46, 0] }));
  [-0.45, 0.45].forEach(sz => {
    g.add(box(0.5, 0.05, 0.06, frame, { pos: [0, 0.04, sz] }));
    g.add(box(0.05, 0.4, 0.05, frame, { pos: [0.15, 0.24, sz] }));
    g.add(box(0.05, 0.4, 0.05, frame, { pos: [-0.15, 0.24, sz] }));
  });
  return g;
}

export function dumbbellRack() {
  const g = G();
  const frame = mat(0x3a3d42, { metal: 0.55, rough: 0.4 });
  const bar = mat(0x6a6d72, { metal: 0.7, rough: 0.3 }), wt = mat(0x222428, { rough: 0.6 });
  g.add(box(1.0, 0.05, 0.42, frame, { pos: [0, 0.34, 0] }));            // lower shelf
  g.add(box(1.0, 0.05, 0.42, frame, { pos: [0, 0.6, -0.16] }));         // upper shelf
  [[-0.46, 0.18], [0.46, 0.18], [-0.46, -0.2], [0.46, -0.2]].forEach(p => g.add(box(0.05, 0.66, 0.05, frame, { pos: [p[0], 0.33, p[1]] })));
  const db = (x, y, z) => {
    g.add(hbar(0.26, 0.018, bar, x, y, z));
    g.add(hbar(0.055, 0.06, wt, x - 0.12, y, z));
    g.add(hbar(0.055, 0.06, wt, x + 0.12, y, z));
  };
  for (let i = 0; i < 3; i++) { db(-0.3 + i * 0.3, 0.42, 0.02); db(-0.3 + i * 0.3, 0.68, -0.16); }
  return g;
}

export function cableMachine() {
  const g = G();
  const frame = mat(0x33373b, { metal: 0.5, rough: 0.4 }), stack = mat(0x222428, { metal: 0.3, rough: 0.5 });
  g.add(box(0.5, 0.08, 0.6, frame, { pos: [0, 0.04, 0] }));             // base
  g.add(box(0.16, 2.1, 0.16, frame, { pos: [-0.15, 1.05, -0.2] }));     // back post
  g.add(box(0.4, 1.3, 0.42, stack, { pos: [-0.15, 0.75, -0.2] }));      // weight stack
  g.add(box(0.5, 0.12, 0.12, frame, { pos: [0.05, 2.05, -0.2] }));      // top arm
  const cable = cyl(0.008, 0.008, 1.3, mat(0x111316), { seg: 4 }); cable.position.set(0.28, 1.4, -0.2); g.add(cable);
  g.add(box(0.2, 0.04, 0.04, frame, { pos: [0.28, 0.74, -0.2] }));      // handle bar
  return g;
}

export function pullUpTower() {
  const g = G();
  const frame = mat(0x3a3d42, { metal: 0.55, rough: 0.4 }), pad = mat(0x222428, { rough: 0.8 });
  g.add(box(0.85, 0.08, 0.95, frame, { pos: [0, 0.04, 0] }));           // base
  [-0.36, 0.36].forEach(sx => g.add(box(0.07, 2.15, 0.07, frame, { pos: [sx, 1.07, -0.25] })));   // posts
  g.add(hbar(0.85, 0.025, frame, 0, 2.15, -0.1));                       // pull-up bar
  g.add(box(0.45, 0.55, 0.06, pad, { pos: [0, 1.5, -0.27] }));          // back pad
  [-0.28, 0.28].forEach(sx => g.add(box(0.05, 0.05, 0.45, frame, { pos: [sx, 1.25, 0] })));       // dip handles
  return g;
}

export function pcTower() {
  const g = G();
  g.add(box(0.22, 0.46, 0.46, mat(0x1a1c1f, { rough: 0.4, metal: 0.2 }), { pos: [0, 0.23, 0] }));
  g.add(box(0.015, 0.34, 0.02, mat(0x2a6cff, { emissive: 0x1e54ff, emissiveIntensity: 0.7 }), { pos: [0.112, 0.27, 0.12] }));
  return g;
}

export function crib() {
  const g = G();
  const wood = mat(PAL.woodLight, { rough: 0.6 });
  g.add(box(0.74, 0.1, 1.32, wood, { pos: [0, 0.34, 0] }));             // base frame
  g.add(box(0.66, 0.14, 1.24, PAL.cream, { pos: [0, 0.46, 0], rough: 0.95 }));   // mattress
  [-0.36, 0.36].forEach(sx => {
    g.add(box(0.04, 0.04, 1.32, wood, { pos: [sx, 0.82, 0] }));
    for (let i = 0; i < 10; i++) g.add(cyl(0.012, 0.012, 0.46, wood, { pos: [sx, 0.6, -0.58 + i * 0.13], seg: 5 }));
  });
  [-0.62, 0.62].forEach(sz => {
    g.add(box(0.74, 0.04, 0.04, wood, { pos: [0, 0.82, sz] }));
    for (let i = 0; i < 5; i++) g.add(cyl(0.012, 0.012, 0.46, wood, { pos: [-0.3 + i * 0.15, 0.6, sz], seg: 5 }));
  });
  return g;
}

/* -------------------------------------------------------- Toyota Veloz 2024 (black) */
// Low-poly but to-scale 7-seat MPV in the Veloz's proportions: 4.475 L x 1.75 W x 1.70 H,
// 2.75 m wheelbase. Body = extruded side profile (sloped bonnet, raked windscreen, long flat
// roof, near-vertical tailgate); glossy black clearcoat paint, dark glass, LED light bars
// front and rear (the Veloz's full-width tail lamp), two-tone alloys, roof rails.
// Front of the car faces +z, origin on the ground at the car's centre.
export function veloz(paint = 0x101113) {
  const g = G();
  const L = 4.475, W = 1.75, hw = W / 2;
  const body = new THREE.MeshPhysicalMaterial({ color: paint, metalness: 0.35, roughness: 0.22, clearcoat: 1, clearcoatRoughness: 0.05, envMapIntensity: 1.8 });
  const glass = new THREE.MeshPhysicalMaterial({ color: 0x4a5866, metalness: 0.6, roughness: 0.02, clearcoat: 1, envMapIntensity: 2.6, side: THREE.DoubleSide });
  const trim = mat(0x1b1c1e, { rough: 0.7 });
  const chrome = mat(0xd5d8dc, { metal: 0.95, rough: 0.15 });
  // side profile (u = z along the car, v = height)
  // (the extrude bevel adds 4 cm all round, so the outline is inset to land on 4.475 x 1.70)
  const P = [[-2.195, 0.34], [2.16, 0.36], [2.195, 0.55], [2.195, 0.78], [2.08, 0.94], [1.1, 1.07],
             [0.4, 1.62], [-1.92, 1.66], [-2.13, 1.55], [-2.195, 1.05]];
  const sh = new THREE.Shape(); sh.moveTo(P[0][0], P[0][1]); P.slice(1).forEach(([u, v]) => sh.lineTo(u, v)); sh.closePath();
  const bevel = 0.05, depth = W - 2 * bevel;
  const bg = new THREE.ExtrudeGeometry(sh, { depth, bevelEnabled: true, bevelThickness: bevel, bevelSize: 0.04, bevelSegments: 3 });
  const shell = new THREE.Mesh(bg, body);
  shell.rotation.y = -Math.PI / 2; shell.position.x = depth / 2;        // shape-u -> +z, extrusion -> -x
  shell.castShadow = shell.receiveShadow = true; g.add(shell);
  // glasshouse: dark glass bands just proud of the body
  const sideGlass = [[-2.0, 1.1], [0.98, 1.1], [0.42, 1.56], [-1.9, 1.6]];
  [-1, 1].forEach(s => {
    const gs = new THREE.Shape(); gs.moveTo(...sideGlass[0]); sideGlass.slice(1).forEach(p => gs.lineTo(...p)); gs.closePath();
    const m = new THREE.Mesh(new THREE.ShapeGeometry(gs), glass);
    m.rotation.y = s > 0 ? -Math.PI / 2 : Math.PI / 2; m.position.x = s * (hw + 0.002);
    if (s < 0) m.scale.x = -1;
    g.add(m);
    // black B/C pillars + chrome beltline
    [-0.35, -1.25].forEach(z => g.add(box(0.012, 0.5, 0.09, trim, { pos: [s * (hw + 0.006), 1.37, z] })));
    g.add(box(0.012, 0.025, 3.0, chrome, { pos: [s * (hw + 0.006), 1.1, -0.55] }));
    // black wheel-arch cladding + side sill
    g.add(box(0.03, 0.12, 2.9, trim, { pos: [s * (hw + 0.01), 0.38, 0] }));
    // mirrors
    g.add(box(0.14, 0.1, 0.18, body, { pos: [s * (hw + 0.08), 1.15, 0.85] }));
  });
  // windscreen + tailgate glass
  const ws = box(W - 0.2, 0.88, 0.01, glass, { pos: [0, 1.392, 0.787] }); ws.rotation.x = -0.905; g.add(ws);
  const rg = box(W - 0.26, 0.4, 0.01, glass, { pos: [0, 1.36, -2.21] }); rg.rotation.x = 0.13; g.add(rg);
  // front: black grille with chrome surround, slim LED headlamps joined by a light bar, fog area
  g.add(box(1.1, 0.26, 0.02, trim, { pos: [0, 0.56, 2.245] }));
  g.add(box(1.14, 0.02, 0.025, chrome, { pos: [0, 0.7, 2.246] }));
  const led = mat(0xffffff, { emissive: 0xeaf4ff, emissiveIntensity: 1.2, rough: 0.2 });
  [-1, 1].forEach(s => g.add(box(0.36, 0.06, 0.03, led, { pos: [s * 0.62, 0.86, 2.2] })));
  g.add(box(0.85, 0.018, 0.03, chrome, { pos: [0, 0.87, 2.2] }));
  // rear: full-width tail-lamp bar + bumper
  const tail = mat(0x8a0d12, { emissive: 0xc0141c, emissiveIntensity: 0.6, rough: 0.3 });
  g.add(box(1.5, 0.055, 0.03, tail, { pos: [0, 1.08, -2.24] }));
  [-1, 1].forEach(s => g.add(box(0.2, 0.18, 0.03, tail, { pos: [s * 0.72, 1.0, -2.235] })));
  g.add(box(1.6, 0.18, 0.04, trim, { pos: [0, 0.42, -2.25] }));
  // roof rails
  [-1, 1].forEach(s => g.add(box(0.035, 0.04, 2.0, trim, { pos: [s * 0.66, 1.72, -0.75] })));
  // wheels: 16" two-tone alloys on 205/55 tyres, 2.75 m wheelbase
  [[-1, 1.375], [1, 1.375], [-1, -1.375], [1, -1.375]].forEach(([s, z]) => {
    const tyre = cyl(0.32, 0.32, 0.2, 0x151515, { seg: 28, rough: 0.9 });
    tyre.rotation.z = Math.PI / 2; tyre.position.set(s * (hw - 0.12), 0.32, z); g.add(tyre);
    const rim = cyl(0.21, 0.21, 0.205, 0x2a2c2f, { seg: 24, metal: 0.7, rough: 0.3 });
    rim.rotation.z = Math.PI / 2; rim.position.set(s * (hw - 0.12), 0.32, z); g.add(rim);
    for (let k = 0; k < 5; k++) {                                         // machined-silver spokes
      const sp = box(0.012, 0.36, 0.045, chrome, { pos: [s * (hw - 0.015), 0.32, z], cast: false });
      sp.rotation.x = k * Math.PI / 5; g.add(sp);
    }
  });
  return g;
}

/* ===================== backyard laundry + dining (Default / Phase 1) ===================== */
// Built from the approved backyard design renders. All face +z (back against a wall at -z),
// origin on the floor at the footprint centre.

// Square light-oak table (size x size) with exactly four chairs, one per side.
export function squareDiningSet(size = 0.8, wood = 0xc9a06a) {
  const g = G(), topH = 0.75, tm = mat(wood, { rough: 0.6 });
  g.add(box(size, 0.04, size, tm, { pos: [0, topH, 0] }));
  [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) =>
    g.add(box(0.05, topH - 0.04, 0.05, tm, { pos: [sx * (size / 2 - 0.05), (topH - 0.04) / 2, sz * (size / 2 - 0.05)] })));
  const d = size / 2 + 0.22;
  [[0, -d, 0], [0, d, Math.PI], [-d, 0, Math.PI / 2], [d, 0, -Math.PI / 2]].forEach(([x, z, r]) => {
    const ch = chair(wood); ch.position.set(x, 0, z); ch.rotation.y = r; g.add(ch);
  });
  const vase = cyl(0.05, 0.04, 0.14, mat(0xe8eef0, { rough: 0.1, opacity: 0.7 }), { pos: [0, topH + 0.09, 0], seg: 14 });
  g.add(vase);
  for (let i = 0; i < 6; i++) {
    const a = i * 1.05, lf = box(0.03, 0.22, 0.008, mat(PAL.green, { rough: 0.8, side: THREE.DoubleSide }), { pos: [Math.cos(a) * 0.04, topH + 0.25, Math.sin(a) * 0.04] });
    lf.rotation.set(Math.sin(a) * 0.4, a, Math.cos(a) * 0.4); g.add(lf);
  }
  return g;
}

// Rectangular light-oak table (long axis along z) with two chairs on each long side,
// as in the design render: the short end goes against the wall under the window.
export function sideDiningSet(len = 1.1, wid = 0.8, wood = 0xc9a06a) {
  const g = G(), topH = 0.75, tm = mat(wood, { rough: 0.6 });
  g.add(box(wid, 0.04, len, tm, { pos: [0, topH, 0] }));
  [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) =>
    g.add(box(0.05, topH - 0.04, 0.05, tm, { pos: [sx * (wid / 2 - 0.05), (topH - 0.04) / 2, sz * (len / 2 - 0.05)] })));
  const d = wid / 2 + 0.22;
  [-len / 4, len / 4].forEach(z => {
    const l = chair(wood); l.position.set(-d, 0, z); l.rotation.y = Math.PI / 2; g.add(l);
    const r = chair(wood); r.position.set(d, 0, z); r.rotation.y = -Math.PI / 2; g.add(r);
  });
  g.add(cyl(0.05, 0.04, 0.14, mat(0xe8eef0, { rough: 0.1, opacity: 0.7 }), { pos: [0, topH + 0.09, 0], seg: 14 }));
  for (let i = 0; i < 6; i++) {
    const a = i * 1.05, lf = box(0.03, 0.22, 0.008, mat(PAL.green, { rough: 0.8, side: THREE.DoubleSide }), { pos: [Math.cos(a) * 0.04, topH + 0.25, Math.sin(a) * 0.04] });
    lf.rotation.set(Math.sin(a) * 0.4, a, Math.cos(a) * 0.4); g.add(lf);
  }
  return g;
}

// Small white utility sink on a steel stand with a wall tap.
export function utilitySink() {
  const g = G(), steel = mat(0x9aa0a6, { metal: 0.6, rough: 0.35 });
  [[-0.22, -0.17], [0.22, -0.17], [-0.22, 0.17], [0.22, 0.17]].forEach(([x, z]) => g.add(box(0.03, 0.72, 0.03, steel, { pos: [x, 0.36, z] })));
  g.add(box(0.52, 0.18, 0.42, 0xf4f4f2, { pos: [0, 0.8, 0], rough: 0.25 }));
  g.add(box(0.44, 0.02, 0.34, 0xd8dcdf, { pos: [0, 0.89, 0], rough: 0.2, metal: 0.2 }));
  g.add(cyl(0.012, 0.012, 0.16, PAL.steel, { pos: [0, 1.02, -0.19], metal: 0.9, rough: 0.2 }));
  const sp = cyl(0.01, 0.01, 0.12, PAL.steel, { pos: [0, 1.1, -0.13], metal: 0.9, rough: 0.2 }); sp.rotation.x = Math.PI / 2; g.add(sp);
  return g;
}

// Light-oak floating shelf on two brackets, with detergent bottles + a basket. y = shelf height.
export function wallShelf(len = 1.0, y = 1.5) {
  const g = G();
  g.add(box(len, 0.03, 0.25, PAL.woodLight, { pos: [0, y, 0] }));
  [-len / 2 + 0.1, len / 2 - 0.1].forEach(x => g.add(box(0.025, 0.16, 0.2, PAL.charcoal, { pos: [x, y - 0.09, -0.02], metal: 0.4 })));
  [[0.09, 0.26, 0x2f7fc1], [0.08, 0.22, 0xf1f1f1], [0.09, 0.2, 0xd9506a], [0.07, 0.24, 0x7cc4a0]]
    .forEach(([r, h, c], i) => g.add(cyl(r * 0.6, r * 0.6, h, c, { pos: [-len / 2 + 0.16 + i * 0.14, y + 0.015 + h / 2, 0.01], seg: 12, rough: 0.4 })));
  g.add(box(0.24, 0.14, 0.18, 0xb48a5a, { pos: [len / 2 - 0.18, y + 0.085, 0], rough: 0.9 }));
  return g;
}

// Woven laundry basket.
export function laundryBasket(color = 0xb48a5a) {
  const g = G();
  g.add(cyl(0.22, 0.19, 0.48, color, { pos: [0, 0.24, 0], seg: 18, rough: 0.95 }));
  g.add(box(0.3, 0.06, 0.2, mat(0xf0ece4, { rough: 0.95 }), { pos: [0, 0.48, 0] }));   // towel on top
  return g;
}

// Slim slotted-steel shelf with clear storage boxes.
export function steelRack(w = 0.9, h = 1.8, d = 0.4) {
  const g = G(), steel = mat(0x5f646a, { metal: 0.55, rough: 0.4 });
  const clear = mat(0xdfe6ea, { rough: 0.2, opacity: 0.75 });
  [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => g.add(box(0.03, h, 0.03, steel, { pos: [sx * (w / 2 - 0.015), h / 2, sz * (d / 2 - 0.015)] })));
  [0.06, 0.5, 0.95, 1.4, h - 0.015].forEach(y => g.add(box(w, 0.02, d, steel, { pos: [0, y, 0] })));
  [0.07, 0.51, 0.96].forEach(y => [-0.21, 0.21].forEach(x => g.add(box(0.38, 0.32, 0.34, clear, { pos: [x, y + 0.17, 0] }))));
  return g;
}

// Snake plant (sansevieria) in a white pot.
export function snakePlant(h = 0.8) {
  const g = G();
  g.add(cyl(0.15, 0.12, 0.3, 0xf2f0ea, { pos: [0, 0.15, 0], seg: 16, rough: 0.5 }));
  const leaf = mat(0x3f6b3a, { rough: 0.7, side: THREE.DoubleSide });
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2, r = 0.04 + (i % 3) * 0.025, lh = h * (0.6 + (i % 4) * 0.12);
    const l = box(0.05, lh, 0.008, leaf, { pos: [Math.cos(a) * r, 0.3 + lh / 2, Math.sin(a) * r] });
    l.rotation.y = a; l.rotation.z = (i % 2 ? 1 : -1) * 0.08; g.add(l);
  }
  return g;
}

// Surface-mounted round LED ceiling light; origin on the floor, disc hangs at ceilY.
export function ceilingLight(ceilY = 2.78) {
  return tagCeil(ceilY, G(cyl(0.13, 0.13, 0.03, mat(0xffffff, { emissive: 0xfff2d6, emissiveIntensity: 0.9 }), { pos: [0, ceilY - 0.015, 0], seg: 24, cast: false })));
}

/* ===================== living room — Warm Tropical Minimal (Phase 1) ===================== */
const OAK = 0xc9a06a, RATTAN = 0xc8a46e, BLACK = 0x1d1f22, LINEN = 0xeae4d8;

// Minimal low-cost kitchen: oak top on a black metal frame, linen curtain instead of lower
// doors, stainless sink + 2-burner hob, NO upper cabinets — two open oak shelves and a black
// utensil rail on the wall. Back against a wall at +z (same convention as kitchenLinear).
export function minimalKitchen(len = 1.5) {
  const g = G(), ctH = 0.88, d = 0.6, blk = mat(BLACK, { metal: 0.5, rough: 0.45 });
  g.add(box(len, 0.04, d, OAK, { pos: [0, ctH, 0], rough: 0.55 }));                                    // oak top
  [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => g.add(box(0.035, ctH - 0.02, 0.035, blk, { pos: [sx * (len / 2 - 0.03), (ctH - 0.02) / 2, sz * (d / 2 - 0.03)] })));
  [0.12, ctH - 0.04].forEach(y => g.add(box(len, 0.03, 0.03, blk, { pos: [0, y, -d / 2 + 0.03] })));  // front rails
  g.add(box(len - 0.1, 0.02, d - 0.08, OAK, { pos: [0, 0.14, 0], rough: 0.6 }));                        // low shelf
  const cur = mat(LINEN, { rough: 0.95, side: THREE.DoubleSide });
  for (let i = 0; i < Math.round(len / 0.12); i++) {                                                  // gathered curtain
    const x = -len / 2 + 0.06 + i * 0.12;
    g.add(box(0.11, ctH - 0.18, 0.012, cur, { pos: [x, (ctH - 0.18) / 2 + 0.06, -d / 2 - 0.01 + (i % 2) * 0.018] }));
  }
  const sx = -len / 2 + 0.32, hx = len / 2 - 0.3;
  g.add(box(0.44, 0.02, 0.36, PAL.steel, { pos: [sx, ctH + 0.025, -0.02], metal: 0.85, rough: 0.25 }));
  g.add(cyl(0.015, 0.015, 0.26, PAL.steel, { pos: [sx, ctH + 0.15, 0.2], metal: 0.9, rough: 0.2 }));
  g.add(box(0.4, 0.02, 0.36, 0x121417, { pos: [hx, ctH + 0.03, -0.02], rough: 0.25, metal: 0.2 }));
  [-0.09, 0.09].forEach(o => g.add(cyl(0.065, 0.065, 0.012, 0x2a2c2f, { pos: [hx + o, ctH + 0.045, -0.02], seg: 16 })));
  // open oak shelves + black utensil rail on the wall
  [1.5, 1.85].forEach(y => g.add(box(len - 0.1, 0.03, 0.24, OAK, { pos: [0, y, d / 2 - 0.12] })));
  [[-0.4, 1.5, 0xf4f1ea], [-0.25, 1.5, 0xf4f1ea], [0.1, 1.5, 0xb5653f], [0.3, 1.85, 0xf4f1ea], [-0.3, 1.85, 0xd9cdb8]]
    .forEach(([x, y, c]) => g.add(cyl(0.05, 0.05, 0.12, c, { pos: [x, y + 0.075, d / 2 - 0.12], seg: 12 })));
  g.add(box(len - 0.3, 0.015, 0.015, blk, { pos: [0, 1.3, d / 2 - 0.02] }));
  [-0.3, -0.18, -0.06, 0.06].forEach(x => g.add(box(0.025, 0.22, 0.01, PAL.steel, { pos: [x, 1.18, d / 2 - 0.03], metal: 0.8 })));
  return g;
}

export function roundRug(r = 1.1, color = 0xc4a676) {
  const m = new THREE.Mesh(new THREE.CircleGeometry(r, 48), mat(color, { rough: 1 }));
  m.rotation.x = -Math.PI / 2; m.position.y = 0.012; m.receiveShadow = true;
  const ring = new THREE.Mesh(new THREE.RingGeometry(r * 0.55, r * 0.58, 48), mat(0xa88a5c, { rough: 1 }));
  ring.rotation.x = -Math.PI / 2; ring.position.y = 0.014;
  return G(m, ring);
}

export function oakCoffeeTable() {
  const g = G(), o = mat(OAK, { rough: 0.55 });
  g.add(box(1.0, 0.05, 0.6, o, { pos: [0, 0.4, 0] }));
  [[-0.44, -0.24], [0.44, -0.24], [-0.44, 0.24], [0.44, 0.24]].forEach(([x, z]) => g.add(box(0.06, 0.38, 0.06, o, { pos: [x, 0.19, z] })));
  g.add(cyl(0.13, 0.08, 0.07, 0xe9e4da, { pos: [0.15, 0.46, 0], seg: 20, rough: 0.4 }));   // ceramic bowl
  return g;
}

// Woven rattan dome pendant; origin on the floor, shade hangs `drop` below ceilY.
export function rattanPendant(ceilY = 2.98, drop = 0.75) {
  const g = G(), y = ceilY - drop;
  const shade = new THREE.Mesh(new THREE.SphereGeometry(0.26, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), mat(RATTAN, { rough: 0.9, side: THREE.DoubleSide }));
  shade.position.y = y; shade.scale.y = 1.15; shade.castShadow = true; g.add(shade);
  g.add(cyl(0.004, 0.004, drop, BLACK, { pos: [0, y + drop / 2, 0], seg: 4, cast: false }));
  g.add(cyl(0.05, 0.05, 0.02, mat(0xffffff, { emissive: 0xffe2b5, emissiveIntensity: 1 }), { pos: [0, y + 0.02, 0], seg: 14, cast: false }));
  g.userData.ceilY = ceilY;
  return g;
}

// Low light-oak sideboard with woven rattan door fronts; framed family photos on top.
export function rattanSideboard(len = 1.4) {
  const g = G(), d = 0.4, h = 0.7, o = mat(OAK, { rough: 0.55 }), rt = mat(RATTAN, { rough: 0.95 });
  g.add(box(len, h - 0.12, d, o, { pos: [0, 0.12 + (h - 0.12) / 2, 0] }));
  [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => g.add(box(0.04, 0.12, 0.04, o, { pos: [sx * (len / 2 - 0.05), 0.06, sz * (d / 2 - 0.05)] })));
  const n = Math.round(len / 0.35), dw = len / n;
  for (let i = 0; i < n; i++) g.add(box(dw - 0.03, h - 0.2, 0.01, rt, { pos: [-len / 2 + dw * (i + 0.5), 0.12 + (h - 0.12) / 2, d / 2 + 0.005] }));
  // on top: a row of framed family photos (no books), slightly angled, black and oak frames
  [[-0.45, 0.22, 0.28, BLACK], [-0.12, 0.3, 0.22, OAK], [0.18, 0.18, 0.24, BLACK], [0.45, 0.26, 0.2, OAK]].forEach(([x, hh, ww, fc], i) => {
    const f = G(box(ww, hh, 0.02, fc, { pos: [0, hh / 2, 0] }), box(ww - 0.04, hh - 0.04, 0.005, [0xd9c7a8, 0xa9b7c2, 0xc9a48a, 0xb8c4a8][i], { pos: [0, hh / 2, 0.012] }));
    f.position.set(x * len / 1.4, h, 0.02 - (i % 2) * 0.06); f.rotation.x = -0.12; f.rotation.y = (i % 2 ? 0.15 : -0.1); g.add(f);
  });
  return g;
}

// Framed botanical print + two slim floating oak shelves (for a wall facing +z).
export function wallDecor({ led = false } = {}) {
  const g = G();
  if (led) [1.45, 1.8].forEach(y => g.add(box(0.46, 0.006, 0.015, LED(), { pos: [0.35, y - 0.016, 0.16], cast: false })));
  g.add(box(0.6, 0.8, 0.03, BLACK, { pos: [-0.35, 1.6, 0] }));
  g.add(box(0.52, 0.72, 0.01, 0xeeeadf, { pos: [-0.35, 1.6, 0.02] }));
  g.add(box(0.06, 0.5, 0.005, 0x4e7a35, { pos: [-0.35, 1.6, 0.03] }));
  [1.45, 1.8].forEach(y => {
    g.add(box(0.5, 0.025, 0.18, OAK, { pos: [0.35, y, 0.09] }));
    g.add(box(0.04, 0.2, 0.14, 0xb5653f, { pos: [0.2, y + 0.11, 0.09] }));
    g.add(cyl(0.05, 0.04, 0.15, 0xe9e4da, { pos: [0.45, y + 0.09, 0.09], seg: 14 }));
  });
  return g;
}

// Black metal floor reading lamp with a small dome head.
export function floorLamp() {
  const g = G(), b = mat(BLACK, { metal: 0.5, rough: 0.45 });
  g.add(cyl(0.14, 0.14, 0.02, b, { pos: [0, 0.01, 0], seg: 20 }));
  g.add(cyl(0.012, 0.012, 1.45, b, { pos: [0, 0.73, 0], seg: 8 }));
  const arm = box(0.4, 0.015, 0.015, b, { pos: [0.18, 1.48, 0] }); arm.rotation.z = -0.25; g.add(arm);
  g.add(cyl(0.05, 0.1, 0.12, b, { pos: [0.36, 1.38, 0], seg: 16 }));
  return g;
}

// Sheer linen curtain panel (gathered), hanging from a black rod; w along x, faces +z.
export function sheerCurtain(w = 0.4, h = 2.5) {
  const g = G(), m = mat(0xf6f3ec, { rough: 0.95, opacity: 0.75, side: THREE.DoubleSide });
  const n = Math.max(3, Math.round(w / 0.07));
  for (let i = 0; i < n; i++) g.add(box(w / n + 0.01, h, 0.006, m, { pos: [-w / 2 + (i + 0.5) * w / n, h / 2 + 0.05, (i % 2) * 0.03], cast: false }));
  return g;
}

/* ===================== master bedroom — Warm Tropical Minimal (Phase 1/2) ===================== */
// Every piece has its back at -z and faces +z.

// King bed (180x200) on a low oak platform, NO headboard of its own: the storage cabinet
// behind it is the headboard. Head end at -z.
export function kingBed() {
  const g = G(), o = mat(OAK, { rough: 0.55 }), l = 2.0, w = 1.8;
  g.add(box(w + 0.1, 0.22, l + 0.1, o, { pos: [0, 0.13, 0] }));                       // platform
  g.add(box(w - 0.1, 0.02, l, BLACK, { pos: [0, 0.01, 0], cast: false }));            // shadow-gap plinth
  g.add(box(w, 0.24, l, 0xf3efe7, { pos: [0, 0.36, 0], rough: 0.95 }));               // mattress
  g.add(box(w + 0.04, 0.08, l * 0.68, 0xefe9dd, { pos: [0, 0.51, l * 0.16], rough: 0.98 }));  // linen duvet
  g.add(box(w + 0.06, 0.09, 0.5, 0x3b3c3e, { pos: [0, 0.53, l / 2 - 0.3], rough: 0.98 }));   // charcoal throw at the foot
  const pw = (w - 0.12) / 2;
  [-1, 1].forEach(s => {
    g.add(box(pw, 0.16, 0.4, 0xf8f6f1, { pos: [s * (pw / 2 + 0.03), 0.56, -l / 2 + 0.28], rough: 0.97 }));
    g.add(box(pw * 0.7, 0.14, 0.3, s < 0 ? 0xc9b79c : 0x7c8a6a, { pos: [s * (pw / 2 + 0.03), 0.6, -l / 2 + 0.5], rough: 0.97 }));
  });
  return g;
}

// Storage cabinet behind the bed (doubles as the headboard): oak body, upholstered sand panel
// where the bed rests, rattan doors at both ends, a deep top to put things on, a charging strip
// (sockets + USB) along the top, two small lamps on top and a print on the wall above.
export function headboardCabinet(len = 2.4, h = 1.05, { lamps = true, canvas = false } = {}) {
  const g = G(), d = 0.3, o = mat(OAK, { rough: 0.55 }), rt = mat(RATTAN, { rough: 0.95 });
  g.add(box(len, h - 0.04, d, o, { pos: [0, (h - 0.04) / 2, 0] }));
  g.add(box(len + 0.04, 0.04, d + 0.04, o, { pos: [0, h - 0.02, 0.02] }));            // top
  g.add(box(len - 0.62, h - 0.4, 0.04, 0xc9b79c, { pos: [0, 0.3 + (h - 0.4) / 2, d / 2 + 0.02], rough: 0.97 }));  // padded panel
  [-1, 1].forEach(s => g.add(box(0.27, h - 0.14, 0.01, rt, { pos: [s * (len / 2 - 0.16), (h - 0.04) / 2, d / 2 + 0.006] })));
  g.add(box(len - 0.1, 0.01, 0.01, mat(0xffffff, { emissive: 0xffd9a0, emissiveIntensity: 0.8 }), { pos: [0, h - 0.05, d / 2 + 0.025], cast: false }));  // LED under the lip
  // charging strip on the top: socket + USB plates at both bed sides
  [-1, 1].forEach(s => {
    g.add(box(0.16, 0.012, 0.07, 0xf4f1ea, { pos: [s * 0.75, h + 0.006, -0.08] }));
    g.add(box(0.07, 0.008, 0.14, 0x15161a, { pos: [s * 0.55, h + 0.004, 0.02], rough: 0.3 }));     // phone
    if (lamps) {
      g.add(cyl(0.035, 0.05, 0.24, 0xe9e4da, { pos: [s * (len / 2 - 0.18), h + 0.12, -0.02], seg: 14, rough: 0.4 }));   // ceramic lamp
      g.add(cyl(0.09, 0.12, 0.13, mat(0xf2e8d2, { emissive: 0xffd9a0, emissiveIntensity: 0.45 }), { pos: [s * (len / 2 - 0.18), h + 0.3, -0.02], seg: 18 }));
    } else g.add(box(0.14, 0.06, 0.1, 0xe9e4da, { pos: [s * (len / 2 - 0.2), h + 0.03, -0.03], rough: 0.4 }));   // small ceramic dish
  });
  g.add(box(0.12, 0.04, 0.16, 0xb5653f, { pos: [-0.25, h + 0.02, 0] }));               // a few books lying flat
  if (canvas) {
    // large abstract canvas (like the inspiration bedroom): black frame, warm earthy blocks
    const cy = h + 0.85, cz = -d / 2 + 0.02;
    g.add(box(1.0, 0.9, 0.04, BLACK, { pos: [0, cy, cz] }));
    g.add(box(0.94, 0.84, 0.01, 0xece6da, { pos: [0, cy, cz + 0.022] }));
    [[-0.22, 0.12, 0.3, 0.26, 0x3b3c3e], [0.08, -0.1, 0.36, 0.2, 0xb5653f], [0.25, 0.18, 0.2, 0.3, 0xc9b79c], [-0.12, -0.25, 0.42, 0.08, 0x8a5a36]]
      .forEach(([x, y, w, hh, c]) => g.add(box(w, hh, 0.005, c, { pos: [x, cy + y, cz + 0.03] })));
    return g;
  }
  // wide framed print on the wall above
  g.add(box(1.2, 0.6, 0.03, BLACK, { pos: [0, h + 0.65, -d / 2 + 0.015] }));
  g.add(box(1.14, 0.54, 0.01, 0xeeeadf, { pos: [0, h + 0.65, -d / 2 + 0.035] }));
  g.add(box(0.5, 0.06, 0.005, 0xb08a5c, { pos: [-0.2, h + 0.6, -d / 2 + 0.042] }));
  g.add(box(0.3, 0.2, 0.005, 0x7c8a6a, { pos: [0.25, h + 0.7, -d / 2 + 0.042] }));
  return g;
}

// Floor-to-ceiling oak library section: closed rattan doors below (kid-proof), open shelves of
// books above. `bottom` > 0 makes a bridge section (e.g. over a door), with no doors.
export function libraryShelf(w = 1.8, h = 2.7, bottom = 0) {
  const g = G(), d = 0.3, o = mat(OAK, { rough: 0.55 }), rt = mat(RATTAN, { rough: 0.95 });
  const H = h - bottom, y0 = bottom;
  g.add(box(w, 0.03, d, o, { pos: [0, y0 + 0.015, 0] }));
  g.add(box(w, 0.03, d, o, { pos: [0, h - 0.015, 0] }));
  [-1, 1].forEach(s => g.add(box(0.03, H, d, o, { pos: [s * (w / 2 - 0.015), y0 + H / 2, 0] })));
  g.add(box(w, H, 0.015, 0xe2d5bf, { pos: [0, y0 + H / 2, -d / 2 + 0.008] }));          // back panel
  const cols = Math.max(1, Math.round(w / 0.6)), cw = w / cols;
  for (let c = 1; c < cols; c++) g.add(box(0.025, H, d, o, { pos: [-w / 2 + c * cw, y0 + H / 2, 0] }));
  let shelfYs = [];
  if (bottom === 0) {
    const cab = 0.75;
    g.add(box(w - 0.04, cab - 0.05, d - 0.02, o, { pos: [0, cab / 2, 0] }));
    for (let c = 0; c < cols; c++) g.add(box(cw - 0.05, cab - 0.12, 0.01, rt, { pos: [-w / 2 + (c + 0.5) * cw, cab / 2, d / 2 + 0.002] }));
    g.add(box(w, 0.03, d, o, { pos: [0, cab, 0] }));
    for (let y = cab + 0.38; y < h - 0.2; y += 0.38) shelfYs.push(y);
    shelfYs = [cab, ...shelfYs];
  } else shelfYs = [bottom + 0.015];
  shelfYs.forEach((y, si) => {
    if (si > 0) g.add(box(w, 0.025, d, o, { pos: [0, y, 0] }));
    for (let c = 0; c < cols; c++) {
      let x = -w / 2 + c * cw + 0.04;
      const end = -w / 2 + (c + 1) * cw - 0.05, seed = si * 7.3 + c * 3.1;
      let k = 0;
      while (x < end - 0.04) {
        k++;
        if ((k + si + c) % 9 === 0) { x += 0.12; continue; }                              // a gap now and then
        const bw = 0.025 + Math.abs(Math.sin(x * 53.1 + seed)) * 0.035;
        const bh = 0.2 + Math.abs(Math.cos(x * 31.7 + seed)) * 0.1;
        const col = [0xe9e2d4, 0xc9b79c, 0xb5653f, 0x7c8a6a, 0x3b3c3e, 0x4a5868, 0xd8c3a0, 0x8a5a36][Math.floor(Math.abs(Math.sin(x * 97 + seed)) * 8) % 8];
        g.add(box(bw, bh, 0.2, col, { pos: [x + bw / 2, y + 0.0125 + bh / 2, 0.02], cast: false }));
        x += bw + 0.004;
      }
    }
  });
  return g;
}

// Small makeup table: oak top on slim black legs, one drawer, round LED mirror on the wall
// above, a few bottles, and an upholstered round stool in front (+z).
export function vanity(w = 0.9, { tableMirror = false, stoolZ = 0.42 } = {}) {
  const g = G(), d = 0.42, o = mat(OAK, { rough: 0.55 }), blk = mat(BLACK, { metal: 0.5, rough: 0.45 });
  g.add(box(w, 0.035, d, o, { pos: [0, 0.75, 0] }));
  g.add(box(w - 0.1, 0.12, d - 0.04, o, { pos: [0, 0.67, 0] }));                         // drawer
  g.add(box(0.12, 0.012, 0.01, 0x8a6a3a, { pos: [0, 0.67, d / 2 - 0.015], metal: 0.6 }));
  [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => g.add(box(0.025, 0.73, 0.025, blk, { pos: [sx * (w / 2 - 0.04), 0.365, sz * (d / 2 - 0.04)] })));
  if (tableMirror) {
    // round standing mirror on a black stand, on the table (the wall behind is a window)
    // brass, not black, so from above it reads as a mirror and not a monitor
    const brass = mat(0xb8955a, { metal: 0.7, rough: 0.35 });
    g.add(cyl(0.08, 0.09, 0.015, brass, { pos: [0, 0.775, -0.1], seg: 20 }));
    g.add(cyl(0.01, 0.01, 0.2, brass, { pos: [0, 0.88, -0.1], seg: 8 }));
    const fr = new THREE.Mesh(new THREE.TorusGeometry(0.19, 0.012, 8, 40), brass); fr.position.set(0, 1.18, -0.1); fr.rotation.x = -0.15; g.add(fr);
    const mi = cyl(0.19, 0.19, 0.008, mat(0xe3ecef, { metal: 0.9, rough: 0.05 }), { pos: [0, 1.18, -0.1], seg: 36, cast: false }); mi.rotation.x = Math.PI / 2 - 0.15; g.add(mi);
    // makeup: a few compacts and a brush cup
    [[0.25, 0xe8c9b8], [0.32, 0xd9a48f]].forEach(([x, c]) => g.add(cyl(0.035, 0.035, 0.015, c, { pos: [x, 0.776, 0.05], seg: 16 })));
    g.add(cyl(0.03, 0.03, 0.1, 0xf4f1ea, { pos: [-0.28, 0.82, 0.05], seg: 12 }));
    [-0.29, -0.27].forEach(x => g.add(cyl(0.004, 0.004, 0.16, 0x2a2420, { pos: [x, 0.92, 0.05], seg: 6 })));
  } else {
  // round mirror with a warm LED halo, on the wall
  const mz = -d / 2 + 0.01, mr = Math.min(0.31, w / 2 - 0.04);   // mirror never wider than the table
  const halo = cyl(mr + 0.03, mr + 0.03, 0.01, mat(0xffffff, { emissive: 0xffe6c4, emissiveIntensity: 0.6 }), { pos: [0, 1.38, mz], seg: 40, cast: false });
  halo.rotation.x = Math.PI / 2; g.add(halo);
  const mirror = cyl(mr, mr, 0.02, mat(0xd9e2e6, { metal: 0.9, rough: 0.05 }), { pos: [0, 1.38, mz + 0.012], seg: 40, cast: false });
  mirror.rotation.x = Math.PI / 2; g.add(mirror);
  }
  const k = w / 0.9;                                                // keep the clutter inside narrow tables
  [[-0.3, 0.1, 0xe9e4da], [-0.22, 0.07, 0xc9b79c], [-0.14, 0.12, 0xb5653f], [0.28, 0.05, 0xf4f1ea]].forEach(([x, hh, c]) =>
    g.add(cyl(0.022, 0.022, hh, c, { pos: [x * k, 0.77 + hh / 2, -0.08], seg: 10, rough: 0.35 })));
  g.add(box(0.22 * k, 0.04, 0.16, RATTAN, { pos: [0.22 * k, 0.79, -0.05] }));                    // small rattan tray
  // stool
  g.add(cyl(0.2, 0.2, 0.1, 0xc9b79c, { pos: [0, 0.45, stoolZ], seg: 24, rough: 0.97 }));
  g.add(cyl(0.02, 0.02, 0.4, blk, { pos: [0, 0.2, stoolZ], seg: 8 }));
  g.add(cyl(0.16, 0.16, 0.015, blk, { pos: [0, 0.008, stoolZ], seg: 20 }));
  return g;
}

// Big oak wardrobe, 60 cm deep, flush oak doors with woven rattan cane inserts and slim black
// bar handles; a plinth and a shadow-gap top. `doors` defaults to one per ~45 cm.
export function oakWardrobe(w = 1.2, h = 2.6, doors = 0, { sliding = false } = {}) {
  const g = G(), d = 0.6, o = mat(OAK, { rough: 0.55 }), rt = mat(RATTAN, { rough: 0.95 }), blk = mat(BLACK, { metal: 0.5, rough: 0.45 });
  g.add(box(w, h - 0.08, d, o, { pos: [0, 0.08 + (h - 0.08) / 2, 0] }));
  g.add(box(w - 0.04, 0.08, d - 0.05, BLACK, { pos: [0, 0.04, -0.02] }));               // recessed plinth
  const n = doors || Math.max(1, Math.round(w / 0.45)), dw = w / n;
  if (sliding) {
    // SLIDING doors on a two-lane black aluminium track (top + bottom): panels alternate
    // between the front and back lane and overlap 3 cm, recessed black finger pulls, so no
    // door ever swings into the room.
    const sn = Math.max(2, n), sw = w / sn;
    g.add(box(w, 0.04, 0.07, blk, { pos: [0, h - 0.02, d / 2 + 0.035] }));
    g.add(box(w, 0.02, 0.07, blk, { pos: [0, 0.09, d / 2 + 0.035] }));
    for (let i = 0; i < sn; i++) {
      const x = -w / 2 + (i + 0.5) * sw, lane = i % 2 ? 0.055 : 0.02, pw = sw + (i > 0 && i < sn - 1 ? 0.03 : 0.015);
      g.add(box(pw, h - 0.14, 0.02, o, { pos: [x, 0.1 + (h - 0.14) / 2, d / 2 + lane] }));
      g.add(box(pw - 0.1, h * 0.42, 0.006, rt, { pos: [x, 0.1 + h * 0.62, d / 2 + lane + 0.012] }));
      const px = x + (i < sn / 2 ? 1 : -1) * (pw / 2 - 0.04);
      g.add(box(0.025, 0.4, 0.008, blk, { pos: [px, 1.05, d / 2 + lane + 0.012] }));   // finger pull
    }
    return g;
  }
  for (let i = 0; i < n; i++) {
    const x = -w / 2 + (i + 0.5) * dw;
    g.add(box(dw - 0.006, h - 0.1, 0.02, o, { pos: [x, 0.09 + (h - 0.1) / 2, d / 2 + 0.01] }));
    g.add(box(dw - 0.12, h * 0.42, 0.006, rt, { pos: [x, 0.09 + h * 0.62, d / 2 + 0.022] }));   // cane panel
    const hx = x + (i % 2 ? -1 : 1) * (dw / 2 - 0.05);
    g.add(box(0.014, 0.35, 0.02, blk, { pos: [hx, 1.05, d / 2 + 0.035] }));
  }
  return g;
}

// Display cabinet (not a full library): closed rattan-door base, open oak shelves above for
// framed photos, ceramics, a woven basket and only a few books.
export function displayShelf(w = 1.8, h = 2.1, { led = false } = {}) {
  const g = G(), d = 0.3, o = mat(OAK, { rough: 0.55 }), rt = mat(RATTAN, { rough: 0.95 });
  const cab = 0.75;
  g.add(box(w, cab, d, o, { pos: [0, cab / 2, 0] }));
  const cols = Math.max(1, Math.round(w / 0.6)), cw = w / cols;
  for (let c = 0; c < cols; c++) g.add(box(cw - 0.05, cab - 0.12, 0.01, rt, { pos: [-w / 2 + (c + 0.5) * cw, cab / 2, d / 2 + 0.002] }));
  g.add(box(w + 0.02, 0.03, d + 0.02, o, { pos: [0, cab + 0.015, 0.01] }));
  [-1, 1].forEach(s => g.add(box(0.03, h - cab, d - 0.02, o, { pos: [s * (w / 2 - 0.015), cab + (h - cab) / 2, -0.01] })));
  for (let c = 1; c < cols; c++) g.add(box(0.025, h - cab, d - 0.02, o, { pos: [-w / 2 + c * cw, cab + (h - cab) / 2, -0.01] }));
  const ys = [cab + 0.03, cab + 0.47, cab + 0.9, h - 0.03];
  ys.slice(1).forEach(y => g.add(box(w, 0.03, d - 0.02, o, { pos: [0, y, -0.01] })));
  if (led) ys.slice(1).forEach(y => g.add(box(w - 0.06, 0.006, 0.015, mat(0xffffff, { emissive: 0xffc98a, emissiveIntensity: 1.2 }), { pos: [0, y - 0.018, d / 2 - 0.04], cast: false })));
  const frame = (x, y, ww, hh, fc, pc) => {
    const f = G(box(ww, hh, 0.02, fc, { pos: [0, hh / 2, 0] }), box(ww - 0.04, hh - 0.04, 0.005, pc, { pos: [0, hh / 2, 0.012] }));
    f.position.set(x, y, -0.02); f.rotation.x = -0.1; g.add(f);
  };
  const books = (x0, y, n) => { let x = x0; for (let i = 0; i < n; i++) { const bw = 0.03 + (i % 3) * 0.01, bh = 0.22 + (i % 2) * 0.05; g.add(box(bw, bh, 0.2, [0xe9e2d4, 0xb5653f, 0x7c8a6a, 0x3b3c3e, 0xc9b79c][i % 5], { pos: [x + bw / 2, y + bh / 2, 0], cast: false })); x += bw + 0.004; } };
  const vase = (x, y, r, hh, c) => g.add(cyl(r * 0.8, r, hh, c, { pos: [x, y + hh / 2, 0], seg: 16, rough: 0.4 }));
  const basket = (x, y, ww) => g.add(box(ww, 0.22, 0.24, RATTAN, { pos: [x, y + 0.11, 0], rough: 0.95 }));
  // per shelf: a mix, no shelf full of books
  const L = -w / 2, step = cw;
  for (let c = 0; c < cols; c++) {
    const cx = L + (c + 0.5) * step;
    [ys[0], ys[1], ys[2]].forEach((y, r) => {
      const k = (c + r) % 4;
      if (k === 0) { frame(cx - 0.12, y, 0.22, 0.28, BLACK, 0xd9c7a8); vase(cx + 0.14, y, 0.06, 0.18, 0xe9e4da); }
      else if (k === 1) { books(cx - 0.22, y, 5); vase(cx + 0.15, y, 0.07, 0.12, 0xb5653f); }
      else if (k === 2) { basket(cx, y, step - 0.18); }
      else { frame(cx - 0.05, y, 0.3, 0.22, OAK, 0xa9b7c2); frame(cx + 0.17, y, 0.16, 0.2, BLACK, 0xc9a48a); }
    });
  }
  return g;
}

// Work station desk: oak top on a slim black steel frame, 27" monitor on an arm, open laptop on
// a stand, keyboard, mouse, desk lamp, cable tray. Back at -z (against a wall), you sit at +z.
export function workDesk(len = 1.4) {
  const g = G(), d = 0.6, H = 0.75, o = mat(OAK, { rough: 0.55 }), blk = mat(BLACK, { metal: 0.5, rough: 0.45 });
  g.add(box(len, 0.03, d, o, { pos: [0, H - 0.015, 0] }));
  [-1, 1].forEach(s => {
    g.add(box(0.04, H - 0.03, 0.04, blk, { pos: [s * (len / 2 - 0.05), (H - 0.03) / 2, -d / 2 + 0.06] }));
    g.add(box(0.04, H - 0.03, 0.04, blk, { pos: [s * (len / 2 - 0.05), (H - 0.03) / 2, d / 2 - 0.06] }));
    g.add(box(0.04, 0.03, d - 0.08, blk, { pos: [s * (len / 2 - 0.05), 0.05, 0] }));
  });
  g.add(box(len - 0.1, 0.06, 0.12, blk, { pos: [0, H - 0.1, -d / 2 + 0.1] }));            // cable tray
  // monitor on an arm (black, screen faces +z)
  g.add(box(0.62, 0.37, 0.025, mat(0x111214, { rough: 0.3 }), { pos: [-0.12, H + 0.42, -0.16] }));
  g.add(box(0.59, 0.33, 0.005, mat(0x1c2a36, { emissive: 0x24445c, emissiveIntensity: 0.45 }), { pos: [-0.12, H + 0.42, -0.146] }));
  g.add(box(0.03, 0.3, 0.03, blk, { pos: [-0.12, H + 0.15, -0.25] }));
  g.add(box(0.08, 0.04, 0.12, blk, { pos: [-0.12, H + 0.02, -0.25] }));
  // laptop on a small stand, to the right
  g.add(box(0.26, 0.012, 0.2, mat(0xb8bdc2, { metal: 0.7, rough: 0.3 }), { pos: [0.4, H + 0.09, -0.06] }));
  const lid = box(0.26, 0.18, 0.008, mat(0xb8bdc2, { metal: 0.7, rough: 0.3 }), { pos: [0.4, H + 0.17, -0.16] }); lid.rotation.x = -0.25; g.add(lid);
  g.add(box(0.05, 0.08, 0.16, blk, { pos: [0.4, H + 0.04, -0.08] }));
  // keyboard + mouse
  g.add(box(0.36, 0.015, 0.12, mat(0xe9e4da, { rough: 0.6 }), { pos: [-0.12, H + 0.008, 0.08] }));
  g.add(box(0.05, 0.02, 0.09, mat(0xe9e4da, { rough: 0.6 }), { pos: [0.15, H + 0.01, 0.08] }));
  // black desk lamp at the left end
  g.add(cyl(0.06, 0.06, 0.015, blk, { pos: [-len / 2 + 0.12, H + 0.008, -0.18], seg: 16 }));
  const arm = box(0.012, 0.4, 0.012, blk, { pos: [-len / 2 + 0.12, H + 0.2, -0.18] }); g.add(arm);
  g.add(cyl(0.04, 0.07, 0.08, blk, { pos: [-len / 2 + 0.2, H + 0.38, -0.12], seg: 14 }));
  return g;
}

// Wall-mounted 50" TV (1.11 x 0.64 m) with a floating oak shelf under it. Back at -z (on the
// wall), screen faces +z. `y` = TV centre height.
export function wallTV(w = 1.11, y = 1.25, { shelf = true, tilt = 0 } = {}) {
  const g = G(), o = mat(OAK, { rough: 0.55 }), blk = mat(0x1d1f22, { metal: 0.5, rough: 0.45 });
  // TV on a (tilt) wall bracket: `tilt` radians angles the screen down toward the viewer
  const tv = G(box(w, w * 0.575, 0.03, mat(0x0d0e10, { rough: 0.3 }), { pos: [0, 0, 0] }),
    box(w - 0.02, w * 0.575 - 0.02, 0.004, mat(0x141a20, { emissive: 0x1d2c38, emissiveIntensity: 0.35, rough: 0.15 }), { pos: [0, 0, 0.017] }));
  tv.position.set(0, y, 0.07); tv.rotation.x = tilt; g.add(tv);
  g.add(box(0.3, 0.2, 0.06, blk, { pos: [0, y, 0.03] }));                                     // bracket
  if (shelf) {
    g.add(box(w, 0.04, 0.28, o, { pos: [0, 0.6, 0.14] }));                                  // floating shelf
    g.add(box(0.26, 0.05, 0.18, 0x1d1f22, { pos: [-0.3, 0.645, 0.13] }));                   // set-top box
    g.add(cyl(0.05, 0.04, 0.14, 0xe9e4da, { pos: [0.35, 0.69, 0.14], seg: 14, rough: 0.4 }));
  }
  return g;
}

/* ===================== lighting + styling (inspiration: warm layered LED, 3000K) ===================== */
const LED = () => mat(0xffffff, { emissive: 0xffc98a, emissiveIntensity: 1.4 });

// Cove-light bulkhead for ONE wall: a lowered gypsum band `w` deep along the wall, its top 8 cm
// under the ceiling, with a warm LED strip on top of the inner edge washing the ceiling (+ a soft
// warm glow band on the ceiling). Origin on the floor at the wall; band runs along x, wall at -z.
export function coveBand(len, ceilY = 3.0, w = 0.3) {
  const g = G(), gyp = mat(0xf6f4ef, { rough: 0.95 });
  const y0 = ceilY - 0.2;                                                        // bulkhead underside
  g.add(box(len, 0.12, w, gyp, { pos: [0, y0 + 0.06, w / 2] }));
  g.add(box(len, 0.06, 0.02, gyp, { pos: [0, y0 + 0.15, w - 0.01] }));                // upturned lip
  g.add(box(len - 0.04, 0.01, 0.015, LED(), { pos: [0, y0 + 0.125, w - 0.035], cast: false }));
  const glow = box(len, 0.004, 0.45, mat(0xfff0da, { emissive: 0xffcf96, emissiveIntensity: 0.55, opacity: 0.55 }), { pos: [0, ceilY - 0.004, w + 0.1], cast: false, receive: false });
  g.add(glow);
  // two small recessed spots in the band (accent on the wall below)
  [-len / 4, len / 4].forEach(x => g.add(cyl(0.035, 0.035, 0.01, mat(0xffffff, { emissive: 0xffe2b5, emissiveIntensity: 1 }), { pos: [x, y0 - 0.004, w / 2], seg: 16, cast: false })));
  g.userData.ceilY = ceilY;
  return g;
}

// Wall sconce: black back plate + arm, opal glass globe glowing warm. Wall at -z.
export function wallSconce() {
  const g = G(), blk = mat(BLACK, { metal: 0.5, rough: 0.45 });
  const plate = cyl(0.045, 0.045, 0.015, blk, { pos: [0, 0, 0.008], seg: 18 }); plate.rotation.x = Math.PI / 2; g.add(plate);
  g.add(box(0.015, 0.015, 0.14, blk, { pos: [0, 0, 0.07] }));
  const globe = new THREE.Mesh(new THREE.SphereGeometry(0.075, 20, 14), mat(0xfff6e6, { emissive: 0xffcf96, emissiveIntensity: 0.9, rough: 0.5 }));
  globe.position.set(0, 0.02, 0.16); g.add(globe);
  return g;
}

// Floating oak shelf with a warm LED strip underneath + a few objects. Wall at -z.
export function ledShelf(len = 1.2, y = 1.6) {
  const g = G(), o = mat(OAK, { rough: 0.55 }), d = 0.24;
  g.add(box(len, 0.035, d, o, { pos: [0, y, d / 2] }));
  g.add(box(len - 0.06, 0.006, 0.015, LED(), { pos: [0, y - 0.021, d - 0.03], cast: false }));
  let x = -len / 2 + 0.06;
  [[0.035, 0.24, 0x3b3c3e], [0.03, 0.22, 0xe9e2d4], [0.04, 0.25, 0xb5653f], [0.03, 0.2, 0x7c8a6a], [0.035, 0.23, 0xc9b79c]].forEach(([bw, bh, c]) => {
    g.add(box(bw, bh, 0.18, c, { pos: [x + bw / 2, y + 0.018 + bh / 2, 0.11], cast: false })); x += bw + 0.004;
  });
  g.add(box(0.22, 0.14, 0.18, RATTAN, { pos: [0.1, y + 0.09, 0.11], rough: 0.95 }));        // rattan box
  g.add(cyl(0.05, 0.06, 0.16, 0xe9e4da, { pos: [len / 2 - 0.12, y + 0.1, 0.12], seg: 16, rough: 0.4 }));
  return g;
}

// Wooden venetian blind (inspiration: study window), slats half open. Covers w x h, window
// plane at -z, top of the blind at `top`.
export function woodBlinds(w = 1.3, h = 1.4, top = 2.3) {
  const g = G(), wood = mat(0x8a5a36, { rough: 0.7 });
  g.add(box(w + 0.06, 0.06, 0.07, wood, { pos: [0, top - 0.03, 0.05] }));                 // head rail
  for (let y = top - 0.1; y > top - h; y -= 0.05) {
    const sl = box(w, 0.004, 0.05, wood, { pos: [0, y, 0.05], cast: true }); sl.rotation.x = 0.55; g.add(sl);
  }
  [-w / 3, w / 3].forEach(x => g.add(box(0.008, h, 0.004, 0xd9c7a8, { pos: [x, top - h / 2, 0.075], cast: false })));  // ladder tapes
  return g;
}

// Large abstract canvas in a slim black frame (earthy beige / charcoal / terracotta / olive).
// Wall at -z, centre at height y.
export function canvasArt(w = 1.0, h = 0.8, y = 1.6) {
  const g = G(), cz = 0.02;
  g.add(box(w, h, 0.04, BLACK, { pos: [0, y, cz] }));
  g.add(box(w - 0.05, h - 0.05, 0.01, 0xece6da, { pos: [0, y, cz + 0.022] }));
  [[-0.22, 0.1, 0.36, 0.3, 0xc9b79c], [0.15, 0.12, 0.26, 0.22, 0x3b3c3e], [0.05, -0.15, 0.5, 0.12, 0xb5653f], [-0.3, -0.2, 0.14, 0.18, 0x6b7a4a]]
    .forEach(([x, yy, ww, hh, c]) => g.add(box(ww * w, hh * h / 0.8, 0.005, c, { pos: [x * w, y + yy * h / 0.8, cz + 0.03] })));
  return g;
}

// Small backyard GUDANG (storage room), w x d inside (default 1.5 x 1.5 m), built into a
// corner: it uses the existing boundary wall on its LEFT (-x) and adds three light walls
// (8 cm light-steel + calcium-silicate board, painted white): FRONT (-z) with a 70 cm aluminium
// door, RIGHT (+x) with a louvre vent, BACK (+z). It stands on a 10 cm concrete plinth (the yard
// gets rain through the void) and reaches the yard roof (`h`). Inside: steel shelving on the
// left and back walls with boxes, a step ladder and a few tools.
// Origin = inner front-left corner on the floor; the room spans x 0..w, z 0..d.
export function gudang(w = 1.5, d = 1.5, h = 2.78) {
  const g = G(), t = 0.08, wm = mat(0xf3f3f0, { rough: 0.95 }), alu = mat(0x5f6366, { metal: 0.6, rough: 0.4 });
  const blk = mat(BLACK, { metal: 0.5, rough: 0.45 }), steel = mat(0x9aa0a6, { metal: 0.6, rough: 0.45 });
  const wall = (W, D, x, z) => { const m = box(W, h, D, wm, { pos: [x, h / 2, z] }); m.userData.collide = true; g.add(m); };
  g.add(box(w + t, 0.1, d + 2 * t, mat(0xb9b6ae, { rough: 0.9 }), { pos: [(w + t) / 2, 0.05, d / 2] }));   // plinth
  // front wall with a 70 cm door opening near the right end
  const dw = 0.7, dx0 = w - 0.1 - dw, dh = 2.05;
  wall(dx0, t, dx0 / 2, -t / 2);
  wall(w + t - (dx0 + dw), t, (dx0 + dw + w + t) / 2, -t / 2);
  g.add(box(dw, h - dh, t, wm, { pos: [dx0 + dw / 2, dh + (h - dh) / 2, -t / 2] }));           // lintel
  // aluminium door (closed), frame, handle
  g.add(box(dw - 0.02, dh - 0.12, 0.04, alu, { pos: [dx0 + dw / 2, 0.1 + (dh - 0.12) / 2, -t / 2] }));
  [0.6, 1.2, 1.7].forEach(y => g.add(box(dw - 0.1, 0.01, 0.005, mat(0x4a4e52), { pos: [dx0 + dw / 2, y, -t / 2 - 0.022] })));
  g.add(box(0.12, 0.025, 0.04, blk, { pos: [dx0 + dw - 0.12, 1.0, -t / 2 - 0.04] }));
  // right + back walls
  wall(t, d + 2 * t, w + t / 2, d / 2);
  wall(w + t, t, (w + t) / 2, d + t / 2);
  // louvre vent high on the right wall (outside face)
  for (let i = 0; i < 4; i++) g.add(box(0.012, 0.03, 0.3, alu, { pos: [w + t + 0.008, 2.25 + i * 0.05, d / 2] }));
  // inside: steel shelving along the left wall and the back wall
  const shelf = (len, alongX, x0, z0) => {
    const dep = 0.4, sh = G();
    [0.35, 0.8, 1.25, 1.7].forEach(y => sh.add(box(alongX ? len : dep, 0.02, alongX ? dep : len, steel, { pos: [alongX ? len / 2 : dep / 2, 0.1 + y, alongX ? dep / 2 : len / 2] })));
    [[0, 0], [1, 0], [0, 1], [1, 1]].forEach(([a, b]) => sh.add(box(0.03, 1.85, 0.03, steel, { pos: [(alongX ? a * len : a * dep), 0.1 + 0.925, (alongX ? b * dep : b * len)] })));
    sh.position.set(x0, 0, z0); g.add(sh); return sh;
  };
  shelf(d - 0.45, false, 0.02, 0.02);                     // left wall, front part
  shelf(w - 0.04, true, 0.02, d - 0.42);                  // back wall
  // TIDY: matching storage bins in neat rows (rattan-look below, light grey above), labels facing out
  const bin = (x, y, z, c, rotY = 0) => { const b = G(box(0.34, 0.26, 0.32, c, { pos: [0, 0.13, 0] }), box(0.12, 0.04, 0.005, 0xf4f1ea, { pos: [0, 0.17, 0.161] })); b.position.set(x, y, z); b.rotation.y = rotY; g.add(b); };
  [0.35, 0.8].forEach((y, r) => [0.25, 0.65].forEach(z => bin(0.2, 0.1 + y + 0.01, z, r ? 0xd9d6cf : 0xc8a46e, Math.PI / 2)));
  [1.25, 1.7].forEach(y => [0.25, 0.65].forEach(z => bin(0.2, 0.1 + y + 0.01, z, 0xd9d6cf, Math.PI / 2)));
  [0.35, 0.8, 1.25, 1.7].forEach((y, r) => [0.25, 0.65, 1.05].forEach(x => bin(x, 0.1 + y + 0.01, d - 0.22, r < 2 ? 0xc8a46e : 0xd9d6cf)));
  // tools hung neatly on the inside of the right wall: folding ladder flat on two hooks, broom + mop
  g.add(box(0.03, 1.5, 0.42, mat(0xb8bdc2, { metal: 0.6, rough: 0.4 }), { pos: [w - 0.03, 0.95, 0.75] }));
  [0.55, 0.95].forEach(z => g.add(box(0.06, 0.02, 0.02, blk, { pos: [w - 0.03, 1.72, z] })));
  [[0.3, 0x8a5a36], [0.42, 0x4a6075]].forEach(([z, c]) => g.add(cyl(0.012, 0.012, 1.25, c, { pos: [w - 0.05, 0.8, z], seg: 6 })));
  return g;
}

// Backyard STORAGE WALL (instead of a gudang room): built-in full-height cabinets against a wall,
// on a 10 cm concrete plinth. Weatherproof light-oak-look ACP doors in two rows (short top
// doors for long-term stuff, tall doors below), slim black bar handles. Back at -z, opens to +z.
export function storageWall(len = 3.0, h = 2.5, d = 0.6) {
  const g = G(), acp = mat(0xcaa676, { rough: 0.6 }), body = mat(0xe9e6df, { rough: 0.8 }), blk = mat(BLACK, { metal: 0.5, rough: 0.45 });
  g.add(box(len + 0.04, 0.1, d + 0.04, mat(0xb9b6ae, { rough: 0.9 }), { pos: [0, 0.05, 0] }));     // concrete plinth
  const carcass = box(len, h, d, body, { pos: [0, 0.1 + h / 2, 0] }); carcass.userData.collide = true; g.add(carcass);
  const n = Math.max(2, Math.round(len / 0.5)), dw = len / n, split = 0.1 + h - 0.55;   // top row 55 cm
  for (let i = 0; i < n; i++) {
    const x = -len / 2 + (i + 0.5) * dw;
    g.add(box(dw - 0.008, split - 0.12, 0.02, acp, { pos: [x, 0.11 + (split - 0.12) / 2, d / 2 + 0.01] }));          // tall door
    g.add(box(dw - 0.008, 0.53, 0.02, acp, { pos: [x, split + 0.275, d / 2 + 0.01] }));                                // top door
    const hx = x + (i % 2 ? -1 : 1) * (dw / 2 - 0.05);
    g.add(box(0.014, 0.4, 0.02, blk, { pos: [hx, 1.05, d / 2 + 0.035] }));
    g.add(box(0.014, 0.2, 0.02, blk, { pos: [hx, split + 0.12, d / 2 + 0.035] }));
  }
  return g;
}
