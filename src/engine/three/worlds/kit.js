/**
 * Geometry kit shared by every generated world.
 *
 * Blocks are written straight into one vertex buffer per finish ("matte", "gloss", "glow"...), so a scene made
 * of thousands of parts costs a handful of draw calls. Colour, a soft top-to-bottom gradient and the bevel live
 * in the vertices: that is what keeps plain blocks from looking flat.
 */
import * as THREE from 'three';

/** Small deterministic generator (mulberry32) with the few helpers the builders need. */
export function createRng(seed) {
  let a = (Math.round(Number(seed) || 0) * 2654435761 + 0x9e3779b9) >>> 0;
  const next = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  for (let i = 0; i < 4; i++) next();
  return {
    next,
    range: (lo, hi) => lo + (hi - lo) * next(),
    int: (lo, hi) => Math.floor(lo + (hi - lo + 1) * next()),
    pick: (list) => list[Math.floor(next() * list.length) % list.length],
    chance: (p) => next() < p,
    sign: () => (next() < 0.5 ? -1 : 1),
  };
}

// ---------------------------------------------------------------- colours

const cache = new Map();
/** Linear [r, g, b] of a hex colour (arrays pass through). */
export function rgb(color) {
  if (Array.isArray(color)) return color;
  if (!cache.has(color)) {
    const c = new THREE.Color(color);
    cache.set(color, [c.r, c.g, c.b]);
  }
  return cache.get(color);
}
export const mix = (a, b, t) => {
  const x = rgb(a);
  const y = rgb(b);
  return [x[0] + (y[0] - x[0]) * t, x[1] + (y[1] - x[1]) * t, x[2] + (y[2] - x[2]) * t];
};
export const mul = (a, k) => rgb(a).map((v) => v * k);
const hsl = { h: 0, s: 0, l: 0 };
const tmpColor = new THREE.Color();
/** Shift hue / saturation / lightness (all relative, -1..1). */
export function tint(color, dh = 0, ds = 0, dl = 0) {
  tmpColor.setRGB(...rgb(color)).getHSL(hsl);
  tmpColor.setHSL((hsl.h + dh + 1) % 1, Math.max(0, Math.min(1, hsl.s + ds)), Math.max(0, Math.min(1, hsl.l + dl)));
  return [tmpColor.r, tmpColor.g, tmpColor.b];
}

// ---------------------------------------------------------------- shape templates: { p, n, i, y0, y1 }

function finish(p, n, i) {
  let y0 = Infinity;
  let y1 = -Infinity;
  for (let k = 1; k < p.length; k += 3) {
    if (p[k] < y0) y0 = p[k];
    if (p[k] > y1) y1 = p[k];
  }
  return { p, n, i, y0, y1 };
}

const SIGNS = [];
for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) SIGNS.push([x, y, z]);

/** Topology of a bevelled box: 8 corners x 3 vertices, one per touching face. Same for every size. */
const CHAMFER_INDEX = (() => {
  const pos = (c, axis) => SIGNS[c].map((s, k) => s * (k === axis ? 1 : 0.8));
  const tris = [];
  const add = (...ids) => {
    const [a, b, c] = ids.map((id) => pos(Math.floor(id / 3), id % 3));
    const u = b.map((v, k) => v - a[k]);
    const w = c.map((v, k) => v - a[k]);
    const nx = u[1] * w[2] - u[2] * w[1];
    const ny = u[2] * w[0] - u[0] * w[2];
    const nz = u[0] * w[1] - u[1] * w[0];
    if (nx * a[0] + ny * a[1] + nz * a[2] < 0) tris.push(ids[0], ids[2], ids[1]);
    else tris.push(...ids);
  };
  const quad = (a, b, c, d) => {
    add(a, b, c);
    add(a, c, d);
  };
  const corner = (s) => SIGNS.findIndex((t) => t.every((v, k) => v === s[k]));
  for (let axis = 0; axis < 3; axis++) {
    const [u, v] = [(axis + 1) % 3, (axis + 2) % 3];
    for (const s of [-1, 1]) {
      const at = (a, b) => {
        const c = [0, 0, 0];
        c[axis] = s;
        c[u] = a;
        c[v] = b;
        return corner(c);
      };
      const loop = [at(-1, -1), at(1, -1), at(1, 1), at(-1, 1)];
      quad(...loop.map((c) => c * 3 + axis));
      // Edge strips along `axis` between the faces u and v
      const e = (a, b, end) => {
        const c = [0, 0, 0];
        c[axis] = end;
        c[u] = a;
        c[v] = b;
        return corner(c);
      };
      for (const t of [-1, 1]) {
        const [p, q] = [e(s, t, -1), e(s, t, 1)];
        quad(p * 3 + u, q * 3 + u, q * 3 + v, p * 3 + v);
      }
    }
  }
  for (let c = 0; c < 8; c++) add(c * 3, c * 3 + 1, c * 3 + 2);
  return tris;
})();

