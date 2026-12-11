// Ko‘cha uchun kod bilan yaratilgan realistik modellar: avtomobillar va daraxtlar.
// Tashqi model yoki rasm ishlatilmaydi.
import * as THREE from "three/webgpu";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

// --- Avtomobillar -------------------------------------------------------------
// Mashina +x tomonga qarab yuradi; balandlik metrda, yer y = 0.

// Kuzov turlari: yon profil nuqtalari [x, y] (orqadan oldinga, yuqori chiziq),
// g‘ildirak markazlari, belbog‘ chizig‘i (oyna pastki chegarasi) va oyna (kabina) profili.
const BODIES = {
  sedan: {
    length: 4.5, width: 1.78, wheelR: .33, wheels: [-1.4, 1.34], ride: .3,
    top: [[-2.25, .55], [-2.24, .86], [-1.75, .98], [-1.2, 1.0], [1.08, 1.0], [1.95, .86], [2.25, .72], [2.26, .5]],
    cabin: [[-1.35, 1.0], [-.62, 1.42], [.42, 1.44], [1.12, 1.0]],
  },
  hatch: {
    length: 4.0, width: 1.74, wheelR: .32, wheels: [-1.25, 1.2], ride: .3,
    top: [[-2.0, .55], [-2.02, 1.0], [-1.9, 1.04], [1.0, 1.0], [1.78, .86], [2.0, .72], [2.02, .5]],
    cabin: [[-1.95, 1.04], [-1.72, 1.43], [.38, 1.46], [1.04, 1.0]],
  },
  suv: {
    length: 4.6, width: 1.86, wheelR: .37, wheels: [-1.42, 1.42], ride: .38,
    top: [[-2.3, .62], [-2.3, 1.1], [-2.2, 1.14], [1.15, 1.12], [2.05, 1.02], [2.32, .86], [2.32, .58]],
    cabin: [[-2.2, 1.14], [-2.08, 1.68], [.5, 1.7], [1.2, 1.12]],
  },
  van: {
    length: 3.6, width: 1.56, wheelR: .28, wheels: [-1.1, 1.05], ride: .26,
    top: [[-1.8, .5], [-1.8, 1.12], [1.35, 1.1], [1.78, .9], [1.8, .5]],
    cabin: [[-1.8, 1.12], [-1.78, 1.86], [.95, 1.86], [1.5, 1.1]],
  },
};

// Yon profildan (g‘ildirak arkalari bilan) shakl yasash
function profileShape(points, wheels, r, bottom) {
  const shape = new THREE.Shape();
  const arch = r + .13; // silliq qirra (bevel) arkani .07 ga toraytiradi
  shape.moveTo(points[0][0], bottom);
  for (const [x, y] of points) shape.lineTo(x, y);
  const front = points[points.length - 1][0];
  shape.lineTo(front, bottom);
  // Pastki chiziq: oldindan orqaga, har bir g‘ildirak ustida yarim doira arka
  for (const wx of [...wheels].sort((a, b) => b - a)) {
    const cy = r + .02;
    const dy = bottom - cy;
    const a = Math.asin(Math.max(-1, Math.min(1, dy / arch)));
    shape.lineTo(wx + Math.cos(a) * arch, bottom);
    shape.absarc(wx, cy, arch, a, Math.PI - a, false);
  }
  shape.lineTo(points[0][0], bottom);
  return shape;
}

function extrudeCentered(shape, depth, bevel) {
  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 3, curveSegments: 18,
  });
  geometry.translate(0, 0, -depth / 2);
  geometry.computeVertexNormals();
  return geometry;
}

