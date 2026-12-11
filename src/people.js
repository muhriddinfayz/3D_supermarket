// Odam modellari: bo‘g‘imli skelet (son, tizza, to‘piq, yelka, tirsak), yuz teksturasi,
// soch turmaklari, kiyim matosi va o‘zbekona detallar (do‘ppi, ro‘mol, atlas).
import * as THREE from "three/webgpu";

const SKINS = ["#f1d0b0", "#e6bf98", "#d9a87f", "#c48d64", "#a8754f", "#8a5a3c"];
const HAIRS = ["#1b120c", "#2a1d14", "#3b2a1c", "#141414", "#5a3a22", "#7a5230"];
const GREYS = ["#8c8a86", "#b5b2ab", "#6e6c69"];
const TOPS = ["#c0392b", "#2e6fa7", "#3f8f5a", "#e0a43a", "#7a4f9a", "#ecebe4", "#2d3a4a", "#b45f86", "#5a8f9a", "#8a5a3a", "#f2f2f2", "#1f1f24", "#9bb4c9", "#c76a3a"];
const PANTS = ["#2c3e50", "#3a3a3a", "#4a5a6a", "#5a4a3a", "#1f2a36", "#6a6a5a", "#41597a", "#2f4560", "#c9bfa8"];
const SKIRTS = ["#2d3a4a", "#6a2c3a", "#3a4a3a", "#7a5a8a", "#1f1f24", "#8a6a4a"];
const SHOES = ["#1e1e1e", "#3b2a1e", "#f0f0ec", "#5a4a3a", "#2a2a35"];
const SCARVES = ["#d9b7c8", "#f0e6d2", "#8a3a4a", "#2e5a7a", "#e0c070", "#5a7a5a", "#c45a6a"];
const ATLAS = [
  ["#c4122f", "#f5c518", "#1d4ea8", "#ffffff"],
  ["#6a1b9a", "#ff9800", "#00897b", "#fff3e0"],
  ["#0d47a1", "#e91e63", "#ffeb3b", "#ffffff"],
  ["#1b5e20", "#ffca28", "#d81b60", "#fffde7"],
];

function canvasTexture(draw, w, h, repeat = false) {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  draw(canvas.getContext("2d"), w, h);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  if (repeat) texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  return texture;
}

function shade(hex, amount) {
  const n = parseInt(hex.slice(1), 16);
  const f = (v) => Math.max(0, Math.min(255, Math.round(v + amount * 255)));
  return `rgb(${f(n >> 16 & 255)},${f(n >> 8 & 255)},${f(n & 255)})`;
}

