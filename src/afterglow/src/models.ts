import { mantle } from "./cloth.ts";
import * as T from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { type Practice, smooth, clamp, windup } from "./sim.ts";
declare const atlas: Record<string, string>;
export const tex = (name: string) => {
  const t = new T.TextureLoader().load(atlas[name]);
  t.colorSpace = T.SRGBColorSpace;
  t.wrapS = t.wrapT = T.RepeatWrapping;
  t.anisotropy = 4;
  return t;
};
export const stone = tex("stone");
const V = T.Vector3;
type Point = [number, number, number];
const paint = new T.MeshStandardMaterial({
  vertexColors: true,
  roughness: 0.63,
  metalness: 0.19,
  bumpMap: stone,
  bumpScale: 0.038,
  side: T.DoubleSide,
});
const scaleMap = tex("hide");
scaleMap.repeat.set(1.4, 0.64);
const scales = new T.MeshStandardMaterial({
  vertexColors: true,
  map: scaleMap,
  bumpMap: scaleMap,
  bumpScale: 0.22,
  roughness: 0.66,
  metalness: 0.14,
});
scales.color.setRGB(7.8, 7.8, 7.8);
const horn = new T.MeshStandardMaterial({
  vertexColors: true,
  map: stone,
  bumpMap: stone,
  bumpScale: 0.13,
  roughness: 0.53,
});
horn.color.setRGB(3.5, 4.5, 5.4);
const steel = new T.MeshStandardMaterial({
  vertexColors: true,
  roughness: 0.32,
  metalness: 0.46,
  bumpMap: stone,
  bumpScale: 0.07,
  side: T.DoubleSide,
});
const trim = new T.MeshStandardMaterial({
  vertexColors: true,
  map: stone,
  bumpMap: stone,
  bumpScale: 0.12,
  metalness: 0.36,
  roughness: 0.43,
  side: T.DoubleSide,
});
trim.color.setRGB(3.55, 4.31, 5.35);
const fire = new T.MeshBasicMaterial({
  vertexColors: true,
  side: T.DoubleSide,
});
const ball = new T.SphereGeometry(1, 16, 11);
export function group(p: T.Object3D, x = 0, y = 0, z = 0) {
  const g = new T.Group();
  p.add(g);
  g.position.set(x, y, z);
  return g;
}
const batches = new Map<T.Object3D, Map<T.Material, T.BufferGeometry[]>>();
function add(
  g: T.Object3D,
  geo: T.BufferGeometry,
  color: number,
  mat: T.Material = paint,
) {
  const col = new T.Color(color),
    a = geo.attributes.position,
    c = [];
  for (let i = 0; i < a.count; i++) {
    const l = 0.94 + Math.random() * 0.1;
    c.push(col.r * l, col.g * l, col.b * l);
  }
  geo.setAttribute("color", new T.Float32BufferAttribute(c, 3));
  if (!batches.has(g)) batches.set(g, new Map());
  const b = batches.get(g);
  if (!b) return;
  if (!b.has(mat)) b.set(mat, []);
  b.get(mat)?.push(geo);
}
function bake(monster = false) {
  for (const [g, b] of batches)
    for (const [m, geos] of b) {
      const obj = new T.Mesh(
        mergeGeometries(geos),
        monster && m === paint ? scales : !monster && m === steel ? trim : m,
      );
      obj.castShadow = obj.receiveShadow = m !== fire;
      g.add(obj);
    }
  batches.clear();
}
function oval(
  g: T.Object3D,
  c: number,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
  rx = 0,
  rz = 0,
  mat: T.Material = paint,
) {
  add(
    g,
    ball.clone().scale(w, h, d).rotateX(rx).rotateZ(rz).translate(x, y, z),
    c,
    mat,
  );
}
function tube(
  g: T.Object3D,
  c: number,
  a: Point,
  b: Point,
  r: number,
  s = r,
  mat: T.Material = paint,
  n = 12,
) {
  const v = new V(...a),
    w = new V(...b),
    mid = v.clone().lerp(w, 0.5);
  add(
    g,
    new T.CylinderGeometry(s, r, v.distanceTo(w), n)
      .applyQuaternion(
        new T.Quaternion().setFromUnitVectors(
          new V(0, 1, 0),
          w.sub(v).normalize(),
        ),
      )
      .translate(...mid.toArray()),
    c,
    mat,
  );
}
function hook(
  g: T.Object3D,
  c: number,
  a: Point,
  b: Point,
  d: Point,
  r: number,
  end = c,
) {
  const path = new T.QuadraticBezierCurve3(
    new V(...a),
    new V(...b),
    new V(...d),
  );
  const geom = new T.TubeGeometry(path, 12, r, 12, false);
  const pos = geom.attributes.position,
    colors = [];
  for (let j = 0; j <= 12; j++) {
    const u = j / 12,
      center = path.getPointAt(u);
    const col = new T.Color(c).lerp(
      new T.Color(end),
      smooth((u - 0.36) / 0.61),
    );
    for (let i = 0; i < 13; i++) {
      const idx = j * 13 + i,
        v = new V()
          .fromBufferAttribute(pos, idx)
          .sub(center)
          .multiplyScalar((1 - u ** 1.36) * (1 + 0.044 * Math.sin(i * 2.61)))
          .add(center);
      pos.setXYZ(idx, v.x, v.y, v.z);
      colors.push(...col.toArray());
    }
  }
  geom.computeVertexNormals();
  add(g, geom, c, horn);
  geom.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
}
const ink = 0x191b22,
  brass = 0xd49b51,
  bone = 0xf3dbaf,
  hide = 0x362c2c,
  iron = 0x394553,
  red = 0xb02014;
