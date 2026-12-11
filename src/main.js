import "./style.css";
import { departments, products, productById, formatPrice } from "./catalog.js";
import { LANGS, LANG_NAMES, getLang, setLang, t } from "./i18n.js";
import { AUTHOR } from "./author.js";

const icons = {
  arrow: '<path d="M4 12h15m-6-6 6 6-6 6"/>',
  basket: '<path d="M3 10h18l-2.5 9h-13L3 10Zm4 0 3-6m7 6-3-6m-5 9 1 3m5-3-1 3"/>',
  help: '<circle cx="12" cy="12" r="9"/><path d="M9.8 9a2.3 2.3 0 0 1 4.4.7c0 1.6-2.2 1.9-2.2 3.5m0 3h.01"/>',
  search: '<circle cx="10.7" cy="10.7" r="5.9"/><path d="m15 15 4.5 4.5"/>',
  pin: '<path d="M19 10c0 5-7 10-7 10S5 15 5 10a7 7 0 1 1 14 0Z"/><circle cx="12" cy="10" r="2.2"/>',
  cube: '<path d="m12 3 8 4.5v9L12 21l-8-4.5v-9L12 3Zm0 9 8-4.5M12 12 4 7.5m8 4.5v9"/>',
  map: '<path d="m3 6 6-2 6 2 6-2v14l-6 2-6-2-6 2V6Zm6-2v14m6-12v14"/>',
  mouse: '<rect x="6" y="3" width="12" height="18" rx="6"/><path d="M12 7v3"/>',
  close: '<path d="m6 6 12 12M18 6 6 18"/>',
  gear: '<circle cx="12" cy="12" r="3"/><path d="M19 12a7 7 0 0 0-.1-1.2l2-1.5-2-3.4-2.3.9a7 7 0 0 0-2-1.2L14.2 3h-4l-.4 2.6a7 7 0 0 0-2 1.2l-2.4-.9-2 3.4 2 1.5a7 7 0 0 0 0 2.4l-2 1.5 2 3.4 2.4-.9a7 7 0 0 0 2 1.2l.4 2.6h4l.4-2.6a7 7 0 0 0 2-1.2l2.3.9 2-3.4-2-1.5c.1-.4.1-.8.1-1.2Z"/>',
  trolley: '<path d="M3 4h2.5l2.2 10.5h10.6L20.5 7H7"/><circle cx="9" cy="19" r="1.6"/><circle cx="17" cy="19" r="1.6"/>',
  card: '<rect x="3" y="6" width="18" height="13" rx="2"/><path d="M3 10h18M7 15h4"/>',
  cash: '<rect x="2.5" y="6.5" width="19" height="11" rx="1.5"/><circle cx="12" cy="12" r="2.6"/><path d="M6 9.5v5m12-5v5"/>',
  qr: '<path d="M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h2v2h-2zM18 18h2v2h-2zM14 18h2M18 14h2"/>',
  check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M4.6 4.6l1.4 1.4M18 18l1.4 1.4M2.5 12h2M19.5 12h2M4.6 19.4 6 18M18 6l1.4-1.4"/>',
  sunset: '<path d="M4 18h16M7 14.5a5 5 0 0 1 10 0M12 4v4M5 9l1.6 1.2M19 9l-1.6 1.2M8 21h8"/>',
  moon: '<path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5Z"/>',
};
const svg = (name) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[name]}</svg>`;
const $ = (id) => document.getElementById(id);
const esc = (text) => String(text).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const store = {
  get(key, fallback) { try { return localStorage.getItem(key) ?? fallback; } catch { return fallback; } },
  set(key, value) { try { localStorage.setItem(key, value); } catch { /* xotira mavjud emas */ } },
  remove(key) { try { localStorage.removeItem(key); } catch { /* xotira mavjud emas */ } },
};
const name = (item) => item.name[getLang()] || item.name.uz;
const price = (value) => formatPrice(value, getLang());
const coarse = matchMedia("(pointer: coarse)").matches;

const canvas = $("world");
const dialog = $("panel");
const body = $("panel-body");
const keys = new Set();
const movement = { ArrowUp: "KeyW", ArrowDown: "KeyS", ArrowLeft: "KeyA", ArrowRight: "KeyD", KeyW: "KeyW", KeyA: "KeyA", KeyS: "KeyS", KeyD: "KeyD" };
const basketKey = "havas3d-basket-v2";
let basket = {};
try {
  const saved = JSON.parse(store.get(basketKey, "{}"));
  basket = Object.fromEntries(products.flatMap(({ id }) => Number.isInteger(saved?.[id]) && saved[id] > 0 ? [[id, Math.min(99, saved[id])]] : []));
} catch { basket = {}; }
let quality = store.get("havas3d-quality", coarse ? "low" : "med");
let sound = store.get("havas3d-sound", "on") === "on";
let timeMode = store.get("havas3d-time", "auto");
const TIME_VALUES = { day: 0, sunset: .5, night: 1 };
function timeValue(m = timeMode) {
  if (m !== "auto") return TIME_VALUES[m] ?? 0;
  const h = new Date().getHours() + new Date().getMinutes() / 60;
  return h >= 7 && h < 17 ? 0 : h >= 17 && h < 19.5 ? .5 : 1;
}
function timeKey(value = timeValue()) { return value === 0 ? "day" : value === .5 ? "sunset" : "night"; }
const TIME_LABEL = { auto: "tAuto", day: "tDay", sunset: "tSunset", night: "tNight" };
function setTimeMode(m, announce = false) {
  timeMode = m;
  store.set("havas3d-time", m);
  world?.setTime(timeValue());
  updateTimeButton();
  if (announce) notify(`${t("timeOfDay")}: ${t(TIME_LABEL[m])}`);
}
function updateTimeButton() {
  const k = timeKey();
  document.getElementById("time-icon").innerHTML = svg(k === "day" ? "sun" : k === "sunset" ? "sunset" : "moon");
  document.getElementById("time").setAttribute("aria-label", `${t("timeOfDay")}: ${t(TIME_LABEL[timeMode])}`);
  document.getElementById("time").title = `${t("timeOfDay")} (N)`;
}
function cycleTime() {
  const order = ["day", "sunset", "night"];
  setTimeMode(order[(order.indexOf(timeKey()) + 1) % order.length], true);
}
let world;
let started = false;
let currentTarget;
let previousFocus;
let toastTimer;
let checkoutState = null; // { paid, index }
let run = false;
const stick = { x: 0, y: 0, id: null };

// --- Tovush -----------------------------------------------------------------
let audio;
function tone(freq, duration = .09, type = "sine", gain = .07, delay = 0) {
  if (!sound) return;
  try {
    audio ??= new AudioContext();
    const start = audio.currentTime + delay;
    const osc = audio.createOscillator();
    const amp = audio.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    amp.gain.setValueAtTime(0, start);
    amp.gain.linearRampToValueAtTime(gain, start + .01);
    amp.gain.exponentialRampToValueAtTime(.0001, start + duration);
    osc.connect(amp).connect(audio.destination);
    osc.start(start);
    osc.stop(start + duration + .02);
  } catch { /* tovush ixtiyoriy */ }
}
const beep = () => tone(1760, .11, "square", .035);
const chime = () => { tone(784, .35, "sine", .05); tone(1046, .45, "sine", .04, .16); };
const pop = () => tone(520, .08, "triangle", .06);

// --- Matnlar ------------------------------------------------------------------
document.querySelectorAll("[data-icon]").forEach((el) => { el.innerHTML = svg(el.dataset.icon); });
// --- Dasturchi kartasi ----------------------------------------------------------
const AUTHOR_ICONS = {
  tg: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M21.4 4.2 2.9 11.3c-1.3.5-1.2 1.2-.2 1.5l4.7 1.5 1.8 5.6c.2.6.4.8.8.8.4 0 .6-.2.9-.5l2.3-2.2 4.7 3.5c.9.5 1.5.2 1.7-.8l3.1-14.6c.3-1.3-.5-1.9-1.3-1.5ZM9.6 14.3l8.9-5.6c.4-.3.8-.1.5.2l-7.6 6.9-.3 3.2-1.5-4.7Z"/></svg>',
  ig: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4.2"/><circle cx="17.4" cy="6.6" r="1.1" fill="currentColor" stroke="none"/></svg>',
  ph: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 3.5h3.2l1.6 4.2-2 1.3a11 11 0 0 0 7.2 7.2l1.3-2 4.2 1.6V19a2 2 0 0 1-2 2A16.5 16.5 0 0 1 3 5.5a2 2 0 0 1 2-2Z"/></svg>',
};
function renderAuthor() {
  $("author-name").textContent = AUTHOR.name;
  const handle = (value) => String(value || "").trim().replace(/^@/, "").replace(/^https?:\/\/(www\.)?(t\.me|instagram\.com)\//, "").replace(/\/$/, "");
  const links = [];
  const tg = handle(AUTHOR.telegram);
  if (tg) links.push(["tg", "Telegram", `@${tg}`, `https://t.me/${encodeURIComponent(tg)}`]);
  const ig = handle(AUTHOR.instagram);
  if (ig) links.push(["ig", "Instagram", `@${ig}`, `https://instagram.com/${encodeURIComponent(ig)}`]);
  const phone = String(AUTHOR.phone || "").trim();
  if (phone) links.push(["ph", t("authorPhone"), phone, `tel:${phone.replace(/[^\d+]/g, "")}`]);
  $("author-links").innerHTML = links.map(([kind, label, value, href]) => `<li class="${kind}"><a href="${href}"${kind === "ph" ? "" : ' target="_blank" rel="noopener"'}><i class="ico">${AUTHOR_ICONS[kind]}</i><span><small>${esc(label)}</small><b>${esc(value)}</b></span></a></li>`).join("");
}

