// HAVAS 3D: do‘kon, ko‘cha, xaridorlar, mashinalar, aravacha va kassa.
// WebGPURenderer: WebGPU bo‘lsa shuni, bo‘lmasa avtomatik WebGL2 ni ishlatadi.
import * as THREE from "three/webgpu";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { departments, productById } from "./catalog.js";
import { createPeople } from "./people.js";
import { loadPeopleModels } from "./models.js";
import { createCarKit, createTrees } from "./street.js";

// Havas do‘konlari uslubi: yorqin yashil, sariq va to‘q sariq
const GREEN = "#12873a";
const GOLD = "#ffd21f";
const HV_YELLOW = "#ffd400";
const HV_ORANGE = "#f7a21b";
const HV_DARK = "#0c5f2a";
const FONT = '"Segoe UI", Arial, sans-serif';
const EYE = 1.65;

export const QUALITY = {
  low: { ratio: .85, shadows: 0, npcs: 5, rows: 1, antialias: false, cars: 4 },
  med: { ratio: 1.25, shadows: 1024, npcs: 9, rows: 2, antialias: true, cars: 6 },
  high: { ratio: 2, shadows: 2048, npcs: 14, rows: 2, antialias: true, cars: 8 },
};

// Rejalashtirish: do‘kon ichi x ∈ [-16, 16], z ∈ [-18, 14]. Ko‘cha z > 14.
const LANES = [-12.8, -7.75, -3.25, 1.25, 5.75, 10.25, 14.05];
const CROSS = [-14.65, -4.5, 5];
const CHECKOUTS = [5.2, 8.6, 12];
const CHECK_Z = 9.5;
const CORRAL = { x: -3.3, z: 11.4 };
const SPAWN = { x: 0, z: 17.4, yaw: 0 };
const FACING = { box: .21, pouch: .245, sack: .275, carton: .11, tray: .26, bottle: .13, can: .095, cup: .135, jar: .14, loaf: .27, bread: .29, long: .3, fruit: .16 };

function seeded(seed) {
  return () => {
    seed |= 0; seed = seed + 0x6D2B79F5 | 0;
    let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}

function luminance(hex) {
  const n = parseInt(hex.slice(1), 16);
  return (.299 * (n >> 16 & 255) + .587 * (n >> 8 & 255) + .114 * (n & 255)) / 255;
}

function surface(draw, width = 512, height = 512, repeat = false) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  draw(canvas.getContext("2d"), width, height);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  if (repeat) texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  return texture;
}

const angleLerp = (a, b, t) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * t;
const ease = (t) => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

