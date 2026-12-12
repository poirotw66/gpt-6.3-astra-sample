import * as T from "three";
import { clamp } from "./sim.ts";

// Folded mantle attached at the neck, with extra slack at the trailing hem.
export function mantle(torso: T.Group) {
  const cols = 32,
    rows = 36;
  const geo = new T.PlaneGeometry(1, 1, cols, rows);
  const points = geo.getAttribute("position");
  const cloth = document.createElement("canvas");
  cloth.width = 512;
  cloth.height = 1024;
  const g = cloth.getContext("2d");
  if (!g) throw new Error("Textile canvas unavailable");
  g.fillStyle = "#a31f10";
  g.fillRect(0, 0, 512, 1024);
  g.strokeStyle = "#d68b46";
  g.lineWidth = 6;
  g.strokeRect(18, 12, 476, 902);
  g.strokeStyle = "#f6c371";
  g.lineWidth = 2;
  g.strokeRect(27, 18, 458, 884);
  g.fillStyle = "#dc9b55";
  g.beginPath();
  const crest = new Path2D(
    "M70 310 L198 146 L243 200 L292 113 L447 313 L295 201 L208 334 L239 229 L181 265 L196 206 Z M105 340 L223 360 L394 247 L326 352 L259 429 Z",
  );
  g.fill(crest);
  g.strokeStyle = "#efa95d";
  g.lineWidth = 7;
  g.save();
  g.translate(256, 270);
  g.rotate(0.7854);
  g.strokeRect(-156, -156, 312, 312);
  g.restore();
  for (let i = 0; i < 50000; i++) {
    g.fillStyle = Math.random() > 0.5 ? "#ffde9d29" : "#10050030";
    g.fillRect(
      Math.random() * 512,
      Math.random() * 1024,
      0.5 + Math.random() * 1.8,
      Math.random() * 5,
    );
  }
  for (let j = 0; j < 85; j++) {
    const x = Math.random() * 512;
    g.globalCompositeOperation = "destination-out";
    g.beginPath();
    g.moveTo(x, 1024);
    g.lineTo(x - 8, 1024 - Math.random() ** 2 * 127);
    g.lineTo(x + Math.random() * 11, 1024);
    g.fill();
  }
  const map = new T.CanvasTexture(cloth);
  map.colorSpace = T.SRGBColorSpace;
  const cape = new T.Mesh(
    geo,
    new T.MeshStandardMaterial({
      map,
      bumpMap: map,
      bumpScale: 0.034,
      side: T.DoubleSide,
      alphaTest: 0.32,
      roughness: 0.84,
    }),
  );
  cape.castShadow = true;
  cape.receiveShadow = true;
  cape.frustumCulled = false;
  torso.add(cape);
  return (t: number, wind: number, tilt: number, yaw: number) => {
    const a = clamp(wind),
      c = Math.cos(yaw),
      s = Math.sin(yaw);
    for (let j = 0; j <= rows; j++) {
      const v = j / rows,
        phase = t * 4.21 - v * 6.25;
      for (let i = 0; i <= cols; i++) {
        const x = i / cols - 0.5,
          fold = Math.sin(x * 19 - v * 1.7 + t * 0.83) * (0.021 + 0.036 * v);
        const y =
          0.635 -
          v * (0.839 + 0.095 * Math.sin(x * 4 + 0.9)) * (1 - a * 0.41) +
          v * v * 0.075 * Math.sin(phase + x * 3);
        const tail =
          -0.12 +
          (0.37 + 0.31 * v) * x -
          v * v * (0.44 + a * 0.21 + 0.12 * Math.sin(phase));
        const depth =
          0.227 +
          fold +
          0.11 * Math.sin(v * 2) +
          v * v * (0.25 + a * 0.42) +
          v * Math.max(0, -tilt) * 0.57;
        const w = v * 0.77;
        points.setXYZ(
          j * (cols + 1) + i,
          tail * (1 - w) + (c * tail - s * depth) * w,
          y,
          depth * (1 - w) + (s * tail + c * depth) * w,
        );
      }
    }
    points.needsUpdate = true;
    geo.computeVertexNormals();
  };
}