function applyTexts() {
  renderAuthor();
  document.querySelectorAll("[data-i18n]").forEach((el) => { el.textContent = t(el.dataset.i18n); });
  document.querySelectorAll("[data-i18n-html]").forEach((el) => { el.innerHTML = t(el.dataset.i18nHtml); });
  $("note-products").textContent = t("noteProducts", { n: products.length });
  $("start-label").textContent = worldFailed ? t("openCatalog") : world ? t("start") : t("loading");
  $("langs").innerHTML = LANGS.map((code) => `<button type="button" class="lang${code === getLang() ? " active" : ""}" data-lang="${code}" aria-pressed="${code === getLang()}">${code.toUpperCase()}</button>`).join("");
  $("backend").textContent = world ? t("renderer", { name: world.backend }) : "";
  for (const id of ["help", "settings", "catalog"]) $(id).setAttribute("aria-label", t(id));
  updateTimeButton();
  updateBasket();
  lastZone = "";
}
$("langs").addEventListener("click", (event) => {
  let code = event.target.closest("[data-lang]")?.dataset.lang;
  if (!code) return;
  if (code === getLang()) code = LANGS[(LANGS.indexOf(code) + 1) % LANGS.length];
  setLang(code);
  applyTexts();
  pop();
});

function notify(message) {
  const toast = $("toast");
  toast.textContent = message;
  toast.classList.add("active");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove("active"), 2600);
}