export async function createWorld(canvas, { quality = "med", onDoor, time = 0 } = {}) {
  const q = QUALITY[quality] || QUALITY.med;
  const rand = seeded(20261211);
  const renderer = new THREE.WebGPURenderer({ canvas, antialias: q.antialias, powerPreference: "high-performance" });
  await renderer.init();
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, q.ratio));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = q.shadows > 0;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  const backend = renderer.backend?.isWebGPUBackend ? "WebGPU" : "WebGL 2";

  const scene = new THREE.Scene();
  scene.background = new THREE.Color("#cfe0e6");
  scene.fog = new THREE.Fog("#d9e6e4", 48, 140);
  const hemi = new THREE.HemisphereLight("#fffaf0", "#8d927f", 1.55);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight("#fff0d4", 2.5);
  sun.position.set(-16, 30, 34);
  sun.target.position.set(0, 0, 2);
  scene.add(sun, sun.target);
  if (q.shadows) {
    sun.castShadow = true;
    sun.shadow.mapSize.set(q.shadows, q.shadows);
    Object.assign(sun.shadow.camera, { left: -34, right: 34, top: 30, bottom: -30, near: 5, far: 110 });
    sun.shadow.bias = -.0006;
    sun.shadow.normalBias = .03;
  }

  const camera = new THREE.PerspectiveCamera(64, 1, .05, 170);
  camera.rotation.order = "YXZ";

  // --- Geometriya va materiallar ---------------------------------------
  const cube = new THREE.BoxGeometry();
  const plane = new THREE.PlaneGeometry();
  const sphere = new THREE.SphereGeometry(1, 10, 7);
  const cyl = new THREE.CylinderGeometry(1, 1, 1, 14);
  const taper = new THREE.CylinderGeometry(.6, 1, 1, 14);
  const cupGeo = new THREE.CylinderGeometry(1, .78, 1, 14);
  const matrix = new THREE.Matrix4();
  const tq = new THREE.Quaternion();
  const te = new THREE.Euler();
  const tv = new THREE.Vector3();
  const ts = new THREE.Vector3();

  const materials = new Map();
  function mat(color, rough = .78, metal = 0) {
    const key = `${color}|${rough}|${metal}`;
    if (!materials.has(key)) materials.set(key, new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal }));
    return materials.get(key);
  }
  const glow = (color) => {
    const key = `glow|${color}`;
    if (!materials.has(key)) materials.set(key, new THREE.MeshBasicMaterial({ color }));
    return materials.get(key);
  };
  const glass = new THREE.MeshStandardMaterial({ color: "#b9d6dd", transparent: true, opacity: .22, roughness: .05, metalness: .35, depthWrite: false });

  const buckets = new Map();
  // Javondagi har bir qadoq ("birlik") qaysi bucket'ning qaysi geometriyasidan iboratligini eslab qolamiz:
  // birlashtirilgandan keyin ham uni yashirish (savatga olinganda) va qaytarish mumkin bo‘ladi.
  let stockUnit = null;
  const stockUnits = new Map();
  function put(geometry, material, cast) {
    const key = material.uuid + (cast ? "+" : "");
    let bucket = buckets.get(key);
    if (!bucket) buckets.set(key, bucket = { material, cast, list: [] });
    bucket.list.push(geometry);
    if (stockUnit) stockUnit.pieces.push({ bucket, index: bucket.list.length - 1 });
  }
  function add(shape, material, x, y, z, w, h, d = 1, yaw = 0, tilt = 0, cast = false) {
    te.set(tilt, yaw, 0, "YXZ");
    tq.setFromEuler(te);
    put(shape.clone().applyMatrix4(matrix.compose(tv.set(x, y, z), tq, ts.set(w, h, d))), material, cast);
  }
  function box(x, y, z, w, h, d, paint, cast = true, yaw = 0) {
    add(cube, typeof paint === "string" ? mat(paint) : paint, x, y, z, w, h, d, yaw, 0, cast);
  }
  function tiled(x, y, z, w, h, d, material, tile = 1, cast = false) {
    const geometry = cube.clone();
    const uv = geometry.attributes.uv;
    const dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
    for (let face = 0; face < 6; face++) {
      for (let i = 0; i < 4; i++) {
        const k = face * 4 + i;
        uv.setXY(k, uv.getX(k) * dims[face][0] / tile, uv.getY(k) * dims[face][1] / tile);
      }
    }
    put(geometry.applyMatrix4(matrix.compose(tv.set(x, y, z), tq.identity(), ts.set(w, h, d))), material, cast);
  }
  function floor(x, y, z, w, d, material, tileU, tileV = tileU) {
    const geometry = plane.clone();
    const uv = geometry.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * w / tileU, uv.getY(i) * d / tileV);
    te.set(-Math.PI / 2, 0, 0, "YXZ");
    put(geometry.applyMatrix4(matrix.compose(tv.set(x, y, z), tq.setFromEuler(te), ts.set(w, d, 1))), material, false);
  }

  function textTexture(lines, bg, ink, aspect) {
    const width = Math.round(THREE.MathUtils.clamp(aspect * 140, 256, 1024));
    const height = Math.max(48, Math.round(width / aspect));
    return surface((ctx, w, h) => {
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = ink;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      const sizes = lines.length === 1 ? [h * .62] : [h * .46, h * .22];
      lines.forEach((line, i) => {
        ctx.font = `900 ${sizes[i]}px ${FONT}`;
        const y = lines.length === 1 ? h / 2 : [h * .4, h * .78][i];
        ctx.fillText(line, w / 2, y, w * .92);
      });
    }, width, height);
  }
  function sign(text, x, y, z, w, h, yaw = 0, bg = GREEN, ink = "#fff8da") {
    const lines = Array.isArray(text) ? text : [text];
    add(plane, new THREE.MeshBasicMaterial({ map: textTexture(lines, bg, ink, w / h) }), x, y, z, w, h, 1, yaw);
  }

  // Kvadrat logotip: sariq fon, yashil "H" harfi va pastda HAVAS yozuvi
  let logoMaterial = null;
  function logoMat() {
    if (!logoMaterial) logoMaterial = new THREE.MeshBasicMaterial({ map: surface((ctx, w, h) => {
      ctx.fillStyle = GREEN;
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = HV_YELLOW;
      ctx.fillRect(w * .06, h * .06, w * .88, h * .88);
      ctx.fillStyle = GREEN;
      ctx.fillRect(w * .06, h * .72, w * .88, h * .22);
      ctx.save();
      ctx.translate(w * .5, h * .4);
      ctx.transform(1, 0, -.12, 1, 0, 0);
      const s = w / 100;
      ctx.fillRect(-26 * s, -26 * s, 15 * s, 52 * s);
      ctx.fillRect(11 * s, -26 * s, 15 * s, 52 * s);
      ctx.fillRect(-12 * s, -6 * s, 24 * s, 12 * s);
      ctx.restore();
      ctx.fillStyle = "#ffffff";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.font = `900 ${h * .15}px ${FONT}`;
      ctx.fillText("HAVAS", w / 2, h * .835, w * .8);
    }, 256, 256) });
    return logoMaterial;
  }
  function logo(x, y, z, size, yaw = 0) {
    add(plane, logoMat(), x, y, z, size, size, 1, yaw);
  }
  // Uchburchak bayroqchalar osilgan ip (A dan B gacha, o‘rtasi pastga egilgan)
  const pennantGeo = new THREE.BufferGeometry();
  pennantGeo.setAttribute("position", new THREE.Float32BufferAttribute([-.5, 0, 0, .5, 0, 0, 0, -1, 0], 3));
  pennantGeo.setAttribute("normal", new THREE.Float32BufferAttribute([0, 0, 1, 0, 0, 1, 0, 0, 1], 3));
  pennantGeo.setAttribute("uv", new THREE.Float32BufferAttribute([0, 1, 1, 1, .5, 0], 2));
  const pennantMats = [GREEN, HV_YELLOW, HV_ORANGE].map((color) => new THREE.MeshStandardMaterial({ color, roughness: .8, side: THREE.DoubleSide }));
  const stringMat = mat("#e8e4d8", .8);
  function pennants(x1, y1, z1, x2, y2, z2, sag = .4, size = .34) {
    const len = Math.hypot(x2 - x1, z2 - z1);
    const yaw = -Math.atan2(z2 - z1, x2 - x1);
    const n = Math.max(2, Math.floor(len / (size * 1.25)));
    const at = (t) => [x1 + (x2 - x1) * t, y1 + (y2 - y1) * t - sag * 4 * t * (1 - t), z1 + (z2 - z1) * t];
    for (let i = 0; i < n; i++) {
      const [ax, ay, az] = at(i / n), [bx, by, bz] = at((i + 1) / n);
      const seg = Math.hypot(bx - ax, by - ay, bz - az);
      add(cube, stringMat, (ax + bx) / 2, (ay + by) / 2, (az + bz) / 2, seg, .012, .012, yaw, 0);
      const [px, py, pz] = at((i + .5) / n);
      add(pennantGeo, pennantMats[i % 3], px, py, pz, size, size * 1.15, 1, yaw);
    }
  }

  const labels = new Map();
  // Qadoq old yuzining nisbati (eni / bo‘yi), stock() dagi o‘lchamlarga mos
  const FRONT_ASPECT = { box: .19 / .28, pouch: .22 / .26, sack: .25 / .3, carton: .095 / .19, tray: .22 / .15, bottle: .085 / .1, can: .062 / .08, cup: .08 / .06, jar: .085 / .07 };
  function photoMat(item) {
    // Haqiqiy rasm: avval rangli fon, rasm yuklangach markazdan kesib (cover) chiziladi
    const aspect = FRONT_ASPECT[item.kind] || .75;
    const h = 256, w = Math.round(h * aspect);
    const texture = surface((ctx) => { ctx.fillStyle = item.color; ctx.fillRect(0, 0, w, h); }, w, h);
    const image = new Image();
    image.decoding = "async";
    image.onload = () => {
      const ctx = texture.image.getContext("2d");
      const scale = Math.max(w / image.width, h / image.height);
      const dw = image.width * scale, dh = image.height * scale;
      ctx.drawImage(image, (w - dw) / 2, (h - dh) / 2, dw, dh);
      texture.needsUpdate = true;
    };
    image.src = item.photo;
    return new THREE.MeshStandardMaterial({ roughness: .5, map: texture });
  }
  function labelMat(item) {
    if (!labels.has(item.id) && item.photo) labels.set(item.id, photoMat(item));
    if (!labels.has(item.id)) {
      const light = luminance(item.color) > .62;
      labels.set(item.id, new THREE.MeshStandardMaterial({ roughness: .55, map: surface((ctx, w, h) => {
        ctx.fillStyle = item.color;
        ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = light ? "#00000016" : "#ffffff26";
        ctx.beginPath();
        ctx.arc(w * .84, h * .2, h * .42, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillRect(0, h * .66, w, h * .34);
        ctx.fillStyle = light ? GREEN : GOLD;
        ctx.fillRect(0, h * .06, w, h * .05);
        ctx.fillStyle = light ? "#1d2a22" : "#fff8e6";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.font = `900 ${h * .22}px ${FONT}`;
        ctx.fillText(item.mark, w / 2, h * .4, w * .88);
        ctx.font = `700 ${h * .13}px ${FONT}`;
        ctx.fillText(item.unit, w / 2, h * .82);
      }, 256, 192) }));
    }
    return labels.get(item.id);
  }
  const tags = new Map();
  function tagMat(item) {
    if (!tags.has(item.id)) {
      tags.set(item.id, new THREE.MeshBasicMaterial({ map: surface((ctx, w, h) => {
        ctx.fillStyle = "#ffe14d";
        ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = GREEN;
        ctx.fillRect(0, 0, w * .07, h);
        ctx.fillStyle = "#1b1b14";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.font = `900 ${h * .5}px ${FONT}`;
        ctx.fillText(String(item.price).replace(/\B(?=(\d{3})+(?!\d))/g, " "), w * .54, h * .42, w * .86);
        ctx.font = `700 ${h * .2}px ${FONT}`;
        ctx.fillText("so‘m", w * .54, h * .82);
      }, 128, 64) }));
    }
    return tags.get(item.id);
  }

  // --- To‘qnashuv, nishonlar, zonalar, xarita ---------------------------
  const blockers = [];
  const mapRects = [];
  const targets = [];
  const zones = [];
  function obstacle(x, z, w, d, kind = "shelf") {
    blockers.push({ x, z, w, d });
    mapRects.push({ x, z, w, d, kind });
  }
  function target(data, x, y, z, w, h, d) {
    const mesh = new THREE.Mesh(cube);
    mesh.position.set(x, y, z);
    mesh.scale.set(w, h, d);
    mesh.updateMatrixWorld();
    mesh.userData = data;
    targets.push(mesh);
  }

  // --- Tashqi muhit: osmon, yer, ko‘cha, binolar -------------------------
  const skyGeo = new THREE.SphereGeometry(160, 32, 16);
  function skyLayer(stops, cloud, extra, order) {
    const material = new THREE.MeshBasicMaterial({
      side: THREE.BackSide, depthWrite: false, fog: false, transparent: order > 0, opacity: order > 0 ? 0 : 1,
      map: surface((ctx, w, h) => {
        const g = ctx.createLinearGradient(0, 0, 0, h);
        for (const [at, color] of stops) g.addColorStop(at, color);
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, w, h);
        extra?.(ctx, w, h);
        if (cloud) {
          ctx.fillStyle = cloud;
          for (let i = 0; i < 22; i++) {
            const cx = rand() * w, cy = h * (.18 + rand() * .2), r = 10 + rand() * 26;
            for (let k = 0; k < 5; k++) { ctx.beginPath(); ctx.ellipse(cx + k * r * .7, cy + Math.sin(k) * 4, r * 1.6, r * .55, 0, 0, Math.PI * 2); ctx.fill(); }
          }
        }
      }, 2048, 1024),
    });
    const mesh = new THREE.Mesh(skyGeo, material);
    mesh.renderOrder = -10 + order;
    scene.add(mesh);
    return material;
  }
  skyLayer([[0, "#5f9bd1"], [.42, "#a9cde6"], [.5, "#e9efe8"], [1, "#c9cdbf"]], "#ffffff66", null, 0);
  const sunsetSky = skyLayer([[0, "#2d3f78"], [.3, "#7a6aa0"], [.42, "#f0906a"], [.49, "#ffd08a"], [.52, "#c98a6a"], [1, "#4a3a3a"]], "#ffb09055", (ctx, w, h) => {
    const g = ctx.createRadialGradient(w * .62, h * .48, 2, w * .62, h * .48, 90);
    g.addColorStop(0, "#fff6d0");
    g.addColorStop(.12, "#ffd890");
    g.addColorStop(1, "#ff905000");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  }, 1);
  const nightSky = skyLayer([[0, "#03060f"], [.35, "#0b1430"], [.47, "#1c2a52"], [.5, "#2c3358"], [.53, "#0f121c"], [1, "#07080c"]], null, (ctx, w, h) => {
    for (let i = 0; i < 1400; i++) {
      const y = Math.pow(rand(), 1.4) * h * .47;
      ctx.fillStyle = `rgba(255,255,${220 + Math.floor(rand() * 35)},${.25 + rand() * .75})`;
      const r = rand() < .06 ? 1.6 : .8;
      ctx.fillRect(rand() * w, y, r, r);
    }
    const mx = w * .3, my = h * .2;
    const g = ctx.createRadialGradient(mx, my, 6, mx, my, 70);
    g.addColorStop(0, "#fffbe8");
    g.addColorStop(.16, "#f4f0dc");
    g.addColorStop(.2, "#c8d0ff40");
    g.addColorStop(1, "#c8d0ff00");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = "#d8d2bc";
    for (const [dx, dy, r] of [[-3, -2, 2.5], [3, 3, 2], [1, -4, 1.5]]) { ctx.beginPath(); ctx.arc(mx + dx, my + dy, r, 0, 7); ctx.fill(); }
  }, 2);

  const noise = (ctx, w, h, count, colors) => {
    for (let i = 0; i < count; i++) {
      ctx.fillStyle = colors[i % colors.length];
      ctx.fillRect(rand() * w, rand() * h, 1 + rand() * 2, 1 + rand() * 2);
    }
  };
  const asphalt = surface((ctx, w, h) => {
    ctx.fillStyle = "#43464a";
    ctx.fillRect(0, 0, w, h);
    noise(ctx, w, h, 9000, ["#383b3e", "#50545a", "#3e4145"]);
    ctx.fillStyle = "#e9e9e0";
    ctx.fillRect(0, h * .035, w, h * .02);
    ctx.fillRect(0, h * .945, w, h * .02);
    ctx.fillRect(0, h * .49, w * .55, h * .02);
  }, 512, 512, true);
  const pavers = surface((ctx, w, h) => {
    ctx.fillStyle = "#a9a39a";
    ctx.fillRect(0, 0, w, h);
    for (let y = 0; y < 8; y++) {
      for (let x = 0; x < 4; x++) {
        const t = 170 + Math.floor(rand() * 28);
        ctx.fillStyle = `rgb(${t},${t - 6},${t - 14})`;
        ctx.fillRect(x * 64 + (y % 2) * 32 + 2, y * 32 + 2, 60, 28);
      }
    }
    noise(ctx, w, h, 2500, ["#00000012", "#ffffff14"]);
  }, 256, 256, true);
  const grass = surface((ctx, w, h) => {
    ctx.fillStyle = "#7f9466";
    ctx.fillRect(0, 0, w, h);
    noise(ctx, w, h, 9000, ["#6f855a", "#90a676", "#788e60"]);
  }, 256, 256, true);
  const windows = surface((ctx, w, h) => {
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, w, h);
    for (let y = 0; y < 4; y++) {
      for (let x = 0; x < 4; x++) {
        const ox = x * 128, oy = y * 128;
        ctx.fillStyle = "#5c6f80";
        ctx.fillRect(ox + 26, oy + 28, 76, 66);
        ctx.fillStyle = "#8fa6b8";
        ctx.fillRect(ox + 26, oy + 28, 76, 13);
        ctx.fillStyle = "#d9d4c8";
        ctx.fillRect(ox + 20, oy + 94, 88, 6);
      }
    }
  }, 512, 512, true);
  const windowsLit = surface((ctx, w, h) => {
    ctx.fillStyle = "#000000";
    ctx.fillRect(0, 0, w, h);
    for (let y = 0; y < 4; y++) {
      for (let x = 0; x < 4; x++) {
        if (rand() < .42) continue;
        const ox = x * 128, oy = y * 128;
        const g = ctx.createLinearGradient(0, oy + 28, 0, oy + 94);
        const warm = rand() < .82 ? ["#ffd27a", "#ffb04a"] : ["#a8c8ff", "#5a78c8"];
        g.addColorStop(0, warm[0]);
        g.addColorStop(1, warm[1]);
        ctx.fillStyle = g;
        ctx.fillRect(ox + 26, oy + 28, 76, 66);
        ctx.fillStyle = "#00000055";
        ctx.fillRect(ox + 26 + rand() * 40, oy + 28, 20 + rand() * 16, 66);
      }
    }
  }, 512, 512, true);
  const nightMats = [];
  const building = (color) => {
    const material = new THREE.MeshStandardMaterial({ map: windows, emissiveMap: windowsLit, emissive: "#ffffff", emissiveIntensity: 0, color, roughness: .9 });
    nightMats.push(material);
    return material;
  };
  const tiles = surface((ctx, w, h) => {
    ctx.fillStyle = "#b9b6ab";
    ctx.fillRect(0, 0, w, h);
    for (let z = 0; z < 4; z++) {
      for (let x = 0; x < 4; x++) {
        const t = [214, 219, 224, 228, 221][(x * 7 + z * 3 + x * z) % 5];
        ctx.fillStyle = `rgb(${t + 6},${t + 7},${t + 6})`;
        ctx.fillRect(x * 128 + 2, z * 128 + 2, 124, 124);
      }
    }
    noise(ctx, w, h, 7000, ["#6d665e10", "#ffffff18"]);
  }, 512, 512, true);

  floor(0, -.03, 0, 320, 320, new THREE.MeshStandardMaterial({ map: grass, roughness: 1 }), 6);
  const paverMat = new THREE.MeshStandardMaterial({ map: pavers, roughness: .95 });
  floor(0, .005, 16.5, 150, 5, paverMat, 2.4);
  floor(0, .005, 28.5, 150, 3, paverMat, 2.4);
  floor(-26, .004, -2, 20, 32, paverMat, 2.4);
  floor(26, .004, -2, 20, 32, paverMat, 2.4);
  floor(0, .004, -24, 72, 12, paverMat, 2.4);
  floor(0, 0, 23, 150, 8, new THREE.MeshStandardMaterial({ map: asphalt, roughness: .92 }), 8, 8);
  box(0, .07, 19.02, 150, .15, .22, "#bdb8ac", false);
  box(0, .07, 26.98, 150, .15, .22, "#bdb8ac", false);
  for (let x = -2.2; x <= 2.21; x += .55) box(x, .012, 23, .32, .01, 7.4, "#f2f2ea", false);

  // Qarshi tomondagi binolar
  const buildingColors = ["#e8c9a0", "#cfd8c4", "#e3b9a6", "#d6d0e0", "#f1e2b6", "#bcd3d6"];
  let bx = -78;
  while (bx < 78) {
    const w = 9 + rand() * 7, h = 8 + Math.floor(rand() * 5) * 3.2, d = 10;
    const material = building(buildingColors[Math.floor(rand() * buildingColors.length)]);
    tiled(bx + w / 2, h / 2, 31 + d / 2, w - .4, h, d, material, 12.8, true);
    box(bx + w / 2, .55, 30.4, w - .4, 1.1, .3, ["#8a5a3a", "#3f5a6a", "#6a4a6a", "#4a6a4a"][Math.floor(rand() * 4)], false);
    box(bx + w / 2, h + .15, 31 + d / 2, w - .2, .3, d + .2, "#9a9488", false);
    bx += w;
  }
  // Do‘kon yon va orqa tomonidagi binolar
  for (const side of [-1, 1]) {
    tiled(side * 42, 6.4, -4, 14, 12.8, 30, building(side < 0 ? "#d9c7b0" : "#c7d3c9"), 12.8, true);
  }
  tiled(0, 8, -38, 70, 16, 10, building("#d8d2c4"), 12.8, true);

  // Daraxtlar va chiroq ustunlari
  // Daraxtlar: shoxlangan tana va barg kartochkalari (street.js), ostida tuproq
  const treeSpots = [];
  function tree(x, z, s = 1) {
    treeSpots.push({ x, z, s });
    box(x, .02, z, 1, .04, 1, "#5f4a38", false);
  }
  for (const x of [-24, -18, -12, -6.5, 6.5, 12, 18, 24]) tree(x, 18.4, .95 + rand() * .2);
  for (let x = -60; x <= 60; x += 13) tree(x + rand() * 2, 29.2, .9 + rand() * .3);
  scene.add(createTrees(treeSpots, { shadows: q.shadows > 0, rand, cards: q.shadows > 0 ? 90 : 60 }));
  const radial = surface((ctx, w, h) => {
    const g = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
    g.addColorStop(0, "#ffffffff");
    g.addColorStop(.35, "#ffffff88");
    g.addColorStop(1, "#ffffff00");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  }, 128, 128);
  const poolMat = new THREE.MeshBasicMaterial({ map: radial, color: "#ffcf8a", transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false });
  const glowPool = (x, z, w, d, y = .035) => add(plane, poolMat, x, y, z, w, d, 1, 0, -Math.PI / 2);
  const lampHead = glow("#fff3d6");
  const lampSpots = [];
  function lamp(x, z, facing) {
    box(x, 2.6, z, .1, 5.2, .1, "#3a3f42");
    box(x, 5.15, z + facing * .5, .08, .08, 1, "#3a3f42");
    box(x, 5.07, z + facing * .95, .35, .1, .22, lampHead, false);
    glowPool(x, z + facing * 1.2, 8, 8);
    lampSpots.push({ x, z: z + facing * .95 });
  }
  for (const x of [-21, -9, 9, 21]) lamp(x, 18.75, 1);
  for (let x = -54; x <= 60; x += 13) if (Math.abs(x + 6) > 12) lamp(x + 6, 27.4, -1);
  // Do‘kon vitrinasidan tushadigan yorug‘lik
  for (const x of [-11, -5.5, 0, 5.5, 11]) glowPool(x, 15.4, 7.5, 4.2, .04);
  glowPool(0, 16.2, 6, 4.5, .045);
  // Avtobus bekati
  box(-15, 1.25, 18.3, .06, 2.5, .06, "#3a3f42");
  box(-11.5, 1.25, 18.3, .06, 2.5, .06, "#3a3f42");
  box(-13.25, 2.55, 18.3, 3.8, .1, 1.3, GREEN);
  add(plane, glass, -13.25, 1.4, 17.7, 3.5, 2.1, 1, 0);
  box(-13.25, .5, 18.5, 3, .08, .45, "#7a5a3a");
  sign(["BEKAT", "Havas"], -13.25, 2.25, 18.97, 1.2, .5, 0, GREEN, GOLD);

  // --- Do‘kon binosi ----------------------------------------------------
  const wallOut = mat("#ece6d3", .9);
  box(-16.15, 2.7, -2, .3, 5.4, 32.6, wallOut, false);
  box(16.15, 2.7, -2, .3, 5.4, 32.6, wallOut, false);
  box(0, 2.7, -18.15, 32.6, 5.4, .3, wallOut, false);
  box(0, 4.3, 14, 32.6, 2.2, .3, HV_YELLOW, false);
  box(0, 3.22, 14.16, 32.6, .1, .04, GREEN, false);
  // Yon devorlarning pastki qismi ham yashil
  for (const side of [-1, 1]) box(side * 16.32, 1.6, -2, .04, 3.2, 32.6, GREEN, false);
  for (const side of [-1, 1]) {
    box(side * 8.8, .225, 14, 14.4, .45, .3, GREEN, false);
    for (const x of [15.75, 1.85]) box(side * x, 1.8, 14, .5, 2.7, .3, GREEN, false);
    box(side * 8.8, 1.8, 14, .14, 2.7, .26, HV_DARK, false);
    // Vitrinalarning pastki qismi: yashil plyonka va shiorlar
    for (const [cx, text] of [[5.3, "Bizda arzonroq"], [12.25, "У нас дешевле"]]) {
      add(plane, new THREE.MeshBasicMaterial({ map: textTexture([text], GREEN, HV_YELLOW, 6.7 / .9) }), side * cx, .9, 14.035, 6.7, .9, 1, 0);
    }
    logo(side * 3.3, 1.95, 14.04, .95);
    add(plane, glass, side * 5.3, 1.82, 14.02, 6.7, 2.74, 1, 0);
    add(plane, glass, side * 12.25, 1.82, 14.02, 6.7, 2.74, 1, 0);
  }
  box(0, 5.45, -2, 32.6, .12, 32.6, "#c9c5b9", false);
  box(0, 5.62, 14, 32.6, .3, .4, GREEN, false);
  // Fasad yozuvi va soyabon
  // Markazdagi to‘q sariq banner (biroz oldinga qiyshaygan) va ikki chetda logotiplar
  const banner = surface((ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, w, h);
    g.addColorStop(0, "#ffcf1f");
    g.addColorStop(1, HV_ORANGE);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = "#e5551f";
    ctx.lineWidth = h * .05;
    ctx.lineCap = "round";
    for (const [sx, sy, k] of [[.05, .78, 1], [.88, .28, -1]]) {
      ctx.beginPath();
      ctx.moveTo(w * sx, h * sy);
      ctx.bezierCurveTo(w * (sx + .03 * k), h * (sy - .12), w * (sx + .05 * k), h * (sy + .12), w * (sx + .08 * k), h * sy);
      ctx.stroke();
    }
    ctx.fillStyle = GREEN;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = `italic 900 ${h * .42}px ${FONT}`;
    ctx.fillText("XUSH KELIBSIZ!", w / 2, h * .42, w * .8);
    ctx.font = `700 ${h * .15}px ${FONT}`;
    ctx.fillStyle = "#ffffff";
    ctx.fillText("Har kuni arzon narxlar · Добро пожаловать!", w / 2, h * .8, w * .78);
  }, 1024, 200);
  box(0, 4.52, 14.22, 9.4, 1.6, .12, "#e48a12", false);
  add(plane, new THREE.MeshBasicMaterial({ map: banner }), 0, 4.52, 14.29, 9.2, 1.46, 1, 0, -.05);
  for (const x of [-9.6, 9.6]) logo(x, 4.3, 14.17, 1.7);
  box(0, 3.42, 15.15, 5.6, .16, 2.3, GREEN);
  box(0, 3.31, 15.15, 5.4, .05, 2.1, glow("#fff3d0"), false);
  sign("KIRISH", 0, 3.05, 14.18, 1.3, .26, 0, HV_DARK, "#fff8da");
  sign(["08:00 – 23:00", "har kuni"], 2.7, 2.15, 14.17, .9, .55, 0, "#fff8da", GREEN);
  // Vitrina plakatlari
  const poster = (x, title, sub, bg) => {
    const map = surface((ctx, w, h) => {
      const g = ctx.createLinearGradient(0, 0, w, h);
      g.addColorStop(0, HV_YELLOW);
      g.addColorStop(1, bg);
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = "#ffffff22";
      for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.arc(w * (.15 + i * .16), h * .8, 40 + i * 6, 0, Math.PI * 2); ctx.fill(); }
      ctx.fillStyle = GREEN;
      ctx.font = `900 ${h * .2}px ${FONT}`;
      ctx.textAlign = "left";
      ctx.fillText(title, w * .07, h * .32, w * .86);
      ctx.fillStyle = HV_DARK;
      ctx.font = `700 ${h * .09}px ${FONT}`;
      ctx.fillText(sub, w * .07, h * .48, w * .86);
    }, 512, 320);
    add(plane, new THREE.MeshBasicMaterial({ map }), x, 1.95, 13.98, 3.1, 1.94, 1, 0);
  };
  poster(-9, "−20%", "Mevalar haftaligi", HV_ORANGE);
  poster(9, "YANGI", "Har kuni issiq non", HV_ORANGE);
  // Fasad oldidagi bayroqchalar
  for (const side of [-1, 1]) for (const [a, b] of [[5.3, 10.6], [10.6, 16]]) pennants(side * a, 5.3, 14.5, side * b, 5.3, 14.5, .45);
  // Fasaddan ko‘cha chiroqlari ustuniga tortilgan iplar
  for (const side of [-1, 1]) for (const x of [4.5, 13.5]) pennants(side * x, 5.3, 14.45, side * 9, 4.75, 18.75, .35);

  // Ichki qism
  floor(0, .012, -2, 32, 32, new THREE.MeshStandardMaterial({ map: tiles, roughness: .45 }), 2.4);
  box(0, .016, 13.1, 3.2, .01, 1.4, "#2c3a33", false);
  const wallIn = mat("#f6f7f3", .9);
  box(-15.98, 2.7, -2, .06, 5.4, 32, wallIn, false);
  box(15.98, 2.7, -2, .06, 5.4, 32, wallIn, false);
  box(0, 2.7, -17.98, 32, 5.4, .06, wallIn, false);
  for (const x of [-15.94, 15.94]) box(x, .45, -2, .04, .9, 32, GREEN, false);
  box(0, .45, -17.94, 32, .9, .04, GREEN, false);
  add(plane, glow("#e9ebe7"), 0, 5.36, -2, 32, 32, 1, 0, Math.PI / 2);
  // Uzun chiziqli LED chiroqlar
  for (let z = -16; z <= 12.5; z += 2.4) box(0, 5.31, z, 30.5, .04, .11, glow("#ffffff"), false);
  // Devor yuqorisida yashil tasma va sariq narx kartochkalari (Havas uslubi)
  const tagStrip = (x, z, length, yaw) => {
    const ux = Math.cos(yaw), uz = -Math.sin(yaw);
    add(cube, mat(GREEN), x, 3.05, z, length, .42, .03, yaw);
    for (let u = -length / 2 + .45; u <= length / 2 - .3; u += .62) {
      add(plane, mat(HV_YELLOW, .6), x + ux * u + Math.sin(yaw) * .02, 3.05, z + uz * u + Math.cos(yaw) * .02, .4, .26, 1, yaw);
    }
  };
  tagStrip(-15.93, -2, 31.8, Math.PI / 2);
  tagStrip(15.93, -2, 31.8, -Math.PI / 2);
  tagStrip(0, -17.93, 31.8, 0);
  // Shift ostidagi bayroqchalar
  for (const z of [5.2, -4.5, -13.5]) {
    for (let x = -15.8; x < 15.7; x += 3.95) pennants(x, 4.75, z, x + 3.95, 4.75, z, .3, .3);
  }
  sign("XUSH KELIBSIZ", 0, 4.15, 13.82, 3.6, .55, Math.PI, GREEN, GOLD);
  for (const x of [-2.4, 2.4]) logo(x, 4.15, 13.82, .55, Math.PI);

  // --- Javonlar ---------------------------------------------------------
  const capMat = mat("#f0ece0", .5);
  const foil = mat("#e8e6e0", .3, .4);
  const lidMat = mat("#c9a24a", .4, .5);
  function stock(item, x, y, z, yaw) {
    stockUnit = { x, z, pieces: [], hidden: false };
    stockShape(item, x, y, z, yaw);
    if (!stockUnits.has(item.id)) stockUnits.set(item.id, { item, units: [], taken: [] });
    stockUnits.get(item.id).units.push(stockUnit);
    stockUnit = null;
  }
  function stockShape(item, x, y, z, yaw) {
    const body = mat(item.color, .55);
    const label = labelMat(item);
    const fx = Math.sin(yaw), fz = Math.cos(yaw);
    const front = (off, yy, w, h) => add(plane, label, x + fx * off, yy, z + fz * off, w, h, 1, yaw);
    switch (item.kind) {
      case "box": add(cube, body, x, y + .14, z, .19, .28, .07, yaw); front(.0355, y + .14, .19, .28); break;
      case "pouch": add(cube, body, x, y + .13, z, .22, .26, .085, yaw); add(cube, body, x, y + .272, z, .2, .025, .02, yaw); front(.0435, y + .13, .22, .26); break;
      case "sack": add(cube, body, x, y + .155, z, .25, .31, .12, yaw); front(.0605, y + .15, .25, .3); break;
      case "carton": add(cube, body, x, y + .1, z, .095, .2, .095, yaw); add(cube, capMat, x, y + .215, z, .095, .03, .03, yaw); front(.0485, y + .1, .095, .19); break;
      case "tray": add(cube, body, x, y + .03, z, .24, .06, .17, yaw); add(plane, label, x, y + .061, z, .22, .15, 1, yaw, -Math.PI / 2); break;
      case "bottle": add(cyl, body, x, y + .105, z, .055, .21, .055); add(taper, body, x, y + .245, z, .055, .07, .055); add(cyl, capMat, x, y + .29, z, .025, .025, .025); front(.0565, y + .1, .085, .1); break;
      case "can": add(cyl, body, x, y + .06, z, .04, .12, .04); front(.041, y + .06, .062, .08); break;
      case "cup": add(cupGeo, body, x, y + .045, z, .06, .09, .06); add(cyl, foil, x, y + .092, z, .061, .006, .061); front(.056, y + .045, .08, .06); break;
      case "jar": add(cyl, body, x, y + .065, z, .06, .13, .06); add(cyl, lidMat, x, y + .14, z, .062, .025, .062); front(.0615, y + .065, .085, .07); break;
      case "loaf": add(cube, body, x, y + .05, z, .25, .1, .11, yaw); add(sphere, body, x, y + .1, z, .125, .045, .055, yaw); break;
      case "bread": add(sphere, body, x, y + .045, z, .13, .045, .13); break;
      case "long":
        for (const o of [-.045, 0, .045]) add(cyl, body, x + Math.cos(yaw) * o, y + .03, z - Math.sin(yaw) * o, .028, .27, .028, yaw, Math.PI / 2);
        break;
      default: add(sphere, body, x, y + .055, z, .058, .055, .058);
    }
  }

  function unit({ x, z, length, axis, dept, sides, kind = "gondola", offset = 0 }) {
    const U = axis === "z" ? [0, 1] : [1, 0];
    const V = axis === "z" ? [1, 0] : [0, 1];
    const at = (u, v) => [x + U[0] * u + V[0] * v, z + U[1] * u + V[1] * v];
    const dims = (lu, lv) => axis === "z" ? [lv, lu] : [lu, lv];
    const part = (u, y, v, lu, h, lv, paint, cast = true) => {
      const [px, pz] = at(u, v);
      const [w, d] = dims(lu, lv);
      box(px, y, pz, w, h, d, paint, cast);
    };
    const double = sides.length === 2;
    const depth = double ? 1.2 : .8;
    const height = 2.3;
    const [fw, fd] = dims(length + (double ? .84 : 0), depth);
    obstacle(x, z, fw, fd, kind === "fridge" ? "fridge" : "shelf");
    zones.push({ dept: dept.id, x, z, r: Math.max(length, 3) / 2 + 1.3 });
    const bodyColor = kind === "fridge" ? "#dfe9ec" : "#eef0ed";
    const shelfColor = kind === "fridge" ? "#d3dce0" : "#f6f6f2";
    part(0, .09, 0, length, .18, depth, GREEN);
    if (double) part(0, height / 2, 0, length, height, .06, bodyColor);
    else part(0, height / 2, -sides[0] * (depth / 2 - .04), length, height, .08, bodyColor);
    for (const u of [-length / 2, length / 2]) {
      part(u, height / 2, 0, .06, height, depth, GREEN);
      if (double) {
        const dir = Math.sign(u);
        const [ex, ez] = at(u + dir * .032, 0);
        const endYaw = Math.atan2(U[0] * dir, U[1] * dir);
        add(plane, mat(GREEN, .7), ex, 1.05, ez, depth - .08, 1.7, 1, endYaw);
        sign(dept.short, ex + U[0] * dir * .002, 1.75, ez + U[1] * dir * .002, depth - .16, .26, endYaw, HV_YELLOW, GREEN);
        const promo = dept.items[(offset + (dir > 0 ? 1 : 4)) % dept.items.length];
        for (const [row, y] of [[0, .5], [1, 1.05]]) {
          for (let n = 0; n < 4; n++) {
            const [sx, sz] = at(u + dir * .2, (n - 1.5) * .26);
            stock(promo, sx, y + row * 0, sz, endYaw);
          }
          const [bx2, bz2] = at(u + dir * .2, 0);
          const [bw, bd] = dims(.36, depth - .1);
          box(bx2, y - .02, bz2, bw, .04, bd, "#f0eee6", false);
        }
        const [tx2, tz2] = at(u + dir * .385, 0);
        add(plane, tagMat(promo), tx2, .47, tz2, .2, .085, 1, endYaw);
        const [gx, gz] = at(u + dir * .2, 0);
        const [gw2, gd2] = dims(.45, depth);
        target({ item: promo }, gx, .9, gz, gw2, .9, gd2);
      }
    }
    part(0, height + .14, 0, length + .06, .28, depth + .04, GREEN);
    for (const side of sides) part(0, height + .06, side * (depth / 2 + .03), length, .07, .012, HV_YELLOW, false);
    const rows = kind === "fridge" ? [.22, .6, .98, 1.36, 1.74] : [.2, .68, 1.16, 1.64];
    const groups = Math.max(1, Math.round(length / 1.15));
    const gw = length / groups;
    for (const side of sides) {
      const yaw = Math.atan2(V[0] * side, V[1] * side);
      if (kind === "fridge") {
        const [lx, lz] = at(0, side * (depth / 2 - .06));
        const [w, d] = dims(length - .1, .05);
        box(lx, height - .06, lz, w, .05, d, glow("#eaf7ff"), false);
      }
      const signs = Math.max(1, Math.round(length / 4));
      for (let s = 0; s < signs; s++) {
        const [sx, sz] = at(-length / 2 + length / signs * (s + .5), side * (depth / 2 + .015));
        sign(dept.short, sx, 2.13, sz, Math.min(length / signs * .9, 3), .28, yaw, HV_YELLOW, GREEN);
      }
      rows.forEach((ry, r) => {
        part(0, ry - .025, side * (double ? depth / 4 : 0), length - .08, .04, double ? depth / 2 - .04 : depth - .12, shelfColor, false);
        part(0, ry - .005, side * (depth / 2 - .012), length - .06, .07, .024, GREEN, false);
        for (let g = 0; g < groups; g++) {
          const item = dept.items[(g + r * 2 + (side > 0 ? 0 : 3) + offset) % dept.items.length];
          const facing = FACING[item.kind] || .2;
          const count = Math.max(1, Math.floor((gw - .08) / facing));
          const u0 = -length / 2 + gw * (g + .5);
          for (let n = 0; n < count; n++) {
            if (rand() < .05) continue;
            const u = u0 + (n - (count - 1) / 2) * facing;
            for (let k = 0; k < q.rows; k++) {
              const [px, pz] = at(u, side * (depth / 2 - .1 - k * .2));
              stock(item, px, ry, pz, yaw + (rand() - .5) * .08);
            }
          }
          const [tx, tz] = at(u0, side * (depth / 2 + .003));
          add(plane, tagMat(item), tx, ry - .005, tz, .15, .062, 1, yaw);
          const [hx, hz] = at(u0, side * (depth / 2 - .18));
          const [tw, td] = dims(gw - .05, .45);
          target({ item }, hx, ry + .18, hz, tw, .44, td);
        }
      });
    }
    if (double) {
      // Osma bo‘lim belgisi
      for (const dir of [1, -1]) {
        const [px, pz] = at(0, 0);
        const yaw = Math.atan2(U[0] * dir, U[1] * dir);
        sign(dept.short, px + U[0] * dir * .03, 3.35, pz + U[1] * dir * .03, 2.2, .5, yaw, GREEN, HV_YELLOW);
      }
      const [px, pz] = at(0, 0);
      box(px, 3.35, pz, axis === "z" ? 2.24 : .04, .54, axis === "z" ? .04 : 2.24, HV_YELLOW, false);
      for (const o of [-.9, .9]) box(px + (axis === "z" ? o : 0), 4.35, pz + (axis === "x" ? o : 0), .02, 1.5, .02, "#555", false);
    } else {
      const [px, pz] = at(0, sides[0] * (-depth / 2 + .02));
      const yaw = Math.atan2(V[0] * sides[0], V[1] * sides[0]);
      sign(dept.name.uz.toUpperCase(), px + V[0] * sides[0] * .02, 3.6, pz + V[1] * sides[0] * .02, Math.min(length * .6, 7), .62, yaw, GREEN, HV_YELLOW);
    }
  }

  const D = Object.fromEntries(departments.map((dept) => [dept.id, dept]));
  const gondolaX = [-10, -5.5, -1, 3.5, 8, 12.5];
  const front = ["snacks", "grocery", "tea", "sweets", "home", "care"];
  const back = ["sweets", "grocery", "snacks", "tea", "home", "care"];
  gondolaX.forEach((x, i) => {
    unit({ x, z: 0, length: 6.6, axis: "z", dept: D[front[i]], sides: [1, -1], offset: i });
    unit({ x, z: -9, length: 6.6, axis: "z", dept: D[back[i]], sides: [1, -1], offset: i + 2 });
  });
  unit({ x: -15.4, z: -4.5, length: 15.6, axis: "z", dept: D.bakery, sides: [1], kind: "wall" });
  unit({ x: 15.4, z: -4.5, length: 15.6, axis: "z", dept: D.drinks, sides: [-1], kind: "fridge" });
  unit({ x: -7.75, z: -17.4, length: 14.5, axis: "x", dept: D.dairy, sides: [1], kind: "fridge" });
  unit({ x: 7.75, z: -17.4, length: 14.5, axis: "x", dept: D.meat, sides: [1], kind: "fridge" });

  // Meva va sabzavot stollari
  function produceTable(tx, tz, items) {
    obstacle(tx, tz, 4.3, 1.7, "produce");
    zones.push({ dept: "produce", x: tx, z: tz, r: 3.2 });
    box(tx, .4, tz, 4.2, .8, 1.6, "#e4e7e4");
    box(tx, .05, tz, 4.24, .1, 1.64, GREEN, false);
    items.forEach((item, i) => {
      const cx = tx + (i - 1.5) * 1.04;
      box(cx, .84, tz, .98, .08, 1.52, "#1c9443", false);
      for (const s of [-1, 1]) {
        box(cx, .93, tz + s * .76, .98, .2, .04, "#22a84c", false);
        box(cx + s * .49, .93, tz, .04, .2, 1.52, "#22a84c", false);
      }
      if (item.kind === "long") {
        for (let a = 0; a < 6; a++) for (let b = 0; b < 4; b++) stock(item, cx + (a - 2.5) * .15, .88 + (b % 2) * .05, tz + (b - 1.5) * .34, 0);
      } else {
        for (let a = 0; a < 7; a++) {
          for (let b = 0; b < 12; b++) {
            const mound = .1 * (1 - Math.abs(a - 3) / 4) * (1 - Math.abs(b - 5.5) / 7);
            stock(item, cx + (a - 3) * .125 + (rand() - .5) * .02, .87 + mound, tz + (b - 5.5) * .123, 0);
          }
        }
      }
      for (const s of [-1, 1]) {
        box(cx, 1.03, tz + s * .8, .02, .3, .02, "#444", false);
        add(plane, tagMat(item), cx, 1.2, tz + s * .81, .3, .15, 1, s < 0 ? Math.PI : 0);
      }
      target({ item }, cx, 1.05, tz, 1, .55, 1.6);
    });
  }
  produceTable(-12.5, 8.6, D.produce.items.slice(0, 4));
  produceTable(-7.5, 8.6, D.produce.items.slice(4, 8));
  sign("MEVA VA SABZAVOT", -10, 3.3, 8.6, 4.4, .6, Math.PI, GREEN, HV_YELLOW);
  sign("MEVA VA SABZAVOT", -10, 3.3, 8.62, 4.4, .6, 0, GREEN, HV_YELLOW);
  for (const x of [-12, -8]) box(x, 4.35, 8.61, .02, 1.5, .02, "#555", false);

  // Kassalar
  CHECKOUTS.forEach((cx, i) => {
    const z = CHECK_Z;
    obstacle(cx, z, .95, 2.9, "till");
    zones.push({ key: "checkoutZone", x: cx, z, r: 2.2 });
    box(cx, .5, z, .9, 1, 2.8, GREEN);
    box(cx, 1.02, z, .98, .05, 2.9, "#d8d3c2");
    box(cx - .08, 1.055, z - .45, .58, .03, 1.75, "#202528", false);
    box(cx - .08, 1.05, z + .55, .58, .03, .3, "#38474f", false);
    box(cx - .08, 1.067, z + .55, .2, .004, .08, glow("#ff4a3a"), false);
    box(cx + .26, 1.25, z + .55, .06, .4, .24, "#38474f", false);
    box(cx + .225, 1.3, z + .55, .005, .16, .14, glow("#ff6a4a"), false);
    box(cx - .08, .98, z + 1.12, .7, .04, .5, "#bfb8a6", false);
    box(cx + .3, 1.3, z + .3, .08, .5, .08, "#2d3236");
    box(cx + .3, 1.6, z + .3, .05, .26, .36, "#1d2226");
    box(cx + .27, 1.6, z + .3, .005, .22, .32, glow("#9fd7ff"), false);
    box(cx - .44, 1.1, z + .2, .09, .1, .15, "#2b2f33", false);
    box(cx - .44, 1.155, z + .2, .07, .005, .06, glow("#7fd0a0"), false);
    box(cx + .38, 2.1, z - 1.3, .05, 3.3, .05, "#4a524c");
    sign(`KASSA ${i + 1}`, cx + .38, 3.55, z - 1.33, 1, .4, Math.PI, GOLD, GREEN);
    sign(`KASSA ${i + 1}`, cx + .38, 3.55, z - 1.27, 1, .4, 0, GOLD, GREEN);
    target({ checkout: i }, cx, 1, z, 1.3, 2, 3);
  });

  // Aravachalar joyi
  obstacle(CORRAL.x, CORRAL.z, 1, 2.4, "corral");
  for (const s of [-1, 1]) {
    box(CORRAL.x + s * .48, .55, CORRAL.z, .04, .04, 2.3, mat("#c9ced3", .3, .8));
    for (const zz of [-1.1, 1.1]) box(CORRAL.x + s * .48, .28, CORRAL.z + zz, .04, .55, .04, mat("#c9ced3", .3, .8));
  }
  sign(["ARAVACHALAR", "T — olish"], CORRAL.x, 1.25, CORRAL.z - 1.22, .9, .4, Math.PI, GREEN, GOLD);
  target({ corral: true }, CORRAL.x, .8, CORRAL.z, 1.1, 1.4, 2.5);

  // Statik geometriyani birlashtirish
  for (const bucket of buckets.values()) {
    const { material, cast, list } = bucket;
    // Har bir geometriyaning birlashgan massivdagi boshlanishi (qadoqlarni yashirish uchun)
    let vertex = 0;
    bucket.starts = list.map((geometry) => { const start = vertex; vertex += geometry.attributes.position.count; return start; });
    bucket.counts = list.map((geometry) => geometry.attributes.position.count);
    const mesh = new THREE.Mesh(mergeGeometries(list), material);
    bucket.mesh = mesh;
    list.forEach((geometry) => geometry.dispose());
    mesh.castShadow = cast && q.shadows > 0;
    mesh.receiveShadow = q.shadows > 0 && !material.isMeshBasicMaterial && !material.transparent;
    mesh.matrixAutoUpdate = false;
    mesh.updateMatrix();
    scene.add(mesh);
  }
  buckets.clear();

  // --- Javondagi zaxira: savatga olingan mahsulot javondan kamayadi ---------
  function setUnitHidden(unit, hidden) {
    if (unit.hidden === hidden) return;
    unit.hidden = hidden;
    for (const piece of unit.pieces) {
      const attr = piece.bucket.mesh.geometry.attributes.position;
      const from = piece.bucket.starts[piece.index] * 3;
      const length = piece.bucket.counts[piece.index] * 3;
      if (hidden) {
        piece.saved = attr.array.slice(from, from + length);
        // Barcha uchlarni bitta nuqtaga yig‘amiz: uchburchaklar ko‘rinmay qoladi
        for (let i = 3; i < length; i += 3) {
          attr.array[from + i] = attr.array[from];
          attr.array[from + i + 1] = attr.array[from + 1];
          attr.array[from + i + 2] = attr.array[from + 2];
        }
      } else if (piece.saved) {
        attr.array.set(piece.saved, from);
        piece.saved = null;
      }
      attr.needsUpdate = true;
    }
  }
  // Bitta xarid javondan nechta dona olib ketadi: qadoq 1 ta, meva-sabzavot esa vazniga qarab
  function unitsPerBuy(item) {
    if (item.dept !== "produce") return 1;
    const m = /([\d,.]+)\s*(kg|g)/.exec(item.unit);
    const kg = m ? parseFloat(m[1].replace(",", ".")) / (m[2] === "g" ? 1000 : 1) : 1;
    const perKg = item.kind === "long" ? 4 : 6;
    return Math.max(1, Math.round(kg * perKg));
  }
  function takeStock(id, delta) {
    const entry = stockUnits.get(id);
    if (!entry || !delta) return;
    delta *= unitsPerBuy(entry.item);
    for (let n = 0; n < delta; n++) {
      // O‘yinchiga eng yaqin, hali javonda turgan qadoqni olamiz
      let best = null, bestDistance = Infinity;
      for (const unit of entry.units) {
        if (unit.hidden) continue;
        const distance = (unit.x - player.x) ** 2 + (unit.z - player.z) ** 2;
        if (distance < bestDistance) { best = unit; bestDistance = distance; }
      }
      if (!best) break;
      setUnitHidden(best, true);
      entry.taken.push(best);
    }
    for (let n = 0; n < -delta && entry.taken.length; n++) setUnitHidden(entry.taken.pop(), false);
  }

  // --- Aravacha modeli ----------------------------------------------------
  const chrome = mat("#c9ced3", .3, .8);
  const gridMat = new THREE.MeshStandardMaterial({
    color: "#d5dade", metalness: .6, roughness: .35, alphaTest: .5, side: THREE.DoubleSide,
    map: surface((ctx, w, h) => {
      ctx.clearRect(0, 0, w, h);
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 3;
      for (let i = 0; i <= w; i += 16) {
        ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, h); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(w, i); ctx.stroke();
      }
    }, 128, 128),
  });
  const trolleyParts = (() => {
    const parts = { grid: [], chrome: [], handle: [], wheel: [] };
    const piece = (list, shape, x, y, z, w, h, d, yaw = 0, tilt = 0) => {
      te.set(tilt, yaw, 0, "YXZ");
      list.push(shape.clone().applyMatrix4(matrix.compose(tv.set(x, y, z), tq.setFromEuler(te), ts.set(w, h, d))));
    };
    piece(parts.grid, plane, -.28, .7, -.03, .86, .5, 1, Math.PI / 2);
    piece(parts.grid, plane, .28, .7, -.03, .86, .5, 1, Math.PI / 2);
    piece(parts.grid, plane, 0, .7, -.46, .56, .5, 1, 0);
    piece(parts.grid, plane, 0, .7, .4, .56, .5, 1, 0);
    piece(parts.grid, plane, 0, .45, -.03, .56, .86, 1, 0, -Math.PI / 2);
    for (const x of [-.28, .28]) {
      piece(parts.chrome, cube, x, .95, -.03, .025, .025, .88);
      piece(parts.chrome, cube, x, .45, -.03, .025, .025, .88);
      piece(parts.chrome, cube, x, .27, -.05, .03, .03, .9);
      for (const z of [-.42, .36]) piece(parts.chrome, cube, x, .25, z, .025, .45, .025);
      piece(parts.chrome, cube, x, 1, .46, .025, .14, .025);
      for (const z of [-.44, .36]) piece(parts.wheel, cyl, x, .06, z, .06, .04, .06, 0, Math.PI / 2);
    }
    for (const z of [-.46, .4]) piece(parts.chrome, cube, 0, .95, z, .58, .025, .025);
    piece(parts.handle, cyl, 0, 1.06, .48, .03, .62, .03, Math.PI / 2, Math.PI / 2);
    return {
      grid: mergeGeometries(parts.grid), chrome: mergeGeometries(parts.chrome),
      handle: mergeGeometries(parts.handle), wheel: mergeGeometries(parts.wheel),
    };
  })();
  function makeTrolley() {
    const group = new THREE.Group();
    for (const [key, material] of [["grid", gridMat], ["chrome", chrome], ["handle", mat(GREEN, .5)], ["wheel", mat("#222", .8)]]) {
      const mesh = new THREE.Mesh(trolleyParts[key], material);
      mesh.castShadow = q.shadows > 0 && key !== "grid";
      group.add(mesh);
    }
    scene.add(group);
    return group;
  }
  const corralTrolleys = [0, 1, 2, 3].map((k) => {
    const trolley = makeTrolley();
    trolley.position.set(CORRAL.x, 0, CORRAL.z - .75 + k * .34);
    return trolley;
  });
  const cart = makeTrolley();
  cart.visible = false;
  const cartItems = [];
  const itemBox = new THREE.BoxGeometry(.15, .11, .09);
  for (let i = 0; i < 36; i++) {
    const mesh = new THREE.Mesh(itemBox, mat("#ccc"));
    const layer = Math.floor(i / 12), slot = i % 12;
    mesh.position.set(-.16 + (slot % 3) * .16, .52 + layer * .11, -.33 + Math.floor(slot / 3) * .2);
    mesh.rotation.set((rand() - .5) * .3, (rand() - .5) * .8, (rand() - .5) * .3);
    mesh.visible = false;
    cart.add(mesh);
    cartItems.push(mesh);
  }
  let trolleyState = "none"; // none | carried | parked
  const parked = { x: 0, z: 0, yaw: 0 };

  // --- Eshiklar -----------------------------------------------------------
  const doors = [-1, 1].map((side) => {
    const group = new THREE.Group();
    const pane = new THREE.Mesh(plane, glass);
    pane.scale.set(1.56, 2.9, 1);
    pane.position.y = 1.5;
    const frameMat = mat("#173f2c", .5);
    for (const [x, y, w, h] of [[0, 2.95, 1.6, .08], [0, .06, 1.6, .1], [-.78, 1.5, .05, 3], [.78, 1.5, .05, 3]]) {
      const bar = new THREE.Mesh(cube, frameMat);
      bar.scale.set(w, h, .06);
      bar.position.set(x, y, 0);
      group.add(bar);
    }
    group.add(pane);
    group.position.set(side * .8, 0, 13.92);
    group.userData.side = side;
    scene.add(group);
    return group;
  });
  let doorOpen = 0;
  let doorWanted = false;

  // --- Odamlar ------------------------------------------------------------
  const people = createPeople(scene, rand, { shadows: q.shadows > 0 });
  let models = null;
  try {
    models = await loadPeopleModels({ shadows: q.shadows > 0 });
  } catch (error) {
    console.warn("Odam modellari yuklanmadi, kodli modellar ishlatiladi", error);
  }
  let guard = null;
  if (models) {
    guard = models.guard();
    guard.group.position.set(2.35, 0, 12.7);
    guard.group.rotation.y = -Math.PI / 2;
    scene.add(guard.group);
    blockers.push({ x: 2.35, z: 12.7, w: .55, d: .55 });
  }
  function makeShopper() {
    if (models) {
      const person = rand() < .5 ? models.shopper(rand) : models.man(rand);
      scene.add(person.group);
      return person;
    }
    return people.make({ basket: rand() < .45, female: models ? false : undefined });
  }
  const pick = (list) => list[Math.floor(rand() * list.length)];

  // Kassirlar
  const cashiers = [];
  CHECKOUTS.forEach((cx) => {
    let cashier;
    if (models) {
      cashier = models.cashier(rand);
      scene.add(cashier.group);
    } else {
      cashier = people.make({ top: GREEN, sleeves: "short", uniform: true, bottom: "pants", legColor: "#1f2a36", hat: null, glasses: false });
    }
    cashier.group.position.set(cx + .85, 0, CHECK_Z + .2);
    cashier.group.rotation.y = -Math.PI / 2;
    cashiers.push(cashier);
  });

  // Xaridorlar
  const lane = (x) => LANES.some((l) => Math.abs(l - x) < .01);
  const nearestLane = (x) => LANES.reduce((best, l) => Math.abs(l - x) < Math.abs(best - x) ? l : best);
  function route(from, to, pts) {
    let { x, z } = from;
    if (!lane(x) && z > 3.5) {
      if (to.z > 3.5) { pts.push({ x, z: 5 }, { x: to.x, z: 5 }, { x: to.x, z: to.z }); return; }
      const l = nearestLane(to.x);
      pts.push({ x, z: 5 }, { x: l, z: 5 });
      x = l; z = 5;
    }
    const cands = to.z > 3.5 ? [5] : to.z < -13.5 ? [-14.65] : CROSS;
    const zc = cands.reduce((best, c) => Math.abs(z - c) + Math.abs(to.z - c) < Math.abs(z - best) + Math.abs(to.z - best) ? c : best);
    if (Math.abs(x - to.x) < .01) { pts.push({ x: to.x, z: to.z }); return; }
    pts.push({ x, z: zc }, { x: to.x, z: zc }, { x: to.x, z: to.z });
  }
  function randomDest() {
    const r = rand();
    if (r < .62) {
      const x = pick(LANES);
      const z = rand() < .5 ? -12 + rand() * 6 : -3 + rand() * 6;
      return { x, z, face: rand() < .5 ? Math.PI / 2 : -Math.PI / 2 };
    }
    if (r < .82) return { x: pick(LANES), z: -15.9, face: Math.PI };
    return { x: -14 + rand() * 8.2, z: 7.15, face: 0 };
  }
  function lifecycle(npc, inside) {
    const pts = [];
    const dir = rand() < .5 ? -1 : 1;
    const sz = 17 + rand() * 1.4;
    let cur;
    if (inside) {
      const d = randomDest();
      npc.x = d.x; npc.z = d.z;
      cur = d;
    } else {
      npc.x = dir * 30; npc.z = sz;
      if (rand() < .3) {
        pts.push({ x: -dir * 30, z: sz + (rand() - .5) * .6 }, { despawn: true });
        return pts;
      }
      const dx = (rand() - .5) * 1.3;
      pts.push({ x: dx, z: sz }, { x: dx, z: 12.6 }, { x: dx, z: 6 });
      cur = { x: dx, z: 6 };
    }
    const stops = 2 + Math.floor(rand() * 4);
    for (let i = 0; i < stops; i++) {
      const d = randomDest();
      route(cur, d, pts);
      pts.push({ wait: 2 + rand() * 4, face: d.face });
      cur = d;
    }
    const lx = pick(CHECKOUTS) - .95;
    route(cur, { x: lx, z: 8.85 }, pts);
    pts.push({ wait: 4 + rand() * 4, face: Math.PI / 2 });
    const ex = (rand() - .5) * 1.3;
    const ez = 17 + rand() * 1.4;
    const out = rand() < .5 ? -1 : 1;
    pts.push({ x: lx, z: 11.6 }, { x: ex, z: 12.8 }, { x: ex, z: ez }, { x: out * 30, z: ez }, { despawn: true });
    return pts;
  }
  const npcs = [];
  for (let i = 0; i < q.npcs; i++) {
    const npc = { person: makeShopper(), x: 0, z: 0, yaw: 0, path: [], wait: 0, blocked: 0, speed: 1.05 + rand() * .45, phase: rand() * 6, hidden: 0, amount: 0 };
    npc.path = lifecycle(npc, i < q.npcs * .7);
    npcs.push(npc);
  }

  // --- Mashinalar ---------------------------------------------------------
  const cars = [];
  const CAR_COLORS = ["#c0392b", "#f2f2f2", "#2c3e50", "#d4ac0d", "#7f8c8d", "#1e5a8a", "#e8e8e0", "#5a2a2a", "#2e7d32"];
  const beamMap = surface((ctx, w, h) => {
    const g = ctx.createRadialGradient(0, h / 2, 0, 0, h / 2, w);
    g.addColorStop(0, "#ffffffee");
    g.addColorStop(.4, "#ffffff66");
    g.addColorStop(1, "#ffffff00");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(0, h * .35);
    ctx.lineTo(w, 0);
    ctx.lineTo(w, h);
    ctx.lineTo(0, h * .65);
    ctx.fill();
  }, 256, 128);
  const beamMat = new THREE.MeshBasicMaterial({ map: beamMap, color: "#fff1cc", transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false });
  const tailMat = new THREE.MeshBasicMaterial({ map: radial, color: "#ff3020", transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false });
  const carKit = createCarKit({ shadows: q.shadows > 0 });
  nightMats.push(...carKit.lampMaterials);
  const CAR_TYPES = ["sedan", "hatch", "sedan", "suv", "van", "sedan", "hatch", "suv"];
  const plateFor = (i) => `${["01", "10", "30", "40", "60", "70"][i % 6]}${"ABDEKMNOSX"[Math.floor(rand() * 10)]}${String(100 + Math.floor(rand() * 900))}${"ABDEKMNOSX"[Math.floor(rand() * 10)]}${"ABDEKMNOSX"[Math.floor(rand() * 10)]}`;
  function makeCar(color, taxi = false, index = 0) {
    const type = taxi ? "sedan" : CAR_TYPES[index % CAR_TYPES.length];
    const model = carKit.make({ color: taxi ? "#f2f2f0" : color, type, taxi, plate: plateFor(index) });
    const group = model.group;
    group.userData.wheels = model.wheels;
    group.userData.wheelR = model.wheelR;
    const beam = new THREE.Mesh(plane, beamMat);
    beam.rotation.x = -Math.PI / 2;
    beam.scale.set(8, 3.2, 1);
    beam.position.set(model.length / 2 + 4, .03, 0);
    beam.renderOrder = 2;
    group.add(beam);
    const tail = new THREE.Mesh(plane, tailMat);
    tail.rotation.x = -Math.PI / 2;
    tail.scale.set(1.4, 1.9, 1);
    tail.position.set(-model.length / 2 - .45, .03, 0);
    group.add(tail);
    scene.add(group);
    return group;
  }
  const lanesRoad = [{ z: 21, dir: 1, speed: 9 }, { z: 25, dir: -1, speed: 11.5 }];
  for (let i = 0; i < q.cars; i++) {
    const laneRoad = lanesRoad[i % 2];
    const perLane = Math.ceil(q.cars / 2);
    const group = makeCar(CAR_COLORS[i % CAR_COLORS.length], i % 4 === 1, i);
    group.rotation.y = laneRoad.dir > 0 ? 0 : Math.PI;
    cars.push({ group, lane: laneRoad, x: -75 + (150 / perLane) * Math.floor(i / 2) + rand() * 10 });
  }

  // --- Kun vaqti: kunduz (0), shom (0.5), kechqurun (1) ----------------------
  const interior = [];
  const interiorSpots = quality === "low" ? [[-8, -9], [8, -9], [-8, 5], [8, 5]]
    : [[-10, -13], [0, -13], [10, -13], [-10, -3], [0, -3], [10, -3], [-10, 7], [0, 7], [10, 7]];
  for (const [x, z] of interiorSpots) {
    const light = new THREE.PointLight("#fff3df", 0, 15, 1.3);
    light.position.set(x, 4.9, z);
    scene.add(light);
    interior.push(light);
  }
  const street = quality === "low" ? [] : lampSpots.filter((spot) => Math.abs(spot.x) < 22 && spot.z < 22).map((spot) => {
    const light = new THREE.PointLight("#ffcf8a", 0, 13, 1.4);
    light.position.set(spot.x, 4.8, spot.z);
    scene.add(light);
    return light;
  });
  const K = {
    hemiSky: ["#fffaf0", "#ffcfa0", "#46557f"].map((c) => new THREE.Color(c)),
    hemiGround: ["#8d927f", "#6e5c50", "#1c1e28"].map((c) => new THREE.Color(c)),
    sun: ["#fff0d4", "#ff8f48", "#9fb6ff"].map((c) => new THREE.Color(c)),
    fog: ["#d9e6e4", "#e3a786", "#101829"].map((c) => new THREE.Color(c)),
    sunPos: [new THREE.Vector3(-16, 30, 34), new THREE.Vector3(-46, 10, 28), new THREE.Vector3(22, 34, -6)],
    hemiI: [1.55, 1.05, .5], sunI: [2.5, 2.1, .5], fogFar: [140, 120, 85], exposure: [1.05, 1.05, 1.12],
  };
  const tc = new THREE.Color();
  function key(list, t) {
    const i = t < .5 ? 0 : 1;
    const u = t < .5 ? t * 2 : (t - .5) * 2;
    const a = list[i], b = list[i + 1];
    if (typeof a === "number") return a + (b - a) * u;
    if (a.isColor) return tc.copy(a).lerp(b, u);
    return a.clone().lerp(b, u);
  }
  const hemiBase = { color: new THREE.Color(), intensity: 1, on: 0 };
  let insideF = 0;
  const white = new THREE.Color("#fff6ea");
  function applyInterior() {
    const k = insideF * hemiBase.on;
    hemi.color.copy(hemiBase.color).lerp(white, k * .85);
    hemi.intensity = hemiBase.intensity + k * 1.05;
  }
  let tod = THREE.MathUtils.clamp(time, 0, 1);
  let todTarget = tod;
  function applyTime(t) {
    const on = THREE.MathUtils.smoothstep(t, .3, .78);
    hemiBase.color.copy(key(K.hemiSky, t));
    hemiBase.intensity = key(K.hemiI, t);
    hemiBase.on = on;
    hemi.groundColor.copy(key(K.hemiGround, t));
    applyInterior();
    sun.color.copy(key(K.sun, t));
    sun.intensity = key(K.sunI, t);
    sun.position.copy(key(K.sunPos, t)).add(sun.target.position);
    scene.fog.color.copy(key(K.fog, t));
    scene.background.copy(scene.fog.color);
    scene.fog.far = key(K.fogFar, t);
    renderer.toneMappingExposure = key(K.exposure, t);
    sunsetSky.opacity = Math.min(1, t * 2);
    nightSky.opacity = Math.max(0, t * 2 - 1);
    for (const material of nightMats) material.emissiveIntensity = on * 1.15;
    poolMat.opacity = on * .55;
    beamMat.opacity = on * .5;
    tailMat.opacity = on * .28;
    for (const light of interior) light.intensity = 3.2 + on * 9;
    for (const light of street) light.intensity = on * 10;
  }
  applyTime(tod);

  // --- Kamera va o‘yinchi -------------------------------------------------
  const player = { x: SPAWN.x, z: SPAWN.z, yaw: SPAWN.yaw, pitch: -.04, bob: 0, speed: 0 };
  let mode = "attract"; // attract | tween | walk | checkout
  let tween = null;
  let clock = 0;
  const view = { x: 0, y: 3, z: 28, yaw: 0, pitch: 0, fov: 64 };

  function setView(x, y, z, yaw, pitch) {
    Object.assign(view, { x, y, z, yaw, pitch });
  }
  function lookAt(from, to) {
    const dx = to.x - from.x, dy = to.y - from.y, dz = to.z - from.z;
    return { yaw: Math.atan2(-dx, -dz), pitch: Math.atan2(dy, Math.hypot(dx, dz)) };
  }
  function startTween(to, duration, done) {
    tween = { from: { ...view }, to, t: 0, duration, done };
    mode = "tween";
  }

  function blocked(x, z, r, self = true) {
    if (z > 18.7 - r || z < -17.85 + r || Math.abs(x) > 27 - r) return true;
    if (z - r < 14.15 && Math.abs(x) + r > 15.85) return true;
    if (z + r > 13.85 && z - r < 14.15) {
      if (Math.abs(x) + r > 1.6) return true;
      if (doorOpen < .82) return true;
    }
    for (const b of blockers) if (Math.abs(x - b.x) < b.w / 2 + r && Math.abs(z - b.z) < b.d / 2 + r) return true;
    if (self) {
      for (const npc of npcs) if (!npc.hidden && Math.hypot(npc.x - x, npc.z - z) < r + .25) return true;
      if (trolleyState === "parked" && Math.hypot(parked.x - x, parked.z - z) < r + .35) return true;
    }
    return false;
  }

  function cartPoint(x, z, yaw) {
    return { x: x - Math.sin(yaw) * .82, z: z - Math.cos(yaw) * .82 };
  }
  function canStand(x, z, yaw) {
    if (blocked(x, z, .28)) return false;
    if (trolleyState === "carried") {
      const c = cartPoint(x, z, yaw);
      if (blocked(c.x, c.z, .3)) return false;
    }
    return true;
  }

  function movePlayer(dt, input) {
    const len = Math.hypot(input.x, input.y);
    const run = input.run ? 1.75 : 1;
    const targetSpeed = len > 0 ? 3.2 * run * Math.min(1, len) : 0;
    player.speed += (targetSpeed - player.speed) * Math.min(1, dt * 10);
    if (len > 0 && player.speed > .01) {
      const sx = input.x / len, fy = input.y / len;
      const vx = (Math.cos(player.yaw) * sx - Math.sin(player.yaw) * fy) * player.speed * dt;
      const vz = (-Math.sin(player.yaw) * sx - Math.cos(player.yaw) * fy) * player.speed * dt;
      if (canStand(player.x + vx, player.z, player.yaw)) player.x += vx;
      if (canStand(player.x, player.z + vz, player.yaw)) player.z += vz;
      player.bob += dt * player.speed * 2.6;
    }
    view.fov += ((input.run && len > 0 ? 71 : 64) - view.fov) * Math.min(1, dt * 6);
    setView(player.x, EYE + Math.sin(player.bob) * .028 * Math.min(1, player.speed / 3), player.z, player.yaw, player.pitch);
  }

  function updateNpcs(dt) {
    for (const npc of npcs) {
      const { person } = npc;
      if (npc.hidden > 0) {
        npc.hidden -= dt;
        if (npc.hidden <= 0) {
          npc.hidden = 0;
          npc.path = lifecycle(npc, false);
          person.group.visible = true;
        }
        continue;
      }
      const step = npc.path[0];
      if (!step) { npc.path = lifecycle(npc, false); continue; }
      if (step.despawn) {
        npc.path.shift();
        npc.hidden = 1 + rand() * 6;
        person.group.visible = false;
        continue;
      }
      let moving = 0;
      if (step.wait !== undefined) {
        npc.yaw = angleLerp(npc.yaw, step.face, Math.min(1, dt * 5));
        step.wait -= dt;
        if (step.wait <= 0) npc.path.shift();
      } else {
        const dx = step.x - npc.x, dz = step.z - npc.z;
        const dist = Math.hypot(dx, dz);
        if (dist < .06) { npc.path.shift(); continue; }
        const ux = dx / dist, uz = dz / dist;
        let stop = false;
        const pd = Math.hypot(player.x - npc.x, player.z - npc.z);
        if (pd < 1 && ((player.x - npc.x) * ux + (player.z - npc.z) * uz) > .3) stop = true;
        if (!stop) {
          for (const other of npcs) {
            if (other === npc || other.hidden) continue;
            const ox = other.x - npc.x, oz = other.z - npc.z;
            const od = Math.hypot(ox, oz);
            if (od < .75 && (ox * ux + oz * uz) / (od || 1) > .7) { stop = true; break; }
          }
        }
        npc.blocked = stop ? npc.blocked + dt : 0;
        if (!stop || npc.blocked > 1.6) {
          const s = Math.min(dist, npc.speed * dt);
          npc.x += ux * s;
          npc.z += uz * s;
          moving = 1;
          npc.yaw = angleLerp(npc.yaw, Math.atan2(ux, uz), Math.min(1, dt * 8));
        }
      }
      npc.amount += (moving - npc.amount) * Math.min(1, dt * 7);
      npc.phase += dt * npc.speed * 4.2 * npc.amount;
      person.group.position.set(npc.x, 0, npc.z);
      person.group.rotation.y = npc.yaw;
      person.update(npc.phase, npc.amount, clock, "walk", npc.speed);
    }
    guard?.update(clock);
    for (const cashier of cashiers) {
      cashier.group.rotation.y = -Math.PI / 2 + Math.sin(clock * .3 + cashier.seed) * .12;
      cashier.update(0, 0, clock, "work");
    }
  }

  function updateDoors(dt) {
    const near = (x, z) => Math.abs(x) < 2.6 && Math.abs(z - 14) < 3;
    const wanted = near(player.x, player.z) || npcs.some((npc) => !npc.hidden && near(npc.x, npc.z));
    if (wanted && !doorWanted && doorOpen < .1) onDoor?.();
    doorWanted = wanted;
    doorOpen = THREE.MathUtils.clamp(doorOpen + (wanted ? dt * 1.6 : -dt * 1.1), 0, 1);
    const e = ease(doorOpen);
    for (const door of doors) door.position.x = door.userData.side * (.8 + 1.5 * e);
  }

  function updateCars(dt) {
    for (const car of cars) {
      const step = car.lane.speed * dt;
      car.x += car.lane.dir * step;
      // G‘ildiraklar yurgan masofaga mos aylanadi (mashina lokal +x tomonga yuradi)
      for (const wheel of car.group.userData.wheels || []) wheel.rotation.z -= step / car.group.userData.wheelR;
      if (car.x > 80) car.x -= 160;
      if (car.x < -80) car.x += 160;
      car.group.position.set(car.x, 0, car.lane.z);
    }
  }

  function updateCart() {
    if (trolleyState === "carried") {
      const c = cartPoint(player.x, player.z, player.yaw);
      cart.position.set(c.x, 0, c.z);
      cart.rotation.y = player.yaw;
    } else if (trolleyState === "parked") {
      cart.position.set(parked.x, 0, parked.z);
      cart.rotation.y = parked.yaw;
    }
  }

  // --- Kassa animatsiyasi --------------------------------------------------
  const belt = [];
  let scan = null;
  const beltBox = new THREE.BoxGeometry(.16, .12, .1);
  function updateScan(dt) {
    if (!scan) return;
    const cx = CHECKOUTS[scan.index] - .08;
    scan.spawnTimer -= dt;
    if (scan.queue.length && scan.spawnTimer <= 0) {
      const line = scan.queue.shift();
      const item = productById.get(line.id);
      const mesh = new THREE.Mesh(beltBox, labelMat(item));
      mesh.position.set(cx, 1.13, CHECK_Z - 1.25);
      mesh.rotation.y = (rand() - .5) * .5;
      mesh.castShadow = q.shadows > 0;
      mesh.userData = { line, scanned: false, stop: CHECK_Z + 1.0 + (scan.bagged % 3) * .12 - .1, lift: Math.floor(scan.bagged / 3) * .12 };
      scan.bagged++;
      scene.add(mesh);
      belt.push(mesh);
      scan.spawnTimer = .42;
      scan.onTake?.(line);
    }
    for (const mesh of belt) {
      const data = mesh.userData;
      if (mesh.position.z < data.stop) {
        mesh.position.z = Math.min(data.stop, mesh.position.z + dt * 1.25);
        if (!data.scanned && mesh.position.z >= CHECK_Z + .55) {
          data.scanned = true;
          scan.onScan?.(data.line);
          scan.flash = .18;
        }
        if (mesh.position.z > CHECK_Z + .75) mesh.position.y = 1.07 + data.lift;
      }
    }
    if (scan.flash > 0) scan.flash -= dt;
    if (!scan.queue.length && belt.every((mesh) => mesh.userData.scanned) && !scan.finished) {
      scan.finished = true;
      setTimeout(() => scan?.onDone?.(), 450);
    }
  }

  // --- Ekran o‘lchami va nishon --------------------------------------------
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  function resize() {
    const { clientWidth: w, clientHeight: h } = canvas;
    renderer.setSize(w, h, false);
    camera.aspect = w / Math.max(1, h);
    camera.updateProjectionMatrix();
  }
  function applyCamera() {
    camera.position.set(view.x, view.y, view.z);
    camera.rotation.set(view.pitch, view.yaw, 0);
    const fov = (camera.aspect < 1 ? 76 : 0) || view.fov;
    if (Math.abs(camera.fov - fov) > .01) { camera.fov = fov; camera.updateProjectionMatrix(); }
    camera.updateMatrixWorld();
  }

  function aim(clientX, clientY) {
    if (mode !== "walk") return undefined;
    const bounds = canvas.getBoundingClientRect();
    pointer.set(clientX === undefined ? 0 : (clientX - bounds.left) / bounds.width * 2 - 1,
      clientY === undefined ? 0 : 1 - (clientY - bounds.top) / bounds.height * 2);
    raycaster.setFromCamera(pointer, camera);
    raycaster.far = 3.4;
    const near = targets.filter((mesh) => Math.abs(mesh.position.x - player.x) < 5 && Math.abs(mesh.position.z - player.z) < 5);
    const hit = raycaster.intersectObjects(near, false)[0]?.object.userData;
    if (hit) return hit;
    if (trolleyState === "parked" && Math.hypot(parked.x - player.x, parked.z - player.z) < 2) return { trolley: true };
    return undefined;
  }

  resize();
  setView(0, 3.2, 28.6, 0, -.05);
  applyCamera();

  return {
    backend,
    renderer,
    layout: { rects: mapRects, bounds: { x0: -17, x1: 17, z0: -19, z1: 19.2 } },
    resize,
    frame(dt, input) {
      clock += dt;
      if (mode === "attract") {
        const x = Math.sin(clock * .12) * 7;
        const from = { x, y: 3.1 + Math.sin(clock * .2) * .3, z: 28.4 };
        const angles = lookAt(from, { x: x * .25, y: 2.7, z: 10 });
        setView(from.x, from.y, from.z, angles.yaw, angles.pitch);
      } else if (mode === "tween") {
        tween.t = Math.min(1, tween.t + dt / tween.duration);
        const k = ease(tween.t);
        const f = tween.from, t = tween.to;
        setView(f.x + (t.x - f.x) * k, f.y + (t.y - f.y) * k, f.z + (t.z - f.z) * k,
          angleLerp(f.yaw, t.yaw, k), f.pitch + (t.pitch - f.pitch) * k);
        if (tween.t >= 1) { const done = tween.done; tween = null; done?.(); }
      } else if (mode === "walk") {
        movePlayer(dt, input);
      }
      updateNpcs(dt);
      updateDoors(dt);
      updateCars(dt);
      updateCart();
      updateScan(dt);
      const inside = view.z < 13.8 && Math.abs(view.x) < 16 ? 1 : 0;
      if (Math.abs(inside - insideF) > .001) {
        insideF += (inside - insideF) * Math.min(1, dt * 3);
        applyInterior();
      }
      if (Math.abs(todTarget - tod) > .0005) {
        tod += (todTarget - tod) * Math.min(1, dt * 1.4);
        if (Math.abs(todTarget - tod) < .002) tod = todTarget;
        applyTime(tod);
      }
      applyCamera();
      renderer.render(scene, camera);
    },
    begin(done) {
      const angles = { yaw: SPAWN.yaw, pitch: -.04 };
      startTween({ x: SPAWN.x, y: EYE, z: SPAWN.z, ...angles }, 2.2, () => { mode = "walk"; done?.(); });
    },
    look(dx, dy) {
      if (mode !== "walk") return;
      player.yaw -= dx * .0032;
      player.pitch = THREE.MathUtils.clamp(player.pitch - dy * .0032, -1.3, 1.2);
    },
    // Kursor bilan burilish: yaw tezlik bilan, pitch esa maqsad qiymatga silliq yaqinlashadi
    turn(dyaw, pitchTarget, dt) {
      if (mode !== "walk") return;
      player.yaw -= dyaw;
      player.pitch += (THREE.MathUtils.clamp(pitchTarget, -1.1, 1) - player.pitch) * Math.min(1, dt * 4);
    },
    aim,
    teleport(x, z, yaw = player.yaw, pitch = player.pitch) {
      Object.assign(player, { x, z, yaw, pitch });
    },
    playing: () => mode === "walk",
    pose: () => ({ x: +player.x.toFixed(2), z: +player.z.toFixed(2), yaw: +player.yaw.toFixed(2) }),
    hasTrolley: () => trolleyState === "carried",
    toggleTrolley() {
      if (mode !== "walk") return null;
      if (trolleyState === "carried") {
        const c = cartPoint(player.x, player.z, player.yaw);
        Object.assign(parked, { x: c.x, z: c.z, yaw: player.yaw });
        trolleyState = "parked";
        return "parked";
      }
      const fromCorral = trolleyState === "none" && Math.hypot(player.x - CORRAL.x, player.z - CORRAL.z) < 2.8;
      const fromParked = trolleyState === "parked" && Math.hypot(player.x - parked.x, player.z - parked.z) < 2.2;
      if (!fromCorral && !fromParked) return trolleyState === "parked" ? "far" : "none";
      const previous = trolleyState;
      trolleyState = "carried";
      if (!canStand(player.x, player.z, player.yaw)) { trolleyState = previous; return "blocked"; }
      if (fromCorral) corralTrolleys[3].visible = false;
      cart.visible = true;
      return "taken";
    },
    setTime(value, instant = false) {
      todTarget = THREE.MathUtils.clamp(value, 0, 1);
      if (instant) { tod = todTarget; applyTime(tod); }
    },
    takeStock,
    stockLeft: (id) => { const e = stockUnits.get(id); return e ? e.units.filter((u) => !u.hidden).length : 0; },
    setTrolleyItems(ids) {
      cartItems.forEach((mesh, i) => {
        const id = ids[i];
        mesh.visible = Boolean(id);
        if (id) mesh.material = labelMat(productById.get(id));
      });
    },
    zone() {
      if (player.z > 14) return { key: "street" };
      let best = null;
      for (const zone of zones) {
        const d = Math.hypot(player.x - zone.x, player.z - zone.z);
        if (d < zone.r && (!best || d < best.d)) best = { ...zone, d };
      }
      if (best) return best.dept ? { dept: best.dept } : { key: best.key };
      return { key: player.z > 10 ? "entrance" : "hall" };
    },
    mapState() {
      return {
        player: { x: player.x, z: player.z, yaw: player.yaw },
        npcs: npcs.filter((npc) => !npc.hidden).map((npc) => ({ x: npc.x, z: npc.z, yaw: npc.yaw })),
        trolley: trolleyState === "parked" ? { x: parked.x, z: parked.z } : null,
      };
    },
    nearCheckout() {
      if (mode !== "walk") return -1;
      let best = -1, bestD = 2.6;
      CHECKOUTS.forEach((cx, i) => {
        const d = Math.hypot(player.x - (cx - .95), player.z - CHECK_Z);
        if (d < bestD) { bestD = d; best = i; }
      });
      return best;
    },
    checkout(index, lines, handlers) {
      if (mode !== "walk") return false;
      const cx = CHECKOUTS[index];
      const wasCarrying = trolleyState === "carried";
      if (wasCarrying) { Object.assign(parked, { x: cx - 1, z: CHECK_Z - 1.55, yaw: Math.PI }); trolleyState = "parked"; }
      scan = { index, queue: [...lines], spawnTimer: .6, bagged: 0, flash: 0, finished: false, wasCarrying, ...handlers };
      const from = { x: cx - .95, y: 1.62, z: CHECK_Z - .25 };
      const angles = lookAt(from, { x: cx - .08, y: 1.05, z: CHECK_Z + .35 });
      player.x = from.x; player.z = from.z;
      startTween({ ...from, ...angles }, 1, () => { mode = "checkout"; });
      return true;
    },
    finishCheckout() {
      belt.forEach((mesh) => scene.remove(mesh));
      belt.length = 0;
      const wasCarrying = scan?.wasCarrying;
      scan = null;
      player.x = CHECKOUTS.reduce((best, cx) => Math.abs(cx - .95 - player.x) < Math.abs(best - player.x) ? cx - .95 : best, player.x);
      player.z = CHECK_Z + 1.9;
      player.yaw = Math.PI;
      player.pitch = -.05;
      if (wasCarrying) trolleyState = "carried";
      if (trolleyState === "carried" && !canStand(player.x, player.z, player.yaw)) {
        Object.assign(parked, cartPoint(player.x, player.z, player.yaw), { yaw: player.yaw });
        trolleyState = "parked";
      }
      startTween({ x: player.x, y: EYE, z: player.z, yaw: player.yaw, pitch: player.pitch }, .9, () => { mode = "walk"; });
    },
  };
}