/** Bevelled block standing on y = 0. `taper` shrinks the top, `jitter` moves the corners (rocks). */
function chamferBox(w, h, d, bevel, taper = 1, jitter = null) {
  const b = Math.min(bevel, w * 0.45, h * 0.45, d * 0.45);
  const [tx, tz] = Array.isArray(taper) ? taper : [taper, taper];
  const slope = [((1 - tx) * w) / 2 / h, ((1 - tz) * d) / 2 / h];
  const p = [];
  const n = [];
  for (const [sx, sy, sz] of SIGNS) {
    const j = jitter ? [jitter.range(-1, 1), jitter.range(-1, 1), jitter.range(-1, 1)] : null;
    for (let axis = 0; axis < 3; axis++) {
      let x = sx * (w / 2 - (axis === 0 ? 0 : b));
      let y = h / 2 + sy * (h / 2 - (axis === 1 ? 0 : b));
      let z = sz * (d / 2 - (axis === 2 ? 0 : b));
      const t = y / h;
      x *= 1 + (tx - 1) * t;
      z *= 1 + (tz - 1) * t;
      if (j) {
        x += j[0] * w * 0.13;
        y += sy > 0 ? j[1] * h * 0.14 : 0;
        z += j[2] * d * 0.13;
      }
      p.push(x, y, z);
      const nn = [axis === 0 ? sx : 0, axis === 1 ? sy : axis === 0 ? slope[0] : slope[1], axis === 2 ? sz : 0];
      const len = Math.hypot(...nn);
      n.push(nn[0] / len, nn[1] / len, nn[2] / len);
    }
  }
  return finish(p, n, CHAMFER_INDEX);
}

/** Softly rounded block (leaves, clouds, candy): a cube grid pushed onto a rounded box. */
function roundedBox(w, h, d, r, seg = 2) {
  const rad = Math.min(r, w * 0.499, h * 0.499, d * 0.499);
  const half = [w / 2, h / 2, d / 2];
  const p = [];
  const n = [];
  const idx = [];
  const line = (size) => {
    const out = [];
    for (let k = 0; k <= seg; k++) out.push(-size + rad * (1 - Math.tan((1 - k / seg) * (Math.PI / 4))));
    return [...out, ...out.map((v) => -v).reverse()];
  };
  const lines = half.map(line);
  const m = lines[0].length;
  for (let axis = 0; axis < 3; axis++) {
    const u = (axis + 1) % 3;
    const v = (axis + 2) % 3;
    for (const s of [-1, 1]) {
      const base = p.length / 3;
      for (let a = 0; a < m; a++) {
        for (let b = 0; b < m; b++) {
          const q = [0, 0, 0];
          q[axis] = s * half[axis];
          q[u] = lines[u][a];
          q[v] = lines[v][b];
          const inner = q.map((val, k) => Math.max(-half[k] + rad, Math.min(half[k] - rad, val)));
          const dir = q.map((val, k) => val - inner[k]);
          const len = Math.hypot(...dir) || 1;
          p.push(inner[0] + (dir[0] / len) * rad, inner[1] + (dir[1] / len) * rad + h / 2, inner[2] + (dir[2] / len) * rad);
          n.push(dir[0] / len, dir[1] / len, dir[2] / len);
        }
      }
      for (let a = 0; a < m - 1; a++) {
        for (let b = 0; b < m - 1; b++) {
          const k = base + a * m + b;
          if (s > 0) idx.push(k, k + m, k + 1, k + 1, k + m, k + m + 1);
          else idx.push(k, k + 1, k + m, k + 1, k + m + 1, k + m);
        }
      }
    }
  }
  return finish(p, n, idx);
}

/** Turned shape: profile is a list of [radius, y, normalOut, normalUp], bottom to top. */
function lathe(profile, seg, twist = 0) {
  const p = [];
  const n = [];
  const idx = [];
  for (const [r, y, no, nu] of profile) {
    const len = Math.hypot(no, nu) || 1;
    for (let k = 0; k <= seg; k++) {
      const a = (k / seg) * Math.PI * 2 + twist;
      p.push(Math.sin(a) * r, y, Math.cos(a) * r);
      n.push((Math.sin(a) * no) / len, nu / len, (Math.cos(a) * no) / len);
    }
  }
  for (let j = 0; j < profile.length - 1; j++) {
    for (let k = 0; k < seg; k++) {
      const a = j * (seg + 1) + k;
      const b = a + seg + 1;
      idx.push(a, a + 1, b, a + 1, b + 1, b);
    }
  }
  return finish(p, n, idx);
}

