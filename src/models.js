// Tayyor .glb odam modellari (three.js namunalari, Mixamo skeleti).
// Michelle: xaridor ayollar. Xbot: faqat "idle" va "walk" animatsiyalari manbasi. Soldier: qo‘riqchi.
import * as THREE from "three/webgpu";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import * as SkeletonUtils from "three/addons/utils/SkeletonUtils.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";

const BASE = `${import.meta.env.BASE_URL}models/`;
// Xbot animatsiyasini boshqa skeletga (Michelle, erkak avatar) ko‘chirish (retarget).
// Erkak avatarda suyak nomlari "mixamorig" prefiksisiz: "Hips", "Spine" ...
// Ikki skeletda suyak nomlari bir xil, lekin suyaklarning lokal o‘qlari har xil,
// shuning uchun har bir kadrda dunyo fazosidagi "tinch holatdan farq"ni hisoblaymiz:
//   Gm = (Gx · Wx⁻¹) · Wm,   Qm = Gm(ota)⁻¹ · Gm
// Nishon skeletining qo‘l-oyoqlarini manba tinch pozasiga (T-poza) moslash.
// Aks holda A-pozadagi avatarda qo‘llar noto‘g‘ri burchakda harakatlanadi.
const LIMB = /(Shoulder|Arm|ForeArm|Hand|UpLeg|Leg|Foot)$/;
function alignRest(order, src, dst) {
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), d = new THREE.Vector3();
  const q = new THREE.Quaternion(), w = new THREE.Quaternion(), pw = new THREE.Quaternion();
  for (const bone of order) {
    if (!LIMB.test(bone.name)) continue;
    const target = dst.get(bone.name);
    const kids = bone.children.filter((o) => o.isBone && dst.has(o.name));
    const child = kids.find((o) => /Middle1$/.test(o.name)) || kids[0];
    if (!target || !child) continue;
    const targetChild = dst.get(child.name);
    bone.getWorldPosition(a); child.getWorldPosition(b);
    target.getWorldPosition(c); targetChild.getWorldPosition(d);
    const from = d.sub(c).normalize();
    const to = b.sub(a).normalize();
    if (from.lengthSq() < .5 || to.lengthSq() < .5) continue;
    q.setFromUnitVectors(from, to);
    rotateWorld(target, q);

    // Twist: suyak o‘qi atrofidagi aylanishni kaft (qo‘l) yoki tovon (oyoq) yo‘nalishi bo‘yicha moslash
    const ref = twistRef(bone.name);
    if (!ref) continue;
    const s0 = src.get(ref[0]), s1 = src.get(ref[1]), t0 = dst.get(ref[0]), t1 = dst.get(ref[1]);
    if (!s0 || !s1 || !t0 || !t1) continue;
    const vs = s1.getWorldPosition(new THREE.Vector3()).sub(s0.getWorldPosition(new THREE.Vector3()));
    const vt = t1.getWorldPosition(new THREE.Vector3()).sub(t0.getWorldPosition(new THREE.Vector3()));
    vs.addScaledVector(to, -vs.dot(to)).normalize();
    vt.addScaledVector(to, -vt.dot(to)).normalize();
    if (vs.lengthSq() < .5 || vt.lengthSq() < .5) continue;
    const angle = Math.atan2(c.crossVectors(vt, vs).dot(to), vt.dot(vs));
    rotateWorld(target, q.setFromAxisAngle(to, angle));
  }

  function rotateWorld(target, rotation) {
    target.getWorldQuaternion(w);
    target.parent.getWorldQuaternion(pw);
    target.quaternion.copy(pw.invert().multiply(rotation.clone().multiply(w)));
    target.updateMatrixWorld(true);
  }
}

// Twist uchun mos yo‘nalish: qo‘lda kaft eni (jimjiloq -> ko‘rsatkich), oyoqda tovon -> barmoq
function twistRef(name) {
  let m = name.match(/^(.*)(ForeArm|Arm|Hand)$/);
  if (m) return [`${m[1]}HandPinky1`, `${m[1]}HandIndex1`];
  m = name.match(/^(.*)(UpLeg|Leg)$/);
  if (m) return [`${m[1]}Foot`, `${m[1]}ToeBase`];
  return null;
}

