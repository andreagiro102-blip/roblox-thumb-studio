/** Second set of hats and hand props of the character rig: each entry fills a group with meshes. */
import * as THREE from 'three';

const V = (x, y) => new THREE.Vector2(x, y);

/** Small mesh helper bound to a group. */
function sculptor(group) {
  const add = (geometry, material, [x, y, z] = [0, 0, 0], [rx, ry, rz] = [0, 0, 0]) => {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(x, y, z);
    mesh.rotation.set(rx, ry, rz);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
    return mesh;
  };
  return add;
}

const lathe = (points, segs = 32) => new THREE.LatheGeometry(points.map(([x, y]) => V(x, y)), segs);

function extrude(points, depth, bevel = 0.03) {
  const shape = new THREE.Shape(points.map(([x, y]) => V(x, y)));
  const geo = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 2, curveSegments: 10 });
  geo.translate(0, 0, -depth / 2);
  return geo;
}

/** Hats sit on the head block: radius 0.58, from y -0.57 to 0.57, eyes around y 0.07, face towards +Z. */
export const HATS = {
  'ninja-mask'(g, { box, mat, color, accent }) {
    const add = sculptor(g);
    const cloth = mat(color, { roughness: 0.62, clearcoat: 0.08 });
    cloth.side = THREE.DoubleSide;
    const band = mat(accent, { roughness: 0.4 });
    const steel = mat('#dfe6f0', { roughness: 0.18, metalness: 0.8, clearcoat: 0.8 });
    // Cloth over the top and over mouth and nose: only a slit with the eyes stays open
    add(lathe([[0.001, 0.67], [0.4, 0.665], [0.55, 0.6], [0.635, 0.46], [0.645, 0.27], [0.6, 0.255]]), cloth);
    add(lathe([[0.6, -0.1], [0.645, -0.115], [0.65, -0.4], [0.58, -0.58], [0.36, -0.64], [0.3, -0.64]]), cloth);
    add(new THREE.CylinderGeometry(0.645, 0.645, 0.4, 28, 1, true, Math.PI * 0.36, Math.PI * 1.28), cloth, [0, 0.08, 0]);
    // Headband with a steel plate, knot and two tails behind
    add(lathe([[0.63, 0.25], [0.675, 0.26], [0.68, 0.44], [0.635, 0.46]]), band);
    add(box(0.5, 0.2, 0.07, 0.04, 0.02), steel, [0, 0.355, 0.675]);
    for (const sx of [-0.18, 0.18]) add(new THREE.SphereGeometry(0.03, 10, 8), band, [sx, 0.355, 0.715]);
    add(box(0.24, 0.22, 0.2, 0.06, 0.04), band, [0.2, 0.34, -0.7]);
    add(box(0.2, 0.9, 0.06, 0.03, 0.02), band, [0.52, 0.12, -0.9], [0.45, 0.3, 0.75]);
    add(box(0.2, 0.75, 0.06, 0.03, 0.02), band, [0.42, -0.1, -0.82], [0.35, 0.2, 0.35]);
  },

  'chef-hat'(g, { mat }) {
    const add = sculptor(g);
    // A chef's hat is white whatever the hat colour: it is what makes it readable
    const white = mat('#ffffff', { roughness: 0.6, clearcoat: 0.06 });
    add(lathe([[0.55, 0.3], [0.63, 0.31], [0.65, 0.36], [0.66, 0.78], [0.62, 0.84]], 36), white);
    // Puffy top: a ring of blobs around one in the middle
    add(new THREE.SphereGeometry(0.58, 24, 16), white, [0, 1.2, 0]).scale.set(1, 0.78, 1);
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2 + 0.2;
      add(new THREE.SphereGeometry(0.36, 18, 14), white, [Math.sin(a) * 0.5, 1.08 + (i % 2) * 0.06, Math.cos(a) * 0.5]);
    }
  },

  'witch-hat'(g, { box, mat, color, accent }) {
    const add = sculptor(g);
    const felt = mat(color, { roughness: 0.6, clearcoat: 0.1 });
    felt.side = THREE.DoubleSide;
    const band = mat(accent, { roughness: 0.35 });
    const gold = mat('#facc15', { roughness: 0.18, metalness: 0.8, clearcoat: 0.8 });
    // Wide brim, a little wavy
    const brim = lathe([[0.5, 0.38], [0.8, 0.34], [1.16, 0.3], [1.2, 0.33], [1.16, 0.37], [0.8, 0.43], [0.56, 0.47]], 40);
    const p = brim.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const r = Math.hypot(p.getX(i), p.getZ(i));
      p.setY(i, p.getY(i) + Math.max(0, r - 0.6) * 0.2 * Math.sin(Math.atan2(p.getX(i), p.getZ(i)) * 3 + 0.6));
    }
    brim.computeVertexNormals();
    add(brim, felt);
    // Cone in four stubby blocks, each one bent a bit more to the side
    let [x, y, tilt] = [0, 0.4, 0];
    for (const [r0, r1, h, bend] of [[0.62, 0.48, 0.42, 0.06], [0.48, 0.34, 0.42, 0.14], [0.35, 0.2, 0.4, 0.3], [0.21, 0.03, 0.46, 0.42]]) {
      tilt -= bend;
      add(new THREE.CylinderGeometry(r1, r0, h, 20), felt, [x - (Math.sin(tilt) * h) / 2, y + (Math.cos(tilt) * h) / 2, -0.02], [0, 0, tilt]);
      x -= Math.sin(tilt) * h * 0.9;
      y += Math.cos(tilt) * h * 0.9;
    }
    add(new THREE.CylinderGeometry(0.6, 0.645, 0.17, 28), band, [0, 0.53, 0]);
    for (const [w, h, dx, dy] of [[0.3, 0.06, 0, 0.1], [0.3, 0.06, 0, -0.1], [0.06, 0.26, -0.13, 0], [0.06, 0.26, 0.13, 0]]) add(box(w, h, 0.07, 0.015, 0.012), gold, [dx, 0.53 + dy, 0.645]);
  },

  'pirate-hat'(g, { box, mat, color, accent }) {
    const add = sculptor(g);
    const felt = mat(color, { roughness: 0.55, clearcoat: 0.12 });
    const trim = mat('#facc15', { roughness: 0.22, metalness: 0.7, clearcoat: 0.7 });
    const bone = mat('#ffffff', { roughness: 0.4 });
    const dark = mat('#0b0d14', { roughness: 0.6 });
    add(lathe([[0.001, 0.98], [0.4, 0.95], [0.58, 0.8], [0.66, 0.4], [0.6, 0.34]]), felt);
    // Brim folded up in front and behind: wide points at the sides, high in the middle
    const flap = (depth, border) => {
      const half = 1.12 + border;
      const geo = new THREE.BoxGeometry(2, 1, depth, 28, 4, 1);
      const p = geo.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const t = p.getX(i);
        const low = -0.09 + 0.1 * t * t - border * 0.4;
        const high = 0.16 + 0.74 * Math.cos((t * Math.PI) / 2) ** 1.25 + border;
        p.setXYZ(i, t * half, low + (high - low) * (p.getY(i) + 0.5), p.getZ(i) - (t * 1.12) ** 2 * 0.5);
      }
      geo.computeVertexNormals();
      return geo;
    };
    add(flap(0.09, 0.055), trim, [0, 0.38, 0.61], [-0.12, 0, 0]);
    add(flap(0.12, 0), felt, [0, 0.38, 0.65], [-0.12, 0, 0]);
    add(flap(0.12, 0), felt, [0, 0.36, -0.62], [-0.1, Math.PI, 0]);
    // Skull and crossed bones, kept to big shapes
    for (const rz of [0.6, -0.6]) add(box(0.62, 0.09, 0.05, 0.04, 0.02), bone, [0, 0.74, 0.69], [-0.12, 0, rz]);
    add(box(0.32, 0.28, 0.1, 0.1, 0.03), bone, [0, 0.84, 0.7], [-0.12, 0, 0]);
    add(box(0.2, 0.12, 0.09, 0.03, 0.02), bone, [0, 0.67, 0.72], [-0.12, 0, 0]);
    for (const sx of [-0.075, 0.075]) add(new THREE.SphereGeometry(0.045, 12, 10), dark, [sx, 0.84, 0.755]);
    // Feather
    const plume = mat(accent, { roughness: 0.5 });
    const feather = extrude([[0, 0], [0.2, 0.22], [0.36, 0.56], [0.66, 0.86], [0.98, 0.98], [0.78, 0.66], [0.62, 0.3], [0.34, 0.04], [0.1, -0.08]], 0.07, 0.035);
    add(feather, plume, [0.42, 0.86, 0.36], [0, 0.2, 0.32]);
    for (const [x, y, rz] of [[0.72, 1.32, -0.75], [0.98, 1.6, -0.85]]) add(box(0.34, 0.035, 0.12, 0.015, 0.01), mat('#ffffff', { roughness: 0.5 }), [x, y, 0.33], [0, 0.2, rz + 1.6]);
  },
};