function cylinderShape(r0, r1, h, seg, bevel) {
  const b = Math.min(bevel, h * 0.45, Math.max(r0, r1) * 0.45);
  const s = (r0 - r1) / h;
  const out = [[0, 0, 0, -1], [Math.max(0, r0 - b), 0, 0, -1], [r0, b, 1, s], [r1, h - b, 1, s]];
  if (r1 > 0.001) out.push([Math.max(0, r1 - b), h, 0, 1], [0, h, 0, 1]);
  return lathe(out, seg, seg <= 8 ? Math.PI / seg : 0);
}

function sphereShape(r, seg, from = 0, to = 1) {
  const rows = Math.max(4, Math.round(seg * 0.6));
  const out = [];
  for (let k = 0; k <= rows; k++) {
    const a = -Math.PI / 2 + Math.PI * (from + (to - from) * (k / rows));
    out.push([Math.cos(a) * r, Math.sin(a) * r, Math.cos(a), Math.sin(a)]);
  }
  return lathe(out, seg);
}

function torusShape(r, tube, seg, arc) {
  const p = [];
  const n = [];
  const idx = [];
  const ring = 10;
  for (let j = 0; j <= seg; j++) {
    const u = (j / seg) * arc;
    for (let k = 0; k <= ring; k++) {
      const v = (k / ring) * Math.PI * 2;
      p.push((r + tube * Math.cos(v)) * Math.cos(u), (r + tube * Math.cos(v)) * Math.sin(u), tube * Math.sin(v));
      n.push(Math.cos(v) * Math.cos(u), Math.cos(v) * Math.sin(u), Math.sin(v));
    }
  }
  for (let j = 0; j < seg; j++) {
    for (let k = 0; k < ring; k++) {
      const a = j * (ring + 1) + k;
      const b = a + ring + 1;
      idx.push(a, b, a + 1, b, b + 1, a + 1);
    }
  }
  return finish(p, n, idx);
}

/** Convex or simple polygon (x, y) extruded along z, hard edges with a thin bevel. */
function extrudeShape(points, depth, bevel = 0) {
  const shape = new THREE.Shape(points.map(([x, y]) => new THREE.Vector2(x, y)));
  const geo = new THREE.ExtrudeGeometry(shape, { depth: Math.max(0.001, depth - bevel * 2), bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelOffset: -bevel, bevelSegments: 1, curveSegments: 8 });
  geo.translate(0, 0, -depth / 2 + bevel);
  const p = Array.from(geo.attributes.position.array);
  const n = Array.from(geo.attributes.normal.array);
  geo.dispose();
  return finish(p, n, p.length / 3 > 0 ? Array.from({ length: p.length / 3 }, (_, k) => k) : []);
}

/** Facetted copy: every triangle gets its own normal (crystals, rocks). */
function facet(shape) {
  const p = [];
  const n = [];
  const { p: sp, i } = shape;
  for (let k = 0; k < i.length; k += 3) {
    const [a, b, c] = [i[k] * 3, i[k + 1] * 3, i[k + 2] * 3];
    const ux = sp[b] - sp[a];
    const uy = sp[b + 1] - sp[a + 1];
    const uz = sp[b + 2] - sp[a + 2];
    const vx = sp[c] - sp[a];
    const vy = sp[c + 1] - sp[a + 1];
    const vz = sp[c + 2] - sp[a + 2];
    const nx = uy * vz - uz * vy;
    const ny = uz * vx - ux * vz;
    const nz = ux * vy - uy * vx;
    const len = Math.hypot(nx, ny, nz);
    if (len < 1e-9) continue;
    for (const o of [a, b, c]) {
      p.push(sp[o], sp[o + 1], sp[o + 2]);
      n.push(nx / len, ny / len, nz / len);
    }
  }
  return finish(p, n, Array.from({ length: p.length / 3 }, (_, k) => k));
}