// Davlat raqami belgisi (O‘zbekiston uslubida: 01 A 123 BC)
function plateTexture(text) {
  const canvas = document.createElement("canvas");
  canvas.width = 256; canvas.height = 56;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#f4f4f0"; ctx.fillRect(0, 0, 256, 56);
  ctx.strokeStyle = "#111"; ctx.lineWidth = 4; ctx.strokeRect(2, 2, 252, 52);
  ctx.fillStyle = "#111"; ctx.fillRect(52, 4, 3, 48);
  ctx.font = "700 34px Arial, sans-serif"; ctx.textBaseline = "middle"; ctx.textAlign = "center";
  ctx.fillText(text.slice(0, 2), 28, 30);
  ctx.fillText(text.slice(2), 150, 30, 180);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

export function createCarKit({ shadows = false } = {}) {
  const glass = new THREE.MeshPhysicalMaterial({ color: "#1a242c", metalness: .2, roughness: .06, clearcoat: 1, clearcoatRoughness: .05 });
  const rubber = new THREE.MeshStandardMaterial({ color: "#151515", roughness: .92 });
  const rim = new THREE.MeshStandardMaterial({ color: "#b9bec4", metalness: .85, roughness: .28 });
  const plastic = new THREE.MeshStandardMaterial({ color: "#1d1f22", roughness: .7 });
  const chrome = new THREE.MeshStandardMaterial({ color: "#d8dde2", metalness: 1, roughness: .18 });
  // Faralar: kechqurun yonadi (emissiveIntensity tashqaridan boshqariladi)
  const headLamp = new THREE.MeshStandardMaterial({ color: "#e9eef2", roughness: .1, metalness: .3, emissive: "#fff2cf", emissiveIntensity: 0 });
  const tailLamp = new THREE.MeshStandardMaterial({ color: "#8d1212", roughness: .2, emissive: "#ff2a18", emissiveIntensity: 0 });
  const lampMaterials = [headLamp, tailLamp];

  const wheelGeo = (() => {
    const tire = new THREE.CylinderGeometry(1, 1, 1, 24);
    tire.rotateX(Math.PI / 2);
    return tire;
  })();
  const rimGeo = (() => {
    const disc = new THREE.CylinderGeometry(.64, .64, 1, 20);
    disc.rotateX(Math.PI / 2);
    const spokes = [];
    for (let i = 0; i < 5; i++) {
      const s = new THREE.BoxGeometry(.13, .55, .5);
      s.translate(0, .28, 0);
      s.rotateZ(i / 5 * Math.PI * 2);
      spokes.push(s);
    }
    const hub = new THREE.CylinderGeometry(.16, .16, 1.15, 12);
    hub.rotateX(Math.PI / 2);
    return mergeGeometries([disc, ...spokes, hub]);
  })();
  const bodyCache = new Map();
  function bodyGeometries(type) {
    if (bodyCache.has(type)) return bodyCache.get(type);
    const b = BODIES[type];
    const bottom = b.ride;
    const lower = extrudeCentered(profileShape(b.top, b.wheels, b.wheelR, bottom), b.width - .14, .07);
    const cabinShape = new THREE.Shape();
    cabinShape.moveTo(...b.cabin[0]);
    for (const p of b.cabin.slice(1)) cabinShape.lineTo(...p);
    cabinShape.closePath();
    const cabin = extrudeCentered(cabinShape, b.width - .3, .05);
    // Tom paneli: kabina yuqori chizig‘i bo‘ylab yupqa bo‘yalgan qatlam
    const [r0, r1] = [b.cabin[1], b.cabin[2]];
    const roofShape = new THREE.Shape();
    roofShape.moveTo(r0[0] + .06, r0[1] - .02);
    roofShape.lineTo(r1[0] - .02, r1[1] - .02);
    roofShape.lineTo(r1[0] - .02, r1[1] + .035);
    roofShape.lineTo(r0[0] + .06, r0[1] + .035);
    roofShape.closePath();
    const roof = extrudeCentered(roofShape, b.width - .26, .03);
    const geos = { lower, cabin, roof };
    bodyCache.set(type, geos);
    return geos;
  }

  function make({ color = "#c0392b", type = "sedan", taxi = false, plate = "01A123BC" } = {}) {
    const b = BODIES[type];
    const group = new THREE.Group();
    const paint = new THREE.MeshPhysicalMaterial({ color, metalness: .12, roughness: .38, clearcoat: 1, clearcoatRoughness: .08 });
    const geos = bodyGeometries(type);
    const mesh = (geo, material, x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1) => {
      const m = new THREE.Mesh(geo, material);
      m.position.set(x, y, z);
      m.scale.set(sx, sy, sz);
      m.castShadow = shadows;
      group.add(m);
      return m;
    };
    const box = new THREE.BoxGeometry();
    mesh(geos.lower, paint);
    mesh(geos.cabin, glass);
    mesh(geos.roof, paint);
    // Old/orqa ustunlar (A, C) va o‘rta ustun (B): kabina yon tomonida bo‘yalgan tasmalar
    const halfW = (b.width - .3) / 2 + .052;
    const [c0, c1, c2, c3] = b.cabin;
    const pillar = (p, q, w) => {
      const dx = q[0] - p[0], dy = q[1] - p[1];
      const len = Math.hypot(dx, dy);
      for (const s of [-1, 1]) {
        const m = mesh(box, paint, (p[0] + q[0]) / 2, (p[1] + q[1]) / 2, s * halfW, len, w, .02);
        m.rotation.z = Math.atan2(dy, dx);
      }
    };
    pillar(c0, c1, .09);
    pillar(c2, c3, .09);
    const mid = (c1[0] + c2[0]) / 2 + (type === "van" ? .3 : -.05);
    for (const s of [-1, 1]) mesh(box, plastic, mid, (c0[1] + c1[1]) / 2 + .02, s * halfW, .08, c1[1] - c0[1], .02);
    // Belbog‘ chizig‘i (xrom) va eshik chiziqlari
    const belt = Math.min(c0[1], c3[1]);
    for (const s of [-1, 1]) {
      mesh(box, chrome, (c0[0] + c3[0]) / 2, belt + .005, s * (b.width / 2 - .005), c3[0] - c0[0], .018, .01);
      for (const dx of type === "van" ? [mid - .05] : [mid, (c0[0] + mid) / 2 - .1]) {
        mesh(box, plastic, dx, (belt + b.ride + .1) / 2, s * (b.width / 2 + .001), .012, belt - b.ride - .12, .006);
      }
      // Eshik tutqichlari
      mesh(box, chrome, mid + .32, belt - .1, s * (b.width / 2 + .006), .16, .03, .02);
      if (type !== "van") mesh(box, chrome, mid - .52, belt - .1, s * (b.width / 2 + .006), .16, .03, .02);
      // Yon ko‘zgular
      mesh(box, paint, c3[0] - .12, belt + .07, s * (b.width / 2 + .1), .14, .1, .16);
    }
    // Kuzov silliq qirrasi (bevel) profilni har tomonga .07 ga kattalashtiradi
    const front = b.top[b.top.length - 1][0] + .07;
    const rear = b.top[0][0] - .07;
    // Bamperlar
    mesh(box, plastic, front, b.ride + .1, 0, .12, .2, b.width - .04);
    mesh(box, plastic, rear, b.ride + .1, 0, .12, .2, b.width - .04);
    // Radiator panjarasi va faralar
    const noseY = b.ride + .3;
    mesh(box, plastic, front + .005, noseY, 0, .02, .14, b.width * .42);
    for (const s of [-1, 1]) {
      mesh(box, headLamp, front - .03, noseY + .03, s * (b.width / 2 - .22), .08, .1, .34);
      mesh(box, tailLamp, rear + .02, b.ride + .42, s * (b.width / 2 - .2), .06, .1, .32);
    }
    // Davlat raqamlari
    const plateMat = new THREE.MeshStandardMaterial({ map: plateTexture(plate), roughness: .5 });
    for (const [x, ry] of [[front + .065, Math.PI / 2], [rear - .065, -Math.PI / 2]]) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(.52, .11), plateMat);
      m.position.set(x, b.ride + .1, 0);
      m.rotation.y = ry;
      group.add(m);
    }
    if (taxi) {
      const sign = mesh(box, new THREE.MeshStandardMaterial({ color: "#f4ce43", emissive: "#f4ce43", emissiveIntensity: .25 }), (c1[0] + c2[0]) / 2, c1[1] + .12, 0, .5, .16, .26);
      lampMaterials.push(sign.material);
      // Shashka chizig‘i
      for (const s of [-1, 1]) mesh(box, new THREE.MeshStandardMaterial({ color: "#f4ce43", roughness: .5 }), (rear + front) / 2, belt - .2, s * (b.width / 2 + .003), b.length * .6, .07, .004);
    }
    // G‘ildiraklar: shina + disk; ular aylanadi
    const wheels = [];
    for (const wx of b.wheels) {
      for (const s of [-1, 1]) {
        const w = new THREE.Group();
        w.position.set(wx, b.wheelR + .02, s * (b.width / 2 - .14));
        const tire = new THREE.Mesh(wheelGeo, rubber);
        tire.scale.set(b.wheelR, b.wheelR, .24);
        tire.castShadow = shadows;
        const disc = new THREE.Mesh(rimGeo, rim);
        disc.scale.set(b.wheelR, b.wheelR, .25);
        w.add(tire, disc);
        group.add(w);
        wheels.push(w);
      }
    }
    return { group, wheels, wheelR: b.wheelR, length: b.length };
  }
  return { make, lampMaterials, types: Object.keys(BODIES) };
}