// --- Savat --------------------------------------------------------------------
const count = () => Object.values(basket).reduce((sum, qty) => sum + qty, 0);
const total = () => products.reduce((sum, item) => sum + item.price * (basket[item.id] || 0), 0);
function updateBasket() {
  $("cart-count").textContent = count();
  $("cart").setAttribute("aria-label", `${t("cart")}, ${t("items", { n: count() })}`);
  const ids = Object.entries(basket).flatMap(([id, qty]) => Array(qty).fill(id)).slice(0, 36);
  world?.setTrolleyItems(ids);
}
function saveBasket() {
  if (Object.keys(basket).length) store.set(basketKey, JSON.stringify(basket));
  else store.remove(basketKey);
  updateBasket();
}
function changeQuantity(item, delta) {
  const before = basket[item.id] || 0;
  const qty = Math.min(99, Math.max(0, before + delta));
  // Javondagi qadoqlar ham shuncha kamayadi (yoki qaytariladi)
  world?.takeStock(item.id, qty - before);
  if (qty > 0) basket[item.id] = qty;
  else delete basket[item.id];
  saveBasket();
}

// --- Oynalar ------------------------------------------------------------------
function openPanel(title, content, className = "") {
  keys.clear();
  $("panel-title").textContent = title;
  body.innerHTML = content;
  dialog.className = className;
  if (!dialog.open) {
    previousFocus = document.activeElement;
    dialog.showModal();
  }
  dialog.scrollTop = 0;
  $("close").setAttribute("aria-label", t("cancel"));
  $("close").focus();
}

function packArt(item, size = "") {
  if (item.photo) return `<img class="photo ${size}" src="${item.photo}" alt="" loading="lazy" decoding="async">`;
  return `<div class="pack ${size} kind-${item.kind}" style="--c:${item.color}" aria-hidden="true"><span>${esc(item.mark)}</span><small>${esc(item.unit)}</small></div>`;
}

function showProduct(item) {
  const dept = departments.find((d) => d.id === item.dept);
  const qty = basket[item.id] || 0;
  openPanel(name(item), `
    <div class="product-hero" style="--c:${item.color}">${packArt(item, "big")}</div>
    <p class="product-dept">${esc(dept.name[getLang()])}</p>
    ${item.off ? `<p class="photo-credit">${t("photoCredit")} <a href="https://world.openfoodfacts.org/product/${item.off}" target="_blank" rel="noopener">Open Food Facts</a> · CC BY-SA</p>` : ""}
    ${item.commons ? `<p class="photo-credit">${t("photoCredit")} ${esc(item.commons.author)} · <a href="${item.commons.page}" target="_blank" rel="noopener">Wikimedia Commons</a> · ${esc(item.commons.license)}</p>` : ""}
    <div class="product-details"><span>${esc(item.unit)}</span><strong>${price(item.price)}</strong></div>
    <p class="product-qty" id="product-qty">${qty ? t("inCart", { n: qty }) : ""}</p>
    <button class="primary wide" id="add-item" type="button"${qty >= 99 ? " disabled" : ""}>${qty >= 99 ? t("inCartMax") : t("addToCart")} ${svg("basket")}</button>`);
  $("add-item").onclick = () => {
    changeQuantity(item, 1);
    dialog.close();
    pop();
    notify(t("added", { name: name(item) }) + (world && started && !world.hasTrolley() && count() === 1 ? ` · ${t("trolleyHint")}` : ""));
  };
}

