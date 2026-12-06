// facade.js — the real street front, modelled on the photo of the finished house:
// two-tone cream plaster + taupe stone-spray cladding, charcoal reveals and frames, a
// floor-to-ceiling window on Lantai 2, an entrance canopy over a raised tiled porch, a
// breeze-block fence and a pitched ribbed-metal roof.
//
// Local coords as everywhere in house.js: x 0..W runs LEFT → RIGHT as seen from the street
// (the parent `content` group mirrors x), z = 0 is the street edge of the lot.
import * as THREE from 'three';

// outdoor HDRI for reflections only (set by main.js once loaded) — glass picks it up
export const ENV = { tex: null };

export const FC = {
  cream: 0xefe6d1, taupe: 0xb3a594, charcoal: 0x3a3c3f, canopy: 0x5e5953,
  door: 0x7b7f83, frame: 0x26292c, coping: 0xa9a59c, tile: 0xd3cbbb,
};

/** World-scale UVs on a box (1 UV unit = 1 m), so textures keep their size on any panel.
 *  (ox, oy, oz) = where the box will sit, so neighbouring panels line up. */
export function worldUV(geo, ox = 0, oy = 0, oz = 0) {
  const p = geo.attributes.position, n = geo.attributes.normal, uv = geo.attributes.uv;
  for (let i = 0; i < p.count; i++) {
    const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)), az = Math.abs(n.getZ(i));
    const x = p.getX(i) + ox, y = p.getY(i) + oy, z = p.getZ(i) + oz;
    if (ax >= ay && ax >= az) uv.setXY(i, z, y);
    else if (ay >= az) uv.setXY(i, x, z);
    else uv.setXY(i, x, y);
  }
  uv.needsUpdate = true;
  return geo;
}

/** axis-aligned box from min/max corners, world-scale UVs */
function bx(group, x0, x1, y0, y1, z0, z1, material, { cast = true, receive = true } = {}) {
  const w = x1 - x0, h = y1 - y0, d = z1 - z0;
  if (w <= 0 || h <= 0 || d <= 0) return null;
  const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, cz = (z0 + z1) / 2;
  const m = new THREE.Mesh(worldUV(new THREE.BoxGeometry(w, h, d), cx, cy, cz), material);
  m.position.set(cx, cy, cz); m.castShadow = cast; m.receiveShadow = receive;
  group.add(m);
  return m;
}

/** facade materials (shared by house.js for the front walls themselves) */
export function facadeMaterials(TEX = {}) {
  const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.9, metalness: 0, ...o });
  const nor = TEX.plasterNor || null;
  const M = {
    cream: std(FC.cream, { roughness: 0.93, map: TEX.wall || null, normalMap: nor, normalScale: new THREE.Vector2(0.35, 0.35) }),
    taupe: std(FC.taupe, { roughness: 0.97, map: TEX.speckle || null, normalMap: nor, normalScale: new THREE.Vector2(1.1, 1.1) }),
    charcoal: std(FC.charcoal, { roughness: 0.75 }),
    canopy: std(FC.canopy, { roughness: 0.85, map: TEX.speckle || null }),
    frame: std(FC.frame, { roughness: 0.35, metalness: 0.6 }),
    door: std(FC.door, { roughness: 0.5, metalness: 0.15 }),
    coping: std(FC.coping, { roughness: 0.9, map: TEX.cement || null }),
    tile: std(FC.tile, { roughness: 0.55, map: TEX.porchTile || null }),
    roof: std(0x8e9094, { roughness: 0.5, metalness: 0.3, map: TEX.roof || null, envMapIntensity: 0.6 }),
    gutter: std(0x2e3033, { roughness: 0.4, metalness: 0.5 }),
    meter: std(0x4a4d50, { roughness: 0.6 }),
    glass: new THREE.MeshPhysicalMaterial({
      color: 0x22313a, roughness: 0.03, metalness: 0.1, transparent: true, opacity: 0.72,
      envMapIntensity: 2.2, side: THREE.DoubleSide, envMap: ENV.tex,
    }),
    frosted: new THREE.MeshPhysicalMaterial({
      color: 0xc9d2d6, roughness: 0.45, transmission: 0, transparent: true, opacity: 0.85, side: THREE.DoubleSide,
    }),
    light: new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfff2d6, emissiveIntensity: 0.8 }),
  };
  M.glass.userData.reflective = true;
  return M;
}