export function beast(scene: T.Scene) {
  const root = group(scene),
    chest = group(root, 0, 1.8, 0),
    neck = group(chest, 0, 0.16, 1.25),
    jaw = group(neck, 0, -0.36, 0.46);
  oval(chest, ink, 0, 0.03, -0.43, 1.27, 1.16, 2.22, -0.1);
  oval(chest, hide, 0, 0.08, 0.63, 1.35, 1.03, 1.25);
  oval(chest, iron, 0, -0.13, -1.9, 0.94, 0.83, 1.01);
  const arms: { arm: T.Group; elbow: T.Group; paw: T.Group; k: number }[] = [],
    legs: T.Group[] = [],
    tail: T.Group[] = [];
  let parent = group(chest, 0, 0, -2.4);
  for (let i = 0; i < 10; i++) {
    const seg = group(parent, 0, 0, -0.55);
    tail.push(seg);
    const r = 0.41 - i * 0.031;
    tube(seg, iron, [0, 0, 0.56], [0, 0, -0.06], r + 0.04, r);
    tube(
      seg,
      i > 6 ? brass : ink,
      [0, r * 0.8, 0.3],
      [0, r + 0.32, -0.1],
      0.13,
      0,
    );
    parent = seg;
  }
  for (let i = 0; i < 9; i++) {
    const z = 1.05 - i * 0.4,
      h = 1.12 - (i / 9) ** 2 * 0.56;
    hook(
      chest,
      i % 2 ? iron : 0x605044,
      [0, h - 0.25, z],
      [0, h + 0.7, z - 0.12],
      [0, h + 0.91 - i * 0.063, z - 0.87],
      0.33,
      bone,
    );
  }
  oval(neck, 0x2b292b, 0, 0.05, 0.32, 0.85, 0.81, 0.82);
  oval(neck, 0x49332a, 0, -0.15, 0.99, 0.49, 0.4, 0.58, -0.13);
  oval(neck, ink, 0, -0.16, 1.43, 0.39, 0.223, 0.19);
  oval(jaw, 0x471914, 0, -0.025, 0.52, 0.43, 0.19, 0.62);
  oval(jaw, 0x302424, 0, -0.15, 0.54, 0.46, 0.16, 0.63);
  for (const side of [-1, 1]) {
    const k = side;
    for (let n = 0; n < 3; n++) {
      const x = 0.061 + 0.091 * n;
      tube(
        neck,
        bone,
        [k * x, -0.331, 1.418 - 0.04 * n],
        [k * x, -0.47 - 0.027 * n, 1.435 - 0.037 * n],
        0.057,
        0.004,
        horn,
        8,
      );
      tube(
        jaw,
        bone,
        [k * x, -0.035, 1.114 - 0.028 * n],
        [k * x, 0.116 + 0.018 * n, 1.12 - 0.026 * n],
        0.054,
        0.003,
        horn,
        8,
      );
    }
    for (let j = 0; j < 74; j++) {
      const angle = j * 0.042 - 1.25,
        x = Math.cos(angle),
        y = Math.sin(angle),
        f = Math.sin(j * 49);
      hook(
        neck,
        j % 3 === 0 ? 0x78604a : 0x343033,
        [k * 0.77 * x, 0.74 * y, 0.75],
        [k * 1.07 * x, 0.94 * y, 0.92],
        [
          k * x * (1.13 + 0.21 * f),
          1.18 * y - 0.23 + 0.063 * f,
          0.51 + 0.21 * f,
        ],
        0.059 + 0.021 * f,
        j % 4 === 0 ? 0xce9768 : 0x4a3426,
      );
    }
    for (let n = 0; n < 26; n++) {
      const x = Math.sin(n * 0.37) * 0.2;
      hook(
        neck,
        0x372828,
        [k * (0.15 + x), -0.51, 0.69],
        [k * (0.37 + x), -0.78, 1.08],
        [k * (0.43 + x), -0.99 + 0.134 * Math.sin(n * 3), 0.83],
        0.062,
        0x9c623c,
      );
    }

    for (let i = 0; i < 6; i++) {
      oval(
        neck,
        i % 2 ? 0x63544b : 0x554441,
        k * (0.43 + 0.04 * i),
        -0.094 - i * 0.073,
        0.94 - i * 0.088,
        0.236,
        0.166,
        0.28,
        0.44,
        k * 0.39,
      );
      hook(
        neck,
        0x594e4a,
        [k * 0.524, -0.14 - i * 0.068, 0.78],
        [k * 0.85, -0.25 - i * 0.071, 0.82],
        [k * (1.22 - 0.045 * i), -0.43 - i * 0.124, 0.31],
        0.134,
        0xa2875e,
      );
    }
    oval(
      neck,
      0x090a0d,
      k * 0.19,
      -0.09,
      1.591,
      0.087,
      0.051,
      0.02,
      0,
      k * 0.34,
    );
    oval(neck, ink, k * 0.46, 0.19, 0.967, 0.29, 0.194, 0.182, 0.16, k * 0.44);
    oval(
      neck,
      0xff4c06,
      k * 0.459,
      0.17,
      1.114,
      0.168,
      0.052,
      0.062,
      0,
      k * 0.39,
      fire,
    );
    oval(
      neck,
      0xffed79,
      k * 0.444,
      0.175,
      1.15,
      0.097,
      0.036,
      0.043,
      0,
      k * 0.4,
      fire,
    );
    oval(neck, ink, k * 0.45, 0.176, 1.197, 0.015, 0.049, 0.016);
    oval(
      neck,
      0x71604d,
      k * 0.465,
      0.364,
      1.03,
      0.45,
      0.17,
      0.195,
      0,
      k * 0.44,
    );
    hook(
      neck,
      brass,
      [k * 0.16, 0.21, 1.2],
      [k * 0.65, 0.31, 1.18],
      [k * 0.99, 0.79, 0.69],
      0.084,
      bone,
    );
    hook(
      neck,
      0xa47a47,
      [k * 0.53, 0.58, 0.36],
      [k * 1.78, 1.07, 0.15],
      [k * 1.57, 1.96, -0.5],
      0.322,
      bone,
    );
    hook(
      neck,
      0x837059,
      [k * 0.66, 0.42, 0.14],
      [k * 1.53, 0.54, 0.03],
      [k * 1.91, 0.87, -0.82],
      0.245,
      bone,
    );
    hook(
      neck,
      bone,
      [k * 0.34, -0.32, 1.27],
      [k * 0.45, -0.72, 1.39],
      [k * 0.31, -0.98, 1.33],
      0.121,
    );
    for (let i = 0; i < 5; i++) {
      tube(
        neck,
        bone,
        [k * 0.39, -0.325, 0.67 + 0.113 * i],
        [k * 0.394, -0.57, 0.68 + 0.113 * i],
        0.075,
        0,
      );
      tube(
        jaw,
        bone,
        [k * 0.32, -0.07, 0.4 + 0.135 * i],
        [k * 0.32, 0.14, 0.45 + 0.135 * i],
        0.075,
        0,
      );
    }
    for (let i = 0; i < 14; i++) {
      const a = i * 0.26 - 0.95,
        x = k * Math.cos(a),
        y = Math.sin(a);
      hook(
        neck,
        i % 3 === 0 ? 0x79604b : iron,
        [0.62 * x, 0.62 * y, 0.67],
        [x * 1.12, y * 1.17, 0.56],
        [x * (1.35 + (i % 2) * 0.32), y * 1.41, -0.37],
        0.218,
        i % 3 ? ink : brass,
      );
    }
    for (let j = 0; j < 3; j++)
      for (let i = 0; i < 10; i++) {
        const a = -0.55 + i * 0.26,
          x = k * Math.cos(a),
          y = Math.sin(a),
          z = 1.19 - j * 0.52;
        hook(
          chest,
          [0x353945, 0x56433b, 0x34303a][(j + i) % 3],
          [x * 0.95, y * 0.96, z],
          [x * 1.57, y * 1.55, z - 0.24],
          [x * (1.93 - j * 0.21), y * (1.87 - j * 0.14), z - 1.1],
          0.288,
          i % 4 ? 0x252633 : 0xbc713f,
        );
      }
    const arm = group(chest, k * 1.16, 0.02, 0.38),
      elbow = group(arm, k * 0.76, -0.73, 0.45),
      paw = group(elbow, -k * 0.05, -0.86, 0.84);
    arms.push({ arm, elbow, paw, k });
    oval(arm, iron, k * 0.27, -0.11, 0, 0.78, 0.79, 0.83);
    tube(arm, hide, [0, 0, 0], [k * 0.76, -0.73, 0.45], 0.68, 0.47);
    oval(elbow, ink, 0, 0, 0, 0.53, 0.52, 0.55);
    tube(elbow, iron, [0, 0, 0], [-k * 0.05, -0.86, 0.84], 0.55, 0.382);
    for (let j = 0; j < 4; j++) {
      const y = -j * 0.207,
        z = j * 0.18;
      oval(
        elbow,
        j % 2 ? 0x333542 : 0x504843,
        k * 0.07,
        y,
        z + 0.2,
        0.53 - j * 0.033,
        0.33,
        0.46,
        0.69,
      );
      hook(
        elbow,
        j === 0 ? brass : iron,
        [k * 0.38, y, z],
        [k * 0.77, y + 0.28, z - 0.13],
        [k * (0.86 - j * 0.07), y + 0.45, z - 0.53],
        0.2,
        bone,
      );
      hook(
        arm,
        iron,
        [k * 0.37, 0.38, j * 0.26 - 0.47],
        [k * 0.95, 0.97, j * 0.26 - 0.54],
        [k * 1.45, 1.06, j * 0.26 - 1.05],
        0.26,
        brass,
      );
    }
    oval(paw, hide, 0, 0.078, 0.13, 0.537, 0.304, 0.59);
    for (let j = -1.5; j < 2; j++) {
      const x = j * 0.25,
        z = 0.55 - Math.abs(j) * 0.08;
      oval(paw, 0x40383a, x, 0.046, z, 0.18, 0.204, 0.31);
      hook(
        paw,
        0xaf8f68,
        [x, 0.09, z + 0.135],
        [x * 1.2, 0.13, z + 0.48],
        [x * 1.28, -0.19, z + 0.62],
        0.126,
        bone,
      );
    }
    const leg = group(root, k * 0.94, 1.44, -1.58);
    legs.push(leg);
    oval(leg, iron, 0, 0, 0, 0.69, 0.83, 0.94);
    tube(leg, hide, [0, 0, 0], [k * 0.28, -0.73, 0.43], 0.56, 0.35);
    tube(
      leg,
      ink,
      [k * 0.28, -0.73, 0.43],
      [k * 0.48, -1.28, -0.08],
      0.323,
      0.245,
    );
    oval(leg, hide, k * 0.48, -1.23, 0.18, 0.46, 0.229, 0.58);
  }
  hook(
    neck,
    iron,
    [0, 0.13, 1.13],
    [0, 0.73, 1.06],
    [0, 1.29, 0.2],
    0.215,
    brass,
  );
  for (let i = 0; i < 4; i++)
    oval(
      neck,
      i % 2 ? 0xb37642 : 0x78634d,
      0,
      0.45 + i * 0.112,
      0.96 - i * 0.11,
      0.29 - i * 0.028,
      0.156,
      0.148,
    );
  for (const mat of [scales, trim, horn, paint]) {
    mat.onBeforeCompile = (shader) => {
      shader.fragmentShader = shader.fragmentShader.replace(
        "#include <opaque_fragment>",
        `
       float rimPower=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),3.3);
       float horizonLight=smoothstep(-.35,.9,dot(normal,normalize(vec3(-.83,.58,-.14))));
       outgoingLight+=vec3(1.,.54,.19)*rimPower*horizonLight*.52;
       #include <opaque_fragment>
      `,
      );
    };
  }
  bake(true);
  return (s: Practice, t: number) => {
    const a = s.motion,
      u = -s.motionLeft,
      shoulder = a === 6,
      fake = a === 7,
      leap = a === 8,
      low = a === 9,
      air = s.air,
      flank = s.flank,
      bluff = fake
        ? smooth((u + 1.91) / 0.52) * (1 - smooth((u + 1.18) / 0.38))
        : 0,
      coil = leap
        ? smooth((u + 1.58) / 0.49) * (1 - smooth((u + 0.88) / 0.17))
        : 0,
      dive = air * clamp((u + 0.49) / 0.38),
      reachTime = a === 2 ? 0.236 : low ? 0.21 : leap ? 0.43 : 0.332,
      phase = windup[a],
      prep = fake
        ? smooth((u + 0.84) / 0.43)
        : leap
          ? smooth((u + 0.87) / 0.27)
          : smooth((u + phase) / (0.48 * phase)),
      drop = smooth((u + reachTime) / reachTime) ** 1.56,
      release = smooth((u - 0.1) / 0.65);
    const raised = prep * (1 - drop),
      smash = drop * (1 - release),
      sweep = a === 1 || a === 5 || fake || low,
      roar = a === 3,
      charge = a === 4 || shoulder;
    const side = s.side,
      breath = Math.sin(t * 2.9) * 0.046;
    const struck = s.t - s.lastDamage;
    const recoil =
      s.power * smooth(struck / 0.061) * (1 - smooth((struck - 0.062) / 0.29));
    root.rotation.y = s.facing;
    root.position.set(
      Math.cos(s.facing) * flank,
      air * 1.32,
      -Math.sin(s.facing) * flank,
    );
    legs.forEach((leg, i) => {
      leg.rotation.x = air * 0.93 + flank * (i === 0 ? 0.12 : -0.15);
      leg.position.y =
        1.44 +
        0.24 * air +
        0.1 * Math.abs(flank) * ((i === 0) === (s.mirror === 1) ? 1 : 0);
      leg.position.z = -1.58 + s.lunge * 0.75;
    });
    chest.position.set(
      0,
      1.8 +
        breath +
        0.24 * bluff -
        0.44 * coil -
        (low ? 0.56 * raised : 0) -
        0.21 * dive +
        raised * (sweep ? 0.19 : charge ? -0.37 : 0.36) -
        smash * (roar ? -0.02 : 0.18),
      0.59 * bluff +
        s.lunge +
        smash * (charge ? 0.65 : roar ? 0 : 1.19) -
        raised * 0.36,
    );
    chest.rotation.set(
      -0.16 * bluff +
        0.17 * coil +
        0.41 * dive -
        raised * (charge ? -0.18 : sweep ? 0.07 : 0.18) +
        smash * (roar ? -0.15 : 0.108),
      shoulder
        ? -0.34 * flank + 0.47 * smash * s.mirror
        : sweep
          ? bluff * 0.61 * s.mirror + side * (raised * 0.54 - smash * 0.24)
          : 0.032 * Math.sin(t * 1.7),
      shoulder
        ? -0.21 * flank - 0.27 * smash * s.mirror
        : sweep
          ? 0.21 * bluff * s.mirror + side * raised * (low ? 0.33 : 0.18)
          : 0,
    );
    neck.rotation.set(
      0.104 +
        breath * 1.4 +
        raised * 0.1 -
        smash * (roar ? 0.73 : 0.1) +
        -recoil * 0.32,
      -chest.rotation.y * 0.82 + 0.053 * Math.sin(t * 2) + recoil * 0.19,
      Math.sin(t * 1.77) * 0.045,
    );
    jaw.rotation.x =
      0.255 + breath + raised * 0.31 + smash * (roar ? 1.14 : 0.32);
    for (const { arm, elbow, paw, k } of arms) {
      const moving = (!sweep || side === k) && !roar && !charge;
      arm.rotation.set(0, 0, 0);
      elbow.rotation.set(0, 0, 0);
      paw.rotation.set(0, 0, 0);
      arm.rotation.x = moving
        ? -raised * 1.26 - smash * 0.43
        : raised * (charge ? 0.19 : 0.32) - smash * 0.1;
      arm.rotation.z = moving ? k * (0.19 * raised - 0.26 * smash) : 0;
      arm.rotation.y = moving
        ? k * ((sweep ? 1.01 : 0.32) * raised - (sweep ? 0.95 : 0.28) * smash)
        : 0;
      elbow.rotation.x = moving ? raised * 0.48 - smash * 0.11 : 0;
      paw.rotation.x = -arm.rotation.x - elbow.rotation.x + raised * 0.17;
      arm.position.y = 0.02 - breath - (moving ? 0 : 0.39 * raised);
      if (!moving) {
        arm.rotation.x = -0.11 * smash;
        arm.position.y =
          0.02 - breath - raised * (charge ? -0.36 : 0.34) + smash * 0.18;
      }
      if (fake && k === s.mirror) {
        arm.rotation.x -= bluff * 1.51;
        arm.rotation.y += bluff * 0.68 * s.mirror;
        elbow.rotation.x += bluff * 0.77;
        paw.rotation.x += bluff * 0.51;
      }
      if (leap) {
        arm.position.y += 0.42 * coil;
        arm.rotation.z += k * air * 0.39;
      }
      if (low) arm.position.y += 0.38 * raised;
      if (shoulder) {
        arm.rotation.x -=
          k === -s.mirror ? smash * 0.72 : Math.abs(flank) * 0.27;
        arm.rotation.z += k * 0.17 * Math.abs(flank);
      }
      arm.position.z = 0.38;
      if (moving) {
        const time = a === 2 ? 0.211 : low ? 0.188 : leap ? 0.45 : 0.29;
        const hit =
          smooth((u + time) / time) ** 1.52 * (1 - smooth((u - 0.115) / 0.54));
        const cross = sweep
          ? k * (1.75 - 3.46 * smooth((u + 0.136) / 0.272))
          : k * 0.55;
        const desired = new V(
          cross,
          low ? 0.47 : sweep ? 0.96 : 0.31,
          leap ? 4.48 : 4.11,
        )
          .sub(chest.position)
          .applyQuaternion(chest.quaternion.clone().invert());
        const mid = new V(1.37 * k, -0.57, 1.55);
        const from = new V(0.76 * k, -0.73, 0.45),
          to = new V(-0.05 * k, -0.86, 0.84);
        const q1 = new T.Quaternion().setFromUnitVectors(
          from.clone().normalize(),
          mid.clone().sub(arm.position).normalize(),
        );
        const q2 = new T.Quaternion().setFromUnitVectors(
          to.clone().normalize(),
          desired.clone().sub(mid).normalize(),
        );
        arm.quaternion.slerp(q1, hit);
        elbow.quaternion.slerp(q1.clone().invert().multiply(q2), hit);
        paw.quaternion.slerp(
          chest.quaternion.clone().multiply(q2).invert(),
          hit,
        );
        elbow.position
          .copy(from)
          .lerp(mid.sub(arm.position).applyQuaternion(q1.invert()), hit);
        paw.position
          .copy(to)
          .lerp(
            desired
              .sub(new V(1.37 * k, -0.57, 1.55))
              .applyQuaternion(q2.invert()),
            hit,
          );
      } else {
        elbow.position.set(0.76 * k, -0.73, 0.45);
        paw.position.set(-0.05 * k, -0.86, 0.84);
      }
    }
    tail.forEach((b, i) => {
      b.rotation.y =
        0.17 * Math.sin(t * 2 - i * 0.56) +
        0.11 +
        flank * 0.11 -
        bluff * 0.12 * s.mirror;
      b.rotation.x = 0.06 * Math.cos(i * 0.8 + t) - 0.016 + 0.076 * air;
    });
  };
}