function showCatalog(deptFilter = "all") {
  openPanel(t("catalogTitle"), `
    <label for="search-input" class="sr">${t("searchLabel")}</label>
    <input class="search" id="search-input" type="search" placeholder="${esc(t("searchPh"))}" autocomplete="off">
    <div class="chips" id="chips">${[{ id: "all", name: { [getLang()]: t("all") } }, ...departments].map((d) =>
      `<button type="button" class="chip${d.id === deptFilter ? " active" : ""}" data-dept="${d.id}">${esc(d.name[getLang()] || d.name.uz)}</button>`).join("")}</div>
    <ul class="catalog-grid" id="catalog-list"></ul><p id="empty-search" hidden>${t("notFound")}</p>`, "wide");
  const search = $("search-input");
  const list = $("catalog-list");
  let dept = deptFilter;
  const norm = (s) => s.toLowerCase().replace(/[‘’ʻ'`]/g, "");
  function filter() {
    const query = norm(search.value.trim());
    const matches = products.filter((item) => (dept === "all" || item.dept === dept) &&
      (!query || Object.values(item.name).some((n) => norm(n).includes(query))));
    list.innerHTML = matches.map((item) => `
      <li><button type="button" class="card" data-product="${item.id}" aria-label="${esc(t("view", { name: name(item) }))}">
        ${packArt(item)}<strong>${esc(name(item))}</strong><small>${esc(item.unit)}</small><b>${price(item.price)}</b>
        ${basket[item.id] ? `<i class="badge">${basket[item.id]}</i>` : ""}
      </button></li>`).join("");
    $("empty-search").hidden = matches.length > 0;
  }
  search.addEventListener("input", filter);
  $("chips").addEventListener("click", (event) => {
    const chip = event.target.closest("[data-dept]");
    if (!chip) return;
    dept = chip.dataset.dept;
    $("chips").querySelectorAll(".chip").forEach((c) => c.classList.toggle("active", c === chip));
    filter();
  });
  list.addEventListener("click", (event) => {
    const id = event.target.closest("[data-product]")?.dataset.product;
    if (id) showProduct(productById.get(id));
  });
  filter();
  if (!coarse) search.focus();
}

function showBasket() {
  openPanel(t("basketTitle"), `
    <div id="basket-items"></div>
    <div class="dialog-actions">
      <button class="primary" id="go-checkout" type="button">${t("toCheckout")} ${svg("arrow")}</button>
      <button class="primary secondary" id="browse" type="button">${t("catalog")}</button>
    </div>`);
  const items = $("basket-items");
  const go = $("go-checkout");
  function render(focusId, focusDelta) {
    const selected = products.filter(({ id }) => basket[id]);
    go.disabled = selected.length === 0;
    items.innerHTML = selected.length ? `
      <ul class="basket-list">${selected.map((item) => `
        <li>${packArt(item, "mini")}<div class="grow"><strong>${esc(name(item))}</strong><small>${esc(item.unit)} · ${price(item.price * basket[item.id])}</small></div>
        <div class="stepper">
          <button class="icon-button" type="button" data-item="${item.id}" data-delta="-1" aria-label="${esc(t("dec", { name: name(item) }))}">−</button>
          <span>${basket[item.id]}</span>
          <button class="icon-button" type="button" data-item="${item.id}" data-delta="1" aria-label="${esc(t("inc", { name: name(item) }))}"${basket[item.id] === 99 ? " disabled" : ""}>+</button>
        </div></li>`).join("")}</ul>
      <div class="total"><span>${t("total")}</span><strong>${price(total())}</strong></div>`
      : `<p class="empty">${t("basketEmpty")}</p>`;
    if (focusId) {
      const buttons = [...items.querySelectorAll("button")].filter((b) => !b.disabled);
      (buttons.find((b) => b.dataset.item === focusId && b.dataset.delta === focusDelta) || buttons[0] || $("browse")).focus();
    }
  }
  items.addEventListener("click", (event) => {
    const button = event.target.closest("[data-delta]");
    if (!button) return;
    changeQuantity(productById.get(button.dataset.item), Number(button.dataset.delta));
    render(button.dataset.item, button.dataset.delta);
  });
  go.onclick = () => {
    dialog.close();
    startCheckout(world && started ? (world.nearCheckout() >= 0 ? world.nearCheckout() : 0) : -1);
  };
  $("browse").onclick = () => showCatalog();
  render();
}

function showHelp() {
  openPanel(t("help"), `
    <dl class="help-list">
      <dt>${t("walk")}</dt><dd>${t("helpWalk")}</dd>
      <dt>${t("look")}</dt><dd>${t("helpLook")}</dd>
      <dt>${t("take")}</dt><dd>${t("helpTake")}</dd>
      <dt>${t("trolley")}</dt><dd>${t("helpTrolley")}</dd>
      <dt>${t("pay")}</dt><dd>${t("helpPay")}</dd>
      <dt>${t("catalog")}</dt><dd>${t("helpKeys")}</dd>
    </dl>
    <button class="primary wide" id="close-help" type="button">${t("backToStore")}</button>`);
  $("close-help").onclick = () => dialog.close();
}

function showSettings() {
  const seg = (group, options, current) => `<div class="segment" data-group="${group}">${options.map(([value, label]) =>
    `<button type="button" data-value="${value}" class="${value === current ? "active" : ""}" aria-pressed="${value === current}">${label}</button>`).join("")}</div>`;
  openPanel(t("settings"), `
    <h3>${t("language")}</h3>${seg("lang", LANGS.map((c) => [c, LANG_NAMES[c]]), getLang())}
    <h3>${t("quality")}</h3>${seg("quality", [["low", t("qLow")], ["med", t("qMed")], ["high", t("qHigh")]], quality)}
    <p class="hint">${t("reloadNote")}${world ? ` ${t("renderer", { name: world.backend })}.` : ""}</p>
    <h3>${t("timeOfDay")}</h3>${seg("time", ["auto", "day", "sunset", "night"].map((m) => [m, t(TIME_LABEL[m])]), timeMode)}
    <p class="hint">${t("tAutoNote")}</p>
    <h3>${t("sound")}</h3>${seg("sound", [["on", t("on")], ["off", t("off")]], sound ? "on" : "off")}`);
  body.querySelectorAll(".segment").forEach((segment) => segment.addEventListener("click", (event) => {
    const button = event.target.closest("[data-value]");
    if (!button) return;
    const { value } = button.dataset;
    const group = segment.dataset.group;
    if (group === "lang") { setLang(value); applyTexts(); showSettings(); }
    if (group === "time") { setTimeMode(value); showSettings(); return; }
    if (group === "sound") { sound = value === "on"; store.set("havas3d-sound", value); showSettings(); pop(); }
    if (group === "quality" && value !== quality) {
      store.set("havas3d-quality", value);
      store.set("havas3d-resume", started ? "1" : "");
      location.reload();
    }
  }));
}

// --- Kassa --------------------------------------------------------------------
function startCheckout(index) {
  if (!count()) {
    notify(t("emptyFirst"));
    return;
  }
  const lines = products.filter(({ id }) => basket[id]).map((item) => ({ id: item.id, qty: basket[item.id] }));
  checkoutState = { paid: false, index, lines };
  const list = $("scan-list");
  list.innerHTML = "";
  let running = 0;
  $("scan-total").textContent = price(0);
  const card = $("scan-card");
  const onScan = (line) => {
    const item = productById.get(line.id);
    running += item.price * line.qty;
    list.insertAdjacentHTML("afterbegin", `<li>${packArt(item, "mini")}<span>${esc(name(item))} × ${line.qty}</span><b>${price(item.price * line.qty)}</b></li>`);
    $("scan-total").textContent = price(running);
    beep();
  };
  const onDone = () => { card.hidden = true; showPayment(); };
  if (world && started && index >= 0 && world.checkout(index, lines, { onScan, onDone })) {
    $("hud").classList.add("scanning");
    card.hidden = false;
    $("inspect").hidden = true;
    return;
  }
  // 3D sahnasiz: oyna ichida skanerlash
  $("hud").hidden = false;
  card.hidden = false;
  let i = 0;
  const tick = () => {
    if (i < lines.length) { onScan(lines[i++]); setTimeout(tick, 380); }
    else setTimeout(onDone, 400);
  };
  setTimeout(tick, 400);
}

function showPayment() {
  const sum = checkoutState.lines.reduce((s, l) => s + productById.get(l.id).price * l.qty, 0);
  const units = checkoutState.lines.reduce((s, l) => s + l.qty, 0);
  openPanel(t("payTitle"), `
    <div class="total big"><span>${t("items", { n: units })}</span><strong>${price(sum)}</strong></div>
    <p>${t("payQuestion")}</p>
    <div class="pay-options">
      <button type="button" class="pay" data-method="card">${svg("card")}<span>${t("card")}</span></button>
      <button type="button" class="pay" data-method="cash">${svg("cash")}<span>${t("cash")}</span></button>
      <button type="button" class="pay" data-method="qr">${svg("qr")}<span>${t("qr")}</span></button>
    </div>
    <p class="hint">${t("payNote")}</p>`);
  body.querySelector(".pay-options").addEventListener("click", (event) => {
    const method = event.target.closest("[data-method]")?.dataset.method;
    if (!method) return;
    pop();
    body.innerHTML = `<div class="paying"><span class="spinner"></span><p>${t("paying")}</p></div>`;
    setTimeout(() => showReceipt(method, sum, units), 1500);
  });
}

function showReceipt(method, sum, units) {
  checkoutState.paid = true;
  const lines = checkoutState.lines;
  basket = {};
  saveBasket();
  chime();
  const now = new Date();
  const stamp = `${now.toLocaleDateString(getLang())} ${now.toLocaleTimeString(getLang(), { hour: "2-digit", minute: "2-digit" })}`;
  openPanel(t("receipt"), `
    <div class="receipt">
      <p class="receipt-head"><b>HAVAS 3D</b><span>${esc(stamp)}</span></p>
      <p class="receipt-demo">${t("receiptDemo")}</p>
      <ul>${lines.map((l) => { const item = productById.get(l.id); return `<li><span>${esc(name(item))} × ${l.qty}</span><b>${price(item.price * l.qty)}</b></li>`; }).join("")}</ul>
      <div class="total"><span>${t("items", { n: units })}</span><strong>${price(sum)}</strong></div>
      <p class="receipt-row"><span>${t("paidBy")}</span><b>${t(method)}</b></p>
      <p class="receipt-foot">${t("nothingSold")}</p>
    </div>
    <p class="thanks">${svg("check")} ${t("thanks")}</p>
    <button class="primary wide" id="continue" type="button">${t("backToStore")}</button>`);
  $("continue").onclick = () => dialog.close();
}

function endCheckout() {
  if (!checkoutState) return;
  checkoutState = null;
  $("scan-card").hidden = true;
  $("hud").classList.remove("scanning");
  if (world && started) world.finishCheckout();
  else $("hud").hidden = true;
}

dialog.addEventListener("close", () => {
  if (checkoutState && $("scan-card").hidden) endCheckout();
  previousFocus?.focus?.();
});

// --- O‘zaro ta’sir ------------------------------------------------------------
function trolley() {
  const result = world?.toggleTrolley();
  if (result === "taken") { notify(t("trolleyTaken")); pop(); }
  else if (result === "parked") notify(t("trolleyParked"));
  else if (result === "far") notify(t("trolleyFar"));
  else if (result === "none" || result === "blocked") notify(t("trolleyHint"));
}
// Javondan olish: oyna ochilmaydi, mahsulot to‘g‘ridan-to‘g‘ri savatga tushadi
function takeFromShelf(item) {
  if ((basket[item.id] || 0) >= 99) { notify(t("inCartMax")); return; }
  changeQuantity(item, 1);
  pop();
  notify(t("added", { name: name(item) }) + (world && started && !world.hasTrolley() && count() === 1 ? ` · ${t("trolleyHint")}` : ""));
}

function interact(target) {
  if (!target || checkoutState) return;
  if (target.item) takeFromShelf(target.item);
  else if (target.checkout !== undefined) startCheckout(target.checkout);
  else if (target.corral || target.trolley) trolley();
}

// --- Boshlash -----------------------------------------------------------------
let worldFailed = false;
function fallback(message) {
  world = undefined;
  worldFailed = true;
  document.documentElement.classList.add("no-world");
  $("start").disabled = false;
  $("start-label").textContent = t("openCatalog");
  if (message) notify(message);
}

function begin() {
  if (!world) { showCatalog(); return; }
  if (started) return;
  started = true;
  document.documentElement.classList.add("playing");
  $("welcome").hidden = true;
  $("hud").hidden = false;
  $("skip").href = "#catalog";
  $("skip").textContent = t("catalog");
  audio ??= sound ? new AudioContext() : undefined;
  world.begin(() => notify(t("welcome")));
  $("help").focus({ preventScroll: true });
}
$("start").onclick = begin;
$("inspect").onclick = () => interact(currentTarget);
$("trolley").onclick = trolley;
$("catalog").onclick = () => showCatalog();
$("cart").onclick = showBasket;
$("help").onclick = showHelp;
$("settings").onclick = showSettings;
$("time").onclick = cycleTime;
$("close").onclick = () => dialog.close();

window.addEventListener("keydown", (event) => {
  if (event.code === "ShiftLeft" || event.code === "ShiftRight") run = true;
  if (dialog.open || !started || event.altKey || event.ctrlKey || event.metaKey) return;
  if (event.target instanceof HTMLInputElement) return;
  if (movement[event.code]) { event.preventDefault(); keys.add(movement[event.code]); return; }
  if (event.repeat || checkoutState) return;
  if (event.code === "KeyE") interact(currentTarget);
  if (event.code === "KeyT") trolley();
  if (event.code === "KeyN") cycleTime();
  if (event.code === "KeyB") showBasket();
  if (event.code === "KeyF") showCatalog();
});
window.addEventListener("keyup", (event) => {
  keys.delete(movement[event.code]);
  if (event.code === "ShiftLeft" || event.code === "ShiftRight") run = false;
});
window.addEventListener("blur", () => { keys.clear(); run = false; });

// Joystik (telefon)
const stickEl = $("stick");
const knob = $("knob");
function moveStick(event) {
  const r = stickEl.getBoundingClientRect();
  const radius = r.width / 2;
  let dx = event.clientX - (r.left + radius), dy = event.clientY - (r.top + radius);
  const len = Math.hypot(dx, dy);
  if (len > radius) { dx *= radius / len; dy *= radius / len; }
  stick.x = dx / radius;
  stick.y = -dy / radius;
  knob.style.transform = `translate(${dx}px, ${dy}px)`;
}
stickEl.addEventListener("pointerdown", (event) => {
  stick.id = event.pointerId;
  stickEl.setPointerCapture(event.pointerId);
  moveStick(event);
});
stickEl.addEventListener("pointermove", (event) => { if (event.pointerId === stick.id) moveStick(event); });
stickEl.addEventListener("lostpointercapture", () => {
  stick.id = null; stick.x = 0; stick.y = 0;
  knob.style.transform = "";
});

// Qarash.
// Kompyuterda: kursor ekranning qaysi tomonida bo‘lsa, kamera o‘sha tomonga buriladi (bosish shart emas).
//   Markazga yaqin "o‘lik zona"da kamera to‘xtaydi, chetga qancha yaqin bo‘lsa, shuncha tez buriladi.
//   Bosish faqat kursor ostidagi mahsulotni tanlash uchun.
// Telefonda: barmoq bilan tortish.
const cursor = { x: 0, y: 0, active: false, used: false };
const aimEl = $("aim");
const hudEl = $("hud");
const lookCurve = (value, dead) => {
  const a = Math.abs(value);
  if (a <= dead) return 0;
  const k = Math.min(1, (a - dead) / (1 - dead));
  return Math.sign(value) * k * k;
};
function cursorLook(dt) {
  if (!cursor.active || !world) return;
  const r = canvas.getBoundingClientRect();
  const nx = (cursor.x - r.left) / r.width * 2 - 1;
  const ny = (cursor.y - r.top) / r.height * 2 - 1;
  // Gorizontal: tezlik bilan burilish; vertikal: kursor balandligiga qarab nishab
  world.turn(lookCurve(nx, .16) * 2.6 * dt, -lookCurve(ny, .08) * .75, dt);
}
function placeAim() {
  if (!cursor.used) return;
  const r = hudEl.getBoundingClientRect();
  aimEl.style.left = `${cursor.x - r.left}px`;
  aimEl.style.top = `${cursor.y - r.top}px`;
}
document.addEventListener("pointermove", (event) => {
  if (event.pointerType !== "mouse") return;
  cursor.x = event.clientX;
  cursor.y = event.clientY;
  cursor.active = event.target === canvas;
  if (!cursor.used) { cursor.used = true; document.documentElement.classList.add("mouse-look"); }
});
document.documentElement.addEventListener("mouseleave", () => { cursor.active = false; });
window.addEventListener("blur", () => { cursor.active = false; });
canvas.addEventListener("click", (event) => {
  if (!started || !world || event.pointerType === "touch" || event.pointerType === "pen") return;
  interact(world.aim(event.clientX, event.clientY));
});

let drag;
canvas.addEventListener("pointerdown", (event) => {
  if (!started || !world || drag || event.pointerType === "mouse") return;
  drag = { id: event.pointerId, x: event.clientX, y: event.clientY, distance: 0 };
  canvas.setPointerCapture(event.pointerId);
});
canvas.addEventListener("pointermove", (event) => {
  if (!world || drag?.id !== event.pointerId) return;
  const dx = event.clientX - drag.x, dy = event.clientY - drag.y;
  drag.distance += Math.hypot(dx, dy);
  drag.x = event.clientX;
  drag.y = event.clientY;
  if (drag.distance > 5) world.look(dx * 1.3, dy * 1.3);
});
canvas.addEventListener("pointerup", (event) => {
  if (drag?.id === event.pointerId && drag.distance <= 5) interact(world?.aim(event.clientX, event.clientY));
});
canvas.addEventListener("lostpointercapture", (event) => { if (drag?.id === event.pointerId) drag = undefined; });

// --- Xarita -------------------------------------------------------------------
const mapCanvas = $("map");
const mapCtx = mapCanvas.getContext("2d");
let mapBase;
function buildMap() {
  const { rects, bounds } = world.layout;
  const W = mapCanvas.width, H = mapCanvas.height;
  const sx = W / (bounds.x1 - bounds.x0), sz = H / (bounds.z1 - bounds.z0);
  const px = (x) => (x - bounds.x0) * sx, pz = (z) => (z - bounds.z0) * sz;
  mapBase = document.createElement("canvas");
  mapBase.width = W; mapBase.height = H;
  const c = mapBase.getContext("2d");
  c.fillStyle = "#56605a"; c.fillRect(0, pz(14), W, H - pz(14));
  c.fillStyle = "#3b4246"; c.fillRect(0, pz(19), W, H);
  c.fillStyle = "#233f30"; c.fillRect(px(-16), pz(-18), px(16) - px(-16), pz(14) - pz(-18));
  c.strokeStyle = "#a9c49a"; c.lineWidth = 1.5;
  c.strokeRect(px(-16), pz(-18), px(16) - px(-16), pz(14) - pz(-18));
  c.clearRect(px(-1.6), pz(14) - 2, px(1.6) - px(-1.6), 4);
  c.fillStyle = "#233f30"; c.fillRect(px(-1.6), pz(14) - 2, px(1.6) - px(-1.6), 4);
  const colors = { shelf: "#7f9a78", fridge: "#7fb4c4", produce: "#a3c26a", till: "#f4ce43", corral: "#c9ced3" };
  for (const r of rects) {
    c.fillStyle = colors[r.kind] || "#7f9a78";
    c.fillRect(px(r.x - r.w / 2), pz(r.z - r.d / 2), Math.max(2, r.w * sx), Math.max(2, r.d * sz));
  }
  return { px, pz };
}
let mapFns;
function drawMap() {
  if (!world) return;
  mapFns ??= buildMap();
  const { px, pz } = mapFns;
  const state = world.mapState();
  mapCtx.clearRect(0, 0, mapCanvas.width, mapCanvas.height);
  mapCtx.drawImage(mapBase, 0, 0);
  mapCtx.fillStyle = "#f0e6d2";
  for (const npc of state.npcs) { mapCtx.beginPath(); mapCtx.arc(px(npc.x), pz(npc.z), 2, 0, 7); mapCtx.fill(); }
  if (state.trolley) { mapCtx.fillStyle = "#ffffff"; mapCtx.fillRect(px(state.trolley.x) - 2.5, pz(state.trolley.z) - 2.5, 5, 5); }
  const { x, z, yaw } = state.player;
  mapCtx.save();
  mapCtx.translate(px(x), pz(z));
  mapCtx.rotate(-yaw);
  mapCtx.fillStyle = "#f6d45a";
  mapCtx.strokeStyle = "#173d2d";
  mapCtx.lineWidth = 1.5;
  mapCtx.beginPath(); mapCtx.moveTo(0, -7); mapCtx.lineTo(5, 5); mapCtx.lineTo(0, 2.5); mapCtx.lineTo(-5, 5); mapCtx.closePath();
  mapCtx.stroke(); mapCtx.fill();
  mapCtx.restore();
}

// --- Asosiy sikl ----------------------------------------------------------------
let lastZone = "";
function targetLabel(target) {
  if (!target) return null;
  if (target.item) return [`+ ${name(target.item)} · ${price(target.item.price)}`, "E"];
  if (target.checkout !== undefined) return [`${t("pay")} ${target.checkout + 1}`, "E"];
  if (target.corral) return [t("takeTrolley"), "T"];
  if (target.trolley) return [t("trolley"), "T"];
  return null;
}
let prev = performance.now();
let mapTick = 0;
function frame(time) {
  const dt = Math.min((time - prev) / 1000, .05);
  prev = time;
  if (world) {
    const input = { x: 0, y: 0, run: false };
    const canLook = started && !dialog.open && !checkoutState;
    if (canLook) cursorLook(dt);
    if (canLook) {
      input.x = Number(keys.has("KeyD")) - Number(keys.has("KeyA")) + stick.x;
      input.y = Number(keys.has("KeyW")) - Number(keys.has("KeyS")) + stick.y;
      input.run = run || Math.hypot(stick.x, stick.y) > .92;
    }
    try {
      world.frame(dt, input);
    } catch (error) {
      console.error(error);
      fallback(t("contextLost"));
    }
    if (world && started) {
      const target = checkoutState ? undefined : (cursor.used ? world.aim(cursor.x, cursor.y) : world.aim());
      placeAim();
      if (target !== currentTarget) {
        currentTarget = target;
        const label = targetLabel(target);
        $("inspect").hidden = !label;
        $("aim").classList.toggle("on", Boolean(label));
        if (label) { $("target-name").textContent = label[0]; $("target-key").textContent = label[1]; }
      }
      const zone = world.zone();
      const zoneText = zone.dept ? departments.find((d) => d.id === zone.dept).name[getLang()] : t(zone.key);
      if (zoneText !== lastZone) { lastZone = zoneText; $("location").textContent = zoneText; }
      $("trolley").classList.toggle("active", world.hasTrolley());
      if ((mapTick = (mapTick + 1) % 2) === 0) drawMap();
    }
  }
  requestAnimationFrame(frame);
}

applyTexts();
requestAnimationFrame(frame);

(async () => {
  try {
    const { createWorld } = await import("./world.js");
    world = await createWorld(canvas, { quality, time: timeValue(), onDoor: () => started && chime() });
    setInterval(() => { if (timeMode === "auto") world?.setTime(timeValue()); }, 60000);
    window.addEventListener("resize", () => world?.resize());
    canvas.addEventListener("webglcontextlost", (event) => { event.preventDefault(); fallback(t("contextLost")); });
    if (import.meta.env.DEV) window.__world = world;
    for (const [id, qty] of Object.entries(basket)) world.takeStock(id, qty);
    document.documentElement.classList.add("world-ready");
    $("start").disabled = false;
    applyTexts();
    updateBasket();
    if (store.get("havas3d-resume", "") === "1") { store.remove("havas3d-resume"); begin(); }
  } catch (error) {
    console.warn("3D sahnani ochib bo‘lmadi", error);
    fallback(t("noWorld"));
  }
})();