// --- Daraxtlar ------------------------------------------------------------------
// Tana va shoxlar tarmoqlanadi; barglar rasm teksturali kartochkalar (InstancedMesh).

function leafTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 256;
  const ctx = canvas.getContext("2d");
  let seed = 7;
  const r = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 70; i++) {
    const x = 30 + r() * 196, y = 30 + r() * 196;
    const dx = x - 128, dy = y - 128;
    if (dx * dx + dy * dy > 112 * 112) continue;
    const len = 16 + r() * 16, wid = len * (.38 + r() * .14);
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(r() * Math.PI * 2);
    const light = 26 + r() * 22;
    ctx.fillStyle = `hsl(${88 + r() * 28}, ${38 + r() * 22}%, ${light}%)`;
    ctx.beginPath();
    ctx.moveTo(0, -len);
    ctx.quadraticCurveTo(wid, -len * .2, 0, len);
    ctx.quadraticCurveTo(-wid, -len * .2, 0, -len);
    ctx.fill();
    ctx.strokeStyle = `hsla(80, 30%, ${light + 14}%, .6)`;
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(0, -len * .9); ctx.lineTo(0, len * .9); ctx.stroke();
    ctx.restore();
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

export function createTrees(spots, { shadows = false, rand = Math.random, cards = 70 } = {}) {
  const group = new THREE.Group();
  const bark = new THREE.MeshStandardMaterial({ color: "#5b4636", roughness: .95 });
  const woods = [];
  const crowns = [];
  const taper = new THREE.CylinderGeometry(.62, 1, 1, 8);
  const m4 = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const e = new THREE.Euler();
  const up = new THREE.Vector3(0, 1, 0);

  function limb(from, dir, length, radius) {
    q.setFromUnitVectors(up, dir);
    const center = from.clone().addScaledVector(dir, length / 2);
    woods.push(taper.clone().applyMatrix4(m4.compose(center, q, new THREE.Vector3(radius, length, radius))));
    return from.clone().addScaledVector(dir, length);
  }

  for (const { x, z, s = 1 } of spots) {
    const base = new THREE.Vector3(x, 0, z);
    const lean = new THREE.Vector3((rand() - .5) * .12, 1, (rand() - .5) * .12).normalize();
    const trunkTop = limb(base, lean, 2.1 * s, .13 * s);
    // Asosiy shoxlar
    const n = 4 + Math.floor(rand() * 3);
    for (let i = 0; i < n; i++) {
      const a = i / n * Math.PI * 2 + rand() * .6;
      const tilt = .55 + rand() * .45;
      const dir = new THREE.Vector3(Math.cos(a) * Math.sin(tilt), Math.cos(tilt), Math.sin(a) * Math.sin(tilt)).normalize();
      const start = base.clone().addScaledVector(lean, (1.55 + rand() * .5) * s);
      const end = limb(start, dir, (.9 + rand() * .5) * s, .06 * s);
      crowns.push({ c: end.clone().add(new THREE.Vector3(0, .25 * s, 0)), r: (.75 + rand() * .3) * s });
    }
    crowns.push({ c: trunkTop.clone().add(new THREE.Vector3(0, .35 * s, 0)), r: 1.05 * s });
  }
  const wood = new THREE.Mesh(mergeGeometries(woods), bark);
  wood.castShadow = shadows;
  group.add(wood);

  // Barg kartochkalari: har bir toj (crown) atrofida tasodifiy yo‘nalishda
  const leafMat = new THREE.MeshStandardMaterial({ map: leafTexture(), alphaTest: .45, side: THREE.DoubleSide, roughness: .85 });
  const card = new THREE.PlaneGeometry(1, 1);
  const per = Math.round(cards / 2.2);
  const total = crowns.length * per;
  const leaves = new THREE.InstancedMesh(card, leafMat, total);
  const color = new THREE.Color();
  const pos = new THREE.Vector3(), scl = new THREE.Vector3();
  let k = 0;
  for (const { c, r } of crowns) {
    for (let i = 0; i < per; i++) {
      // Ellipsoid ichida, yuzaga yaqinroq nuqtalar
      const u = rand() * 2 - 1, t = rand() * Math.PI * 2, rad = r * (.35 + Math.cbrt(rand()) * .62);
      const sq = Math.sqrt(1 - u * u);
      pos.set(c.x + Math.cos(t) * sq * rad, c.y + u * rad * .78, c.z + Math.sin(t) * sq * rad);
      e.set(rand() * Math.PI, rand() * Math.PI * 2, rand() * Math.PI);
      q.setFromEuler(e);
      const size = (.8 + rand() * .5) * r;
      scl.set(size, size, size);
      leaves.setMatrixAt(k, m4.compose(pos, q, scl));
      // Pastki va ichki barglar to‘qroq (soya effekti)
      const shade = .62 + .38 * Math.min(1, Math.max(0, (pos.y - c.y) / r * .5 + .6));
      color.setHSL(.24 + rand() * .05, .45, .5).multiplyScalar(shade);
      leaves.setColorAt(k, color);
      k++;
    }
  }
  leaves.count = k;
  leaves.castShadow = shadows;
  leaves.instanceMatrix.needsUpdate = true;
  if (leaves.instanceColor) leaves.instanceColor.needsUpdate = true;
  group.add(leaves);
  // Ichki to‘q yashil yadro: barglar orasidagi bo‘shliqlarni yopadi
  const coreMat = new THREE.MeshStandardMaterial({ color: "#34502a", roughness: 1 });
  const cores = crowns.map(({ c, r }) => new THREE.IcosahedronGeometry(1, 1).scale(r * .55, r * .45, r * .55).translate(c.x, c.y, c.z));
  const core = new THREE.Mesh(mergeGeometries(cores), coreMat);
  group.add(core);
  return group;
}
