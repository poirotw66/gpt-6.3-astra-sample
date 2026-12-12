import * as T from "three";
import { beast, hunter, stone, tex } from "./models.ts";
import { type Practice, smooth, windup } from "./sim.ts";
const rand = Math.random,
  tau = Math.PI * 2;
function radial() {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const ctx = c.getContext("2d");
  if (!ctx) throw new Error("Canvas is unavailable");
  const grad = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  grad.addColorStop(0, "#ffffff");
  grad.addColorStop(0.38, "#ffffffaa");
  grad.addColorStop(1, "#ffffff00");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  return new T.CanvasTexture(c);
}
export function createScene(s: Practice) {
  const renderer = new T.WebGLRenderer({
    antialias: true,
    powerPreference: "high-performance",
  });
  const scene = new T.Scene(),
    cam = new T.PerspectiveCamera(40, 1, 0.09, 90);
  document.body.prepend(renderer.domElement);
  const sky = tex("sky");
  scene.background = sky;
  sky.wrapS = T.MirroredRepeatWrapping;
  sky.wrapT = T.ClampToEdgeWrapping;
  scene.fog = new T.FogExp2(0xeec190, 0.019);
  const sun = new T.DirectionalLight(0xffd39a, 3.4);
  sun.position.set(-7, 8, -5);
  sun.castShadow = true;
  Object.assign(sun.shadow.camera, {
    left: -12,
    right: 12,
    top: 12,
    bottom: -12,
    near: 0.1,
    far: 36,
  });
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.normalBias = 0.022;
  sun.shadow.bias = -0.00026;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  const fill = new T.DirectionalLight(0xffe9d7, 1.21);
  fill.position.set(4, 6, 6);
  scene.add(sun, fill, new T.HemisphereLight(0xeaf0ff, 0xc9987a, 1.09));
  const floorMap = tex("stone");
  floorMap.repeat.set(7, 7);
  const floor = new T.Mesh(
    new T.CircleGeometry(17, 96),
    new T.MeshStandardMaterial({
      map: floorMap,
      color: 0xaca394,
      bumpMap: floorMap,
      bumpScale: 0.112,
      roughness: 0.92,
    }),
  );
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(floor);
  const transform = new T.Object3D();
  const rocks = new T.InstancedMesh(
    new T.DodecahedronGeometry(1, 0),
    new T.MeshStandardMaterial({ map: stone, flatShading: true }),
    1050,
  );
  for (let i = 0; i < 1050; i++) {
    const a = rand() * tau,
      r = i < 95 ? 12 + rand() * 4 : rand() * 14,
      sz = i < 95 ? 0.25 + rand() ** 2 * 2.2 : 0.018 + rand() ** 3 * 0.12;
    transform.position.set(Math.sin(a) * r, 0, Math.cos(a) * r);
    transform.scale.set(
      sz,
      sz * (0.23 + rand() * (i < 95 ? 1 : 0.23)),
      sz * 0.86,
    );
    transform.rotation.set(0.14 * rand(), rand() * 6, 0.25 * rand());
    transform.updateMatrix();
    rocks.setMatrixAt(i, transform.matrix);
    rocks.setColorAt(i, new T.Color().setScalar(rand() * 0.55 + 0.19));
  }
  rocks.castShadow = rocks.receiveShadow = true;
  scene.add(rocks);
  const verts = [],
    colors = [];
  for (let i = 0; i < 3400; i++) {
    const a = rand() * tau,
      r = 9.3 + rand() * 7.7,
      x = Math.sin(a) * r,
      z = Math.cos(a) * r,
      h = 0.12 + rand() ** 3 * 0.74;
    for (let j = 0; j < 12; j++) {
      const u = x + rand() * 0.49,
        v = z + rand() * 0.49,
        l = h * rand(),
        w = 0.009 + rand() * 0.01,
        top = u + 0.52 * l * (rand() * 2 - 0.4);
      const col = new T.Color(
        [0xf4c777, 0xe59b45, 0xffeca2, 0xb47938, 0xad8135][i % 5],
      );
      verts.push(u - w, 0, v, u + w, 0, v, top, l, v + (rand() - 0.5) * l);
      colors.push(
        ...col.clone().multiplyScalar(0.12).toArray(),
        ...col.clone().multiplyScalar(0.39).toArray(),
        ...col.toArray(),
      );
      if (j === 0 && h > 0.55) {
        const top = u + 0.232 * h,
          height = h * 1.22;
        verts.push(u - 0.006, 0, v, u + 0.006, 0, v, top, height, v);
        colors.push(0.073, 0.046, 0.019, 0.2, 0.13, 0.044, 0.65, 0.37, 0.173);
        for (let f = 0; f < 8; f++) {
          const fx = top + (f - 6) * 0.013,
            fy = height + (f - 6) * 0.032;
          verts.push(
            fx - 0.009,
            fy,
            v,
            fx + 0.01,
            fy,
            v,
            fx + 0.02 + (f % 2 === 0 ? 0.045 : -0.042),
            fy + 0.097,
            v,
          );
          colors.push(0.47, 0.26, 0.09, 0.45, 0.31, 0.16, 0.92, 0.76, 0.51);
        }
      }
    }
  }
  const grass = new T.BufferGeometry();
  grass.setAttribute("position", new T.Float32BufferAttribute(verts, 3));
  grass.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  scene.add(
    new T.Mesh(
      grass,
      new T.MeshBasicMaterial({ side: T.DoubleSide, vertexColors: true }),
    ),
  );
  const leaves = new T.InstancedMesh(
    new T.OctahedronGeometry(1),
    new T.MeshBasicMaterial(),
    820,
  );
  for (let i = 0; i < 820; i++) {
    const r = rand() * 14,
      a = rand() * tau,
      size = 0.026 + rand() * 0.068;
    transform.position.set(r * Math.cos(a), 0.014, r * Math.sin(a));
    transform.scale.set(size, 0.012, size * 0.62);
    transform.rotation.set(0, rand() * 6, 0);
    transform.updateMatrix();
    leaves.setMatrixAt(i, transform.matrix);
    leaves.setColorAt(
      i,
      new T.Color([0xc25219, 0x873018, 0xe48226, 0x773a11][i % 4]),
    );
  }
  scene.add(leaves);
  const glow = radial();
  const fall = new T.InstancedMesh(
    new T.OctahedronGeometry(1, 0),
    new T.MeshBasicMaterial({ side: T.DoubleSide }),
    104,
  );
  fall.frustumCulled = false;
  for (let i = 0; i < fall.count; i++)
    fall.setColorAt(
      i,
      new T.Color([0xce3810, 0xf88923, 0xf5c763, 0xd35214][i % 4]),
    );
  scene.add(fall);
  const shafts = new T.Sprite(
    new T.SpriteMaterial({
      color: 0xff9737,
      map: glow,
      opacity: 0.285,
      transparent: true,
      blending: T.AdditiveBlending,
      depthWrite: false,
    }),
  );
  scene.add(shafts);
  shafts.scale.set(14, 13, 1);
  const blast = new T.Sprite(
    new T.SpriteMaterial({
      color: 0xffda76,
      map: glow,
      blending: T.AdditiveBlending,
      transparent: true,
      depthWrite: false,
    }),
  );
  scene.add(blast);
  const cuts = Array.from({ length: 3 }, () => {
    const streak = new T.Sprite(
      new T.SpriteMaterial({
        map: glow,
        color: 0x9ffaff,
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending,
      }),
    );
    scene.add(streak);
    return streak;
  });

  function shadow(x: number, z: number, w: number, d: number) {
    const sh = new T.Mesh(
      new T.PlaneGeometry(w, d),
      new T.MeshBasicMaterial({
        color: 0x1d0e0c,
        transparent: true,
        map: glow,
        opacity: 0.87,
        depthWrite: false,
      }),
    );
    sh.rotation.x = -Math.PI / 2;
    sh.position.set(x, 0.02, z);
    scene.add(sh);
    return sh;
  }
  const contact = shadow(0, 0, 1.88, 1.51),
    base = shadow(0, 0.5, 7.5, 6.8);
  const animBeast = beast(scene),
    animPlayer = hunter(scene);
  const motes = new T.BufferGeometry(),
    pos = new Float32Array(420 * 3);
  for (let i = 0; i < pos.length; i++) pos[i] = (rand() - 0.5) * 22;
  motes.setAttribute("position", new T.BufferAttribute(pos, 3));
  const pollen = new T.Points(
    motes,
    new T.PointsMaterial({
      map: glow,
      size: 0.074,
      transparent: true,
      depthWrite: false,
      color: 0xffda80,
      blending: T.AdditiveBlending,
    }),
  );
  scene.add(pollen);
  const flare = new T.PointLight(0xff8a28, 0, 6);
  scene.add(flare);
  // A swept ribbon follows the blade in world space, including during turns.
  const trail = new T.BufferGeometry();
  const count = 16;
  const points = new T.BufferAttribute(new Float32Array(count * 6), 3);
  const ribbonColors = new T.BufferAttribute(new Float32Array(count * 6), 3);
  const strips = [];
  for (let i = 0; i < count - 1; i++) {
    const n = i * 2;
    strips.push(n, n + 1, n + 2, n + 2, n + 1, n + 3);
  }
  trail.setIndex(strips);
  trail.setAttribute("position", points);
  trail.setAttribute("color", ribbonColors);
  const ribbon = new T.Mesh(
    trail,
    new T.MeshBasicMaterial({
      vertexColors: true,
      side: T.DoubleSide,
      blending: T.AdditiveBlending,
      transparent: true,
      depthWrite: false,
    }),
  );
  ribbon.frustumCulled = false;
  scene.add(ribbon);
  const trace = Array.from({ length: count }, () => ({
    stamp: -1,
    tip: new T.Vector3(),
    base: new T.Vector3(),
  }));
  let action = -1;
  const skid = new T.InstancedMesh(
    new T.PlaneGeometry(1, 1),
    new T.MeshBasicMaterial({
      map: glow,
      color: 0xe4b68b,
      transparent: true,
      depthWrite: false,
    }),
    21,
  );
  skid.frustumCulled = false;
  scene.add(skid);
  const wave = new T.Mesh(
    new T.RingGeometry(0.965, 1, 96),
    new T.MeshBasicMaterial({
      color: 0xffe3b9,
      transparent: true,
      side: T.DoubleSide,
      blending: T.AdditiveBlending,
      depthWrite: false,
    }),
  );
  scene.add(wave);
  wave.rotation.x = -Math.PI / 2;
  const heel = [shadow(0, 0, 1.1, 0.85), shadow(0, 0, 1.1, 0.85)];
  const claw = [shadow(0, 0, 2.35, 2.64), shadow(0, 0, 2.35, 2.64)];
  const dust = new T.InstancedMesh(
    new T.OctahedronGeometry(1),
    new T.MeshBasicMaterial({ color: 0xffdb83, blending: T.AdditiveBlending }),
    53,
  );
  scene.add(dust);
  let sparks = -4,
    kick = -10,
    strength = 0,
    rotation = 0,
    pitch = 0;
  const velocities = Array.from({ length: 53 }, () =>
    new T.Vector3(rand() * 2 - 1, rand() * 1.5 - 0.34, rand() * 1.3 - 0.5)
      .normalize()
      .multiplyScalar(2 + rand() * 6),
  );
  const initial = s;
  function signal(e: string, s = initial) {
    if (e === "counter" || e === "damage") {
      sparks = s.t;
      kick = s.clock;
      strength = e === "counter" ? 1 : Math.max(0.27, s.power);
      dust.position.set(s.x * 0.78, 1.25, s.z * 0.78);
    }
  }
  function resize() {
    renderer.setPixelRatio(Math.min(devicePixelRatio, 1.65) * s.cfg.quality);
    renderer.setSize(innerWidth, innerHeight);
    cam.aspect = innerWidth / innerHeight;
    cam.fov = cam.aspect < 1.34 ? 48 : 40;
    cam.updateProjectionMatrix();
  }
  resize();
  window.addEventListener("resize", resize);
  function render(t: number, s = initial, view = 0) {
    animBeast(s, t);
    animPlayer.animate(s, t);
    const a = Math.atan2(s.x, s.z),
      d = s.dist,
      dx = Math.sin(a),
      dz = Math.cos(a);
    contact.position.set(
      s.x + s.offset * dx + s.shove * dz,
      0.023,
      s.z + s.offset * dz - s.shove * dx,
    );
    base.position.set(
      dx * s.lunge + dz * s.flank,
      0.023,
      dz * s.lunge - dx * s.flank,
    );
    base.material.opacity = 0.73 - 0.48 * s.air;
    const showWave = -s.left;
    wave.visible = s.resolved && showWave >= 0 && showWave < 0.52;
    if (wave.visible) {
      const roar = s.motion === 3;
      wave.position.set(roar ? 0 : dx * 4.14, 0.065, roar ? 0 : dz * 4.14);
      wave.scale.setScalar((roar ? 3.43 : 0.42) + showWave * 8.2);
      wave.material.opacity =
        (roar || s.motion === 8 ? 0.7 : 0.33) * (1 - showWave / 0.52);
    }
    heel.forEach((sh, i) => {
      const side = i === 0 ? 1 : -1;
      sh.position.set(
        contact.position.x + dz * 0.36 * side,
        0.018,
        contact.position.z - dx * 0.36 * side,
      );
      sh.material.opacity = 0.69;
      const paw = claw[i];
      paw.position.set(
        Math.cos(s.facing) * (1.87 * side + s.flank) +
          Math.sin(s.facing) * (1.86 + s.lunge),
        0.022,
        -Math.sin(s.facing) * (1.87 * side + s.flank) +
          Math.cos(s.facing) * (1.86 + s.lunge),
      );
      paw.material.opacity =
        0.79 *
        (1 -
          smooth((windup[s.motion] - s.motionLeft) * 2) *
            (1 - smooth((-s.motionLeft - 0.15) * 2)));
    });
    pollen.rotation.y = t * 0.035;
    pollen.position.y = 0.4 * Math.sin(t * 0.49);
    for (let i = 0; i < fall.count; i++) {
      const phase = t * (0.71 + 0.21 * Math.cos(i * 17)) + i * 61.74;
      const x = ((t * (1.17 + 0.46 * Math.sin(i * 34)) + i * 7.341) % 19) - 9.5;
      const z = -7.4 + ((i * 31.45) % 14) + 0.42 * Math.sin(phase * 1.71);
      const lift =
        Math.max(0, 1 - Math.abs(showWave - 0.25) * 3.04) *
        Math.max(0, 1 - Math.abs(x) * 0.24);
      const h =
        ((77 + 21 * i - ((phase + 660) % 7)) % 7) +
        0.14 * Math.sin(phase * 3.25) +
        lift * 0.68;
      transform.position.set(x + 0.25 * Math.sin(phase * 2.8), h, z);
      transform.scale.set(0.071, 0.01, 0.035);
      transform.rotation.set(phase * 3, phase * 2, phase * 3.2);
      transform.updateMatrix();
      fall.setMatrixAt(i, transform.matrix);
    }
    fall.instanceMatrix.needsUpdate = true;
    shafts.position.set(-6.9, 5.75, -5);
    const u = s.t - sparks;
    if (u < 0) sparks = -4;
    dust.visible = u >= 0 && u < 0.376 && view !== 2;
    if (dust.visible)
      velocities.forEach((v, i) => {
        transform.position.copy(v).multiplyScalar(u + 0.035);
        transform.position.y -= u * u * 7;
        transform.quaternion.setFromUnitVectors(
          new T.Vector3(0, 1, 0),
          v.clone().normalize(),
        );
        transform.scale.setScalar((1 - u / 0.38) * 0.018);
        transform.scale.y *= 7;
        transform.updateMatrix();
        dust.setMatrixAt(i, transform.matrix);
      });
    dust.instanceMatrix.needsUpdate = true;
    flare.position.copy(dust.position);
    flare.intensity = s.flash * 107;
    const impactAge = s.clock - kick;
    blast.visible = impactAge >= 0 && impactAge < 0.24 && view !== 2;
    if (blast.visible) {
      blast.position.copy(dust.position);
      blast.scale.set(3.2 * strength, 0.94 * strength, 1);
      blast.material.opacity = (1 - impactAge / 0.24) ** 2;
      blast.material.rotation = 0.14 * s.slashSide;
    }
    cuts.forEach((mesh, i) => {
      const age = s.t - s.lastDamage - i * 0.041;
      mesh.visible = age >= 0 && age < 0.21 && s.power === 1;
      if (mesh.visible) {
        mesh.position.set(
          s.x * 0.76 + (1 - i) * 0.21,
          1.43 + i * 0.23,
          s.z * 0.76,
        );
        mesh.material.rotation = [0.32, -0.48, 1.08][i];
        mesh.material.opacity = (1 - age / 0.21) ** 1.5;
        mesh.scale.set(5.21 + age * 8, i === 0 ? 0.103 : 0.064, 1);
      }
    });
    if (action !== s.serial) {
      action = s.serial;
      for (const point of trace) point.stamp = -1;
    }
    const m = s.move;
    const start =
      m === "foresight"
        ? 0.446
        : m === "iai" || m === "light"
          ? 0.031
          : m === "round"
            ? 0.116
            : 0.105;
    const active = [
      "iai",
      "light",
      "foresight",
      "round",
      "slash",
      "spirit",
    ].includes(m);
    ribbon.visible = active && s.age >= start && s.age < start + 0.46;
    if (ribbon.visible) {
      if (
        trace[0].stamp !== s.t &&
        s.age < start + (m === "iai" ? 0.154 : 0.252)
      ) {
        const p = trace.pop();
        if (p) {
          p.tip.copy(animPlayer.edgeTip);
          p.base.copy(animPlayer.edgeBase).lerp(p.tip, 0.42);
          p.stamp = s.t;
          trace.unshift(p);
        }
      }
      const tint =
        m === "iai" || m === "foresight"
          ? new T.Color(0x8ceaff)
          : new T.Color(0xffcb7c);
      for (let i = 0; i < count; i++) {
        const p = trace[i];
        const valid = p.stamp >= 0;
        const b = valid ? p.base : trace[Math.max(0, i - 1)].base;
        const v = valid ? p.tip : trace[Math.max(0, i - 1)].tip;
        if (!valid) {
          p.base.copy(b);
          p.tip.copy(v);
        }
        const light = valid ? Math.max(0, 1 - (s.t - p.stamp) / 0.135) ** 2 : 0;
        points.setXYZ(2 * i, b.x, b.y, b.z);
        points.setXYZ(2 * i + 1, v.x, v.y, v.z);
        ribbonColors.setXYZ(2 * i, 0.018 * light, 0.017 * light, 0.013 * light);
        ribbonColors.setXYZ(
          2 * i + 1,
          tint.r * light * 1.19,
          tint.g * light * 1.19,
          tint.b * light * 1.19,
        );
      }
      points.needsUpdate = ribbonColors.needsUpdate = true;
    }
    const hit = s.reactionAge;
    skid.visible =
      hit < 0.54 && hit > 0.042 && s.motion !== 3 && s.move === "hurt";
    if (skid.visible) {
      skid.material.opacity = 0.41 * (1 - hit / 0.54) * s.force;
      for (let i = 0; i < 21; i++) {
        const w = i * 0.726;
        const spread = 0.14 + hit * (1 + (i % 4) * 0.26);
        transform.position.set(
          contact.position.x + Math.cos(w) * spread,
          0.08 + hit * (0.12 + (i % 5) * 0.18),
          contact.position.z + Math.sin(w) * spread,
        );
        transform.scale.setScalar(0.23 + 0.87 * hit);
        transform.quaternion.copy(cam.quaternion);
        transform.updateMatrix();
        skid.setMatrixAt(i, transform.matrix);
      }
      skid.instanceMatrix.needsUpdate = true;
    }
    const anticipation =
      smooth((windup[s.motion] - s.motionLeft) / 0.65) *
      (1 - smooth((-0.12 - s.motionLeft) / 0.79));
    const shock = hit < 0.44 ? s.cfg.shake * s.force * Math.exp(-hit * 9) : 0;
    const elapsed = s.clock - kick;
    const punch =
      view !== 2 && elapsed >= 0 && elapsed < 0.29
        ? s.cfg.shake * strength * Math.exp(-elapsed * 13)
        : 0;
    const range =
      5.57 +
      anticipation * 0.52 +
      s.air * 1.06 +
      0.24 * s.offset +
      shock * 0.38 -
      punch * 0.26;
    const b =
      a +
      rotation +
      (view === 1
        ? 0.108 * Math.sin(t * 1.72)
        : view === 2
          ? -0.222
          : view === 3
            ? 0.041 * Math.sin(t * 0.4)
            : 0);
    const side = cam.aspect < 1.34 ? 1.57 : 2.08;
    cam.position.set(
      s.x + range * Math.sin(b) + side * Math.cos(b),
      2.19 + pitch + anticipation * 0.45,
      s.z + range * Math.cos(b) - side * Math.sin(b),
    );
    cam.position.x +=
      shock * (s.lateral * 0.42 + 0.145 * Math.sin(hit * 98)) +
      0.083 * punch * Math.sin(elapsed * 108);
    cam.position.y +=
      shock * 0.23 * Math.cos(hit * 73) -
      punch * 0.081 * Math.cos(elapsed * 87);
    cam.lookAt(
      s.x - d * 0.53 * Math.sin(b) + 0.17 * Math.cos(b),
      1.16 + anticipation * 0.33 + 0.58 * s.air,
      s.z - d * 0.53 * Math.cos(b) - 0.17 * Math.sin(b),
    );
    cam.rotateZ(
      shock * (s.lateral * 0.071 + 0.015 * Math.sin(hit * 72)) +
        0.012 * punch * Math.sin(elapsed * 103),
    );
    sky.repeat.set(Math.min(1.18, cam.aspect * 0.567), 1.83);
    sky.offset.set(
      (1 - sky.repeat.x) / 2 - (rotation + a) * 0.32,
      -0.83 + pitch * 0.19,
    );
    renderer.render(scene, cam);
  }
  return {
    resize,
    render,
    signal,
    cam,
    pan: (x: number, y: number) => {
      rotation = T.MathUtils.clamp(rotation + x, -0.87, 0.87);
      pitch = T.MathUtils.clamp(pitch + y, -0.84, 1.63);
    },
    center: () => {
      action = -1;
      kick = -10;
      sparks = -4;
      rotation = 0;
      pitch = 0;
    },
  };
}
