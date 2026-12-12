// BuxDU 3D kutubxona: Buxoro uslubidagi bino, ko‘cha, kitob javonlari, o‘qish zali va kutubxonachi.
// WebGPURenderer: WebGPU bo‘lsa shuni, bo‘lmasa avtomatik WebGL2 ni ishlatadi.
import * as THREE from "three/webgpu";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { SECTIONS, BOOKS, bookById } from "./books.js";
import { createPeople } from "./people.js";
import { loadPeopleModels } from "./models.js";
import { createCarKit, createTrees } from "./street.js";

// Buxoro koshinlari ranglari: lojuvard, feruza, oltin
const LAPIS = "#173f73";
const LAPIS_D = "#0d2747";
const TURQ = "#1e9aa5";
const GOLD = "#e2b34a";
const CREAM = "#f4ecd8";
const BRICK = "#c99c6c";
const WOOD = "#6e4325";
const WOOD_D = "#4a2a14";
const WOOD_L = "#a0703f";
const FONT = '"Segoe UI", Arial, sans-serif';
const SERIF = 'Georgia, "Times New Roman", serif';
const EYE = 1.65;
const SIT_EYE = 1.18;

export const QUALITY = {
  low: { ratio: .85, shadows: 0, npcs: 4, antialias: false, cars: 4, walls: false },
  med: { ratio: 1.25, shadows: 1024, npcs: 7, antialias: true, cars: 6, walls: true },
  high: { ratio: 2, shadows: 2048, npcs: 11, antialias: true, cars: 8, walls: true },
};

// Reja: bino ichi x ∈ [-16, 16], z ∈ [-18, 14]. Ko‘cha z > 14.
// Chap tomonda kitob fondi (javonlar), o‘ngda o‘qish zali, oldinda kutubxonachi va katalog.
const CASE_X = [-12.4, -8.6, -4.8];
const CASE_Z = [-12, -2.2];
const CASE_LEN = 7.2;
const ROWS = [.14, .6, 1.06, 1.52, 1.98];
const LANES = [-14.2, -10.5, -6.7, -2.4, 3.3, 8.75, 14.3];
const BROWSE_LANES = [-14.2, -10.5, -6.7, -2.4];
const CROSS = [-16.5, -7.1, 3.8];
const FRONT_Z = 3.8;
const TABLES = [[6, -14], [11.5, -14], [6, -9.5], [11.5, -9.5], [6, -5], [11.5, -5], [6, -.5], [11.5, -.5]];
const DESK = { x: 7.2, z: 8.6 };
const KIOSKS = [-6.4, -8.8];
const KIOSK_Z = 8.8;
const DISPLAY = { x: -2.9, z: 7.2 };
const SPAWN = { x: 0, z: 17.4, yaw: 0 };