/** Centred BufferGeometry of a kit block, for subjects made of separate meshes. */
export function shapeGeometry(kind, w, h, d, bevel, ...rest) {
  let shape;
  if (kind === 'soft') {
    const [seg, taper = 1] = rest;
    shape = roundedBox(w, h, d, bevel, seg);
    // One number for both sides, or [across, deep]
    const [tx, tz] = [taper].flat().length === 2 ? taper : [taper, taper];
    if (tx !== 1 || tz !== 1) {
      for (let i = 0; i < shape.p.length; i += 3) {
        const t = shape.p[i + 1] / h;
        shape.p[i] *= 1 + (tx - 1) * t;
        shape.p[i + 2] *= 1 + (tz - 1) * t;
      }
    }
  } else {
    shape = chamferBox(w, h, d, bevel, rest[0]);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(shape.p, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(shape.n, 3));
  geo.setIndex(shape.i);
  geo.translate(0, -h / 2, 0);
  return geo;
}

// ---------------------------------------------------------------- the kit

export class WorldKit {
  constructor(rng) {
    this.rng = rng;
    this.batches = new Map();
    this.matrix = new THREE.Matrix4();
    this.stack = [];
  }

  /** Runs `draw` in a local frame: composite props are written once and placed anywhere. */
  at(x, y, z, options, draw) {
    const fn = typeof options === 'function' ? options : draw;
    const { ry = 0, rx = 0, rz = 0, s = 1 } = typeof options === 'function' ? {} : options;
    this.stack.push(this.matrix.clone());
    const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ'));
    this.matrix.multiply(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), q, new THREE.Vector3(s, s, s)));
    fn(this);
    this.matrix.copy(this.stack.pop());
  }

  /**
   * Adds a shape. Options: ry/rx/rz rotation around the base point, `top` colour of the upward faces,
   * `shade` darkening at the foot (default 0.22), `flat` facets, `alpha` for the additive finishes.
   */
  add(finishName, shape, color, [x, y, z], o = {}) {
    const src = o.flat ? facet(shape) : shape;
    if (!this.batches.has(finishName)) this.batches.set(finishName, { p: [], n: [], c: [], i: [] });
    const out = this.batches.get(finishName);
    const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(o.rx || 0, o.ry || 0, o.rz || 0, 'YXZ'));
    const m = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), q, new THREE.Vector3(...(o.scale || [1, 1, 1]))).premultiply(this.matrix);
    const e = m.elements;
    const nm = new THREE.Matrix3().getNormalMatrix(m).elements;
    const base = out.p.length / 3;
    const c = rgb(color);
    const top = o.top ? rgb(o.top) : null;
    const lit = finishName === 'glow' || finishName === 'beam';
    const shade = o.shade ?? (lit ? 0 : 0.22);
    const span = Math.max(1e-6, src.y1 - src.y0);
    const { p, n, i } = src;
    for (let k = 0; k < p.length; k += 3) {
      const px = p[k];
      const py = p[k + 1];
      const pz = p[k + 2];
      out.p.push(e[0] * px + e[4] * py + e[8] * pz + e[12], e[1] * px + e[5] * py + e[9] * pz + e[13], e[2] * px + e[6] * py + e[10] * pz + e[14]);
      const nx = nm[0] * n[k] + nm[3] * n[k + 1] + nm[6] * n[k + 2];
      const ny = nm[1] * n[k] + nm[4] * n[k + 1] + nm[7] * n[k + 2];
      const nz = nm[2] * n[k] + nm[5] * n[k + 1] + nm[8] * n[k + 2];
      const len = Math.hypot(nx, ny, nz) || 1;
      out.n.push(nx / len, ny / len, nz / len);
      const t = (py - src.y0) / span;
      const f = o.fade ? o.fade(t, px, pz) : 1 - shade * (1 - t);
      const col = top && n[k + 1] > 0.7 ? top : c;
      out.c.push(col[0] * f, col[1] * f, col[2] * f);
    }
    // A mirrored frame would turn the triangles inside out
    const flip = m.determinant() < 0;
    for (let k = 0; k < i.length; k += 3) {
      if (flip) out.i.push(base + i[k], base + i[k + 2], base + i[k + 1]);
      else out.i.push(base + i[k], base + i[k + 1], base + i[k + 2]);
    }
    return this;
  }

  box(f, color, [w, h, d], at, o = {}) {
    return this.add(f, chamferBox(w, h, d, o.bevel ?? Math.min(w, h, d) * 0.09, o.taper, o.jitter ? this.rng : null), color, at, o);
  }
  /** Box placed by its centre: for parts that rotate around themselves. */
  cbox(f, color, [w, h, d], at, o = {}) {
    const shape = chamferBox(w, h, d, o.bevel ?? Math.min(w, h, d) * 0.09, o.taper);
    return this.add(f, finish(shape.p.map((v, k) => (k % 3 === 1 ? v - h / 2 : v)), shape.n, shape.i), color, at, o);
  }
  soft(f, color, [w, h, d], at, o = {}) {
    return this.add(f, roundedBox(w, h, d, o.r ?? Math.min(w, h, d) * 0.3, o.seg ?? 2), color, at, o);
  }
  cyl(f, color, [r0, r1, h], at, o = {}) {
    return this.add(f, cylinderShape(r0, r1, h, o.seg ?? 16, o.bevel ?? Math.min(r0 || r1, h) * 0.12), color, at, o);
  }
  ball(f, color, r, at, o = {}) {
    return this.add(f, sphereShape(r, o.seg ?? 16, o.from, o.to), color, at, o);
  }
  ring(f, color, [r, tube], at, o = {}) {
    return this.add(f, torusShape(r, tube, o.seg ?? 28, o.arc ?? Math.PI * 2), color, at, o);
  }
  poly(f, color, points, depth, at, o = {}) {
    return this.add(f, extrudeShape(points, depth, o.bevel ?? 0), color, at, o);
  }
  /** Flat quad from four corners (counter-clockwise), with a brightness per corner. For beams and floors. */
  quad(f, color, corners, k = [1, 1, 1, 1]) {
    const [a, b, c] = corners;
    const u = b.map((v, i) => v - a[i]);
    const w = c.map((v, i) => v - a[i]);
    const n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
    const shape = { p: corners.flat(), n: [...n, ...n, ...n, ...n], i: [0, 1, 2, 0, 2, 3], y0: 0, y1: 1 };
    let v = 0;
    return this.add(f, shape, color, [0, 0, 0], { fade: () => k[v++] });
  }
  /** Round light spot facing the camera side (+z): bright in the middle, gone at the rim. */
  halo(color, r, at, strength = 1, o = {}) {
    const rings = [[0, 1], [0.12, 0.72], [0.28, 0.4], [0.5, 0.16], [0.75, 0.04], [1, 0]];
    const p = [];
    const n = [];
    const i = [];
    const k = [];
    const seg = 24;
    for (const [t, power] of rings) {
      for (let s = 0; s <= seg; s++) {
        const a = (s / seg) * Math.PI * 2;
        p.push(Math.cos(a) * r * t, Math.sin(a) * r * t, 0);
        n.push(0, 0, 1);
        k.push(power * strength);
      }
    }
    for (let j = 0; j < rings.length - 1; j++) {
      for (let s = 0; s < seg; s++) {
        const a = j * (seg + 1) + s;
        i.push(a, a + seg + 1, a + 1, a + 1, a + seg + 1, a + seg + 2);
      }
    }
    let v = 0;
    return this.add('beam', { p, n, i, y0: 0, y1: 1 }, color, at, { ...o, fade: () => k[v++] });
  }

  /** Roblox studs on top of a block: sparse use only, they are the brand signature. */
  studs(f, color, [w, d], [x, y, z], o = {}) {
    const step = o.step ?? 1;
    const nx = Math.max(1, Math.floor(w / step));
    const nz = Math.max(1, Math.floor(d / step));
    for (let i = 0; i < nx; i++) {
      for (let j = 0; j < nz; j++) {
        this.cyl(f, color, [step * 0.3, step * 0.3, step * 0.18], [x + (i - (nx - 1) / 2) * step, y, z + (j - (nz - 1) / 2) * step], { seg: 12, shade: 0.1 });
      }
    }
    return this;
  }

  /** One mesh per finish. `materials` maps finish name to a (cached) material. */
  toMeshes(materials) {
    const group = new THREE.Group();
    for (const [name, b] of this.batches) {
      if (!b.i.length) continue;
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(b.p, 3));
      geo.setAttribute('normal', new THREE.Float32BufferAttribute(b.n, 3));
      geo.setAttribute('color', new THREE.Float32BufferAttribute(b.c, 3));
      geo.setIndex(b.i);
      const material = materials[name];
      if (!material) throw new Error(`Unknown finish: ${name}`);
      const mesh = new THREE.Mesh(geo, material);
      mesh.castShadow = !['glow', 'beam', 'water', 'lava', 'glass', 'far'].includes(name);
      mesh.receiveShadow = !['glow', 'beam', 'lava', 'far'].includes(name);
      mesh.renderOrder = name === 'beam' ? 3 : name === 'glass' ? 2 : 0;
      mesh.frustumCulled = false;
      group.add(mesh);
    }
    return group;
  }
}