export function hunter(scene: T.Scene) {
  const root = group(scene),
    waist = group(root, 0, 0.93, 0),
    torso = group(waist),
    head = group(torso, 0, 0.73, -0.04);
  const sword = group(torso),
    caseG = group(torso, -0.236, 0.07, -0.14);
  const silver = 0xc0cfd7;
  oval(torso, hide, 0, 0.29, 0, 0.248, 0.381, 0.172);
  for (let j = 0; j < 6; j++) {
    const y = 0.1 + j * 0.077,
      r = 0.223 + j * 0.014;
    oval(
      torso,
      j === 0 ? brass : ink,
      0,
      y,
      0,
      r,
      0.132,
      0.171 + j * 0.008,
      0,
      0,
      steel,
    );
    oval(
      torso,
      j % 3 === 1 ? 0xae7241 : iron,
      0,
      y + 0.013,
      0,
      r + 0.004,
      0.128,
      0.175 + j * 0.008,
      0,
      0,
      steel,
    );
    for (const k of [-1, 1])
      oval(
        torso,
        brass,
        k * 0.124,
        y + 0.01,
        0.162 + j * 0.009,
        0.014,
        0.013,
        0.016,
        0,
        0,
        steel,
      );
  }
  for (const k of [-1, 1]) {
    tube(
      torso,
      hide,
      [k * 0.205, 0.57, 0.138],
      [-k * 0.151, 0.12, 0.177],
      0.032,
    );
    tube(
      torso,
      brass,
      [k * 0.218, 0.56, 0.146],
      [-k * 0.14, 0.116, 0.182],
      0.007,
    );
  }
  oval(torso, brass, 0, 0.33, 0.228, 0.08, 0.094, 0.025, 0, 0, steel);
  oval(torso, ink, 0, 0.33, 0.247, 0.068, 0.08, 0.016);
  tube(torso, brass, [0, 0.272, 0.267], [0, 0.392, 0.267], 0.032, 0, steel, 4);
  for (const k of [-1, 1]) {
    for (let i = 0; i < 6; i++) {
      const y = 0.121 + i * 0.075;
      tube(
        torso,
        brass,
        [k * 0.144, y, 0.168 + i * 0.009],
        [k * 0.212, y + 0.036, 0.117 + i * 0.01],
        0.007,
        0.01,
        steel,
      );
    }
    for (let i = 0; i < 8; i++) {
      const y = 0.628 - i * 0.012;
      hook(
        torso,
        i % 2 ? 0x473835 : 0x715843,
        [k * 0.11, y, 0.154],
        [k * 0.24, y + 0.096, 0.225],
        [k * (0.34 + 0.008 * i), y - 0.058, 0.143 + i * 0.014],
        0.041,
        0xbb966c,
      );
    }
  }
  oval(waist, red, 0, 0.053, 0, 0.291, 0.094, 0.21);
  oval(waist, hide, 0, 0.004, 0, 0.3, 0.057, 0.207);
  const flutter = mantle(torso);
  oval(torso, red, 0, 0.63, 0, 0.286, 0.112, 0.248);
  oval(torso, 0x831a11, 0, 0.671, 0, 0.245, 0.084, 0.21, 0, 0.16);
  for (let i = 0; i < 17; i++) {
    const a = i * 0.187 - 1.496;
    hook(
      torso,
      i % 2 ? 0x563f2f : 0x907254,
      [0.22 * Math.sin(a), 0.612, 0.192 * Math.cos(a)],
      [0.32 * Math.sin(a), 0.697, 0.26 * Math.cos(a)],
      [0.41 * Math.sin(a), 0.54 + 0.031 * Math.cos(i * 2), 0.286 * Math.cos(a)],
      0.043,
      0xd5ac78,
    );
  }
  oval(head, ink, 0, 0.098, 0, 0.171, 0.213, 0.161);
  for (let j = 0; j < 4; j++) {
    const y = -0.02 + j * 0.051,
      r = 0.24 - j * 0.018;
    oval(
      head,
      j === 0 ? brass : iron,
      0,
      y,
      0.02,
      r,
      0.09,
      r * 0.96,
      0,
      0,
      steel,
    );
  }
  oval(head, ink, 0, 0.195, 0, 0.19, 0.182, 0.186, 0, 0, steel);
  for (let i = -4; i <= 4; i++)
    tube(
      head,
      0x8e693c,
      [0, 0.38, 0],
      [Math.sin(i * 0.4) * 0.19, 0.214, Math.cos(i * 0.4) * 0.186],
      0.008,
      0.004,
      steel,
    );
  for (let i = -4; i <= 4; i++) {
    const x = Math.sin(i * 0.31),
      z = Math.cos(i * 0.31);
    oval(
      head,
      brass,
      0.211 * x,
      0.096,
      0.211 * z,
      0.011,
      0.011,
      0.011,
      0,
      0,
      steel,
    );
  }
  oval(head, brass, 0, 0.37, 0, 0.058, 0.031, 0.058, 0, 0, steel);
  const arms: { upper: T.Group; lower: T.Group; k: number }[] = [],
    legs: { thigh: T.Group; shin: T.Group; k: number }[] = [];
  for (const k of [-1, 1]) {
    hook(
      head,
      brass,
      [k * 0.13, 0.182, -0.113],
      [k * 0.368, 0.26, -0.166],
      [k * 0.35, 0.526, -0.12],
      0.052,
      bone,
    );
    const upper = group(torso, 0.3 * k, 0.52, 0),
      lower = group(upper, 0, -0.333, 0);
    oval(upper, hide, 0, -0.162, 0, 0.113, 0.228, 0.121);
    for (let j = 0; j < 4; j++) {
      const r = 0.185 - j * 0.012;
      oval(
        upper,
        j === 3 ? brass : ink,
        k * 0.067,
        -0.019 - j * 0.061,
        0,
        r,
        0.117,
        0.206,
        0,
        0.12 * k,
        steel,
      );
      oval(
        upper,
        j % 2 ? 0x49505a : iron,
        k * 0.068,
        -0.006 - j * 0.061,
        0,
        r + 0.002,
        0.114,
        0.208,
        0,
        0.12 * k,
        steel,
      );
      for (const d of [-1, 0, 1])
        oval(
          upper,
          brass,
          k * 0.065 + d * 0.068,
          -0.04 - j * 0.061,
          0.206 - Math.abs(d) * 0.015,
          0.013,
          0.013,
          0.014,
        );
    }
    tube(lower, iron, [0, 0, 0], [0, -0.318, 0], 0.116, 0.074, steel);
    for (let j = 0; j < 5; j++)
      tube(
        lower,
        j % 2 ? hide : brass,
        [0, -0.07 * j, 0],
        [0, -0.07 * j - 0.022, 0],
        0.119 - j * 0.009,
        0.117 - j * 0.009,
        steel,
      );
    oval(lower, hide, 0, -0.367, 0, 0.087, 0.112, 0.085);
    arms.push({ upper, lower, k });
    const thigh = group(waist, k * 0.163, 0, 0),
      shin = group(thigh, 0, -0.445, 0);
    tube(thigh, hide, [0, 0, 0], [0, -0.46, 0], 0.158, 0.117);
    for (let j = 0; j < 5; j++) {
      oval(
        thigh,
        j === 4 ? brass : iron,
        k * 0.048,
        -0.067 - j * 0.062,
        0.035,
        0.189,
        0.123,
        0.221,
        0,
        k * 0.138,
        steel,
      );
      oval(
        thigh,
        ink,
        k * 0.048,
        -0.053 - j * 0.062,
        0.035,
        0.185,
        0.122,
        0.224,
      );
      for (const d of [-1, 1])
        oval(
          thigh,
          brass,
          k * 0.04 + d * 0.076,
          -0.122 - j * 0.062,
          0.216,
          0.012,
          0.013,
          0.017,
        );
    }
    for (let j = 0; j < 5; j++)
      tube(
        shin,
        brass,
        [-0.085, -0.065 * j, 0.088],
        [0.085, -0.065 * j - 0.038, 0.088],
        0.007,
        0.007,
        steel,
      );
    tube(shin, iron, [0, 0, 0], [0, -0.421, 0], 0.126, 0.075, steel);
    for (let j = 0; j < 4; j++)
      tube(
        shin,
        j === 0 ? brass : hide,
        [0, -j * 0.092, 0],
        [0, -j * 0.092 - 0.04, 0],
        0.136 - j * 0.011,
        0.129 - j * 0.011,
      );
    oval(shin, ink, 0, -0.398, -0.068, 0.116, 0.103, 0.192);
    legs.push({ thigh, shin, k });
  }
  for (let j = 0; j < 18; j++) {
    const a = j / 18,
      b = (j + 1) / 18;
    tube(
      caseG,
      j % 6 === 0 ? brass : 0x252129,
      [0, -0.18 * a * a, a * 1.81],
      [0, -0.18 * b * b, b * 1.81],
      0.048,
      0.048,
      steel,
    );
  }
  caseG.rotation.y = -0.54;
  caseG.rotation.x = 0.15;
  tube(sword, ink, [0, 0, 0.295], [0, 0, -0.16], 0.035);
  for (let j = 0; j < 10; j++)
    tube(
      sword,
      j === 9 ? brass : 0xa44727,
      [0, 0, 0.28 - j * 0.043],
      [0, 0, 0.265 - j * 0.043],
      0.037,
      0.037,
      steel,
    );
  oval(sword, brass, 0, 0, -0.156, 0.107, 0.102, 0.018, 0, 0, steel);
  const blade = group(sword, 0, 0, -0.17);
  for (let j = 0; j < 24; j++) {
    const a = j / 24,
      b = (j + 1) / 24;
    for (const k of [0, 1]) {
      tube(
        blade,
        k ? 0xfff3d3 : silver,
        [0, 0.17 * a * a - k * 0.027, -a * 1.86],
        [0, 0.17 * b * b - k * 0.027, -b * 1.86],
        k ? 0.011 : 0.034,
        j === 23 ? 0 : k ? 0.011 : 0.034,
        k ? fire : steel,
        4,
      );
    }
  }
  bake();
  const sockets = [
    root,
    waist,
    torso,
    head,
    sword,
    ...legs.flatMap((l) => [l.thigh, l.shin]),
  ];
  const source = sockets.map((b) => ({
    r: b.quaternion.clone(),
    p: b.position.clone(),
  }));
  let serial = -1;
  const edgeBase = new V(),
    edgeTip = new V();
  const animate = (s: Practice, t: number) => {
    if (serial !== s.serial) {
      if (serial !== -1 && s.t > 0.01) {
        sockets.forEach((bone, i) => {
          source[i].r.copy(bone.quaternion);
          source[i].p.copy(bone.position);
        });
      }
      serial = s.serial;
    }
    const m = s.move,
      u = s.age,
      ang = Math.atan2(s.x, s.z),
      w = clamp(s.walk / 3.35),
      breath = Math.sin(t * 3.1) * 0.012;
    const phase = (start: number, stop: number) =>
      smooth((u - start) / (stop - start));
    const iai = m === "iai" || m === "light",
      back = m === "foresight",
      slash = m === "slash",
      round = m === "round",
      spirit = m === "spirit",
      hurt = m === "hurt";
    const hold =
      m === "hold" ? 1 : m === "sheathe" ? phase(0, s.duration * 0.97) : 0;
    const swing = iai || back || slash || round || spirit;
    const direction = slash ? s.slashSide : 1;
    const contact = iai
      ? m === "iai"
        ? 0.083
        : 0.124
      : back
        ? 0.59
        : round
          ? 0.26
          : spirit
            ? 0.225
            : 0.208;
    const arcTime = iai ? 0.084 : back ? 0.132 : round ? 0.16 : 0.118;
    const slashTime = smooth((u - contact + arcTime) / (2 * arcTime));
    const ready = back
      ? phase(0, 0.19)
      : iai
        ? 1
        : phase(0, contact - arcTime * 0.68);
    const follow =
      1 - phase(contact + 0.104, contact + (iai ? 0.68 : back ? 0.48 : 0.54));
    const cut = swing ? ready * follow : 0;
    const thrust = m === "poke" ? phase(0, 0.118) * (1 - phase(0.17, 0.42)) : 0;
    const roll = m === "roll" ? phase(0.012, 0.612) : 0;
    const blow = s.drop,
      side = hurt ? s.lateral : 0;
    const jolt = hurt
      ? smooth(s.reactionAge / 0.044) * (1 - phase(0.035, 0.235))
      : 0;
    const brace = hurt ? phase(0.095, 0.25) * (1 - phase(0.3, 0.725)) : 0;
    const sweep = Math.abs(side);
    const crouch =
      hold * 0.169 +
      cut * (iai ? 0.21 : back ? 0.24 : 0.064) +
      thrust * 0.075 +
      blow * 0.088 +
      brace * 0.196;
    root.position.set(
      s.x + s.offset * Math.sin(ang) + s.shove * Math.cos(ang),
      0,
      s.z + s.offset * Math.cos(ang) - s.shove * Math.sin(ang),
    );
    const spin = round ? (u < 0.26 ? phase(0, 0.26) * Math.PI * 2 : 0) : 0;
    root.rotation.y = ang + spin + (iai ? s.shove * 0.247 : 0);
    waist.position.y =
      0.895 +
      breath +
      0.043 * w * Math.abs(Math.sin(s.pace)) -
      crouch -
      0.39 * Math.sin(Math.PI * roll) +
      jolt * 0.081 * s.force;
    waist.rotation.set(
      Math.PI * 2 * roll + 0.113 * blow,
      cut * (0.34 - 0.63 * slashTime) * direction + side * blow * 0.46,
      side * blow * -0.3,
    );
    torso.rotation.set(
      -0.17 -
        hold * 0.54 -
        thrust * 0.26 -
        cut * (0.096 + 0.218 * slashTime) +
        blow * 0.52 +
        jolt * 0.45 * s.force -
        brace * 0.63,
      -0.32 +
        hold * 0.99 +
        cut * (0.32 + (0.66 - 1.27 * slashTime) * direction) +
        thrust * 0.32 +
        side * blow * 0.88,
      0.03 +
        cut * (0.21 - 0.36 * slashTime) * direction -
        side * jolt * 0.36 -
        brace * 0.092,
    );
    head.rotation.set(
      0.12 + crouch * 0.69 - jolt * 0.46 + brace * 0.44,
      -torso.rotation.y * 0.76 + side * jolt * 0.43,
      0.03 + side * brace * 0.36,
    );
    const plant = cut * slashTime + thrust;
    for (const { thigh, shin, k } of legs) {
      thigh.rotation.z = k * (0.24 + crouch * 0.75);
      thigh.rotation.x =
        0.23 +
        k * (0.205 + plant * 0.287) +
        w * Math.sin(s.pace) * 0.59 * k +
        crouch * 1.95 +
        blow * k * 0.32 -
        brace * k * 0.18;
      shin.rotation.x =
        -0.44 - crouch * 3.2 - w * 0.32 * Math.max(0, -k * Math.cos(s.pace));
      const legHeight =
        0.445 * Math.cos(thigh.rotation.x) +
        0.397 * Math.cos(thigh.rotation.x + shin.rotation.x);
      thigh.position.y =
        (legHeight * Math.cos(thigh.rotation.z) + 0.099 - waist.position.y) *
          (1 - Math.sin(Math.PI * roll)) +
        w * 0.115 * Math.max(0, -k * Math.cos(s.pace)) +
        (k === 1 ? jolt : brace) * 0.089;
    }
    flutter(
      t,
      0.46 * w + 0.81 * cut + 0.62 * jolt + 0.23 * thrust,
      torso.rotation.x,
      torso.rotation.y,
    );
    const seat =
      m === "hold"
        ? 1
        : m === "sheathe"
          ? phase(s.duration * 0.29, s.duration)
          : 0;
    const draw = iai ? phase(0, 0.071) : 1;
    const insert =
      m === "sheathe" ? phase(0.01, s.duration * 0.39) * (1 - seat) : 0;
    const readyGrip = back ? 1 - phase(0.315, 0.515) : 0;
    blade.visible = seat < 0.993;
    blade.scale.z = Math.max(0.012, (1 - seat) * draw);
    sword.position.set(
      0.404 +
        cut * (-0.53 + 0.32 * slashTime) +
        side * jolt * 0.11 +
        blow * 0.16,
      0.189 +
        cut * (0.37 - 0.31 * slashTime) +
        insert * 0.32 +
        jolt * 0.26 -
        brace * 0.18,
      -0.265 - thrust * 0.287 - cut * 0.185 + jolt * 0.19 + brace * 0.16,
    );
    sword.rotation.set(
      0.028 +
        thrust * 0.066 +
        cut * (0.49 - 0.8 * slashTime) +
        jolt * 0.74 -
        brace * 0.56,
      -1.21 +
        thrust * 1.24 +
        cut * (1.21 + direction * (1.28 - 2.56 * slashTime)) +
        readyGrip * 0.07 +
        blow * 0.37 -
        sweep * jolt * 0.51,
      0,
    );
    if (m === "sheathe" || m === "hold") {
      const align = m === "hold" ? 1 : phase(0, s.duration * 0.63);
      const turn = new T.Quaternion().setFromEuler(
        new T.Euler(-0.15, Math.PI - 0.54, 0),
      );
      const guard = caseG.position
        .clone()
        .add(new V(0, 0, 0.156).applyQuaternion(turn));
      sword.position.lerp(guard, align);
      sword.position.z -= 0.36 * insert;
      sword.quaternion.slerp(turn, align);
    }
    // Cross-fade at state changes before solving the arm chains.
    const blend =
      s.t <= 0.01
        ? 1
        : hurt
          ? smooth(s.reactionAge / 0.052)
          : iai
            ? phase(0, 0.058)
            : back
              ? phase(0, 0.071)
              : phase(0, 0.114);
    if (blend < 1) {
      for (let i = 0; i < sockets.length; i++) {
        const bone = sockets[i];
        if (i !== 0) bone.position.lerp(source[i].p, 1 - blend);
        bone.quaternion.slerp(source[i].r, 1 - blend);
      }
    }
    for (const { upper, lower, k } of arms) {
      const target =
        k === 1
          ? sword.position.clone()
          : new V(-0.4 + 0.215 * hold, 0.152, -0.29);
      if (k === -1 && (cut > 0.03 || thrust > 0))
        target.lerp(
          sword.position
            .clone()
            .add(new V(0, 0, 0.158).applyEuler(sword.rotation)),
          Math.max(cut, thrust),
        );
      const d = target.sub(upper.position),
        mid = d.clone().multiplyScalar(0.475),
        dir = d.clone().normalize();
      const bend = new V(k * 0.71, -1, 0.68);
      bend
        .addScaledVector(dir, -bend.dot(dir))
        .normalize()
        .multiplyScalar(Math.sqrt(Math.max(0.003, 0.116 - mid.lengthSq())));
      mid.add(bend);
      upper.quaternion.setFromUnitVectors(
        new V(0, -1, 0),
        mid.clone().normalize(),
      );
      lower.quaternion.setFromUnitVectors(
        new V(0, -1, 0),
        d
          .sub(mid)
          .normalize()
          .applyQuaternion(upper.quaternion.clone().invert()),
      );
    }
    sword.updateWorldMatrix(true, false);
    edgeBase.set(0, 0.008, -0.294).applyMatrix4(sword.matrixWorld);
    edgeTip.set(0, 0.17, -2.033).applyMatrix4(sword.matrixWorld);
  };
  return { animate, edgeBase, edgeTip };
}