export function createPeople(scene, rand, { shadows = false } = {}) {
  const pick = (list) => list[Math.floor(rand() * list.length)];

  // --- Umumiy geometriyalar ------------------------------------------------
  const lathe = (points, segments = 18) => new THREE.LatheGeometry(points.map(([r, y]) => new THREE.Vector2(r, y)), segments);
  const torsoMale = lathe([[0, 0], [.13, 0], [.145, .06], [.138, .16], [.142, .26], [.162, .36], [.178, .44], [.172, .5], [.125, .55], [.06, .58], [0, .585]]);
  const torsoFemale = lathe([[0, 0], [.135, 0], [.148, .06], [.126, .17], [.118, .25], [.15, .34], [.158, .4], [.15, .48], [.11, .54], [.055, .57], [0, .575]]);
  const skirtGeo = (length, flare) => lathe([[0, -length], [.15 + flare, -length], [.15 + flare * .5, -length * .5], [.152, -.04], [.15, 0]], 22);
  const skirtShort = skirtGeo(.42, .08);
  const skirtLong = skirtGeo(.86, .15);
  const head = new THREE.SphereGeometry(1, 28, 20);
  {
    const p = head.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const y = p.getY(i);
      if (y < 0) {
        const k = Math.pow(-y, 1.6);
        p.setX(i, p.getX(i) * (1 - .3 * k));
        p.setZ(i, p.getZ(i) * (1 - .12 * k) + .05 * k);
      }
    }
    head.computeVertexNormals();
  }
  const ball = new THREE.SphereGeometry(1, 14, 10);
  const capsule = (r, len, radial = 10) => new THREE.CapsuleGeometry(r, len, 4, radial);
  const thigh = capsule(.078, .28, 12);
  const shin = capsule(.058, .3, 12);
  const upperArm = capsule(.05, .19, 12);
  const forearm = capsule(.042, .18, 12);
  const shoe = capsule(.042, .12, 10);
  // Son yuqorida yo‘g‘onroq, tizzaga qarab ingichkalashadi
  for (const [geo, k] of [[thigh, .22], [shin, .18], [upperArm, .12], [forearm, .2]]) {
    const pos = geo.attributes.position;
    let top = -Infinity, bottom = Infinity;
    for (let i = 0; i < pos.count; i++) { top = Math.max(top, pos.getY(i)); bottom = Math.min(bottom, pos.getY(i)); }
    for (let i = 0; i < pos.count; i++) {
      const f = 1 - k * (top - pos.getY(i)) / (top - bottom);
      pos.setX(i, pos.getX(i) * f);
      pos.setZ(i, pos.getZ(i) * f);
    }
    geo.computeVertexNormals();
  }
  const cyl = new THREE.CylinderGeometry(1, 1, 1, 14);
  const sleeve = new THREE.CylinderGeometry(.056, .06, .15, 12);
  const box = new THREE.BoxGeometry();
  const torus = new THREE.TorusGeometry(.024, .004, 6, 16);
  const hairCap = new THREE.SphereGeometry(1, 22, 14, 0, Math.PI * 2, 0, Math.PI * .62);
  const scarfGeo = new THREE.SphereGeometry(1, 22, 16, Math.PI / 2 + .95, Math.PI * 2 - 1.9, 0, Math.PI * .78);
  const doppiGeo = new THREE.CylinderGeometry(.078, .094, .07, 4, 1);
  doppiGeo.rotateY(Math.PI / 4);
  const capDome = new THREE.SphereGeometry(1, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2);

  // --- Materiallar va teksturalar --------------------------------------------
  const fabric = canvasTexture((ctx, w, h) => {
    ctx.fillStyle = "#f4f4f4";
    ctx.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 2) {
      ctx.fillStyle = y % 4 ? "#00000008" : "#ffffff10";
      ctx.fillRect(0, y, w, 1);
    }
    for (let i = 0; i < 900; i++) {
      ctx.fillStyle = i % 2 ? "#0000000c" : "#ffffff14";
      ctx.fillRect(rand() * w, rand() * h, 1, 1);
    }
  }, 64, 64, true);
  fabric.repeat.set(3, 3);
  const cache = new Map();
  const cloth = (color, rough = .9) => {
    const key = `c${color}${rough}`;
    if (!cache.has(key)) cache.set(key, new THREE.MeshPhysicalMaterial({ color, roughness: rough, map: fabric, sheen: .7, sheenRoughness: .75, sheenColor: new THREE.Color(color).lerp(new THREE.Color("#ffffff"), .35) }));
    return cache.get(key);
  };
  const plain = (color, rough = .6, metal = 0) => {
    const key = `p${color}${rough}${metal}`;
    if (!cache.has(key)) cache.set(key, new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal }));
    return cache.get(key);
  };
  const skinMat = (color) => {
    const key = `s${color}`;
    if (!cache.has(key)) cache.set(key, new THREE.MeshPhysicalMaterial({ color, roughness: .55, sheen: .35, sheenRoughness: .5, sheenColor: new THREE.Color("#ffd8c8") }));
    return cache.get(key);
  };
  const atlasMats = ATLAS.map((palette) => {
    const map = canvasTexture((ctx, w, h) => {
      ctx.fillStyle = palette[0];
      ctx.fillRect(0, 0, w, h);
      ctx.filter = "blur(1.5px)";
      for (let col = 0; col < 4; col++) {
        const cx = col * w / 4 + w / 8;
        ctx.fillStyle = palette[1 + col % 2];
        ctx.beginPath();
        for (let y = 0; y <= h; y += 16) {
          const r = 9 + 6 * Math.sin(y / h * Math.PI * 6 + col);
          ctx.lineTo(cx + r * (y / 16 % 2 ? 1 : .55), y);
        }
        for (let y = h; y >= 0; y -= 16) {
          const r = 9 + 6 * Math.sin(y / h * Math.PI * 6 + col);
          ctx.lineTo(cx - r * (y / 16 % 2 ? 1 : .55), y);
        }
        ctx.fill();
        ctx.fillStyle = palette[3];
        for (let y = 8; y < h; y += 32) {
          ctx.beginPath();
          ctx.ellipse(cx, y, 3, 7, 0, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = palette[2];
        ctx.fillRect(col * w / 4, 0, 2, h);
      }
    }, 128, 256, true);
    map.repeat.set(3, 1);
    return new THREE.MeshStandardMaterial({ map, roughness: .55 });
  });
  const doppiMat = new THREE.MeshStandardMaterial({
    roughness: .8,
    map: canvasTexture((ctx, w, h) => {
      ctx.fillStyle = "#141414";
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = "#f0f0ea";
      ctx.fillStyle = "#f0f0ea";
      ctx.lineWidth = 3;
      for (let i = 0; i < 4; i++) {
        const cx = i * w / 4 + w / 8;
        ctx.beginPath();
        ctx.moveTo(cx - 12, h * .8);
        ctx.quadraticCurveTo(cx - 14, h * .2, cx + 6, h * .25);
        ctx.quadraticCurveTo(cx + 16, h * .45, cx - 2, h * .6);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(cx + 3, h * .42, 3, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillRect(0, h - 4, w, 4);
    }, 128, 32),
  });

  function faceTexture({ skin, hair, female, beard, eyes, age }) {
    return canvasTexture((ctx, w, h) => {
      ctx.fillStyle = skin;
      ctx.fillRect(0, 0, w, h);
      const fx = w * .25;
      const Y = (theta) => theta * h;
      // Yuz hajmi: yonlar va tepaga soya
      const g = ctx.createRadialGradient(fx, Y(.5), 4, fx, Y(.5), w * .32);
      g.addColorStop(0, "#ffffff10");
      g.addColorStop(1, "#00000024");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
      // Yonoq qizilligi
      ctx.fillStyle = female ? "#e0707030" : "#c0606018";
      for (const s of [-1, 1]) { ctx.beginPath(); ctx.ellipse(fx + s * w * .052, Y(.56), w * .022, h * .03, 0, 0, Math.PI * 2); ctx.fill(); }
      // Soqol / mo‘ylov
      if (beard) {
        ctx.fillStyle = beard === "full" ? shade(hair, .02) : `${hair}55`;
        ctx.globalAlpha = beard === "full" ? .92 : .5;
        ctx.beginPath();
        ctx.ellipse(fx, Y(.7), w * .085, h * .12, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
        ctx.fillStyle = skin;
        ctx.beginPath();
        ctx.ellipse(fx, Y(.6), w * .06, h * .06, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = beard === "full" ? shade(hair, .02) : `${hair}66`;
        ctx.beginPath();
        ctx.ellipse(fx, Y(.6), w * .03, h * .014, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      // Qoshlar
      ctx.strokeStyle = age > .7 ? "#9a968e" : shade(hair, -.02);
      ctx.lineWidth = female ? 3.5 : 5;
      ctx.lineCap = "round";
      for (const s of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(fx + s * w * .012, Y(.4));
        ctx.quadraticCurveTo(fx + s * w * .036, Y(.375), fx + s * w * .06, Y(.398));
        ctx.stroke();
      }
      // Ko‘zlar
      for (const s of [-1, 1]) {
        const ex = fx + s * w * .036, ey = Y(.452);
        ctx.fillStyle = "#f6f2ea";
        ctx.beginPath(); ctx.ellipse(ex, ey, w * .019, h * .022, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = eyes;
        ctx.beginPath(); ctx.arc(ex, ey + 1, h * .019, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#0a0a0a";
        ctx.beginPath(); ctx.arc(ex, ey + 1, h * .009, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#ffffffdd";
        ctx.beginPath(); ctx.arc(ex + 2.5, ey - 2, 1.8, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = "#1e120c";
        ctx.lineWidth = female ? 3.2 : 2.2;
        ctx.beginPath(); ctx.ellipse(ex, ey + 1, w * .02, h * .024, 0, Math.PI * 1.02, Math.PI * 1.98); ctx.stroke();
        ctx.strokeStyle = "#00000018";
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.ellipse(ex, ey - 2, w * .022, h * .03, 0, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke();
        if (age > .6) {
          ctx.strokeStyle = "#00000022";
          ctx.lineWidth = 1;
          ctx.beginPath(); ctx.moveTo(ex - w * .012, ey + h * .03); ctx.lineTo(ex + w * .012, ey + h * .03); ctx.stroke();
        }
      }
      // Burun soyasi
      ctx.fillStyle = "#00000014";
      ctx.beginPath(); ctx.ellipse(fx, Y(.535), w * .01, h * .025, 0, 0, Math.PI * 2); ctx.fill();
      // Lablar
      ctx.fillStyle = female ? "#b8505c" : shade(skin, -.18);
      ctx.beginPath(); ctx.ellipse(fx, Y(.61), w * .027, h * .015, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = "#4a1e1e";
      ctx.lineWidth = 1.8;
      ctx.beginPath(); ctx.moveTo(fx - w * .026, Y(.608)); ctx.quadraticCurveTo(fx, Y(.616), fx + w * .026, Y(.608)); ctx.stroke();
    }, 512, 256);
  }

  // --- Tashqi ko‘rinish tanlovi ---------------------------------------------
  function randomLook(over = {}) {
    const female = over.female ?? rand() < .5;
    const age = rand();
    const hair = age > .78 ? pick(GREYS) : pick(HAIRS);
    const look = {
      female, age, hair,
      skin: pick(SKINS),
      eyes: pick(["#3b2414", "#2a1a10", "#4a3a22", "#3a4a3a", "#2e3e52"]),
      top: pick(TOPS),
      sleeves: rand() < .5 ? "short" : "long",
      bottom: "pants",
      legColor: pick(PANTS),
      shoes: pick(SHOES),
      glasses: rand() < .18,
      width: .94 + rand() * .14,
      height: female ? .9 + rand() * .07 : .95 + rand() * .08,
      basket: false,
    };
    if (female) {
      const r = rand();
      look.hairStyle = r < .3 ? "scarf" : r < .6 ? "long" : r < .8 ? "bun" : "bob";
      const b = rand();
      if (b < .3) look.bottom = "atlas";
      else if (b < .55) look.bottom = "longSkirt";
      else if (b < .7) look.bottom = "skirt";
      if (look.bottom !== "pants") look.legColor = look.bottom === "skirt" ? pick(["#2a2226", "#3a302c", "#1e1e24"]) : pick(PANTS);
      look.skirt = pick(SKIRTS);
      look.scarf = pick(SCARVES);
      if (look.hairStyle === "scarf") look.sleeves = "long";
    } else {
      const r = rand();
      look.hairStyle = age > .85 && rand() < .5 ? "bald" : r < .7 ? "short" : "buzz";
      look.hat = age > .55 && rand() < .45 ? "doppi" : rand() < .12 ? "cap" : null;
      look.beard = age > .5 ? (rand() < .4 ? "full" : rand() < .5 ? "stubble" : null) : rand() < .3 ? "stubble" : null;
      look.capColor = pick(["#1f3a5a", "#8a1f1f", "#2a2a2a", "#3f6a3a"]);
    }
    return Object.assign(look, over);
  }

  // --- Qurish -------------------------------------------------------------------
  function make(over = {}) {
    const look = randomLook(over);
    const group = new THREE.Group();
    const mesh = (geo, material, parent, x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1, cast = false) => {
      const m = new THREE.Mesh(geo, material);
      m.position.set(x, y, z);
      m.scale.set(sx, sy, sz);
      m.castShadow = shadows && cast;
      parent.add(m);
      return m;
    };
    const pivot = (parent, x, y, z = 0) => {
      const g = new THREE.Group();
      g.position.set(x, y, z);
      parent.add(g);
      return g;
    };
    const skin = skinMat(look.skin);
    const top = look.uniform ? cloth(look.top, .8) : cloth(look.top);
    const legMat = look.bottom === "skirt" ? plain(look.legColor, .5) : cloth(look.legColor);
    const shoeMat = plain(look.shoes, .45);
    const hairMat = plain(look.hair, .85);
    const W = look.width;
    const atlas = atlasMats[Math.floor(rand() * atlasMats.length)];

    const hips = pivot(group, 0, .96);
    mesh(ball, look.bottom === "atlas" ? atlas : cloth(look.bottom === "pants" ? look.legColor : look.skirt), hips, 0, -.02, 0, .165 * W, .13, .108);

    // Oyoqlar
    const legs = [-1, 1].map((s) => {
      const hip = pivot(hips, s * .085 * W, -.02);
      mesh(thigh, legMat, hip, 0, -.2, 0, 1, 1, 1, true);
      const knee = pivot(hip, 0, -.42);
      mesh(shin, legMat, knee, 0, -.2, 0, 1, 1, 1, true);
      const ankle = pivot(knee, 0, -.42);
      const foot = mesh(shoe, shoeMat, ankle, 0, -.058, .04, 1.12, 1, .95, true);
      foot.rotation.x = Math.PI / 2;
      mesh(box, plain("#1a1a1a", .9), ankle, 0, -.094, .04, .09, .012, .21);
      return { hip, knee, ankle };
    });

    // Tana
    const spine = pivot(hips, 0, .04);
    mesh(look.female ? torsoFemale : torsoMale, look.bottom === "atlas" ? atlas : top, spine, 0, 0, 0, W, 1, .64, true);
    if (look.bottom === "pants") mesh(cyl, plain("#2a1e16", .5), spine, 0, .02, 0, .142 * W, .028, .092);
    if (look.bottom === "skirt" || look.bottom === "longSkirt") mesh(look.bottom === "skirt" ? skirtShort : skirtLong, cloth(look.skirt), spine, 0, .02, 0, W, 1, .7, true);
    if (look.bottom === "atlas") mesh(skirtLong, atlas, spine, 0, .02, 0, W, 1, .7, true);
    if (look.uniform) {
      mesh(box, plain("#f4ce43", .4, .3), spine, .08 * W, .42, .11, .05, .025, .01);
      mesh(cyl, cloth("#f4ce43", .8), spine, 0, .555, 0, .085, .03, .065);
    }
    mesh(cyl, skin, spine, 0, .6, 0, .048, .11, .048);

    // Bosh
    const headPivot = pivot(spine, 0, .72);
    const face = new THREE.MeshStandardMaterial({ map: faceTexture(look), roughness: .6 });
    mesh(head, face, headPivot, 0, 0, 0, .094, .117, .104, true);
    mesh(ball, skin, headPivot, 0, -.006, .1, .015, .026, .022);
    for (const s of [-1, 1]) mesh(ball, skin, headPivot, s * .093, .002, -.006, .014, .03, .022);
    if (look.glasses) {
      for (const s of [-1, 1]) mesh(torus, plain("#1c1c1c", .3, .5), headPivot, s * .035, .018, .102);
      mesh(box, plain("#1c1c1c", .3, .5), headPivot, 0, .02, .104, .02, .004, .004);
    }
    const style = look.hairStyle;
    if (style === "scarf") {
      const scarf = cloth(look.scarf, .8);
      scarf.side = THREE.DoubleSide;
      mesh(scarfGeo, scarf, headPivot, 0, .008, -.004, .108, .128, .114);
      mesh(ball, scarf, headPivot, 0, -.1, -.05, .09, .09, .07);
    } else if (style !== "bald") {
      const thick = style === "buzz" ? .003 : .009;
      mesh(hairCap, hairMat, headPivot, 0, .024, -.022, .097 + thick, .108 + thick, .106 + thick);
      if (style === "long") mesh(capsule(.08, .16), hairMat, headPivot, 0, -.1, -.055, 1.1, 1, .55);
      if (style === "bob") mesh(ball, hairMat, headPivot, 0, -.02, -.02, .108, .1, .106);
      if (style === "bun") mesh(ball, hairMat, headPivot, 0, .07, -.09, .045, .045, .045);
    } else {
      mesh(hairCap, plain(look.hair, .85), headPivot, 0, -.03, -.02, .097, .06, .1);
    }
    if (look.hat === "doppi") mesh(doppiGeo, doppiMat, headPivot, 0, .1, -.004);
    if (look.hat === "cap") {
      mesh(capDome, plain(look.capColor, .8), headPivot, 0, .05, -.005, .1, .08, .108);
      mesh(box, plain(look.capColor, .8), headPivot, 0, .05, .11, .1, .008, .08);
    }

    // Qo‘llar
    const longSleeve = look.sleeves === "long" || look.bottom === "atlas";
    const armTop = look.bottom === "atlas" ? atlas : top;
    const arms = [-1, 1].map((s) => {
      const shoulder = pivot(spine, s * .19 * W, .48);
      shoulder.rotation.z = s * .07;
      mesh(ball, armTop, shoulder, -s * .012, -.025, 0, .054, .05, .058, true);
      mesh(upperArm, longSleeve ? armTop : skin, shoulder, 0, -.14, 0, 1, 1, 1, true);
      if (!longSleeve) mesh(sleeve, top, shoulder, 0, -.07, 0, .95, .9, .95);
      const elbow = pivot(shoulder, 0, -.29);
      mesh(forearm, longSleeve ? armTop : skin, elbow, 0, -.13, 0, 1, 1, 1);
      if (longSleeve) mesh(cyl, skin, elbow, 0, -.255, 0, .034, .03, .034);
      const hand = mesh(ball, skin, elbow, 0, -.3, .004, .036, .058, .024);
      mesh(ball, skin, elbow, s * -.022, -.275, .02, .012, .028, .012);
      return { shoulder, elbow, hand };
    });
    if (look.basket) {
      const basketPivot = pivot(arms[1].elbow, 0, -.32, .05);
      const red = plain("#c0392b", .5);
      mesh(box, red, basketPivot, 0, -.13, .04, .34, .17, .22);
      mesh(box, plain("#e9e0cc", .8), basketPivot, 0, -.05, .04, .3, .03, .18);
      mesh(box, red, basketPivot, 0, .0, .04, .02, .16, .02);
    }

    group.scale.setScalar(look.height);
    scene.add(group);
    return {
      group, hips, spine, head: headPivot, legs, arms, look,
      seed: rand() * 10,
      update(phase, amount, time, mode = "walk") {
        const a = amount;
        const sw = Math.sin(phase);
        const cw = Math.cos(phase);
        legs.forEach((leg, i) => {
          const sgn = i === 0 ? -1 : 1;
          const c = i === 0 ? cw : -cw;
          leg.hip.rotation.x = sgn * sw * .48 * a;
          leg.knee.rotation.x = a * (.08 + .75 * Math.max(0, c));
          leg.ankle.rotation.x = -(leg.hip.rotation.x + leg.knee.rotation.x) * .75;
        });
        hips.position.y = .96 - .022 * a * Math.abs(sw);
        hips.position.x = .012 * a * sw;
        hips.rotation.y = sw * .06 * a;
        const breathe = Math.sin(time * 1.7 + this.seed) * .012;
        spine.rotation.y = -sw * .09 * a;
        spine.rotation.x = .035 * a + breathe * (1 - a);
        spine.scale.set(1, 1 + breathe * .3 * (1 - a), 1);
        if (mode === "work") {
          // Kassir: mahsulotni skanerlaydi
          const k = Math.sin(time * 2.6 + this.seed);
          arms[0].shoulder.rotation.x = -.55 + .1 * k;
          arms[0].elbow.rotation.x = -.85;
          arms[1].shoulder.rotation.x = -.7 - .18 * k;
          arms[1].shoulder.rotation.z = .25 + .15 * k;
          arms[1].elbow.rotation.x = -.7;
          headPivot.rotation.x = .3;
          headPivot.rotation.y = Math.sin(time * .5 + this.seed) * .25;
          return;
        }
        arms.forEach((arm, i) => {
          const sgn = i === 0 ? 1 : -1;
          if (i === 1 && look.basket) {
            arm.shoulder.rotation.x = .06 + .04 * sw * a;
            arm.elbow.rotation.x = -.18;
            return;
          }
          arm.shoulder.rotation.x = sgn * sw * .38 * a + breathe;
          arm.elbow.rotation.x = -(.12 + .32 * Math.max(0, -sgn * sw)) * a - .08;
        });
        headPivot.rotation.x = -spine.rotation.x * .6;
        headPivot.rotation.y = -spine.rotation.y * .8 + Math.sin(time * .35 + this.seed * 3) * .35 * (1 - a);
      },
    };
  }

  return { make };
}