/** Props are held at the origin and point along +Z; the palm closes around z 0. */
export const PROPS = {
  katana(g, { box, mat, color, accent }) {
    const add = sculptor(g);
    const steel = mat('#eef4ff', { roughness: 0.14, metalness: 0.45, clearcoat: 0.9, emissive: '#9db8e8', emissiveIntensity: 0.16 });
    const edge = mat('#ffffff', { emissive: '#ffffff', emissiveIntensity: 0.45 });
    const wrap = mat(color, { roughness: 0.55 });
    const gold = mat('#facc15', { roughness: 0.2, metalness: 0.8 });
    add(box(0.17, 0.2, 0.82, 0.06, 0.03), mat('#14161f', { roughness: 0.6 }), [0, 0, 0]);
    for (let i = 0; i < 5; i++) add(box(0.19, 0.22, 0.08, 0.04, 0.015), wrap, [0, 0, -0.3 + i * 0.15]);
    add(box(0.2, 0.23, 0.08, 0.05, 0.02), gold, [0, 0, -0.43]);
    add(new THREE.CylinderGeometry(0.27, 0.27, 0.07, 24), gold, [0, 0, 0.44], [Math.PI / 2, 0, 0]);
    // Long single-edged blade with a gentle curve
    const spine = [];
    const cut = [];
    const bow = (t) => 0.2 * t * t;
    for (let i = 0; i <= 14; i++) {
      const t = i / 14;
      spine.push([bow(t) + 0.1, 0.46 + t * 2.3]);
      cut.push([bow(t) - 0.1, 0.46 + t * 2.1]);
    }
    const blade = extrude([...cut, ...spine.reverse()], 0.045, 0.022);
    blade.rotateX(Math.PI / 2);
    add(blade, steel);
    const line = extrude([...cut.map(([x, y]) => [x - 0.018, y]), ...cut.map(([x, y]) => [x + 0.035, y]).reverse()], 0.06, 0.012);
    line.rotateX(Math.PI / 2);
    add(line, edge);
    add(box(0.05, 0.05, 0.4, 0.02, 0.01), mat(accent), [0.05, -0.12, -0.5], [0.5, 0.3, 0]);
    g.rotation.z = Math.PI / 4;
    g.userData.longProp = { tip: 2.75 };
  },

  pizza(g, { mat }) {
    const add = sculptor(g);
    const slice = new THREE.Group();
    g.add(slice);
    const put = sculptor(slice);
    const cheese = mat('#ffc93c', { roughness: 0.42, clearcoat: 0.3 });
    const crust = mat('#c9782e', { roughness: 0.7, clearcoat: 0.05 });
    const sauce = mat('#d8321f', { roughness: 0.4 });
    const salami = mat('#b3201c', { roughness: 0.36, clearcoat: 0.4 });
    const basil = mat('#3fa535', { roughness: 0.5 });
    // Slice drawn in XY, crust in the hand and tip away. Toppings on both faces: no pose can show a bare back
    put(extrude([[-0.66, 0], [0.66, 0], [0, 1.52]], 0.08, 0.04), crust);
    for (const side of [1, -1]) {
      put(extrude([[-0.6, 0.02], [0.6, 0.02], [0, 1.4]], 0.05, 0.025), sauce, [0, 0, side * 0.06]);
      put(extrude([[-0.53, 0.04], [0.53, 0.04], [0, 1.27]], 0.05, 0.03), cheese, [0, 0, side * 0.09]);
      for (const [x, y, r] of [[-0.23, 0.36, 0.165], [0.2, 0.48, 0.16], [-0.02, 0.88, 0.14]]) put(new THREE.CylinderGeometry(r, r, 0.07, 18), salami, [x, y, side * 0.14], [Math.PI / 2, 0, 0]);
      for (const [x, y, rz] of [[0.02, 0.2, 0.5], [-0.12, 0.64, -0.6], [0.1, 0.72, 1.1]]) put(new THREE.SphereGeometry(0.07, 10, 8), basil, [x, y, side * 0.15], [0, 0, rz]).scale.set(1.5, 0.8, 0.5);
    }
    put(new THREE.CapsuleGeometry(0.17, 1.16, 6, 16), crust, [0, -0.04, 0], [0, 0, Math.PI / 2]);
    slice.rotation.x = Math.PI / 2;
    slice.position.set(0, 0, 0.3);
    slice.scale.setScalar(1.12);
    g.rotation.z = Math.PI / 5;
    g.userData.longProp = { tip: 1.9 };
  },

  flashlight(g, { mat, color }) {
    const add = sculptor(g);
    const body = mat(color, { roughness: 0.3, clearcoat: 0.6 });
    const dark = mat('#1b1f2b', { roughness: 0.4, metalness: 0.3 });
    const lens = mat('#fff6cf', { emissive: '#ffe9a0', emissiveIntensity: 1.1, roughness: 0.1 });
    const turn = [Math.PI / 2, 0, 0];
    add(new THREE.CylinderGeometry(0.17, 0.17, 1.05, 20), body, [0, 0, 0.18], turn);
    for (const z of [-0.36, -0.1, 0.16, 0.42]) add(new THREE.CylinderGeometry(0.185, 0.185, 0.07, 20), dark, [0, 0, z], turn);
    add(new THREE.CylinderGeometry(0.33, 0.18, 0.32, 24), body, [0, 0, 0.84], turn);
    add(new THREE.CylinderGeometry(0.36, 0.36, 0.17, 24), dark, [0, 0, 1.06], turn);
    add(new THREE.CylinderGeometry(0.29, 0.29, 0.05, 24), lens, [0, 0, 1.14], turn);
    add(new THREE.SphereGeometry(0.06, 12, 10), mat('#ef4444'), [0, 0.18, 0.5]);
    g.userData.longProp = { tip: 1.3 };
  },

  pickaxe(g, { box, mat, color }) {
    const add = sculptor(g);
    const wood = mat('#8a5a2b', { roughness: 0.6, clearcoat: 0.08 });
    const metal = mat(color, { roughness: 0.2, metalness: 0.4, clearcoat: 0.8 });
    const bright = mat('#f1f6ff', { roughness: 0.16, metalness: 0.5, clearcoat: 0.8 });
    add(box(0.17, 0.17, 2.1, 0.05, 0.03), wood, [0, 0, 0.72]);
    add(box(0.21, 0.21, 0.5, 0.05, 0.03), mat('#2a2f3d', { roughness: 0.6 }), [0, 0, 0]);
    // Head: an arc that thins towards both tips, lying in the plane of the handle
    const outer = [];
    const inner = [];
    for (let i = 0; i <= 16; i++) {
      const t = i / 8 - 1;
      outer.push([t * 0.98, 1.92 - t * t * 0.52]);
      inner.push([t * 0.93, 1.92 - t * t * 0.52 - 0.3 * (1 - Math.abs(t)) - 0.03]);
    }
    const head = extrude([...outer, ...inner.reverse()], 0.16, 0.035);
    head.rotateX(Math.PI / 2);
    add(head, metal);
    for (const sx of [-1, 1]) add(box(0.3, 0.12, 0.09, 0.03, 0.02), bright, [sx * 0.84, 0, 1.5], [0, sx * 0.78, 0]);
    add(box(0.32, 0.32, 0.36, 0.05, 0.03), mat('#2a2f3d', { roughness: 0.4, metalness: 0.4 }), [0, 0, 1.74]);
    g.rotation.z = Math.PI / 4;
    g.userData.longProp = { tip: 1.95 };
  },
};