function retarget(clip, sourceScene, targetScene) {
  sourceScene.updateMatrixWorld(true);
  targetScene.updateMatrixWorld(true);
  const bonesOf = (scene) => {
    const map = new Map();
    scene.traverse((o) => { if (o.isBone) map.set(o.name, o); });
    return map;
  };
  const src = bonesOf(sourceScene);
  const dstRaw = bonesOf(targetScene);
  const plain = (name) => name.replace(/^mixamorig:?/, "");
  const dst = { get: (name) => dstRaw.get(name) || dstRaw.get(plain(name)), has: (name) => Boolean(dstRaw.get(name) || dstRaw.get(plain(name))) };
  const worldQ = (o) => o.getWorldQuaternion(new THREE.Quaternion());

  // Manba suyaklari ierarxiya tartibida (ota doim boladan oldin)
  const srcHips = [...src.values()].find((b) => /Hips$/.test(b.name));
  const dstHips = dst.get(srcHips.name);
  const order = [];
  srcHips.traverse((o) => { if (o.isBone) order.push(o); });

  alignRest(order, src, dst);
  targetScene.updateMatrixWorld(true);
  const rest = new Map(order.map((bone) => {
    const target = dst.get(bone.name);
    return [bone.name, { wx: worldQ(bone), wxInv: worldQ(bone).invert(), wm: target ? worldQ(target) : null, local: bone.quaternion.clone() }];
  }));
  const srcRootQ = worldQ(srcHips.parent);
  const dstRootQ = worldQ(dstHips.parent);

  const interp = new Map();
  let hipsPos = null;
  for (const track of clip.tracks) {
    const dot = track.name.lastIndexOf(".");
    const name = track.name.slice(0, dot);
    const prop = track.name.slice(dot + 1);
    if (prop === "quaternion") interp.set(name, track.createInterpolant());
    if (prop === "position" && name === srcHips.name) hipsPos = track;
  }
  const times = clip.tracks.find((t) => t.name === `${srcHips.name}.quaternion`).times;

  const out = new Map(order.filter((b) => dst.has(b.name)).map((b) => [b.name, new Float32Array(times.length * 4)]));
  const gx = new Map();
  const gm = new Map();
  const local = new THREE.Quaternion();
  times.forEach((time, k) => {
    for (const bone of order) {
      const r = rest.get(bone.name);
      const it = interp.get(bone.name);
      if (it) local.fromArray(it.evaluate(time)); else local.copy(r.local);
      const parentX = bone === srcHips ? srcRootQ : gx.get(bone.parent.name);
      const worldX = parentX.clone().multiply(local);
      gx.set(bone.name, worldX);
      if (!r.wm) continue;
      const target = dst.get(bone.name);
      const worldM = worldX.clone().multiply(r.wxInv).multiply(r.wm);
      gm.set(target.name, worldM);
      const parentM = target === dstHips ? dstRootQ : (gm.get(target.parent.name) || worldQ(target.parent));
      parentM.clone().invert().multiply(worldM).toArray(out.get(bone.name), k * 4);
    }
  });

  const tracks = [...out].map(([name, values]) => new THREE.QuaternionKeyframeTrack(`${dst.get(name).name}.quaternion`, times, values));

  if (hipsPos) {
    // Joyida yurish: faqat vertikal tebranish olinadi va Michelle o‘lchamiga moslanadi
    const srcY = srcHips.getWorldPosition(new THREE.Vector3()).y;
    const dstY = dstHips.getWorldPosition(new THREE.Vector3()).y;
    const srcScale = srcHips.parent.getWorldScale(new THREE.Vector3()).y;
    const dstScale = dstHips.parent.getWorldScale(new THREE.Vector3()).y;
    const rootInv = dstRootQ.clone().invert();
    const values = new Float32Array(hipsPos.times.length * 3);
    const v = new THREE.Vector3();
    for (let i = 0; i < hipsPos.times.length; i++) {
      const dy = (hipsPos.values[i * 3 + 1] - srcHips.position.y) * srcScale * (dstY / srcY) / dstScale;
      v.set(0, dy, 0).applyQuaternion(rootInv).add(dstHips.position).toArray(values, i * 3);
    }
    tracks.push(new THREE.VectorKeyframeTrack(`${dstHips.name}.position`, hipsPos.times, values));
  }
  return new THREE.AnimationClip(clip.name, clip.duration, tracks);
}