/** a framed window set into a hole of the wall whose OUTER face is at z = zo.
 *  mullions: x positions of vertical bars; transoms: [{y, x0, x1}] horizontal bars. */
function windowSet(group, M, x0, x1, y0, y1, zo, { mullions = [], transoms = [], glass } = {}) {
  const f = 0.05, d = 0.07, zc = zo + 0.05;      // frame sits 5 cm inside the outer face
  const z0 = zc - d / 2, z1 = zc + d / 2;
  bx(group, x0, x1, y0, y0 + f, z0, z1, M.frame);
  bx(group, x0, x1, y1 - f, y1, z0, z1, M.frame);
  bx(group, x0, x0 + f, y0, y1, z0, z1, M.frame);
  bx(group, x1 - f, x1, y0, y1, z0, z1, M.frame);
  mullions.forEach(x => bx(group, x - f / 2, x + f / 2, y0, y1, z0, z1, M.frame));
  transoms.forEach(t => bx(group, t.x0 ?? x0, t.x1 ?? x1, t.y - f / 2, t.y + f / 2, z0, z1, M.frame));
  bx(group, x0 + f, x1 - f, y0 + f, y1 - f, zc - 0.006, zc + 0.006, glass || M.glass, { cast: false });
}

/**
 * Build the street facade. Returns point lights (porch downlight) for night mode.
 * groups: { wallsExt, structure, roof, grounds } from buildHouse.
 */