function seeded(seed) {
  return () => {
    seed |= 0; seed = seed + 0x6D2B79F5 | 0;
    let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}

function shade(hex, amount) {
  const c = new THREE.Color(hex);
  c.lerp(new THREE.Color(amount >= 0 ? "#ffffff" : "#000000"), Math.abs(amount));
  return `#${c.getHexString()}`;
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

function wrapLines(ctx, text, max) {
  const words = String(text).split(/\s+/);
  const lines = [];
  let line = "";
  for (const word of words) {
    const next = line ? `${line} ${word}` : word;
    if (ctx.measureText(next).width > max && line) { lines.push(line); line = word; } else line = next;
  }
  if (line) lines.push(line);
  return lines;
}

// Sakkiz qirrali yulduz (girih naqshining asosiy elementi)
function star8(ctx, x, y, r, fill, stroke) {
  ctx.beginPath();
  for (let i = 0; i < 16; i++) {
    const a = Math.PI / 8 * i - Math.PI / 2;
    const rr = i % 2 ? r * .62 : r;
    ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
  }
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = Math.max(1, r * .09); ctx.stroke(); }
}

function girih(ctx, w, h, cell = 64) {
  ctx.fillStyle = LAPIS;
  ctx.fillRect(0, 0, w, h);
  for (let y = 0; y <= h; y += cell) {
    for (let x = 0; x <= w; x += cell) {
      star8(ctx, x, y, cell * .36, TURQ, "#f4f1e6");
      star8(ctx, x, y, cell * .14, GOLD);
      ctx.fillStyle = "#f4f1e6";
      ctx.save();
      ctx.translate(x + cell / 2, y + cell / 2);
      ctx.rotate(Math.PI / 4);
      ctx.fillRect(-cell * .09, -cell * .09, cell * .18, cell * .18);
      ctx.restore();
    }
  }
}

const angleLerp = (a, b, t) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * t;
const angleDiff = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));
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
  scene.add(camera); // qo‘ldagi kitob kameraga biriktiriladi

  // --- Geometriya va materiallar ---------------------------------------
  const cube = new THREE.BoxGeometry();
  const plane = new THREE.PlaneGeometry();
  const sphere = new THREE.SphereGeometry(1, 12, 8);
  const cyl = new THREE.CylinderGeometry(1, 1, 1, 16);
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

  // Statik geometriya material bo‘yicha birlashtiriladi.
  // Kitob nusxalari ("birlik") qaysi bo‘laklardan iboratligini eslab qolamiz: olinganda yashirish uchun.
  const buckets = new Map();
  let stockUnit = null;
  const stockUnits = new Map();
  function put(geometry, material, cast) {
    const key = material.uuid + (cast ? "+" : "");
    let bucket = buckets.get(key);
    if (!bucket) buckets.set(key, bucket = { material, cast, list: [] });
    bucket.list.push(geometry);
    if (stockUnit) stockUnit.pieces.push({ bucket, index: bucket.list.length - 1 });
  }
  function add(shape, material, x, y, z, w, h, d = 1, yaw = 0, tilt = 0, cast = false, roll = 0) {
    te.set(tilt, yaw, roll, "YXZ");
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

  function textTexture(lines, bg, ink, aspect, font = FONT) {
    const width = Math.round(THREE.MathUtils.clamp(aspect * 140, 256, 1024));
    const height = Math.max(48, Math.round(width / aspect));
    return surface((ctx, w, h) => {
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = ink;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      const sizes = lines.length === 1 ? [h * .6] : [h * .44, h * .24];
      lines.forEach((line, i) => {
        ctx.font = `800 ${sizes[i]}px ${font}`;
        const y = lines.length === 1 ? h / 2 : [h * .38, h * .78][i];
        ctx.fillText(line, w / 2, y, w * .92);
      });
    }, width, height);
  }
  function sign(text, x, y, z, w, h, yaw = 0, bg = LAPIS, ink = GOLD, font = FONT) {
    const lines = Array.isArray(text) ? text : [text];
    add(plane, new THREE.MeshBasicMaterial({ map: textTexture(lines, bg, ink, w / h, font) }), x, y, z, w, h, 1, yaw);
  }

  // --- Kitob muqovasi va umurtqasi teksturalari -----------------------------
  const coverCache = new Map();
  function coverTexture(book) {
    if (coverCache.has(book.id)) return coverCache.get(book.id);
    const texture = surface((ctx, w, h) => {
      const g = ctx.createLinearGradient(0, 0, w, h);
      g.addColorStop(0, shade(book.color, .12));
      g.addColorStop(1, shade(book.color, -.3));
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = "#0000002e";
      ctx.fillRect(0, 0, w * .07, h);
      ctx.strokeStyle = GOLD;
      ctx.lineWidth = 4;
      ctx.strokeRect(w * .12, h * .05, w * .8, h * .9);
      ctx.lineWidth = 1.5;
      ctx.strokeRect(w * .15, h * .07, w * .74, h * .86);
      star8(ctx, w * .52, h * .7, w * .13, GOLD);
      star8(ctx, w * .52, h * .7, w * .06, shade(book.color, -.2));
      ctx.fillStyle = "#fbf3dc";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.font = `600 ${h * .042}px ${FONT}`;
      ctx.fillText(book.author.toUpperCase(), w * .52, h * .15, w * .68);
      ctx.font = `700 ${h * .07}px ${SERIF}`;
      const lines = wrapLines(ctx, book.title, w * .66).slice(0, 4);
      lines.forEach((line, i) => ctx.fillText(line, w * .52, h * (.3 + i * .085), w * .7));
      ctx.font = `600 ${h * .032}px ${FONT}`;
      ctx.fillStyle = GOLD;
      ctx.fillText("BuxDU · ARM", w * .52, h * .88);
    }, 256, 360);
    coverCache.set(book.id, texture);
    return texture;
  }
  const coverMats = new Map();
  const coverMat = (book) => {
    if (!coverMats.has(book.id)) coverMats.set(book.id, new THREE.MeshStandardMaterial({ map: coverTexture(book), roughness: .55 }));
    return coverMats.get(book.id);
  };
  const spineMats = new Map();
  function spineMat(book) {
    if (spineMats.has(book.id)) return spineMats.get(book.id);
    const sec = SECTIONS.findIndex((s) => s.id === book.sec) + 1;
    const material = new THREE.MeshStandardMaterial({ roughness: .5, map: surface((ctx, w, h) => {
      ctx.fillStyle = book.color;
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = GOLD;
      for (const y of [.05, .08, .9, .93]) ctx.fillRect(0, h * y, w, h * .012);
      ctx.save();
      ctx.translate(w * .52, h * .44);
      ctx.rotate(-Math.PI / 2);
      ctx.fillStyle = "#fbf3dc";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.font = `700 ${w * .38}px ${SERIF}`;
      ctx.fillText(book.title, 0, 0, h * .66);
      ctx.restore();
      // Kutubxona yorlig‘i (shifr)
      ctx.fillStyle = "#fbf7ea";
      ctx.fillRect(w * .12, h * .78, w * .76, h * .08);
      ctx.fillStyle = "#1d1d1d";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.font = `700 ${w * .26}px ${FONT}`;
      ctx.fillText(String(sec), w / 2, h * .82);
    }, 64, 384) });
    spineMats.set(book.id, material);
    return material;
  }

  // --- To‘qnashuv, nishonlar, zonalar, xarita ---------------------------
  const blockers = [];
  const mapRects = [];
  const targets = [];
  const zones = [];
  function obstacle(x, z, w, d, kind = "case", color) {
    blockers.push({ x, z, w, d });
    mapRects.push({ x, z, w, d, kind, color });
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
    ctx.fillStyle = "#b3a58f";
    ctx.fillRect(0, 0, w, h);
    for (let y = 0; y < 8; y++) {
      for (let x = 0; x < 4; x++) {
        const t = 176 + Math.floor(rand() * 26);
        ctx.fillStyle = `rgb(${t},${t - 10},${t - 26})`;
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
  const bricks = surface((ctx, w, h) => {
    ctx.fillStyle = "#b08460";
    ctx.fillRect(0, 0, w, h);
    const bw = 64, bh = 21;
    for (let y = 0; y < h / bh; y++) {
      for (let x = -1; x < w / bw + 1; x++) {
        const t = rand();
        ctx.fillStyle = `rgb(${205 + t * 22 | 0},${160 + t * 20 | 0},${112 + t * 16 | 0})`;
        ctx.fillRect(x * bw + (y % 2) * bw / 2 + 2, y * bh + 2, bw - 4, bh - 4);
      }
    }
    noise(ctx, w, h, 3500, ["#00000010", "#ffffff12"]);
  }, 256, 256, true);
  const brickMat = new THREE.MeshStandardMaterial({ map: bricks, roughness: .95 });
  const girihTex = surface((ctx, w, h) => girih(ctx, w, h, 64), 256, 256, true);
  const girihMat = new THREE.MeshStandardMaterial({ map: girihTex, roughness: .35 });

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
  for (const side of [-1, 1]) tiled(side * 42, 6.4, -4, 14, 12.8, 30, building(side < 0 ? "#d9c7b0" : "#c7d3c9"), 12.8, true);
  tiled(0, 8, -38, 70, 16, 10, building("#d8d2c4"), 12.8, true);

  // Daraxtlar va chiroq ustunlari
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
  const glowPool = (x, z, w, d, y = .035, material = poolMat) => add(plane, material, x, y, z, w, d, 1, 0, -Math.PI / 2);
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
  glowPool(0, 16.2, 7, 5, .045);
  // Avtobus bekati
  box(-15, 1.25, 18.3, .06, 2.5, .06, "#3a3f42");
  box(-11.5, 1.25, 18.3, .06, 2.5, .06, "#3a3f42");
  box(-13.25, 2.55, 18.3, 3.8, .1, 1.3, LAPIS);
  add(plane, glass, -13.25, 1.4, 17.7, 3.5, 2.1, 1, 0);
  box(-13.25, .5, 18.5, 3, .08, .45, "#7a5a3a");
  sign(["BEKAT", "BuxDU"], -13.25, 2.25, 18.97, 1.2, .5, 0, LAPIS, GOLD);
  // Maydondagi skameykalar
  for (const x of [-7.5, 5.2]) {
    box(x, .45, 16.6, 1.8, .06, .45, WOOD_L);
    box(x, .72, 16.82, 1.8, .4, .05, WOOD_L);
    for (const s of [-.8, .8]) box(x + s, .22, 16.6, .06, .44, .4, "#3a3f42");
    blockers.push({ x, z: 16.6, w: 1.9, d: .6 });
  }
  // Universitet yozuvi tushirilgan tosh
  box(10.2, .55, 16.4, 2.6, 1.1, .5, "#d8cdb6");
  sign(["BUXORO DAVLAT UNIVERSITETI", "Axborot-resurs markazi"], 10.2, .62, 16.66, 2.4, .7, 0, "#d8cdb6", LAPIS_D, SERIF);
  blockers.push({ x: 10.2, z: 16.4, w: 2.7, d: .6 });

  // --- Kutubxona binosi (Buxoro uslubida) ---------------------------------
  const H = 8;
  tiled(-16.15, H / 2, -2, .3, H, 32.6, brickMat, 2.4);
  tiled(16.15, H / 2, -2, .3, H, 32.6, brickMat, 2.4);
  tiled(0, H / 2, -18.15, 32.6, H, .3, brickMat, 2.4);
  tiled(-8.95, H / 2, 14, 14.7, H, .3, brickMat, 2.4);
  tiled(8.95, H / 2, 14, 14.7, H, .3, brickMat, 2.4);
  tiled(0, (3.05 + H) / 2, 14, 3.2, H - 3.05, .3, brickMat, 2.4);
  box(0, H + .1, -2, 32.8, .2, 32.8, "#b9a58a", false);
  // Koshinli friz va parapet
  const frieze = surface((ctx, w, h) => {
    ctx.fillStyle = LAPIS;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = TURQ;
    ctx.fillRect(0, 0, w, h * .14);
    ctx.fillRect(0, h * .86, w, h * .14);
    for (let x = 0; x < w; x += h) {
      star8(ctx, x + h / 2, h / 2, h * .3, TURQ, "#f4f1e6");
      star8(ctx, x + h / 2, h / 2, h * .12, GOLD);
    }
  }, 512, 64, true);
  const friezeMat = new THREE.MeshStandardMaterial({ map: frieze, roughness: .35 });
  tiled(0, H - .45, 14.17, 32.6, .6, .04, friezeMat, .6);
  for (const s of [-1, 1]) tiled(s * 16.32, H - .45, -2, .04, .6, 32.6, friezeMat, .6);
  for (let x = -16; x <= 16.01; x += 1.6) box(x, H + .35, 14.1, .8, .5, .3, BRICK, false);

  // Ravoqli derazalar (kechasi ichidan yorug‘ tushadi)
  const archPath = (ctx, x0, y0, w, h) => {
    const spring = y0 + h * .38;
    ctx.beginPath();
    ctx.moveTo(x0, y0 + h);
    ctx.lineTo(x0, spring);
    ctx.quadraticCurveTo(x0, y0 + h * .08, x0 + w / 2, y0);
    ctx.quadraticCurveTo(x0 + w, y0 + h * .08, x0 + w, spring);
    ctx.lineTo(x0 + w, y0 + h);
    ctx.closePath();
  };
  const windowTex = surface((ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    archPath(ctx, 4, 4, w - 8, h - 8);
    ctx.fillStyle = TURQ;
    ctx.fill();
    archPath(ctx, 18, 18, w - 36, h - 30);
    const g = ctx.createLinearGradient(0, 0, w, h);
    g.addColorStop(0, "#3d6f8f");
    g.addColorStop(.5, "#1f3a55");
    g.addColorStop(1, "#2c5675");
    ctx.fillStyle = g;
    ctx.fill();
    ctx.strokeStyle = "#f4f1e6";
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(w / 2, 22); ctx.lineTo(w / 2, h - 12);
    ctx.moveTo(18, h * .55); ctx.lineTo(w - 18, h * .55);
    ctx.stroke();
  }, 128, 192);
  const windowLitTex = surface((ctx, w, h) => {
    ctx.fillStyle = "#000";
    ctx.fillRect(0, 0, w, h);
    archPath(ctx, 18, 18, w - 36, h - 30);
    ctx.fillStyle = "#ffcf7a";
    ctx.fill();
  }, 128, 192);
  const archWindow = new THREE.MeshStandardMaterial({ map: windowTex, emissiveMap: windowLitTex, emissive: "#ffffff", emissiveIntensity: 0, alphaTest: .5, roughness: .3 });
  nightMats.push(archWindow);
  for (const s of [-1, 1]) {
    for (const x of [5.6, 9.6, 13.4]) {
      add(plane, archWindow, s * x, 2.05, 14.165, 2.2, 3.1, 1, 0);
      add(plane, archWindow, s * x, 5.6, 14.165, 1.5, 2.1, 1, 0);
    }
    for (let z = -14; z <= 10; z += 4.8) {
      add(plane, archWindow, s * 16.315, 5.6, z, 1.5, 2.1, 1, s * Math.PI / 2);
    }
  }

  // Peshtoq: ikki ustun, ravoqli tokcha, yozuvli lavha va guldastalar
  for (const s of [-1, 1]) {
    tiled(s * 2.6, 5.05, 14.6, 1.8, 10.1, .9, girihMat, 1.6);
    blockers.push({ x: s * 2.6, z: 14.6, w: 1.8, d: .9 });
    add(cyl, mat(BRICK, .9), s * 3.72, 5.4, 15.02, .3, 10.8, .3);
    blockers.push({ x: s * 3.72, z: 15.02, w: .6, d: .6 });
    add(cyl, girihMat, s * 3.72, 9.9, 15.02, .34, 1.2, .34);
    add(sphere, mat(TURQ, .3), s * 3.72, 10.85, 15.02, .38, .55, .38);
    box(s * 3.72, 11.45, 15.02, .05, .4, .05, mat(GOLD, .3, .8), false);
  }
  const portalTex = surface((ctx, w, h) => {
    girih(ctx, w, h, 56);
    ctx.fillStyle = "#f4f1e6";
    archPath(ctx, w * .08, h * .06, w * .84, h * .96);
    ctx.fill();
    archPath(ctx, w * .12, h * .09, w * .76, h * .93);
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, "#0b2340");
    g.addColorStop(1, "#163b66");
    ctx.fillStyle = g;
    ctx.fill();
    // Muqarnas (ravoq ichidagi uyachalar)
    ctx.save();
    archPath(ctx, w * .12, h * .09, w * .76, h * .93);
    ctx.clip();
    for (let r = 0; r < 5; r++) {
      const y = h * (.12 + r * .07);
      const n = 3 + r * 2;
      for (let i = 0; i < n; i++) {
        const cx = w * .5 + (i - (n - 1) / 2) * w * .1;
        ctx.fillStyle = (i + r) % 2 ? "#1e9aa5cc" : "#e2b34acc";
        ctx.beginPath();
        ctx.moveTo(cx - w * .045, y + h * .06);
        ctx.quadraticCurveTo(cx - w * .045, y, cx, y - h * .01);
        ctx.quadraticCurveTo(cx + w * .045, y, cx + w * .045, y + h * .06);
        ctx.closePath();
        ctx.fill();
      }
    }
    ctx.restore();
    ctx.fillStyle = GOLD;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = `800 ${w * .1}px ${SERIF}`;
    ctx.fillText("KUTUBXONA", w / 2, h * .82, w * .7);
    ctx.font = `600 ${w * .05}px ${FONT}`;
    ctx.fillStyle = "#f4f1e6";
    ctx.fillText("ARM · LIBRARY · БИБЛИОТЕКА", w / 2, h * .9, w * .7);
  }, 340, 520);
  box(0, 6.575, 14.6, 3.4, 7.05, .9, LAPIS_D, false);
  add(plane, new THREE.MeshStandardMaterial({ map: portalTex, roughness: .4 }), 0, 5.675, 15.06, 3.4, 5.25, 1, 0);
  const plaque = surface((ctx, w, h) => {
    ctx.fillStyle = LAPIS_D;
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = GOLD;
    ctx.lineWidth = 6;
    ctx.strokeRect(10, 10, w - 20, h - 20);
    ctx.lineWidth = 2;
    ctx.strokeRect(20, 20, w - 40, h - 40);
    for (const x of [60, w - 60]) star8(ctx, x, h / 2, h * .22, TURQ, GOLD);
    ctx.fillStyle = GOLD;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = `800 ${h * .3}px ${SERIF}`;
    ctx.fillText("BUXORO DAVLAT UNIVERSITETI", w / 2, h * .38, w * .76);
    ctx.fillStyle = "#f4f1e6";
    ctx.font = `700 ${h * .2}px ${FONT}`;
    ctx.fillText("AXBOROT-RESURS MARKAZI", w / 2, h * .72, w * .7);
  }, 1024, 170);
  box(0, 9.05, 14.95, 7.6, 1.6, .3, LAPIS_D, false);
  add(plane, new THREE.MeshBasicMaterial({ map: plaque }), 0, 9.05, 15.11, 7.4, 1.4, 1, 0);
  box(0, 10.2, 14.6, 7.8, .3, 1.1, BRICK, false);
  // Gumbaz
  const domeTex = surface((ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, "#5cc8cf");
    g.addColorStop(1, "#14808c");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = "#0e5f6a";
    for (let x = 0; x < w; x += w / 24) ctx.fillRect(x, 0, 3, h);
    noise(ctx, w, h, 1500, ["#ffffff22", "#00000018"]);
  }, 512, 256);
  add(cyl, mat(BRICK, .9), 0, H + .9, 8, 3.1, 1.6, 3.1);
  add(cyl, mat(TURQ, .4), 0, H + 1.65, 8, 3.15, .14, 3.15);
  const domeGeo = new THREE.SphereGeometry(1, 28, 12, 0, Math.PI * 2, 0, Math.PI / 2);
  add(domeGeo, new THREE.MeshStandardMaterial({ map: domeTex, roughness: .25 }), 0, H + 1.7, 8, 3.1, 2.8, 3.1);
  add(cyl, mat(GOLD, .3, .8), 0, H + 4.7, 8, .06, .7, .06);
  add(sphere, mat(GOLD, .3, .8), 0, H + 4.6, 8, .14, .14, .14);

  // --- Ichki qism ---------------------------------------------------------
  const parquet = surface((ctx, w, h) => {
    ctx.fillStyle = "#6b4426";
    ctx.fillRect(0, 0, w, h);
    const pw = 32, ph = 128;
    for (let x = 0; x < w / pw; x++) {
      const off = (x % 2) * ph / 2;
      for (let y = -1; y < h / ph + 1; y++) {
        const t = rand();
        ctx.fillStyle = `rgb(${150 + t * 40 | 0},${100 + t * 28 | 0},${60 + t * 18 | 0})`;
        ctx.fillRect(x * pw + 1, y * ph + off + 1, pw - 2, ph - 2);
      }
    }
    noise(ctx, w, h, 6000, ["#00000012", "#ffffff10"]);
  }, 512, 512, true);
  floor(0, .012, -2, 32, 32, new THREE.MeshStandardMaterial({ map: parquet, roughness: .5 }), 3.2);
  // Buxoro gilami: kirishdan zalga
  const carpet = surface((ctx, w, h) => {
    ctx.fillStyle = "#7d1f24";
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = LAPIS_D;
    ctx.lineWidth = 22;
    ctx.strokeRect(11, 11, w - 22, h - 22);
    ctx.strokeStyle = GOLD;
    ctx.lineWidth = 4;
    ctx.strokeRect(26, 26, w - 52, h - 52);
    for (let y = 80; y < h - 40; y += 110) {
      ctx.save();
      ctx.translate(w / 2, y);
      ctx.fillStyle = LAPIS_D;
      ctx.beginPath();
      for (let i = 0; i < 8; i++) { const a = Math.PI / 4 * i + Math.PI / 8; ctx.lineTo(Math.cos(a) * 52, Math.sin(a) * 40); }
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = "#f1e3c4";
      ctx.fillRect(-26, -4, 52, 8);
      ctx.fillRect(-4, -22, 8, 44);
      ctx.restore();
    }
  }, 256, 1024);
  add(plane, new THREE.MeshStandardMaterial({ map: carpet, roughness: 1 }), 0, .02, 8.8, 2.4, 9.6, 1, 0, -Math.PI / 2);
  const wallIn = mat("#f3ead8", .9);
  box(-15.98, 2.7, -2, .06, 5.4, 32, wallIn, false);
  box(15.98, 2.7, -2, .06, 5.4, 32, wallIn, false);
  box(0, 2.7, -17.98, 32, 5.4, .06, wallIn, false);
  box(-8.8, 2.7, 13.82, 14.4, 5.4, .06, wallIn, false);
  box(8.8, 2.7, 13.82, 14.4, 5.4, .06, wallIn, false);
  box(0, 4.2, 13.82, 3.2, 2.4, .06, wallIn, false);
  // Yog‘och panellar va koshin tasmasi
  for (const x of [-15.94, 15.94]) {
    box(x, .55, -2, .04, 1.1, 32, WOOD, false);
    tiled(x, 3.15, -2, .03, .3, 32, friezeMat, .3);
  }
  box(0, .55, -17.94, 32, 1.1, .04, WOOD, false);
  tiled(0, 3.15, -17.93, 32, .3, .03, friezeMat, .3);
  for (const s of [-1, 1]) {
    box(s * 8.8, .55, 13.78, 14.4, 1.1, .04, WOOD, false);
    tiled(s * 8.8, 3.15, 13.77, 14.4, .3, .03, friezeMat, .3);
  }
  // Shift: lojuvard va oltin to‘r
  const ceiling = surface((ctx, w, h) => {
    ctx.fillStyle = "#efe6d0";
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = "#c9b27a";
    ctx.lineWidth = 3;
    ctx.strokeRect(6, 6, w - 12, h - 12);
    star8(ctx, w / 2, h / 2, w * .18, "#2a5a8a", GOLD);
  }, 128, 128, true);
  const ceilGeo = plane.clone();
  const cuv = ceilGeo.attributes.uv;
  for (let i = 0; i < cuv.count; i++) cuv.setXY(i, cuv.getX(i) * 10, cuv.getY(i) * 10);
  add(ceilGeo, new THREE.MeshBasicMaterial({ map: ceiling, color: "#d9d2c0" }), 0, 5.36, -2, 32, 32, 1, 0, Math.PI / 2);
  for (let z = -16; z <= 12.5; z += 3.2) box(0, 5.31, z, 30, .04, .12, glow("#fff6e2"), false);

  // Devor bezaklari: shiorlar, gerb, soat
  sign("KITOB — BILIM CHIROG‘I", -15.9, 3.9, -8, 7, .7, Math.PI / 2, CREAM, LAPIS_D, SERIF);
  sign("ILM — NAJOT KALITI", 15.9, 3.9, -8, 7, .7, -Math.PI / 2, CREAM, LAPIS_D, SERIF);
  sign("JIMLIKNI SAQLANG", 15.9, 3.9, 4.5, 4, .5, -Math.PI / 2, LAPIS, GOLD);
  sign(["AXBOROT-RESURS MARKAZI", "Buxoro davlat universiteti"], -4, 3.95, -17.9, 9, 1.1, 0, LAPIS_D, GOLD, SERIF);
  const emblem = surface((ctx, w, h) => {
    ctx.fillStyle = LAPIS_D;
    ctx.beginPath(); ctx.arc(w / 2, h / 2, w * .48, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = GOLD;
    ctx.lineWidth = 6;
    ctx.beginPath(); ctx.arc(w / 2, h / 2, w * .44, 0, Math.PI * 2); ctx.stroke();
    star8(ctx, w / 2, h * .36, w * .12, GOLD);
    ctx.fillStyle = "#f4f1e6";
    ctx.beginPath();
    ctx.moveTo(w * .26, h * .52); ctx.quadraticCurveTo(w * .38, h * .48, w * .5, h * .55);
    ctx.quadraticCurveTo(w * .62, h * .48, w * .74, h * .52);
    ctx.lineTo(w * .74, h * .68); ctx.quadraticCurveTo(w * .62, h * .64, w * .5, h * .7);
    ctx.quadraticCurveTo(w * .38, h * .64, w * .26, h * .68);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = GOLD;
    ctx.textAlign = "center";
    ctx.font = `800 ${w * .12}px ${SERIF}`;
    ctx.fillText("BuxDU", w / 2, h * .84);
  }, 256, 256);
  const emblemMat = new THREE.MeshBasicMaterial({ map: emblem, transparent: true, alphaTest: .1 });
  add(plane, emblemMat, -10.5, 3.95, -17.92, 1.6, 1.6, 1, 0);
  add(plane, emblemMat, 0, 3.6, 13.76, 1.4, 1.4, 1, Math.PI);
  // Devor soati: qurilma vaqtini ko‘rsatadi
  const clockFace = surface((ctx, w, h) => {
    ctx.fillStyle = "#f8f2e2";
    ctx.beginPath(); ctx.arc(w / 2, h / 2, w * .48, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = WOOD_D;
    ctx.lineWidth = 10;
    ctx.stroke();
    ctx.fillStyle = "#222";
    for (let i = 0; i < 12; i++) {
      const a = Math.PI / 6 * i;
      ctx.save();
      ctx.translate(w / 2 + Math.sin(a) * w * .38, h / 2 - Math.cos(a) * h * .38);
      ctx.rotate(a);
      ctx.fillRect(-3, -10, 6, i % 3 ? 12 : 20);
      ctx.restore();
    }
  }, 256, 256);
  const wallClock = new THREE.Group();
  wallClock.position.set(5, 3.95, -17.9);
  const clockDisc = new THREE.Mesh(plane, new THREE.MeshBasicMaterial({ map: clockFace, transparent: true, alphaTest: .1 }));
  clockDisc.scale.set(1.1, 1.1, 1);
  wallClock.add(clockDisc);
  const hand = (len, width, color) => {
    const pivot = new THREE.Group();
    const m = new THREE.Mesh(cube, glow(color));
    m.scale.set(width, len, .01);
    m.position.set(0, len * .4, .01);
    pivot.add(m);
    wallClock.add(pivot);
    return pivot;
  };
  const hourHand = hand(.3, .04, "#1d1d1d");
  const minuteHand = hand(.44, .028, "#1d1d1d");
  const secondHand = hand(.46, .01, "#b3261e");
  scene.add(wallClock);

  // --- Kitob javonlari ----------------------------------------------------
  // To‘ldiruvchi kitoblar InstancedMesh orqali: minglab kitob bitta chizish chaqiruvida
  const fillPalette = ["#6b1f1f", "#1f3b5c", "#2d4a2b", "#5a3a1a", "#7a5a1e", "#3b2a4a", "#1c1c1c", "#8a6a3a", "#40565c", "#6e2a3e", "#2a4f6b", "#4b3621", "#9a3b2a", "#26433a", "#c2a36b", "#d7cfb8"].map((c) => new THREE.Color(c));
  const fillMatrices = [];
  const fillColors = [];
  function fillBook(px, y, pz, yaw, t, h, d, roll = 0) {
    te.set(0, yaw, roll, "YXZ");
    tq.setFromEuler(te);
    matrix.compose(tv.set(px, y + h / 2, pz), tq, ts.set(t, h, d));
    fillMatrices.push(...matrix.elements);
    fillColors.push(fillPalette[Math.floor(rand() * fillPalette.length)]);
  }
  function fillSpan(at, yaw, s, u0, u1, y, vFace, maxH = .36) {
    let u = u0 + .012;
    for (;;) {
      const t = .02 + rand() * .034;
      if (u + t > u1 - .008) break;
      if (rand() < .035) { u += .04 + rand() * .07; continue; }
      const h = Math.min(maxH, .2 + rand() * .12);
      const d = .15 + rand() * .05;
      const [px, pz] = at(u + t / 2, vFace - s * d / 2);
      fillBook(px, y, pz, yaw, t, h, d);
      u += t + .002;
    }
  }
  function featuredSpine(book, at, yaw, s, u, y, vFace, t, h, d) {
    const [px, pz] = at(u, vFace - s * d / 2);
    add(cube, mat(book.color, .6), px, y + h / 2, pz, t, h, d, yaw);
    const [fx, fz] = at(u, vFace + s * .002);
    add(plane, spineMat(book), fx, y + h / 2, fz, t, h, 1, yaw);
  }
  function startUnit(id, x, z) { stockUnit = { id, x, z, pieces: [], hidden: false }; }
  function endUnit() {
    if (!stockUnits.has(stockUnit.id)) stockUnits.set(stockUnit.id, { units: [], taken: [] });
    stockUnits.get(stockUnit.id).units.push(stockUnit);
    stockUnit = null;
  }

  const bookSpots = new Map();
  const faceSpots = [];
  function bookcase({ x, z, length, axis, sides, secs = [], faces = [], label = null, height = 2.5, rows = ROWS, books = true }) {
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
    const depth = double ? .9 : .5;
    obstacle(x, z, ...dims(length + .1, depth + .06), "case", secs[0]?.color);
    part(0, .06, 0, length, .12, depth, WOOD_D);
    part(0, height + .05, 0, length + .08, .1, depth + .08, WOOD_D);
    for (const u of [-length / 2, length / 2]) part(u, height / 2, 0, .05, height, depth + .02, WOOD);
    part(0, height / 2, double ? 0 : -sides[0] * (depth / 2 - .02), length, height, .04, WOOD_D);
    const bays = Math.max(1, Math.round(length / 1.44));
    const bayW = length / bays;
    for (let b = 1; b < bays; b++) part(-length / 2 + bayW * b, height / 2, 0, .035, height - .14, depth - .02, WOOD, false);
    for (const ry of rows) part(0, ry - .015, 0, length - .06, .03, depth - .03, WOOD_L, false);
    // Tepa lavha: bo‘lim nomi
    const boards = Math.max(1, Math.round(length / 7.5));
    for (let b = 0; b < boards; b++) {
      const uc = -length / 2 + length / boards * (b + .5);
      const bw = Math.min(length / boards * .84, 6.2);
      const vb = double ? 0 : -sides[0] * (depth / 2 - .06);
      part(uc, height + .32, vb, bw, .4, .04, LAPIS_D, false);
      sides.forEach((s, si) => {
        const sec = secs[si];
        const text = sec ? `${faces[si]} · ${sec.name.uz.toUpperCase()}` : label;
        if (!text) return;
        const yaw = Math.atan2(V[0] * s, V[1] * s);
        const [px, pz] = at(uc, vb + s * .025);
        sign(text, px, height + .32, pz, bw - .08, .32, yaw, LAPIS, GOLD);
      });
    }
    if (double) {
      for (const dir of [-1, 1]) {
        const [ex, ez] = at(dir * (length / 2 + .028), 0);
        const endYaw = Math.atan2(U[0] * dir, U[1] * dir);
        sign([`JAVON ${faces[0]} · ${faces[1]}`, `${secs[0].name.uz} | ${secs[1].name.uz}`], ex, 1.75, ez, depth - .1, .5, endYaw, LAPIS, GOLD);
      }
    }
    sides.forEach((s, si) => {
      const sec = secs[si];
      const yaw = Math.atan2(V[0] * s, V[1] * s);
      const vFace = s * (depth / 2 - .025);
      const slotsPerBay = bayW > 1.1 ? 2 : 1;
      const S = bays * slotsPerBay;
      const slotRange = (k) => {
        const b = Math.floor(k / slotsPerBay), j = k % slotsPerBay;
        const a = -length / 2 + bayW * b + .03;
        const w = (bayW - .06) / slotsPerBay;
        return [a + w * j, a + w * (j + 1)];
      };
      const featured = new Map();
      if (sec) {
        const placeBook = (book, row, slot, n, main) => {
          let k = slot;
          while (featured.has(`${row}:${k}`)) k = (k + 1) % S;
          featured.set(`${row}:${k}`, { book, n, main });
        };
        BOOKS.filter((b) => b.sec === sec.id).forEach((book, i) => {
          const main = Math.ceil(book.copies / 2);
          placeBook(book, 1 + i % 3, (1 + i * 3) % S, main, true);
          if (book.copies - main > 0) placeBook(book, 1 + (i + 1) % 3, ((S - 2 - i * 3) % S + S) % S, book.copies - main, false);
        });
        const [ax0, az0] = at(-length / 2, s * depth / 2);
        const [ax1, az1] = at(length / 2, s * (depth / 2 + 1.45));
        zones.push({ sec: sec.id, x0: Math.min(ax0, ax1), x1: Math.max(ax0, ax1), z0: Math.min(az0, az1), z1: Math.max(az0, az1) });
        const [fx, fz] = at(0, s * (depth / 2 + .9));
        faceSpots.push({ sec: sec.id, face: faces[si], x: fx, z: fz });
      }
      if (!books) return;
      rows.forEach((ry, r) => {
        for (let k = 0; k < S; k++) {
          const [ua, ub] = slotRange(k);
          const f = featured.get(`${r}:${k}`);
          if (!f) { fillSpan(at, yaw, s, ua, ub, ry, vFace); continue; }
          const t = .046;
          const total = f.n * (t + .003);
          const start = ua + .06 + rand() * Math.max(0, ub - ua - total - .12);
          fillSpan(at, yaw, s, ua, start - .004, ry, vFace);
          for (let c = 0; c < f.n; c++) {
            const u = start + t / 2 + c * (t + .003);
            const [ux, uz] = at(u, 0);
            startUnit(f.book.id, ux, uz);
            featuredSpine(f.book, at, yaw, s, u, ry, vFace, t, .28, .19);
            endUnit();
          }
          fillSpan(at, yaw, s, start + total + .004, ub, ry, vFace);
          const uc = (ua + ub) / 2;
          const [tx, tz] = at(uc, s * (depth / 2 - .2));
          const [tw, td] = dims(ub - ua, .42);
          target({ book: f.book.id }, tx, ry + .17, tz, tw, .36, td);
          if (f.main || !bookSpots.has(f.book.id)) {
            const [sx, sz] = at(uc, s * (depth / 2 + .85));
            const [mx, mz] = at(uc, s * (depth / 2 - .1));
            bookSpots.set(f.book.id, { x: sx, z: sz, mx, my: ry + .17, mz, face: faces[si], row: r + 1 });
          }
        }
      });
    });
  }

  // 6 ta ikki tomonlama javon: har bir tomoni — bitta bo‘lim (jami 12 bo‘lim)
  CASE_Z.forEach((cz, r) => CASE_X.forEach((cx, c) => {
    const idx = r * 3 + c;
    bookcase({ x: cx, z: cz, length: CASE_LEN, axis: "z", sides: [-1, 1], secs: [SECTIONS[idx * 2], SECTIONS[idx * 2 + 1]], faces: [idx * 2 + 1, idx * 2 + 2] });
  }));
  // Devor bo‘ylab javonlar (ma’lumotnomalar, jurnallar, dissertatsiyalar)
  bookcase({ x: -15.7, z: -7.85, length: 18.1, axis: "z", sides: [1], label: "MA’LUMOTNOMALAR VA QOMUSLAR", books: q.walls });
  bookcase({ x: 0, z: -17.7, length: 30.4, axis: "x", sides: [1], label: "DISSERTATSIYALAR VA AVTOREFERATLAR", books: q.walls, height: 2.5 });
  bookcase({ x: 15.7, z: -7.85, length: 18.1, axis: "z", sides: [-1], label: "DAVRIY NASHRLAR VA JURNALLAR", books: q.walls });
  bookcase({ x: DESK.x, z: 6.55, length: 5, axis: "x", sides: [1], label: "YANGI ADABIYOTLAR" });

  // --- «Yangi kitoblar» ko‘rgazmasi ----------------------------------------
  obstacle(DISPLAY.x, DISPLAY.z, 2.3, 1, "display");
  box(DISPLAY.x, .42, DISPLAY.z, 2.2, .84, .9, WOOD);
  add(cube, mat(WOOD_L), DISPLAY.x, .93, DISPLAY.z, 2.2, .04, .95, 0, .5);
  ["otkan", "ibnsino", "algoritm", "obidalar"].forEach((id, i) => {
    const book = bookById.get(id);
    if (!book) return;
    const cx = DISPLAY.x + (i - 1.5) * .52;
    startUnit(id, cx, DISPLAY.z);
    add(cube, mat(book.color, .6), cx, .975, DISPLAY.z, .35, .47, .02, 0, -Math.PI / 2 + .5);
    add(plane, coverMat(book), cx, .986, DISPLAY.z + .006, .34, .46, 1, 0, -Math.PI / 2 + .5);
    endUnit();
    target({ book: id }, cx, 1, DISPLAY.z, .48, .4, .9);
  });
  box(DISPLAY.x, 1.45, DISPLAY.z - .4, .04, 1.1, .04, "#3a3f42", false);
  sign("YANGI KITOBLAR", DISPLAY.x, 2.05, DISPLAY.z - .4, 1.6, .34, 0, LAPIS, GOLD);
  sign("YANGI KITOBLAR", DISPLAY.x, 2.05, DISPLAY.z - .42, 1.6, .34, Math.PI, LAPIS, GOLD);

  // --- Kutubxonachi peshtaxtasi ------------------------------------------------
  {
    const { x: dx, z: dz } = DESK;
    box(dx, .53, dz - .1, 5.2, 1.06, .7, WOOD);
    box(dx, .53, dz + .3, 5.2, 1.06, .1, LAPIS);
    tiled(dx, .14, dz + .355, 5.2, .2, .02, friezeMat, .2);
    sign(["KUTUBXONACHI", "Ro‘yxatga olish · Kitob berish va qabul qilish"], dx, .68, dz + .36, 3.6, .56, 0, LAPIS, GOLD);
    box(dx, 1.09, dz + .02, 5.4, .05, .92, WOOD_L);
    box(dx + 2.45, .53, dz - .95, .5, 1.06, 1.3, WOOD);
    box(dx + 2.45, 1.09, dz - .95, .56, .05, 1.36, WOOD_L);
    // Monitor
    box(dx - 1.3, 1.37, dz - .1, .58, .36, .04, "#1b1e22");
    add(plane, glow("#cfe6ff"), dx - 1.3, 1.37, dz - .125, .53, .3, 1, Math.PI);
    box(dx - 1.3, 1.16, dz - .1, .06, .1, .06, "#1b1e22");
    // Kartochka printeri, muhr, qo‘ng‘iroqcha va kitob taxlami
    box(dx + .35, 1.17, dz - .05, .34, .12, .26, "#d9dbdd");
    box(dx + .35, 1.2, dz + .085, .2, .006, .02, glow("#6fdc8c"), false);
    add(cyl, mat("#3a2a1a"), dx + .9, 1.15, dz + .15, .035, .07, .035);
    add(cyl, mat("#7a1f1f"), dx + .9, 1.12, dz + .15, .055, .02, .055);
    add(new THREE.SphereGeometry(1, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2), mat(GOLD, .25, .9), dx - .5, 1.115, dz + .25, .07, .06, .07);
    let sy = 1.115;
    for (let i = 0; i < 6; i++) {
      const h = .03 + rand() * .025;
      box(dx + 1.75 + (rand() - .5) * .04, sy + h / 2, dz - .05, .22 + rand() * .06, h, .3, fillPalette[i % fillPalette.length].getStyle(), false, (rand() - .5) * .2);
      sy += h;
    }
    sign(["QAYTARISH", "kitoblar"], dx - 2.35, 1.26, dz + .3, .5, .24, 0, CREAM, LAPIS_D);
    obstacle(dx, dz - .1, 5.4, .95, "desk");
    obstacle(dx + 2.45, dz - .95, .6, 1.4, "desk");
    target({ desk: true }, dx, 1, dz + .2, 5.4, 1.8, 1.2);
    sign(["KUTUBXONACHI", "Kartochka shu yerda beriladi"], dx, 3.1, dz + .1, 2.6, .62, 0, LAPIS, GOLD);
    box(dx - 1, 4.25, dz + .1, .02, 1.7, .02, "#555", false);
    box(dx + 1, 4.25, dz + .1, .02, 1.7, .02, "#555", false);
  }

  // --- Elektron katalog terminallari ------------------------------------------
  const kioskTex = surface((ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, "#13355f");
    g.addColorStop(1, "#0a1f3a");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = GOLD;
    ctx.font = `800 ${h * .11}px ${FONT}`;
    ctx.fillText("ELEKTRON KATALOG", w * .06, h * .17);
    ctx.fillStyle = "#cfe0f5";
    ctx.font = `600 ${h * .06}px ${FONT}`;
    ctx.fillText("BuxDU Axborot-resurs markazi", w * .06, h * .28);
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(w * .06, h * .36, w * .88, h * .13);
    ctx.fillStyle = "#7a8796";
    ctx.font = `500 ${h * .06}px ${FONT}`;
    ctx.fillText("Kitob nomi yoki muallif…", w * .1, h * .445);
    for (let i = 0; i < 5; i++) {
      ctx.fillStyle = BOOKS[i * 6 % BOOKS.length].color;
      ctx.fillRect(w * (.06 + i * .18), h * .58, w * .14, h * .3);
      ctx.fillStyle = "#ffffff55";
      ctx.fillRect(w * (.06 + i * .18), h * .84, w * .14, h * .04);
    }
  }, 384, 256);
  const kioskMat = new THREE.MeshBasicMaterial({ map: kioskTex });
  for (const kx of KIOSKS) {
    box(kx, .5, KIOSK_Z, .46, 1, .36, LAPIS);
    add(cube, mat("#1b1e22"), kx, 1.2, KIOSK_Z + .02, .74, .5, .06, 0, -.35, true);
    add(plane, kioskMat, kx, 1.212, KIOSK_Z + .054, .68, .44, 1, 0, -.35);
    obstacle(kx, KIOSK_Z, .76, .5, "kiosk");
    target({ kiosk: true }, kx, 1.1, KIOSK_Z, .9, 1.2, .8);
  }
  sign(["ELEKTRON KATALOG", "Kitob qidirish va joyini topish"], (KIOSKS[0] + KIOSKS[1]) / 2, 2.6, KIOSK_Z - .1, 2.6, .6, 0, LAPIS, GOLD);

  // --- Saqlash shkaflari (kirish yonida) va o‘simliklar --------------------------
  const lockerTex = surface((ctx, w, h) => {
    ctx.fillStyle = "#8a97a3";
    ctx.fillRect(0, 0, w, h);
    ctx.font = `700 ${h * .07}px ${FONT}`;
    ctx.textAlign = "center";
    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 6; c++) {
        const x = c * w / 6, y = r * h / 4;
        ctx.fillStyle = (r + c) % 3 ? "#b8c3cc" : "#a9b6c0";
        ctx.fillRect(x + 3, y + 3, w / 6 - 6, h / 4 - 6);
        ctx.fillStyle = "#3a4650";
        ctx.fillRect(x + w / 6 - 16, y + h / 8 - 2, 8, 14);
        ctx.fillText(String(r * 6 + c + 1), x + w / 12, y + h / 8 + 6);
      }
    }
  }, 384, 256);
  box(-15.65, .95, 8.5, .55, 1.9, 6, "#7d8994");
  add(plane, new THREE.MeshStandardMaterial({ map: lockerTex, roughness: .5, metalness: .3 }), -15.37, .95, 8.5, 6, 1.9, 1, Math.PI / 2);
  obstacle(-15.65, 8.5, .6, 6, "locker");
  sign("SAQLASH KAMERASI", -15.36, 2.2, 8.5, 2.4, .3, Math.PI / 2, LAPIS, GOLD);
  function plant(x, z) {
    add(cyl, mat("#9a5a32", .8), x, .3, z, .26, .6, .26);
    add(sphere, mat("#3f7a3a", .9), x, .95, z, .42, .55, .42);
    add(sphere, mat("#4f8f45", .9), x + .1, 1.25, z - .05, .28, .35, .28);
    obstacle(x, z, .6, .6, "plant");
  }
  plant(-14.9, 13); plant(14.9, 13); plant(2.6, 13); plant(-2.6, 13);

  // --- O‘qish zali: stollar, stullar, yashil chiroqlar ------------------------------
  const seats = [];
  const tablePool = new THREE.MeshBasicMaterial({ map: radial, color: "#ffe3a8", transparent: true, opacity: .2, blending: THREE.AdditiveBlending, depthWrite: false });
  const lampShade = new THREE.MeshStandardMaterial({ color: "#1f6b45", roughness: .25, metalness: .2, emissive: "#0d3a24", emissiveIntensity: .6 });
  const brass = mat("#c9a24a", .3, .8);
  function chair(cx, cz, away) {
    box(cx, .46, cz, .44, .05, .44, WOOD);
    for (const sx of [-.19, .19]) for (const sz of [-.19, .19]) box(cx + sx, .22, cz + sz, .04, .44, .04, WOOD_D, false);
    box(cx, .76, cz + away * .2, .44, .5, .04, WOOD);
  }
  TABLES.forEach(([tx, tz], i) => {
    box(tx, .74, tz, 2.6, .05, 1.1, WOOD_L);
    add(plane, mat("#2f5b45", .95), tx, .767, tz, 2.3, .8, 1, 0, -Math.PI / 2);
    for (const sx of [-1.2, 1.2]) for (const sz of [-.45, .45]) box(tx + sx, .36, tz + sz, .07, .72, .07, WOOD_D);
    for (const lx of [-.65, .65]) {
      box(tx + lx, .775, tz, .22, .02, .14, brass, false);
      box(tx + lx + .08, .9, tz, .015, .26, .015, brass, false);
      add(cyl, lampShade, tx + lx, 1.04, tz, .055, .22, .055, 0, 0, false, Math.PI / 2);
      box(tx + lx, 1.005, tz, .17, .006, .1, glow("#fff1c4"), false);
      glowPool(tx + lx, tz, 1.4, 1.1, .772, tablePool);
    }
    for (const sx of [-.65, .65]) {
      for (const sz of [-1, 1]) {
        chair(tx + sx, tz + sz * .88, sz);
        seats.push({ table: i, x: tx + sx, z: tz + sz * .76, yaw: sz > 0 ? 0 : Math.PI, dir: sz, bx: tx + sx, bz: tz + sz * .2 });
      }
    }
    // Stol ustidagi buyumlar: daftar va qalam
    if (rand() < .7) {
      const nx = tx + (rand() - .5) * 1.6;
      box(nx, .78, tz + (rand() - .5) * .4, .21, .012, .29, ["#c4473a", "#2f6d9a", "#e1b84a"][i % 3], false, rand());
    }
    obstacle(tx, tz, 2.7, 2.3, "table");
    target({ table: i }, tx, .85, tz, 2.7, .3, 1.3);
    zones.push({ key: "readingHall", x0: tx - 1.6, x1: tx + 1.6, z0: tz - 1.6, z1: tz + 1.6 });
  });
  sign("O‘QISH ZALI", 8.75, 3.2, 2.2, 3, .5, 0, LAPIS, GOLD);
  sign("O‘QISH ZALI", 8.75, 3.2, 2.18, 3, .5, Math.PI, LAPIS, GOLD);
  box(7.4, 4.3, 2.19, .02, 1.6, .02, "#555", false);
  box(10.1, 4.3, 2.19, .02, 1.6, .02, "#555", false);

  // Statik geometriyani birlashtirish
  for (const bucket of buckets.values()) {
    const { material, cast, list } = bucket;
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

  // To‘ldiruvchi kitoblar (instancing)
  const spineTex = surface((ctx, w, h) => {
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = "#c9c2ae";
    for (const y of [.06, .1, .86, .9]) ctx.fillRect(0, h * y, w, h * .018);
    ctx.fillStyle = "#e8e2d0";
    ctx.fillRect(w * .2, h * .3, w * .6, h * .3);
  }, 16, 128);
  const fillCount = fillMatrices.length / 16;
  if (fillCount) {
    const fillMesh = new THREE.InstancedMesh(cube, new THREE.MeshStandardMaterial({ map: spineTex, roughness: .7 }), fillCount);
    fillMesh.instanceMatrix.array.set(fillMatrices);
    fillMesh.instanceMatrix.needsUpdate = true;
    fillColors.forEach((color, i) => fillMesh.setColorAt(i, color));
    fillMesh.instanceColor.needsUpdate = true;
    fillMesh.receiveShadow = q.shadows > 0;
    fillMesh.computeBoundingSphere();
    scene.add(fillMesh);
  }

  // --- Kitob nusxalari: olinganda javondan yo‘qoladi ---------------------------
  function setUnitHidden(unit, hidden) {
    if (unit.hidden === hidden) return;
    unit.hidden = hidden;
    for (const piece of unit.pieces) {
      const attr = piece.bucket.mesh.geometry.attributes.position;
      const from = piece.bucket.starts[piece.index] * 3;
      const length = piece.bucket.counts[piece.index] * 3;
      if (hidden) {
        piece.saved = attr.array.slice(from, from + length);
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
  function takeBook(id) {
    const entry = stockUnits.get(id);
    if (!entry) return false;
    let best = null, bestDistance = Infinity;
    for (const unit of entry.units) {
      if (unit.hidden) continue;
      const distance = (unit.x - player.x) ** 2 + (unit.z - player.z) ** 2;
      if (distance < bestDistance) { best = unit; bestDistance = distance; }
    }
    if (!best) return false;
    setUnitHidden(best, true);
    entry.taken.push(best);
    return true;
  }
  function returnBook(id) {
    const entry = stockUnits.get(id);
    if (entry?.taken.length) setUnitHidden(entry.taken.pop(), false);
  }

  // --- Qo‘ldagi kitob, stoldagi ochiq kitob, yo‘l ko‘rsatkich ---------------------
  const pageMat = mat("#f3ead2", .9);
  const heldCover = new THREE.MeshStandardMaterial({ roughness: .55 });
  const heldBody = new THREE.MeshStandardMaterial({ roughness: .6 });
  const held = new THREE.Mesh(new THREE.BoxGeometry(.17, .24, .034), [pageMat, heldBody, pageMat, pageMat, heldCover, heldBody]);
  held.position.set(.27, -.24, -.52);
  held.rotation.set(.22, -.5, .06);
  held.visible = false;
  camera.add(held);

  const openPages = surface((ctx, w, h) => {
    ctx.fillStyle = "#f6eedb";
    ctx.fillRect(0, 0, w, h);
    const g = ctx.createLinearGradient(w * .44, 0, w * .56, 0);
    g.addColorStop(0, "#f6eedb00");
    g.addColorStop(.5, "#00000033");
    g.addColorStop(1, "#f6eedb00");
    ctx.fillStyle = g;
    ctx.fillRect(w * .44, 0, w * .12, h);
    ctx.fillStyle = "#6d6455";
    for (const x0 of [w * .07, w * .56]) {
      for (let y = h * .12; y < h * .9; y += h * .045) ctx.fillRect(x0, y, w * .37 * (.75 + rand() * .25), h * .012);
    }
  }, 512, 360);
  const openBook = new THREE.Group();
  const openCover = new THREE.MeshStandardMaterial({ roughness: .6 });
  const openBase = new THREE.Mesh(cube, openCover);
  openBase.scale.set(.5, .012, .34);
  const openSheet = new THREE.Mesh(plane, new THREE.MeshStandardMaterial({ map: openPages, roughness: .9 }));
  openSheet.scale.set(.48, .32, 1);
  openSheet.rotation.x = -Math.PI / 2;
  openSheet.position.y = .012;
  openBook.add(openBase, openSheet);
  openBook.visible = false;
  scene.add(openBook);

  const guideMat = new THREE.MeshBasicMaterial({ color: GOLD, transparent: true, opacity: .95, depthTest: false });
  const guideMarker = new THREE.Mesh(new THREE.OctahedronGeometry(.12), guideMat);
  guideMarker.renderOrder = 5;
  const guideRing = new THREE.Mesh(new THREE.RingGeometry(.32, .44, 32), new THREE.MeshBasicMaterial({ color: GOLD, transparent: true, opacity: .7, depthWrite: false }));
  guideRing.rotation.x = -Math.PI / 2;
  guideMarker.visible = guideRing.visible = false;
  scene.add(guideMarker, guideRing);
  let guide = null;

  // Kartochka: kutubxonachi beradigan plastik karta (qisqa animatsiya)
  const cardMesh = new THREE.Mesh(cube, new THREE.MeshBasicMaterial({ map: surface((ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, w, h);
    g.addColorStop(0, "#1f5a9a");
    g.addColorStop(1, LAPIS_D);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = GOLD;
    ctx.font = `800 ${h * .2}px ${FONT}`;
    ctx.fillText("BuxDU ARM", w * .08, h * .3);
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(w * .08, h * .62, w * .5, h * .06);
    ctx.fillRect(w * .08, h * .74, w * .36, h * .06);
    star8(ctx, w * .84, h * .3, h * .16, GOLD);
  }, 256, 160) }));
  cardMesh.scale.set(.086, .054, .002);
  cardMesh.visible = false;
  scene.add(cardMesh);
  let cardAnim = null;

  // --- Eshiklar -----------------------------------------------------------
  const doors = [-1, 1].map((side) => {
    const group = new THREE.Group();
    const pane = new THREE.Mesh(plane, glass);
    pane.scale.set(1.56, 2.9, 1);
    pane.position.y = 1.5;
    const frameMat = mat(LAPIS_D, .5);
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
  let librarian;
  if (models) {
    librarian = models.librarian(rand);
    scene.add(librarian.group);
  } else {
    librarian = people.make({ female: true, top: LAPIS, sleeves: "long", bottom: "longSkirt", hairStyle: "bun", glasses: true });
  }
  const LIB = { x: DESK.x - .5, z: DESK.z - .95 };
  librarian.group.position.set(LIB.x, 0, LIB.z);
  blockers.push({ x: LIB.x, z: LIB.z, w: .5, d: .5 });

  function makeStudent() {
    if (models) {
      const person = rand() < .5 ? models.shopper(rand) : models.man(rand);
      scene.add(person.group);
      return person;
    }
    return people.make({});
  }
  const pick = (list) => list[Math.floor(rand() * list.length)];

  // Talabalar yo‘llari: o‘tish yo‘laklari (LANES) va ko‘ndalang yo‘laklar (CROSS)
  const onLane = (x) => LANES.some((l) => Math.abs(l - x) < .01);
  function route(from, to, pts) {
    let cur = { x: from.x, z: from.z };
    if (from.via) { pts.push(...from.via); cur = { ...from.via[from.via.length - 1] }; }
    else if (cur.z > FRONT_Z + .01) { pts.push({ x: cur.x, z: FRONT_Z }); cur = { x: cur.x, z: FRONT_Z }; }
    const entry = to.via ? [...to.via].reverse() : [];
    const goal = entry[0] || to;
    if (goal.z >= FRONT_Z - .01) {
      if (Math.abs(cur.z - FRONT_Z) > .01) pts.push({ x: cur.x, z: FRONT_Z });
      pts.push({ x: goal.x, z: FRONT_Z });
      if (Math.abs(goal.z - FRONT_Z) > .01) pts.push({ x: goal.x, z: goal.z });
      pts.push(...entry.slice(1));
      if (entry.length) pts.push({ x: to.x, z: to.z });
      return;
    }
    if (Math.abs(cur.x - goal.x) < .01) { pts.push({ x: goal.x, z: goal.z }); return; }
    const zc = onLane(cur.x)
      ? CROSS.reduce((best, c) => Math.abs(cur.z - c) + Math.abs(goal.z - c) < Math.abs(cur.z - best) + Math.abs(goal.z - best) ? c : best)
      : FRONT_Z;
    pts.push({ x: cur.x, z: zc }, { x: goal.x, z: zc }, { x: goal.x, z: goal.z });
  }
  const deskSpot = () => ({ x: DESK.x - 1.1 + rand() * 2.2, z: 9.75, face: Math.PI, via: [{ x: 3.6, z: 9.75 }, { x: 3.6, z: FRONT_Z }] });
  function randomDest() {
    const r = rand();
    if (r < .5) {
      const x = pick(BROWSE_LANES);
      const z = rand() < .5 ? -15 + rand() * 6 : -5.4 + rand() * 6.2;
      const face = x === -2.4 ? -Math.PI / 2 : rand() < .5 ? Math.PI / 2 : -Math.PI / 2;
      return { x, z, face };
    }
    if (r < .78) {
      const [tx, tz] = pick(TABLES);
      const lx = tx < 9 ? (rand() < .5 ? 3.3 : 8.75) : (rand() < .5 ? 8.75 : 14.3);
      return { x: lx, z: tz + (rand() - .5) * 1.2, face: lx < tx ? Math.PI / 2 : -Math.PI / 2 };
    }
    if (r < .9) return deskSpot();
    const kx = pick(KIOSKS);
    return { x: kx, z: 9.6, face: Math.PI, via: [{ x: -4.6, z: 9.6 }, { x: -4.6, z: FRONT_Z }] };
  }
  function lifecycle(npc, inside) {
    const pts = [];
    let cur;
    if (inside) {
      const d = randomDest();
      npc.x = d.x;
      npc.z = d.z;
      cur = d;
    } else {
      const dir = rand() < .5 ? -1 : 1;
      const sz = 17 + rand() * 1.4;
      npc.x = dir * 30; npc.z = sz;
      if (rand() < .3) {
        pts.push({ x: -dir * 30, z: sz + (rand() - .5) * .6 }, { despawn: true });
        return pts;
      }
      const dx = (rand() - .5) * 1.3;
      pts.push({ x: dx, z: sz }, { x: dx, z: 12.6 }, { x: dx, z: 6 });
      cur = { x: dx, z: 6 };
      if (rand() < .45) {
        const d = deskSpot();
        route(cur, d, pts);
        pts.push({ wait: 3 + rand() * 4, face: d.face });
        cur = d;
      }
    }
    const stops = 2 + Math.floor(rand() * 3);
    for (let i = 0; i < stops; i++) {
      const d = randomDest();
      route(cur, d, pts);
      pts.push({ wait: 3 + rand() * 6, face: d.face });
      cur = d;
    }
    const ex = (rand() - .5) * 1.3;
    route(cur, { x: ex, z: 6 }, pts);
    const ez = 17 + rand() * 1.4;
    const out = rand() < .5 ? -1 : 1;
    pts.push({ x: ex, z: 12.8 }, { x: ex, z: ez }, { x: out * 30, z: ez }, { despawn: true });
    return pts;
  }
  const npcs = [];
  for (let i = 0; i < q.npcs; i++) {
    const npc = { person: makeStudent(), x: 0, z: 0, yaw: 0, path: [], wait: 0, blocked: 0, speed: 1 + rand() * .4, phase: rand() * 6, hidden: 0, amount: 0 };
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
  const plateFor = (i) => `${["80", "80", "01", "30", "80", "70"][i % 6]}${"ABDEKMNOSX"[Math.floor(rand() * 10)]}${String(100 + Math.floor(rand() * 900))}${"ABDEKMNOSX"[Math.floor(rand() * 10)]}${"ABDEKMNOSX"[Math.floor(rand() * 10)]}`;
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
    const light = new THREE.PointLight("#fff0d6", 0, 15, 1.3);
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
  const warmWhite = new THREE.Color("#fff3e2");
  function applyInterior() {
    const k = insideF * hemiBase.on;
    hemi.color.copy(hemiBase.color).lerp(warmWhite, k * .85);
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
    tablePool.opacity = .18 + on * .45;
    beamMat.opacity = on * .5;
    tailMat.opacity = on * .28;
    for (const light of interior) light.intensity = 3.2 + on * 9;
    for (const light of street) light.intensity = on * 10;
  }
  applyTime(tod);

  // --- Kamera va o‘yinchi -------------------------------------------------
  const player = { x: SPAWN.x, z: SPAWN.z, yaw: SPAWN.yaw, pitch: -.04, bob: 0, speed: 0 };
  let mode = "attract"; // attract | tween | walk | sit
  let tween = null;
  let clock = 0;
  let seated = null;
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
    if (self) for (const npc of npcs) if (!npc.hidden && Math.hypot(npc.x - x, npc.z - z) < r + .25) return true;
    return false;
  }

  function movePlayer(dt, input) {
    const len = Math.hypot(input.x, input.y);
    const run = input.run ? 1.75 : 1;
    const targetSpeed = len > 0 ? 3.1 * run * Math.min(1, len) : 0;
    player.speed += (targetSpeed - player.speed) * Math.min(1, dt * 10);
    if (len > 0 && player.speed > .01) {
      const sx = input.x / len, fy = input.y / len;
      const vx = (Math.cos(player.yaw) * sx - Math.sin(player.yaw) * fy) * player.speed * dt;
      const vz = (-Math.sin(player.yaw) * sx - Math.cos(player.yaw) * fy) * player.speed * dt;
      if (!blocked(player.x + vx, player.z, .28)) player.x += vx;
      if (!blocked(player.x, player.z + vz, .28)) player.z += vz;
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
    // Kutubxonachi: kelgan odamga yuzlanadi
    const near = Math.hypot(player.x - DESK.x, player.z - 9.8) < 3.2 && player.z > DESK.z;
    const want = near ? Math.atan2(player.x - LIB.x, player.z - LIB.z) : Math.sin(clock * .25) * .25;
    librarian.group.rotation.y = angleLerp(librarian.group.rotation.y, want, .05);
    librarian.update(0, 0, clock, "work");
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
      for (const wheel of car.group.userData.wheels || []) wheel.rotation.z -= step / car.group.userData.wheelR;
      if (car.x > 80) car.x -= 160;
      if (car.x < -80) car.x += 160;
      car.group.position.set(car.x, 0, car.lane.z);
    }
  }

  const cardTo = new THREE.Vector3();
  function updateEffects(dt) {
    if (guide) {
      guideMarker.position.set(guide.mx, guide.my + .45 + Math.sin(clock * 3) * .06, guide.mz);
      guideMarker.rotation.y += dt * 2.4;
      guideRing.position.set(guide.x, .03, guide.z);
      const pulse = 1 + Math.sin(clock * 4) * .08;
      guideRing.scale.set(pulse, pulse, 1);
    }
    if (cardAnim) {
      cardAnim.t += dt / 1.3;
      const k = ease(Math.min(1, cardAnim.t));
      cardTo.set(.05, -.08, -.42);
      camera.localToWorld(cardTo);
      cardMesh.position.lerpVectors(cardAnim.from, cardTo, k);
      cardMesh.position.y += Math.sin(k * Math.PI) * .25;
      cardMesh.quaternion.slerpQuaternions(cardAnim.q0, camera.quaternion, k);
      if (cardAnim.t >= 1.15) { cardMesh.visible = false; cardAnim = null; }
    }
    if (held.visible) {
      held.position.y = -.24 + Math.sin(player.bob * 2) * .006;
    }
    const now = new Date();
    const s = now.getSeconds(), m = now.getMinutes() + s / 60, h = (now.getHours() % 12) + m / 60;
    secondHand.rotation.z = -s / 60 * Math.PI * 2;
    minuteHand.rotation.z = -m / 60 * Math.PI * 2;
    hourHand.rotation.z = -h / 12 * Math.PI * 2;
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
    return raycaster.intersectObjects(near, false)[0]?.object.userData;
  }

  function standUp() {
    if (mode !== "sit" || !seated) return;
    const sx = seated.x, sz = seated.z + seated.dir * .8;
    player.x = sx; player.z = sz; player.pitch = -.04;
    seated = null;
    openBook.visible = false;
    startTween({ x: sx, y: EYE, z: sz, yaw: player.yaw, pitch: -.04 }, .6, () => { mode = "walk"; });
  }

  resize();
  setView(0, 3.2, 28.6, 0, -.05);
  applyCamera();

  return {
    backend,
    renderer,
    layout: { rects: mapRects, bounds: { x0: -17, x1: 17, z0: -19, z1: 19.2 }, faces: faceSpots, desk: { x: DESK.x, z: DESK.z } },
    resize,
    frame(dt, input) {
      clock += dt;
      if (mode === "attract") {
        const x = Math.sin(clock * .12) * 8;
        const from = { x, y: 3.3 + Math.sin(clock * .2) * .4, z: 28.4 };
        const angles = lookAt(from, { x: x * .2, y: 5, z: 12 });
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
      } else if (mode === "sit") {
        if (Math.hypot(input.x, input.y) > .3) standUp();
        else setView(player.x, SIT_EYE, player.z, player.yaw, player.pitch);
      }
      updateNpcs(dt);
      updateDoors(dt);
      updateCars(dt);
      updateEffects(dt);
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
      startTween({ x: SPAWN.x, y: EYE, z: SPAWN.z, yaw: SPAWN.yaw, pitch: -.04 }, 2.2, () => { mode = "walk"; done?.(); });
    },
    look(dx, dy) {
      if (mode !== "walk" && mode !== "sit") return;
      player.yaw -= dx * .0032;
      player.pitch = THREE.MathUtils.clamp(player.pitch - dy * .0032, -1.3, 1.2);
    },
    turn(dyaw, pitchTarget, dt) {
      if (mode !== "walk" && mode !== "sit") return;
      player.yaw -= dyaw;
      const base = mode === "sit" ? -.55 : 0;
      player.pitch += (THREE.MathUtils.clamp(base + pitchTarget, -1.1, 1) - player.pitch) * Math.min(1, dt * 4);
    },
    aim,
    teleport(x, z, yaw = player.yaw, pitch = player.pitch) {
      Object.assign(player, { x, z, yaw, pitch });
    },
    playing: () => mode === "walk" || mode === "sit",
    pose: () => ({ x: +player.x.toFixed(2), z: +player.z.toFixed(2), yaw: +player.yaw.toFixed(2), mode }),
    setTime(value, instant = false) {
      todTarget = THREE.MathUtils.clamp(value, 0, 1);
      if (instant) { tod = todTarget; applyTime(tod); }
    },
    takeBook,
    returnBook,
    copies(id) {
      const entry = stockUnits.get(id);
      return entry ? { total: entry.units.length, left: entry.units.filter((u) => !u.hidden).length } : { total: 0, left: 0 };
    },
    bookSpot: (id) => bookSpots.get(id) || null,
    deskSpot: () => ({ x: DESK.x, z: 9.9, mx: DESK.x, my: 1.6, mz: DESK.z }),
    setGuide(spot) {
      guide = spot;
      guideMarker.visible = guideRing.visible = Boolean(spot);
    },
    guideInfo() {
      if (!guide) return null;
      const dx = guide.x - player.x, dz = guide.z - player.z;
      return { dist: Math.hypot(dx, dz), angle: angleDiff(Math.atan2(-dx, -dz), player.yaw) };
    },
    setHeld(book) {
      held.visible = Boolean(book);
      if (!book) return;
      heldCover.map = coverTexture(book);
      heldCover.needsUpdate = true;
      heldBody.color.set(book.color);
    },
    giveCard() {
      cardMesh.visible = true;
      cardAnim = { t: 0, from: new THREE.Vector3(DESK.x + .35, 1.25, DESK.z + .1), q0: new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2, 0, 0)) };
    },
    sit(index) {
      if (mode !== "walk") return false;
      let best = null, bestD = Infinity;
      for (const seat of seats) {
        if (seat.table !== index) continue;
        const d = Math.hypot(seat.x - player.x, seat.z - player.z);
        if (d < bestD) { best = seat; bestD = d; }
      }
      if (!best) return false;
      seated = best;
      player.x = best.x; player.z = best.z; player.yaw = best.yaw; player.pitch = -.55;
      startTween({ x: best.x, y: SIT_EYE, z: best.z, yaw: best.yaw, pitch: -.55 }, .8, () => { mode = "sit"; });
      return true;
    },
    standUp,
    seated: () => mode === "sit" || Boolean(seated),
    setReading(book) {
      openBook.visible = Boolean(book && seated);
      if (!openBook.visible) return;
      openCover.color.set(book.color);
      openBook.position.set(seated.bx, .77, seated.bz);
      openBook.rotation.y = seated.yaw;
      openBook.visible = true;
    },
    zone() {
      if (player.z > 14) return { key: "street" };
      for (const zone of zones) {
        if (player.x >= zone.x0 && player.x <= zone.x1 && player.z >= zone.z0 && player.z <= zone.z1) return zone.sec ? { sec: zone.sec } : { key: zone.key };
      }
      if (Math.abs(player.x - DESK.x) < 3.2 && player.z > DESK.z && player.z < 12.5) return { key: "deskZone" };
      if (player.x < -4.8 && player.x > -10.2 && player.z > KIOSK_Z && player.z < 12) return { key: "kioskZone" };
      if (player.x > 2 && player.z < FRONT_Z + .6) return { key: "readingHall" };
      if (player.z > FRONT_Z) return { key: "lobby" };
      return { key: "stacks" };
    },
    mapState() {
      return {
        player: { x: player.x, z: player.z, yaw: player.yaw },
        npcs: npcs.filter((npc) => !npc.hidden).map((npc) => ({ x: npc.x, z: npc.z })),
        guide: guide ? { x: guide.x, z: guide.z } : null,
      };
    },
  };
}