// Teksturadagi sariq kiyimni boshqa rangga bo‘yash
function recolor(image, hue, sat = 1, light = 0) {
  const canvas = document.createElement("canvas");
  canvas.width = image.width;
  canvas.height = image.height;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  ctx.drawImage(image, 0, 0);
  const data = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const px = data.data;
  const color = new THREE.Color();
  const hsl = {};
  const eyeRows = canvas.height * .13;
  for (let i = 0; i < px.length; i += 4) {
    color.setRGB(px[i] / 255, px[i + 1] / 255, px[i + 2] / 255);
    color.getHSL(hsl);
    if ((i / 4) / canvas.width < eyeRows && (hsl.h < .04 || hsl.h > .95) && hsl.s > .4) {
      // Qizil "ko‘zlar" -> tabiiy to‘q jigarrang ko‘z
      color.setHSL(.07, .45, Math.min(.2, hsl.l * .35));
      px[i] = color.r * 255; px[i + 1] = color.g * 255; px[i + 2] = color.b * 255;
    } else if (hsl.h > .1 && hsl.h < .19 && hsl.s > .45 && hsl.l > .3) {
      color.setHSL(hue, Math.min(1, hsl.s * sat), THREE.MathUtils.clamp(hsl.l + light, .05, .9));
      px[i] = color.r * 255; px[i + 1] = color.g * 255; px[i + 2] = color.b * 255;
    }
  }
  ctx.putImageData(data, 0, 0);
  const texture = new THREE.CanvasTexture(canvas);
  texture.flipY = false;
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

// Erkaklar kiyimi: [ko‘ylak/kurtka rangi, shim rangi]
const MEN_OUTFITS = [
  ["#3c5a8a", "#2b2f36"], ["#e9e6df", "#3a4150"], ["#6f7d5a", "#4a3f33"], ["#7a2f36", "#24262b"],
  ["#9aa3ad", "#33363c"], ["#c9b48a", "#5b4a3a"], ["#2f6f6a", "#2c3138"], ["#5b4a7a", "#3b3f46"],
];
const CASHIER_OUTFIT = ["#2f8a4f", "#1f2a36"];

const OUTFITS = [
  [.58, .7, -.18], [.0, .85, -.12], [.38, .55, -.22], [.72, .6, -.2], [.08, .3, -.3],
  [.53, .35, -.05], [.95, .7, -.15], [.12, .05, -.38], [.14, 1, 0],
];

export async function loadPeopleModels({ shadows = false } = {}) {
  // Modellar meshopt bilan siqilgan, teksturalar WebP (yuklanish ~4 baravar yengil)
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  const [michelle, xbot, soldier, man] = await Promise.all(["Michelle", "Xbot", "Soldier", "Man"].map((name) => loader.loadAsync(`${BASE}${name}.glb`)));
  const clips = {
    idle: retarget(xbot.animations.find((a) => a.name === "idle"), xbot.scene, michelle.scene),
    walk: retarget(xbot.animations.find((a) => a.name === "walk"), xbot.scene, michelle.scene),
  };
  const manClips = {
    idle: retarget(xbot.animations.find((a) => a.name === "idle"), xbot.scene, man.scene),
    walk: retarget(xbot.animations.find((a) => a.name === "walk"), xbot.scene, man.scene),
  };
  // Shlyapa o‘rniga qisqa soch: Head suyagiga yarim sfera
  const head = man.scene.getObjectByName("Head");
  const hairGeo = new THREE.SphereGeometry(.102, 24, 14, 0, Math.PI * 2, 0, Math.PI * .62);
  const hairMats = ["#1c1512", "#2b1d14", "#3a2a1e", "#55504a"].map((color) => new THREE.MeshStandardMaterial({ color, roughness: .95, name: "Hair" }));
  if (head) {
    const hair = new THREE.Mesh(hairGeo, hairMats[0]);
    hair.name = "HairCap";
    // Soch cheti peshonada baland, ensada past bo‘lishi uchun orqaga qiyalatiladi
    hair.position.set(0, .104, .006);
    hair.scale.set(.92, .92, 1.03);
    hair.rotation.x = -.48;
    head.add(hair);
  }
  // Kovboy shlyapasi do‘konga mos emas: olib tashlaymiz
  man.scene.traverse((o) => { if (o.isMesh && /Headwear/i.test(o.material?.name || "")) o.visible = false; });
  const manMats = {};
  man.scene.traverse((o) => { if (o.isMesh) manMats[o.material.name] = o.material; });
  const manOutfit = ([top, bottom]) => {
    const t = manMats.Wolf3D_Outfit_Top.clone();
    t.color.set(top).multiplyScalar(1.6);
    const b = manMats.Wolf3D_Outfit_Bottom.clone();
    b.color.set(bottom).multiplyScalar(1.6);
    return { Wolf3D_Outfit_Top: t, Wolf3D_Outfit_Bottom: b };
  };
  const menOutfits = MEN_OUTFITS.map(manOutfit);
  const cashierOutfit = manOutfit(CASHIER_OUTFIT);
  let manIndex = 0;
  const guardClips = { idle: soldier.animations.find((a) => a.name === "Idle") };

  const sourceMat = (() => { let m; michelle.scene.traverse((o) => { if (o.isMesh) m = o.material; }); return m; })();
  const outfits = OUTFITS.map(([h, s, l]) => {
    const material = sourceMat.clone();
    material.map = recolor(sourceMat.map.image, h, s, l);
    return material;
  });
  let outfitIndex = 0;

  function prepare(root, height) {
    // Ko‘rinmas qismlar (shlyapa) balandlikni buzmasligi uchun olib tashlanadi
    const hidden = [];
    root.traverse((o) => { if (o.isMesh && !o.visible) hidden.push(o); });
    hidden.forEach((o) => o.removeFromParent());
    root.traverse((o) => {
      if (o.isMesh) {
        o.castShadow = shadows;
        o.receiveShadow = false;
        o.frustumCulled = false;
      }
    });
    const holder = new THREE.Group();
    holder.add(root);
    root.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(root);
    const size = box.max.y - box.min.y || 1.7;
    root.scale.multiplyScalar(height / size);
    root.position.y -= box.min.y * height / size;
    return holder;
  }

  function animated(root, sourceClips) {
    const mixer = new THREE.AnimationMixer(root);
    const actions = {};
    for (const [name, clip] of Object.entries(sourceClips)) {
      actions[name] = mixer.clipAction(clip);
      actions[name].play();
    }
    return { mixer, actions };
  }

  // Yurish/turish animatsiyali odam
  function walker(root, sourceClips, rand, height) {
    const group = prepare(root, height);
    const { mixer, actions } = animated(root, sourceClips);
    actions.walk.time = rand() * sourceClips.walk.duration;
    actions.idle.time = rand() * sourceClips.idle.duration;
    let last = null;
    return {
      group,
      realistic: true,
      seed: rand() * 10,
      update(phase, amount, time, mode, speed = 1.2) {
        const dt = last === null ? 0 : Math.min(.1, Math.max(0, time - last));
        last = time;
        actions.walk.setEffectiveWeight(amount);
        actions.idle.setEffectiveWeight(1 - amount);
        actions.walk.timeScale = speed / 1.25;
        mixer.update(dt);
      },
    };
  }
  function manRoot(outfit) {
    const root = SkeletonUtils.clone(man.scene);
    root.traverse((o) => { if (o.isMesh && outfit[o.material.name]) o.material = outfit[o.material.name]; });
    const hair = root.getObjectByName("HairCap");
    if (hair) hair.material = hairMats[Math.floor(Math.random() * hairMats.length)];
    return root;
  }

  return {
    man(rand) {
      return walker(manRoot(menOutfits[manIndex++ % menOutfits.length]), manClips, rand, 1.72 + rand() * .12);
    },
    cashier(rand) {
      return walker(manRoot(cashierOutfit), manClips, rand, 1.76);
    },
    shopper(rand) {
      const root = SkeletonUtils.clone(michelle.scene);
      const material = outfits[outfitIndex++ % outfits.length];
      root.traverse((o) => { if (o.isMesh) o.material = material; });
      const group = prepare(root, 1.6 + rand() * .1);
      const { mixer, actions } = animated(root, clips);
      actions.walk.time = rand() * clips.walk.duration;
      actions.idle.time = rand() * clips.idle.duration;
      let last = null;
      return {
        group,
        realistic: true,
        update(phase, amount, time, mode, speed = 1.2) {
          const dt = last === null ? 0 : Math.min(.1, Math.max(0, time - last));
          last = time;
          actions.walk.setEffectiveWeight(amount);
          actions.idle.setEffectiveWeight(1 - amount);
          actions.walk.timeScale = speed / 1.25;
          mixer.update(dt);
        },
      };
    },
    guard() {
      const root = SkeletonUtils.clone(soldier.scene);
      const group = prepare(root, 1.8);
      const { mixer } = animated(root, guardClips);
      let last = null;
      return {
        group,
        update(time) {
          const dt = last === null ? 0 : Math.min(.1, time - last);
          last = time;
          mixer.update(dt);
        },
      };
    },
  };
}