export function buildFacade(groups, L, M, TEX = {}, version = 'default') {
  const { W, zCar, zF2, f2Back, FH } = L;
  const T = 0.13, SLAB = 0.22;
  const zo1 = zCar - T / 2;          // outer face, ground-floor front wall
  const zo2 = zF2 - T / 2;           // outer face, Lantai 2 front wall
  const E = groups.wallsExt, S = groups.structure, R = groups.roof, G = groups.grounds;
  const lights = [];

  /* ================= GROUND FLOOR (set back under the cantilever) ================= */
  // charcoal band between the door/window heads and the Lantai 2 soffit
  bx(E, 0, W, 2.46, FH - SLAB, zo1 - 0.02, zo1, M.charcoal);
  // charcoal pier carrying the house number, between the window and the door
  bx(E, 2.3, 2.5, 0, 2.46, zo1 - 0.03, zo1, M.charcoal);
  const plateMat = new THREE.MeshStandardMaterial({ map: TX_plate(TEX), roughness: 0.6 });
  const plate = bx(E, 2.315, 2.485, 1.94, 2.16, zo1 - 0.045, zo1 - 0.03,
    [M.charcoal, M.charcoal, M.charcoal, M.charcoal, M.charcoal, plateMat]);
  if (plate) plate.geometry = new THREE.BoxGeometry(0.17, 0.22, 0.015);   // default UVs → digits fill the face
  // taupe cladding panel right of the door (upper part), cream below
  bx(E, 3.2, 4.3, 1.15, 2.46, zo1 - 0.035, zo1, M.taupe);
  // (electricity token meter lives on the porch side wall, below)

  // window: big fixed pane + narrow casement on the right, transom across the top
  windowSet(E, M, 0.85, 2.3, 0.95, 2.45, zo1, { mullions: [1.88], transoms: [{ y: 2.2 }] });
  bx(E, 0.8, 2.35, 0.9, 0.95, zo1 - 0.06, zo1 + 0.02, M.cream);                 // sill

  // front door: grey flush leaf with a vertical groove, lever on the left (hinged right)
  const dz = zo1 + 0.05;
  bx(E, 2.5, 2.53, 0, 2.4, dz - 0.04, dz + 0.04, M.frame);
  bx(E, 3.17, 3.2, 0, 2.4, dz - 0.04, dz + 0.04, M.frame);
  bx(E, 2.5, 3.2, 2.37, 2.4, dz - 0.04, dz + 0.04, M.frame);
  bx(E, 2.53, 3.17, 0.12, 2.37, dz - 0.025, dz + 0.025, M.door);
  bx(E, 2.92, 2.926, 0.14, 2.35, dz - 0.027, dz - 0.025, M.frame, { cast: false });   // groove
  bx(E, 2.58, 2.6, 1.0, 1.1, dz - 0.05, dz - 0.025, M.frame);                         // rosette
  bx(E, 2.58, 2.72, 1.04, 1.065, dz - 0.075, dz - 0.05, M.frame);                     // lever
  bx(E, 2.585, 2.6, 0.86, 0.9, dz - 0.045, dz - 0.025, M.frame);                      // lock

  // raised tiled porch + entrance canopy (thin dark slab) with a downlight
  bx(G, 2.15, 4.86, 0, 0.12, zCar - 1.25, zo1, M.tile);
  bx(E, 1.8, 4.96, 2.46, 2.64, zCar - 1.3, zo1, M.canopy);
  const dl = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.012, 24), M.light);
  dl.position.set(2.86, 2.454, zCar - 0.62); E.add(dl);
  const pl = new THREE.PointLight(0xffd9a8, 0, 5, 2); pl.position.set(2.86, 2.38, zCar - 0.62); E.add(pl); lights.push(pl);

  // CARPORT CANOPY (Phase 1/2 buy list; Phase 3 left as it was): covers the front of the
  // driveway that the Lantai 2 overhang doesn't, from the L2 front face to ~30 cm short of the
  // street edge, full width. Cantilevered on three stainless tie rods anchored to the L2 wall
  // (clear of its windows), so there are no posts to hit with a car door. Black hollow-steel
  // frame, smoke solar-polycarbonate sheets, falling 20 cm to a front gutter.
  if (version !== 'phase3') {
    const steel = new THREE.MeshStandardMaterial({ color: 0x1f2124, roughness: 0.45, metalness: 0.5 });
    const sheet = new THREE.MeshPhysicalMaterial({ color: 0x8c949a, roughness: 0.25, metalness: 0, transparent: true, opacity: 0.45, side: THREE.DoubleSide });
    const zR = zo2 - 0.01, zFr = 0.3, yR = 2.72, yF = 2.52, dep = zR - zFr;
    const ang = Math.atan2(yR - yF, dep);
    const C = new THREE.Group(); E.add(C);
    const beam = (x0, x1, y, z, h = 0.1, d = 0.06) => { const m = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, h, d), steel); m.position.set((x0 + x1) / 2, y, z); m.castShadow = true; C.add(m); };
    beam(0, W, yR, zR - 0.03);                                         // ledger on the L2 face
    beam(0, W, yF, zFr, 0.12, 0.08);                                   // front beam
    const gut = new THREE.Mesh(new THREE.BoxGeometry(W, 0.08, 0.1), steel); gut.position.set(W / 2, yF - 0.02, zFr - 0.08); C.add(gut);   // gutter
    const len = Math.hypot(dep, yR - yF);
    for (let i = 0; i <= 5; i++) {                                     // rafters
      const x = Math.min(W - 0.03, Math.max(0.03, i * W / 5));
      const r = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.08, len), steel);
      r.position.set(x, (yR + yF) / 2, (zR + zFr) / 2); r.rotation.x = ang; r.castShadow = true; C.add(r);
    }
    const sh = new THREE.Mesh(new THREE.BoxGeometry(W, 0.008, len), sheet);
    sh.position.set(W / 2, (yR + yF) / 2 + 0.045, (zR + zFr) / 2); sh.rotation.x = ang; sh.receiveShadow = true; C.add(sh);
    const rod = new THREE.MeshStandardMaterial({ color: 0xb8bdc2, roughness: 0.3, metalness: 0.85 });
    [0.4, 2.6, 4.9].forEach(x => {                                     // tie rods: L2 wall -> front beam
      const a = new THREE.Vector3(x, 3.95, zo2), b = new THREE.Vector3(x, yF + 0.04, zFr + 0.05);
      const l = a.distanceTo(b), m = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, l, 8), rod);
      m.position.copy(a).add(b).multiplyScalar(0.5); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize()); C.add(m);
      const plate = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.14, 0.015), steel); plate.position.set(x, 3.95, zo2 - 0.008); C.add(plate);
    });
  }

  // right-hand porch wall (shared with the neighbour's porch): low cream wall with a
  // charcoal coping + end cap, and a slim charcoal post up to the canopy
  // Under the canopy that side is a FULL-HEIGHT wall (it carries the electricity token
  // meter, facing the door); forward of the canopy it drops to the low wall with a coping.
  const pz0 = zCar - 1.62, pz1 = zCar - 1.3;
  bx(E, 4.86, W, 0, 1.15, pz0, pz1, M.cream);                       // low wall, forward part
  bx(E, 4.84, W, 1.15, 1.19, pz0 - 0.02, pz1, M.charcoal);          // its coping
  bx(E, 4.84, W, 0, 1.19, pz0 - 0.04, pz0, M.charcoal);             // end cap
  bx(E, 4.86, W, 0, 2.46, pz1, zo1, M.cream);                       // full-height side wall under the canopy
  bx(E, 4.82, W, 1.15, 2.46, pz1 - 0.02, pz1 + 0.16, M.charcoal);   // charcoal edge where it steps down
  // electricity token meter on the inner face of that wall, facing the door
  bx(E, 4.76, 4.86, 1.62, 1.98, zCar - 0.78, zCar - 0.54, M.meter);
  bx(E, 4.758, 4.76, 1.76, 1.92, zCar - 0.74, zCar - 0.58, M.glass, { cast: false });

  // PDAM water supply point (photo): a low charcoal concrete plinth running from the porch
  // wall's end cap toward the street, with the meter assembly on top: grey PVC riser ->
  // brass gate valve (red handwheel) -> water meter (blue body, white dial cap) -> brass
  // fittings -> black pipe down into the plinth; plus a capped white PVC stub.
  {
    const P = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.5, metalness: 0, ...o });
    const pvc = P(0x8d9297), brass = P(0xb8913a, { metalness: 0.8, roughness: 0.35 }), red = P(0xc0283a),
      blue = P(0x2a5db0, { roughness: 0.35 }), white = P(0xf2f2f2, { roughness: 0.3 }), blk = P(0x1c1d1f);
    const cyl = (r, h, m, x, y, z, axis = 'y') => {
      const c = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 18), m);
      if (axis === 'z') c.rotation.x = Math.PI / 2;
      c.position.set(x, y, z); c.castShadow = true; G.add(c); return c;
    };
    const vz1 = pz0 - 0.04, vz0 = 0.7, ph = 0.12, mx = W - 0.26, py = ph + 0.11;
    bx(G, W - 0.55, W, 0, ph, vz0, vz1, M.charcoal);                     // plinth
    cyl(0.025, py - ph, pvc, mx, (ph + py) / 2, vz1 - 0.1);              // PVC riser by the wall
    cyl(0.025, 0.14, pvc, mx, py, vz1 - 0.17, 'z');                      // PVC elbow run
    cyl(0.03, 0.08, brass, mx, py, vz1 - 0.28, 'z');                     // gate valve body
    cyl(0.006, 0.06, brass, mx, py + 0.05, vz1 - 0.28);                  // valve stem
    const hw = new THREE.Mesh(new THREE.TorusGeometry(0.035, 0.008, 8, 20), red);
    hw.rotation.x = Math.PI / 2; hw.position.set(mx, py + 0.08, vz1 - 0.28); G.add(hw);   // red handwheel
    cyl(0.02, 0.1, brass, mx, py, vz1 - 0.37, 'z');                      // union
    bx(G, mx - 0.045, mx + 0.045, py - 0.05, py + 0.04, vz1 - 0.52, vz1 - 0.42, blue);   // meter body
    cyl(0.055, 0.06, white, mx, py + 0.07, vz1 - 0.47);                  // meter dial cap
    cyl(0.02, 0.12, brass, mx, py, vz1 - 0.58, 'z');                     // outlet fitting
    cyl(0.03, 0.05, brass, mx, py, vz1 - 0.66, 'z');                     // outlet valve
    cyl(0.022, py - ph, blk, mx, (ph + py) / 2 - 0.02, vz1 - 0.7);       // black pipe down into the plinth
    cyl(0.025, 0.24, white, W - 0.12, ph + 0.12, vz0 + 0.35);            // capped white PVC stub

    // In front of the plinth, at the street edge (photo): a young street tree tied to three
    // bamboo stakes in a small soil patch, and a tall galvanised street-light pole whose arm
    // reaches out along the row with an LED head.
    const soil = new THREE.Mesh(new THREE.CircleGeometry(0.32, 20), P(0x4a3624, { roughness: 1 }));
    soil.rotation.x = -Math.PI / 2; soil.position.set(W + 0.1, 0.012, 0.42); soil.receiveShadow = true; G.add(soil);
    const tree = new THREE.Group(); tree.position.set(W + 0.1, 0, 0.42); G.add(tree);
    const bark = P(0x6b5a45, { roughness: 0.9 }), bamboo = P(0xa58a5a, { roughness: 0.8 }), leaf = P(0x4e7a35, { roughness: 0.9 });
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.035, 3.6, 10), bark);
    trunk.position.set(0, 1.8, 0); trunk.rotation.z = 0.03; trunk.castShadow = true; tree.add(trunk);
    for (let k = 0; k < 3; k++) {                                         // bamboo tripod
      const a = k * 2.1 + 0.4, st = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.014, 2.1, 6), bamboo);
      st.position.set(Math.cos(a) * 0.16, 1.02, Math.sin(a) * 0.16);
      st.rotation.set(Math.sin(a) * 0.14, 0, -Math.cos(a) * 0.14); st.castShadow = true; tree.add(st);
    }
    // sparse young canopy: small leaf clusters on short side shoots from ~1.8 m up
    for (let k = 0; k < 14; k++) {
      const y = 1.8 + k * 0.13, a = k * 2.4, r = 0.12 + (k % 3) * 0.08;
      const lc = new THREE.Mesh(new THREE.IcosahedronGeometry(0.09 + (k % 4) * 0.025, 0), leaf);
      lc.position.set(Math.cos(a) * r, y, Math.sin(a) * r); lc.scale.set(1.3, 0.7, 1.1); lc.castShadow = true; tree.add(lc);
      if (k % 2 === 0) { const tw = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.008, r, 5), bark);
        tw.position.set(Math.cos(a) * r / 2, y - 0.03, Math.sin(a) * r / 2); tw.rotation.set(Math.sin(a) * 1.2, 0, -Math.cos(a) * 1.2); tree.add(tw); }
    }
    const galv = P(0xb9bec4, { metalness: 0.75, roughness: 0.38 }), PH = 8.2;
    const pole = new THREE.Group(); pole.position.set(W + 0.75, 0, 0.2); G.add(pole);
    const foot = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.08, 0.4), P(0x9d9a93, { roughness: 0.95 }));
    foot.position.y = 0.04; foot.receiveShadow = true; pole.add(foot);
    const plate = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.025, 0.28), galv); plate.position.y = 0.09; pole.add(plate);
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.085, PH, 16), galv);
    shaft.position.y = PH / 2 + 0.1; shaft.castShadow = true; pole.add(shaft);
    const armLen = 2.6, armTilt = 0.26;                                    // ~15 deg up, along the row (+x)
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.045, armLen, 12), galv);
    arm.rotation.z = -(Math.PI / 2 - armTilt);
    arm.position.set(Math.cos(armTilt) * armLen / 2, PH - 0.3 + Math.sin(armTilt) * armLen / 2, 0); arm.castShadow = true; pole.add(arm);
    const hx = Math.cos(armTilt) * armLen, hy = PH - 0.3 + Math.sin(armTilt) * armLen;
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.07, 0.24), P(0x8e949a, { metalness: 0.6, roughness: 0.4 }));
    head.position.set(hx + 0.2, hy + 0.02, 0); head.rotation.z = armTilt * 0.6; head.castShadow = true; pole.add(head);
    const lens = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.01, 0.18), M.light);
    lens.position.set(hx + 0.2, hy - 0.02, 0); lens.rotation.z = armTilt * 0.6; pole.add(lens);
    const sl = new THREE.PointLight(0xf4f1e8, 0, 18, 1.6); sl.position.set(hx + 0.2, hy - 0.15, 0); pole.add(sl); lights.push(sl);
  }

  /* ================= LANTAI 2 (cantilevered over the carport) ================= */
  // slab edge fascia (cream band) + cream soffit under the cantilever
  bx(S, 0, W, FH - SLAB - 0.03, FH + 0.05, zo2 - 0.06, zo2, M.cream);
  bx(S, 0, W, FH - SLAB - 0.02, FH - SLAB, zo2, zo1, M.cream, { cast: false });
  // cream cheeks over the exposed slab ends on both sides of the cantilever
  bx(S, -0.07, 0, FH - SLAB - 0.03, FH + 0.05, zo2 - 0.06, zo1, M.cream);
  bx(S, W, W + 0.07, FH - SLAB - 0.03, FH + 0.05, zo2 - 0.06, zo1, M.cream);
  // big taupe panel on the left, split by a reveal
  bx(E, 0, 2.27, FH + 0.2, 2 * FH - 0.02, zo2 - 0.05, zo2, M.taupe);
  bx(E, 0.56, 0.575, FH + 0.2, 2 * FH - 0.02, zo2 - 0.052, zo2 - 0.05, M.charcoal, { cast: false });
  // floor-to-ceiling window (master): narrow left section with a transom, big fixed pane right
  windowSet(E, M, 2.84, 3.9, FH + 0.08, FH + 2.15, zo2, { mullions: [3.26], transoms: [{ y: FH + 0.95, x0: 2.84, x1: 3.26 }] });
  // narrow bathroom window (KM/WC 1, frosted)
  windowSet(E, M, 4.25, 4.7, FH + 0.75, FH + 1.55, zo2, { glass: M.frosted });
  // taupe cladding under the bathroom window: a slim panel (7 cm proud) from the slab edge up
  // to just below the sill, split by a reveal. (Was a 45 cm deep box hanging below the slab,
  // which read as a storage cabinet.)
  bx(E, 3.95, W, FH - SLAB - 0.03, FH + 0.6, zo2 - 0.07, zo2, M.taupe);
  bx(E, 4.47, 4.485, FH - SLAB - 0.03, FH + 0.6, zo2 - 0.072, zo2 - 0.07, M.charcoal, { cast: false });

  /* ================= ROOF: pitched ribbed metal, ridge parallel to the street ================= */
  const pitch = THREE.MathUtils.degToRad(18), tanP = Math.tan(pitch);
  const zm = (zF2 + f2Back) / 2, yTop = 2 * FH, rise = (zm - zF2) * tanP;
  const ovF = 0.75, ovB = 0.5, th = 0.05;
  const plane = (zA, yA, zB, yB) => {
    const len = Math.hypot(zB - zA, yB - yA);
    const geo = worldUV(new THREE.BoxGeometry(W + 0.12, th, len));
    const m = new THREE.Mesh(geo, M.roof);
    m.position.set(W / 2, (yA + yB) / 2 + th / 2, (zA + zB) / 2);
    m.rotation.x = -Math.atan2(yB - yA, zB - zA);
    m.castShadow = true; m.receiveShadow = true; R.add(m);
  };
  const yEf = yTop - ovF * tanP, yEb = yTop - ovB * tanP, yR = yTop + rise;
  plane(zF2 - ovF, yEf, zm, yR);
  plane(zm, yR, f2Back + ovB, yEb);
  // ridge cap + front gutter + back fascia
  bx(R, -0.06, W + 0.06, yR + 0.02, yR + 0.1, zm - 0.12, zm + 0.12, M.gutter);
  bx(R, -0.06, W + 0.06, yEf - 0.16, yEf + 0.04, zF2 - ovF - 0.13, zF2 - ovF, M.gutter);
  bx(R, -0.06, W + 0.06, yEb - 0.12, yEb + 0.04, f2Back + ovB, f2Back + ovB + 0.04, M.gutter);
  // gable-end infill on both party walls (cream)
  const tri = new THREE.Shape();
  tri.moveTo(-zF2, 0); tri.lineTo(-f2Back, 0); tri.lineTo(-zm, rise); tri.closePath();
  [0, W].forEach(x => {
    const g = new THREE.ExtrudeGeometry(tri, { depth: T, bevelEnabled: false });
    const m = new THREE.Mesh(g, M.cream);
    m.rotation.y = Math.PI / 2;                 // shape-x → world -z, extrude → world +x
    m.position.set(x - T / 2, yTop, 0);
    m.castShadow = true; m.receiveShadow = true; R.add(m);
  });

  /* ================= FRONT YARD ================= */
  // left boundary: low cream wall with a concrete coping; its street end is a charcoal
  // breeze-block (roster) panel you can see through
  const bw = 0.15, fx0 = 0, fx1 = bw, fh = 1.4, rz = 0.85;
  bx(E, fx0, fx1, 0, fh, rz, zo1, M.cream);
  bx(E, fx0 - 0.01, fx1 + 0.02, fh, fh + 0.05, rz, zo1, M.coping);
  // roster panel: frame + grid of bars (4 cells along z × 6 cells up)
  bx(E, fx0, fx1, 0, 0.15, 0, rz, M.charcoal);
  bx(E, fx0, fx1, fh - 0.05, fh + 0.05, 0, rz, M.charcoal);
  const cellsZ = 4, cellsY = 6, gy0 = 0.15, gy1 = fh - 0.05, bar = 0.035;
  for (let i = 0; i <= cellsZ; i++) {
    const zc = 0.03 + (rz - 0.06) * i / cellsZ;                 // end bars 6 cm, inner bars thinner
    const w = (i === 0 || i === cellsZ) ? 0.06 : bar;
    bx(E, fx0, fx1, gy0, gy1, zc - w / 2, zc + w / 2, M.charcoal);
  }
  for (let j = 1; j < cellsY; j++) {
    const y = gy0 + (gy1 - gy0) * j / cellsY;
    bx(E, fx0, fx1, y - bar / 2, y + bar / 2, 0.06, rz - 0.06, M.charcoal);
  }

  // street: asphalt road with a concrete kerb along the front of the lot
  const road = new THREE.Mesh(new THREE.PlaneGeometry(40, 6),
    new THREE.MeshStandardMaterial({ color: 0x55585c, roughness: 0.95, map: TEX.asphalt || null }));
  road.rotation.x = -Math.PI / 2; road.position.set(W / 2, -0.015, -3.3); road.receiveShadow = true; G.add(road);
  bx(G, -15, W + 15, -0.03, 0.04, -0.3, 0, M.coping, { cast: false });

  return lights;
}

// house-number texture, flipped horizontally because the whole model is mirrored (scale.x = -1)
function TX_plate(TEX) {
  const t = TEX.plate; if (!t) return null;
  t.wrapS = THREE.RepeatWrapping; t.repeat.x = -1; t.offset.x = 1;
  return t;
}
