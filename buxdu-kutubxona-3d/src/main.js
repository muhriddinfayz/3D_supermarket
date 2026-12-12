import "./style.css";
import { SECTIONS, BOOKS, bookById, sectionById } from "./books.js";
import { UNIVERSITY, FACULTIES, COURSES, LOAN_DAYS, MAX_LOANS } from "./university.js";
import { LANGS, LANG_NAMES, getLang, setLang, t } from "./i18n.js";
import { AUTHOR } from "./author.js";

const icons = {
  arrow: '<path d="M4 12h15m-6-6 6 6-6 6"/>',
  help: '<circle cx="12" cy="12" r="9"/><path d="M9.8 9a2.3 2.3 0 0 1 4.4.7c0 1.6-2.2 1.9-2.2 3.5m0 3h.01"/>',
  search: '<circle cx="10.7" cy="10.7" r="5.9"/><path d="m15 15 4.5 4.5"/>',
  pin: '<path d="M19 10c0 5-7 10-7 10S5 15 5 10a7 7 0 1 1 14 0Z"/><circle cx="12" cy="10" r="2.2"/>',
  map: '<path d="m3 6 6-2 6 2 6-2v14l-6 2-6-2-6 2V6Zm6-2v14m6-12v14"/>',
  mouse: '<rect x="6" y="3" width="12" height="18" rx="6"/><path d="M12 7v3"/>',
  close: '<path d="m6 6 12 12M18 6 6 18"/>',
  gear: '<circle cx="12" cy="12" r="3"/><path d="M19 12a7 7 0 0 0-.1-1.2l2-1.5-2-3.4-2.3.9a7 7 0 0 0-2-1.2L14.2 3h-4l-.4 2.6a7 7 0 0 0-2 1.2l-2.4-.9-2 3.4 2 1.5a7 7 0 0 0 0 2.4l-2 1.5 2 3.4 2.4-.9a7 7 0 0 0 2 1.2l.4 2.6h4l.4-2.6a7 7 0 0 0 2-1.2l2.3.9 2-3.4-2-1.5c.1-.4.1-.8.1-1.2Z"/>',
  check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M4.6 4.6l1.4 1.4M18 18l1.4 1.4M2.5 12h2M19.5 12h2M4.6 19.4 6 18M18 6l1.4-1.4"/>',
  sunset: '<path d="M4 18h16M7 14.5a5 5 0 0 1 10 0M12 4v4M5 9l1.6 1.2M19 9l-1.6 1.2M8 21h8"/>',
  moon: '<path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5Z"/>',
  card: '<rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="8.5" cy="11" r="2"/><path d="M5.8 16c.7-1.4 1.6-2 2.7-2s2 .6 2.7 2M14 10h4M14 13.5h3"/>',
  books: '<path d="M4 4h4v16H4zM9 4h4v16H9z"/><path d="m14.5 5 3.8-1 3.2 15.5-3.8 1z"/>',
  open: '<path d="M2.5 5.5C5 4.5 8.5 4.5 12 6.5c3.5-2 7-2 9.5-1v13c-2.5-1-6-1-9.5 1-3.5-2-7-2-9.5-1z"/><path d="M12 6.5v13"/>',
  list: '<path d="M9 6h11M9 12h11M9 18h11"/><circle cx="4.5" cy="6" r="1"/><circle cx="4.5" cy="12" r="1"/><circle cx="4.5" cy="18" r="1"/>',
  star: '<path d="m12 3.5 2.6 5.3 5.9.9-4.3 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8-4.3-4.1 5.9-.9z"/>',
  back: '<path d="M9 14 4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/>',
  nav: '<path d="M12 3 5 20l7-4 7 4z"/>',
  font: '<path d="M3.5 19 9 5h1l5.5 14M5.8 14h7.4M16.5 19l2.5-6.5 2.5 6.5M17.5 17h3"/>',
  theme: '<circle cx="12" cy="12" r="8.5"/><path d="M12 3.5a8.5 8.5 0 0 0 0 17z" fill="currentColor"/>',
  prev: '<path d="m15 6-6 6 6 6"/>',
  next: '<path d="m9 6 6 6-6 6"/>',
  chair: '<path d="M7 3v9h10V3M6 12h12v3H6zM7 15v6M17 15v6"/>',
};
const svg = (name) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[name]}</svg>`;
const $ = (id) => document.getElementById(id);
const esc = (text) => String(text ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const store = {
  get(key, fallback) { try { return localStorage.getItem(key) ?? fallback; } catch { return fallback; } },
  set(key, value) { try { localStorage.setItem(key, value); } catch { /* xotira mavjud emas */ } },
  remove(key) { try { localStorage.removeItem(key); } catch { /* xotira mavjud emas */ } },
};
const readJSON = (key, fallback) => { try { return JSON.parse(store.get(key, "null")) ?? fallback; } catch { return fallback; } };
const writeJSON = (key, value) => store.set(key, JSON.stringify(value));
const KEY = {
  card: "buxdu3d-card", held: "buxdu3d-held", loans: "buxdu3d-loans", favs: "buxdu3d-favs", history: "buxdu3d-history",
  progress: "buxdu3d-progress", quality: "buxdu3d-quality", sound: "buxdu3d-sound", time: "buxdu3d-time", resume: "buxdu3d-resume", reader: "buxdu3d-reader",
};
const coarse = matchMedia("(pointer: coarse)").matches;
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
const secName = (id) => { const s = sectionById.get(id); return s ? s.name[getLang()] || s.name.uz : ""; };
const fmtDate = (iso) => new Date(iso).toLocaleDateString(getLang(), { day: "2-digit", month: "2-digit", year: "numeric" });
const DAY = 864e5;

// --- Holat ------------------------------------------------------------------------
const canvas = $("world");
const dialog = $("panel");
const body = $("panel-body");
const reader = $("reader");
const keys = new Set();
const movement = { ArrowUp: "KeyW", ArrowDown: "KeyS", ArrowLeft: "KeyA", ArrowRight: "KeyD", KeyW: "KeyW", KeyA: "KeyA", KeyS: "KeyS", KeyD: "KeyD" };

let card = readJSON(KEY.card, null);
if (!card || typeof card.id !== "string" || !card.first) card = null;
let held = bookById.has(store.get(KEY.held, "")) ? store.get(KEY.held, "") : null;
let loans = readJSON(KEY.loans, []).filter((l) => l && bookById.has(l.id) && l.due);
let favs = new Set(readJSON(KEY.favs, []).filter((id) => bookById.has(id)));
let history = readJSON(KEY.history, {});
if (typeof history !== "object" || Array.isArray(history)) history = {};
let progress = Object.assign({ taken: 0, read: 0, borrowed: 0, questsHidden: false }, readJSON(KEY.progress, {}));
let readerPrefs = Object.assign({ font: 1, theme: "sepia" }, readJSON(KEY.reader, {}));

let quality = store.get(KEY.quality, coarse ? "low" : "med");
let sound = store.get(KEY.sound, "on") === "on";
let timeMode = store.get(KEY.time, "auto");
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
  store.set(KEY.time, m);
  world?.setTime(timeValue());
  updateTimeButton();
  if (announce) notify(`${t("timeOfDay")}: ${t(TIME_LABEL[m])}`);
}
function updateTimeButton() {
  const k = timeKey();
  $("time-icon").innerHTML = svg(k === "day" ? "sun" : k === "sunset" ? "sunset" : "moon");
  $("time").setAttribute("aria-label", `${t("timeOfDay")}: ${t(TIME_LABEL[timeMode])}`);
  $("time").title = `${t("timeOfDay")} (N)`;
}
function cycleTime() {
  const order = ["day", "sunset", "night"];
  setTimeMode(order[(order.indexOf(timeKey()) + 1) % order.length], true);
}

let world;
let worldFailed = false;
let started = false;
let currentTarget;
let previousFocus;
let toastTimer;
let run = false;
let guide = null; // { kind: "book" | "desk", id, arrived }
const stick = { x: 0, y: 0, id: null };

// --- Tovush ---------------------------------------------------------------------------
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
// Varaq shitirlashi: filtrlangan shovqin
function rustle() {
  if (!sound) return;
  try {
    audio ??= new AudioContext();
    const len = Math.floor(audio.sampleRate * .32);
    const buffer = audio.createBuffer(1, len, audio.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2) * (.6 + .4 * Math.sin(i / 90));
    const src = audio.createBufferSource();
    src.buffer = buffer;
    const filter = audio.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.value = 2600;
    filter.Q.value = .6;
    const amp = audio.createGain();
    amp.gain.value = .16;
    src.connect(filter).connect(amp).connect(audio.destination);
    src.start();
  } catch { /* tovush ixtiyoriy */ }
}
const chime = () => { tone(784, .35, "sine", .05); tone(1046, .45, "sine", .04, .16); };
const pop = () => tone(520, .08, "triangle", .06);
const stamp = () => { tone(110, .12, "square", .05); tone(70, .2, "sine", .08, .02); };

// --- Umumiy matnlar ---------------------------------------------------------------
document.querySelectorAll("[data-icon]").forEach((el) => { el.innerHTML = svg(el.dataset.icon); });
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
  $("note-books").textContent = t("noteBooks", { n: BOOKS.length });
  $("note-sections").textContent = t("noteSections", { n: SECTIONS.length });
  $("start-label").textContent = worldFailed ? t("openCatalog") : world ? t("start") : t("loading");
  $("langs").innerHTML = LANGS.map((code) => `<button type="button" class="lang${code === getLang() ? " active" : ""}" data-lang="${code}" aria-pressed="${code === getLang()}">${code.toUpperCase()}</button>`).join("");
  $("backend").textContent = world ? t("renderer", { name: world.backend }) : "";
  for (const id of ["help", "settings", "catalog", "formular", "card-btn"]) $(id).setAttribute("aria-label", t($(id).dataset.label));
  for (const [id, key] of [["r-font", "fontSize"], ["r-theme", "readTheme"], ["r-fav", "fav"], ["r-close", "close"], ["guide-close", "guideOff"]]) {
    $(id).setAttribute("aria-label", t(key));
    $(id).title = t(key);
  }
  if (R.book) renderView();
  updateTimeButton();
  updateBadges();
  renderQuests();
  renderHeld();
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

function notify(message, long = false) {
  const toast = $("toast");
  toast.textContent = message;
  toast.classList.add("active");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove("active"), long ? 4600 : 2800);
}

// --- Saqlash ----------------------------------------------------------------------
function save() {
  if (card) writeJSON(KEY.card, card); else store.remove(KEY.card);
  if (held) store.set(KEY.held, held); else store.remove(KEY.held);
  writeJSON(KEY.loans, loans);
  writeJSON(KEY.favs, [...favs]);
  writeJSON(KEY.history, history);
  writeJSON(KEY.progress, progress);
  updateBadges();
  renderQuests();
  renderHeld();
}
function updateBadges() {
  $("loan-count").textContent = loans.length;
  $("loan-count").hidden = loans.length === 0;
  $("card-dot").hidden = Boolean(card);
}

// --- Kitob yordamchilari ---------------------------------------------------------------
const titleOf = (book) => `«${book.title}»`;
function copiesOf(book) {
  if (world) return world.copies(book.id);
  const out = (held === book.id ? 1 : 0) + loans.filter((l) => l.id === book.id).length;
  return { total: book.copies, left: Math.max(0, book.copies - out) };
}
function locationOf(book) {
  const spot = world?.bookSpot(book.id);
  return spot ? t("shelfLoc", { face: spot.face, row: spot.row }) : secName(book.sec);
}
function coverMini(book, size = "") {
  return `<div class="bcover ${size}" style="--c:${book.color}" aria-hidden="true"><small>${esc(book.author)}</small><b>${esc(book.title)}</b><i></i></div>`;
}
const canRead = (book) => !world || held === book.id || loans.some((l) => l.id === book.id);

// --- Oynalar -----------------------------------------------------------------------------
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
  $("close").setAttribute("aria-label", t("close"));
  $("close").focus();
}
dialog.addEventListener("close", () => previousFocus?.focus?.());

function showHelp() {
  openPanel(t("help"), `
    <dl class="help-list">
      <dt>${t("walk")}</dt><dd>${t("helpWalk")}</dd>
      <dt>${t("look")}</dt><dd>${t("helpLook")}</dd>
      <dt>${t("hCard")}</dt><dd>${t("helpCard")}</dd>
      <dt>${t("hTake")}</dt><dd>${t("helpTake")}</dd>
      <dt>${t("hRead")}</dt><dd>${t("helpRead")}</dd>
      <dt>${t("hBorrow")}</dt><dd>${t("helpBorrow", { n: LOAN_DAYS })}</dd>
      <dt>${t("hKeys")}</dt><dd>${t("helpKeys")}</dd>
    </dl>
    <button class="primary wide" id="close-help" type="button">${t("backToLibrary")}</button>`);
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
    <h3>${t("sound")}</h3>${seg("sound", [["on", t("on")], ["off", t("off")]], sound ? "on" : "off")}
    <h3>${t("tasks")}</h3>${seg("quests", [["on", t("on")], ["off", t("off")]], progress.questsHidden ? "off" : "on")}`);
  body.querySelectorAll(".segment").forEach((segment) => segment.addEventListener("click", (event) => {
    const button = event.target.closest("[data-value]");
    if (!button) return;
    const { value } = button.dataset;
    const group = segment.dataset.group;
    if (group === "lang") { setLang(value); applyTexts(); showSettings(); }
    if (group === "time") { setTimeMode(value); showSettings(); return; }
    if (group === "sound") { sound = value === "on"; store.set(KEY.sound, value); showSettings(); pop(); }
    if (group === "quests") { progress.questsHidden = value === "off"; save(); showSettings(); }
    if (group === "quality" && value !== quality) {
      store.set(KEY.quality, value);
      store.set(KEY.resume, started ? "1" : "");
      location.reload();
    }
  }));
}

// --- Elektron katalog ----------------------------------------------------------------
function showCatalog(filter = "all") {
  openPanel(t("catalogTitle"), `
    <label for="search-input" class="sr">${t("searchLabel")}</label>
    <input class="search" id="search-input" type="search" placeholder="${esc(t("searchPh"))}" autocomplete="off">
    <div class="chips" id="chips">${[{ id: "all", label: t("all") }, { id: "fav", label: `★ ${t("favorites")}` }, ...SECTIONS.map((s, i) => ({ id: s.id, label: `${i + 1}. ${secName(s.id)}` }))].map((d) =>
      `<button type="button" class="chip${d.id === filter ? " active" : ""}" data-filter="${d.id}">${esc(d.label)}</button>`).join("")}</div>
    <label class="check"><input type="checkbox" id="only-free"> ${t("onlyAvailable")}</label>
    <p class="hint" id="result-count"></p>
    <ul class="catalog-grid" id="catalog-list"></ul><p id="empty-search" class="empty" hidden>${t("notFound")}</p>`, "wide");
  const search = $("search-input");
  const list = $("catalog-list");
  let current = filter;
  const norm = (s) => String(s).toLowerCase().replace(/[‘’ʻʼ'`]/g, "").replace(/ё/g, "е");
  function render() {
    const query = norm(search.value.trim());
    const onlyFree = $("only-free").checked;
    const matches = BOOKS.filter((book) => {
      if (current === "fav" && !favs.has(book.id)) return false;
      if (current !== "all" && current !== "fav" && book.sec !== current) return false;
      if (onlyFree && copiesOf(book).left === 0) return false;
      if (!query) return true;
      return norm(`${book.title} ${book.author} ${book.genre} ${book.year} ${book.tags || ""} ${secName(book.sec)}`).includes(query);
    });
    list.innerHTML = matches.map((book) => {
      const c = copiesOf(book);
      return `<li><button type="button" class="card" data-book="${book.id}" aria-label="${esc(`${book.title}, ${book.author}`)}">
        ${coverMini(book)}<span class="card-text"><strong>${esc(book.title)}</strong><small>${esc(book.author)} · ${esc(book.year)}</small>
        <em>${esc(locationOf(book))}</em>
        <span class="avail ${c.left ? "" : "none"}">${c.left ? t("avail", { left: c.left, total: c.total }) : t("noneLeft")}</span></span>
        ${favs.has(book.id) ? '<i class="badge" aria-hidden="true">★</i>' : ""}
      </button></li>`;
    }).join("");
    $("empty-search").hidden = matches.length > 0;
    $("result-count").textContent = t("found", { n: matches.length });
  }
  search.addEventListener("input", render);
  $("only-free").addEventListener("change", render);
  $("chips").addEventListener("click", (event) => {
    const chip = event.target.closest("[data-filter]");
    if (!chip) return;
    current = chip.dataset.filter;
    $("chips").querySelectorAll(".chip").forEach((c) => c.classList.toggle("active", c === chip));
    render();
  });
  list.addEventListener("click", (event) => {
    const id = event.target.closest("[data-book]")?.dataset.book;
    if (id) showBook(bookById.get(id));
  });
  render();
  if (!coarse) search.focus();
}

function srcNote(book) {
  return t(book.src === "text" ? "srcText" : book.src === "course" ? "srcCourse" : "srcRetell");
}
function showBook(book) {
  const c = copiesOf(book);
  const readable = canRead(book);
  const fav = favs.has(book.id);
  openPanel(book.title, `
    <div class="book-hero">${coverMini(book, "big")}
      <dl class="meta">
        <dt>${t("mAuthor")}</dt><dd>${esc(book.author)}</dd>
        <dt>${t("mYear")}</dt><dd>${esc(book.year)}</dd>
        <dt>${t("mGenre")}</dt><dd>${esc(book.genre)}</dd>
        <dt>${t("mLang")}</dt><dd>${t(`lang_${book.lang}`)}</dd>
        <dt>${t("mSection")}</dt><dd>${esc(secName(book.sec))}</dd>
        <dt>${t("mPlace")}</dt><dd>${esc(locationOf(book))}</dd>
        <dt>${t("mInv")}</dt><dd>${esc(book.inv)}</dd>
        <dt>${t("mCopies")}</dt><dd class="${c.left ? "ok" : "bad"}">${c.left ? t("avail", { left: c.left, total: c.total }) : t("noneLeft")}</dd>
      </dl>
    </div>
    <p class="annot">${esc(book.note)}</p>
    <p class="hint">${srcNote(book)} ${t("previewPages", { n: book.pages.length + 2 })}</p>
    <div class="dialog-actions">
      ${readable ? `<button class="primary" id="b-read" type="button">${svg("open")} ${t("read")}</button>` : ""}
      ${world && started ? `<button class="primary${readable ? " secondary" : ""}" id="b-guide" type="button">${svg("nav")} ${t("showWay")}</button>` : ""}
      <button class="primary secondary" id="b-fav" type="button" aria-pressed="${fav}">${svg("star")} ${fav ? t("unfav") : t("fav")}</button>
    </div>
    ${!readable && world ? `<p class="hint">${t("readHint")}</p>` : ""}`);
  $("b-read") && ($("b-read").onclick = () => { dialog.close(); openReader(book); });
  $("b-guide") && ($("b-guide").onclick = () => { dialog.close(); guideToBook(book); });
  $("b-fav").onclick = () => {
    if (favs.has(book.id)) favs.delete(book.id); else favs.add(book.id);
    save();
    pop();
    showBook(book);
  };
}

// --- Kutubxona kartochkasi ---------------------------------------------------------
function barcode(id) {
  const digits = id.replace(/\D/g, "");
  let bars = '<i class="q"></i><i></i><i class="q"></i>';
  for (const d of digits) {
    const n = Number(d);
    bars += `<i${n % 2 ? ' class="w"' : ""}></i><b${n > 4 ? ' class="w"' : ""}></b><i${n % 3 === 0 ? ' class="w"' : ""}></i><b></b>`;
  }
  return `<div class="barcode" aria-hidden="true">${bars}<i class="q"></i><b></b><i class="q"></i></div><span class="barcode-num">${esc(id)}</span>`;
}
function cardHTML(c = card) {
  const initials = `${c.first[0] || ""}${c.last[0] || ""}`.toUpperCase();
  return `<article class="lib-card" aria-label="${esc(t("cardTitle"))}">
    <header><span class="lib-emblem" aria-hidden="true">${svg("open")}</span><div><b>${esc(UNIVERSITY.short)} · ${esc(UNIVERSITY.library[getLang()] || UNIVERSITY.library.uz)}</b><small>${t("cardTitle")}</small></div></header>
    <div class="lib-body">
      <span class="avatar" aria-hidden="true">${esc(initials)}</span>
      <dl>
        <dt>${t("fName")}</dt><dd>${esc(c.last)} ${esc(c.first)}</dd>
        <dt>${t("fFaculty")}</dt><dd>${esc(c.faculty)}</dd>
        <dt>${t("fCourse")} / ${t("fGroup")}</dt><dd>${esc(c.course)} / ${esc(c.group || "—")}</dd>
        <dt>${t("cardValid")}</dt><dd>${fmtDate(c.issued)} – ${fmtDate(c.until)}</dd>
      </dl>
    </div>
    <footer>${barcode(c.id)}</footer>
  </article>`;
}
function showCard() {
  if (!card) {
    if (world && started) {
      notify(t("needCardGo"), true);
      guideToDesk();
    } else showRegister();
    return;
  }
  openPanel(t("cardTitle"), `<div class="card-wrap">${cardHTML()}</div>
    <p class="hint">${t("cardPrivacy")}</p>
    <button class="primary wide" id="card-ok" type="button">${t("close")}</button>`);
  $("card-ok").onclick = () => dialog.close();
}

function showRegister() {
  openPanel(t("registerTitle"), `
    <div class="librarian-say"><span class="lib-avatar" aria-hidden="true">${svg("books")}</span><p>${t("libGreeting")}</p></div>
    <form id="reg-form" class="reg-form" novalidate>
      <label>${t("fLast")}<input name="last" required autocomplete="family-name" maxlength="40"></label>
      <label>${t("fFirst")}<input name="first" required autocomplete="given-name" maxlength="40"></label>
      <label class="full">${t("fFaculty")}<select name="faculty" required><option value="">${t("choose")}</option>${FACULTIES.map((f) => `<option>${esc(f)}</option>`).join("")}</select></label>
      <label>${t("fCourse")}<select name="course" required>${COURSES.map((c) => `<option value="${c}">${c.startsWith("M") ? t("master", { n: c.slice(1) }) : t("courseN", { n: c })}</option>`).join("")}</select></label>
      <label>${t("fGroup")}<input name="group" maxlength="16" placeholder="${esc(t("groupPh"))}"></label>
      <p class="form-error full" id="reg-error" role="alert"></p>
      <p class="hint full">${t("cardPrivacy")}</p>
      <button class="primary wide full" type="submit">${svg("card")} ${t("getCard")}</button>
    </form>`);
  const form = $("reg-form");
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const data = Object.fromEntries(new FormData(form).entries());
    const clean = (s) => String(s || "").trim().replace(/\s+/g, " ");
    const first = clean(data.first), last = clean(data.last);
    if (first.length < 2 || last.length < 2) { $("reg-error").textContent = t("errName"); return; }
    if (!data.faculty) { $("reg-error").textContent = t("errFaculty"); return; }
    const now = new Date();
    const id = `BXD-${String(now.getFullYear()).slice(2)}${String(Math.floor(100000 + Math.random() * 900000))}`;
    const fresh = { first, last, faculty: data.faculty, course: data.course, group: clean(data.group), id, issued: now.toISOString(), until: new Date(now.getTime() + 365 * DAY).toISOString() };
    body.innerHTML = `<div class="paying"><span class="spinner"></span><p>${t("printing")}</p></div>`;
    world?.giveCard();
    setTimeout(() => {
      card = fresh;
      save();
      stamp();
      chime();
      openPanel(t("cardReady"), `<div class="card-wrap flip-in">${cardHTML()}</div>
        <p class="librarian-line">${t("libAfterCard", { name: esc(first) })}</p>
        <div class="dialog-actions">
          <button class="primary" id="go-shelves" type="button">${svg("books")} ${t("toShelves")}</button>
          <button class="primary secondary" id="open-cat" type="button">${svg("search")} ${t("catalog")}</button>
        </div>`);
      $("go-shelves").onclick = () => { dialog.close(); notify(t("shelvesHint"), true); };
      $("open-cat").onclick = () => showCatalog();
    }, 1500);
  });
  form.querySelector("input").focus();
}

// --- Kutubxonachi peshtaxtasi -------------------------------------------------------------
function loanRow(loan, atDesk) {
  const book = bookById.get(loan.id);
  const overdue = new Date(loan.due).getTime() < Date.now();
  return `<li>${coverMini(book, "mini")}<div class="grow"><strong>${esc(book.title)}</strong><small>${esc(book.author)}</small>
      <small class="${overdue ? "late" : "due"}">${overdue ? t("overdue") : t("dueTill")} ${fmtDate(loan.due)}</small></div>
    <div class="row-actions">
      <button type="button" class="mini-btn" data-act="read" data-id="${loan.id}">${svg("open")}<span>${t("read")}</span></button>
      ${atDesk ? `<button type="button" class="mini-btn" data-act="return" data-id="${loan.id}">${svg("back")}<span>${t("giveBack")}</span></button>
      ${loan.extended ? "" : `<button type="button" class="mini-btn" data-act="extend" data-id="${loan.id}">+${LOAN_DAYS}<span>${t("extend")}</span></button>`}` : ""}
    </div></li>`;
}
function showDesk() {
  if (guide?.kind === "desk") clearGuide();
  if (!card) { showRegister(); return; }
  const book = held ? bookById.get(held) : null;
  openPanel(t("deskTitle"), `
    <div class="librarian-say"><span class="lib-avatar" aria-hidden="true">${svg("books")}</span><p>${t(book ? "libHeld" : loans.length ? "libLoans" : "libHello", { name: esc(card.first) })}</p></div>
    <button type="button" class="card-strip" id="show-card">${svg("card")}<span><b>${esc(card.last)} ${esc(card.first)}</b><small>${esc(card.id)} · ${esc(card.faculty)}</small></span>${svg("next")}</button>
    ${book ? `<h3>${t("inHand")}</h3>
      <div class="held-row">${coverMini(book, "mini")}<div class="grow"><strong>${esc(book.title)}</strong><small>${esc(book.author)}</small></div></div>
      <div class="dialog-actions">
        <button class="primary" id="borrow" type="button"${loans.length >= MAX_LOANS ? " disabled" : ""}>${svg("check")} ${t("borrow", { n: LOAN_DAYS })}</button>
        <button class="primary secondary" id="d-read" type="button">${svg("open")} ${t("read")}</button>
        <button class="primary secondary" id="d-return" type="button">${svg("back")} ${t("toShelf")}</button>
      </div>
      ${loans.length >= MAX_LOANS ? `<p class="form-error">${t("maxLoans", { n: MAX_LOANS })}</p>` : ""}` : ""}
    <h3>${t("myLoans")} <span class="count">${loans.length} / ${MAX_LOANS}</span></h3>
    ${loans.length ? `<ul class="loan-list" id="loan-list">${loans.map((l) => loanRow(l, true)).join("")}</ul>` : `<p class="empty">${t("noLoans")}</p>`}
    <details class="danger"><summary>${t("cardManage")}</summary>
      <p class="hint">${t("cardResetNote")}</p>
      <button type="button" class="primary secondary" id="reset-card"${loans.length || held ? " disabled" : ""}>${t("cardReset")}</button>
    </details>`);
  $("show-card").onclick = showCard;
  if (book) {
    $("borrow").onclick = () => {
      if (loans.length >= MAX_LOANS) return;
      const now = new Date();
      loans.push({ id: book.id, issued: now.toISOString(), due: new Date(now.getTime() + LOAN_DAYS * DAY).toISOString() });
      held = null;
      world?.setHeld(null);
      progress.borrowed++;
      save();
      stamp();
      notify(t("borrowed", { title: titleOf(book), date: fmtDate(loans.at(-1).due) }), true);
      showDesk();
    };
    $("d-read").onclick = () => { dialog.close(); openReader(book); };
    $("d-return").onclick = () => { putBack(); showDesk(); };
  }
  $("loan-list")?.addEventListener("click", (event) => {
    const button = event.target.closest("[data-act]");
    if (!button) return;
    const loan = loans.find((l) => l.id === button.dataset.id);
    if (!loan) return;
    const b = bookById.get(loan.id);
    if (button.dataset.act === "read") { dialog.close(); openReader(b); return; }
    if (button.dataset.act === "return") {
      loans = loans.filter((l) => l !== loan);
      world?.returnBook(loan.id);
      save();
      stamp();
      notify(t("returned", { title: titleOf(b) }));
    }
    if (button.dataset.act === "extend") {
      loan.due = new Date(new Date(loan.due).getTime() + LOAN_DAYS * DAY).toISOString();
      loan.extended = true;
      save();
      stamp();
      notify(t("extended", { date: fmtDate(loan.due) }));
    }
    showDesk();
  });
  $("reset-card").onclick = () => {
    card = null;
    save();
    dialog.close();
    notify(t("cardRemoved"));
  };
}

// --- Formulyar (shaxsiy kabinet) ---------------------------------------------------------
function showFormular() {
  const pagesRead = Object.values(history).reduce((s, h) => s + (h.seen?.length || 0), 0);
  const booksRead = Object.keys(history).filter((id) => bookById.has(id)).length;
  const recent = Object.entries(history).filter(([id]) => bookById.has(id)).sort((a, b) => (b[1].at || 0) - (a[1].at || 0)).slice(0, 6);
  const book = held ? bookById.get(held) : null;
  openPanel(t("formularTitle"), `
    ${card ? `<button type="button" class="card-strip" id="f-card">${svg("card")}<span><b>${esc(card.last)} ${esc(card.first)}</b><small>${esc(card.id)}</small></span>${svg("next")}</button>`
      : `<div class="notice">${svg("card")}<p>${t("noCardYet")}</p><button type="button" class="primary" id="f-get">${t(world && started ? "showWay" : "getCard")}</button></div>`}
    <div class="stats">
      <div><b>${booksRead}</b><small>${t("statBooks")}</small></div>
      <div><b>${pagesRead}</b><small>${t("statPages")}</small></div>
      <div><b>${loans.length}/${MAX_LOANS}</b><small>${t("statLoans")}</small></div>
    </div>
    ${book ? `<h3>${t("inHand")}</h3><ul class="loan-list"><li>${coverMini(book, "mini")}<div class="grow"><strong>${esc(book.title)}</strong><small>${t("inHandHint")}</small></div>
      <div class="row-actions"><button type="button" class="mini-btn" id="f-read">${svg("open")}<span>${t("read")}</span></button><button type="button" class="mini-btn" id="f-back">${svg("back")}<span>${t("toShelf")}</span></button></div></li></ul>` : ""}
    <h3>${t("myLoans")}</h3>
    ${loans.length ? `<ul class="loan-list" id="f-loans">${loans.map((l) => loanRow(l, !world)).join("")}</ul>${world ? `<p class="hint">${t("returnAtDesk")}</p>` : ""}` : `<p class="empty">${t("noLoans")}</p>`}
    <h3>${t("recentRead")}</h3>
    ${recent.length ? `<ul class="mini-grid" id="f-recent">${recent.map(([id, h]) => { const b = bookById.get(id); return `<li><button type="button" class="mini-card" data-book="${id}">${coverMini(b, "mini")}<span><b>${esc(b.title)}</b><small>${t("seenPages", { n: h.seen?.length || 0, total: b.pages.length + 1 })}</small></span></button></li>`; }).join("")}</ul>` : `<p class="empty">${t("noHistory")}</p>`}
    <h3>${t("favorites")}</h3>
    ${favs.size ? `<ul class="mini-grid" id="f-favs">${[...favs].map((id) => { const b = bookById.get(id); return `<li><button type="button" class="mini-card" data-book="${id}">${coverMini(b, "mini")}<span><b>${esc(b.title)}</b><small>${esc(b.author)}</small></span></button></li>`; }).join("")}</ul>` : `<p class="empty">${t("noFavs")}</p>`}`, "wide");
  $("f-card") && ($("f-card").onclick = showCard);
  $("f-get") && ($("f-get").onclick = () => { if (world && started) { dialog.close(); guideToDesk(); } else showRegister(); });
  $("f-read") && ($("f-read").onclick = () => { dialog.close(); openReader(book); });
  $("f-back") && ($("f-back").onclick = () => { putBack(); showFormular(); });
  $("f-loans")?.addEventListener("click", (event) => {
    const button = event.target.closest("[data-act]");
    if (!button) return;
    const loan = loans.find((l) => l.id === button.dataset.id);
    if (!loan) return;
    if (button.dataset.act === "read") { dialog.close(); openReader(bookById.get(loan.id)); return; }
    if (button.dataset.act === "return") { loans = loans.filter((l) => l !== loan); save(); notify(t("returned", { title: titleOf(bookById.get(loan.id)) })); }
    if (button.dataset.act === "extend") { loan.due = new Date(new Date(loan.due).getTime() + LOAN_DAYS * DAY).toISOString(); loan.extended = true; save(); }
    showFormular();
  });
  for (const id of ["f-recent", "f-favs"]) $(id)?.addEventListener("click", (event) => {
    const bookId = event.target.closest("[data-book]")?.dataset.book;
    if (bookId) showBook(bookById.get(bookId));
  });
}

// --- Qo‘ldagi kitob ------------------------------------------------------------------------
function takeBook(book) {
  if (!card) {
    notify(t("needCard"), true);
    guideToDesk();
    return;
  }
  if (held === book.id) { notify(t("alreadyHeld")); return; }
  if (held) { notify(t("handBusy", { title: titleOf(bookById.get(held)) }), true); return; }
  if (!world.takeBook(book.id)) { notify(t("noneLeftLong")); return; }
  held = book.id;
  world.setHeld(book);
  progress.taken++;
  if (guide?.kind === "book" && guide.id === book.id) clearGuide();
  save();
  pop();
  notify(t("taken", { title: titleOf(book) }), true);
}
function putBack() {
  if (!held) return;
  const book = bookById.get(held);
  world?.returnBook(held);
  held = null;
  world?.setHeld(null);
  save();
  notify(t("putBack", { title: titleOf(book) }));
}
function renderHeld() {
  const box = $("held");
  const book = held ? bookById.get(held) : null;
  box.hidden = !book || !started;
  if (!book) return;
  box.innerHTML = `${coverMini(book, "mini")}<div class="grow"><small>${t("inHand")}</small><b>${esc(book.title)}</b></div>
    <button type="button" class="hud-button" id="h-read">${svg("open")}<span class="action-label">${t("read")}</span><kbd>R</kbd></button>
    <button type="button" class="hud-button" id="h-back" aria-label="${esc(t("toShelf"))}">${svg("back")}<kbd>Q</kbd></button>`;
  $("h-read").onclick = () => openReader(book);
  $("h-back").onclick = putBack;
}

// --- Yo‘l ko‘rsatkich ---------------------------------------------------------------------
function guideToBook(book) {
  const spot = world?.bookSpot(book.id);
  if (!spot) return;
  guide = { kind: "book", id: book.id, arrived: false, label: `${titleOf(book)} · ${t("shelfLoc", { face: spot.face, row: spot.row })}` };
  world.setGuide(spot);
  $("guide").hidden = false;
  notify(t("guideSet", { place: t("shelfLoc", { face: spot.face, row: spot.row }) }), true);
}
function guideToDesk() {
  if (!world || !started) return;
  guide = { kind: "desk", arrived: false, label: t("toLibrarian") };
  world.setGuide(world.deskSpot());
  $("guide").hidden = false;
}
function clearGuide() {
  guide = null;
  world?.setGuide(null);
  $("guide").hidden = true;
}
$("guide-close").onclick = clearGuide;
function updateGuide() {
  if (!guide || !world) return;
  const info = world.guideInfo();
  if (!info) return;
  $("guide-text").textContent = guide.label;
  $("guide-dist").textContent = info.dist < 1.5 ? t("here") : `${Math.round(info.dist)} m`;
  $("guide-arrow").style.transform = `rotate(${-info.angle}rad)`;
  if (info.dist < 1.5 && !guide.arrived) {
    guide.arrived = true;
    notify(guide.kind === "desk" ? t("arrivedDesk") : t("arrivedBook"), true);
  }
}

// --- Vazifalar -----------------------------------------------------------------------------
function renderQuests() {
  const list = [
    ["qCard", Boolean(card)],
    ["qFind", progress.taken > 0],
    ["qRead", progress.read > 0],
    ["qBorrow", progress.borrowed > 0],
  ];
  const done = list.filter(([, d]) => d).length;
  const el = $("quests");
  el.hidden = !started || progress.questsHidden || done === list.length;
  $("quest-title").textContent = `${t("tasks")} · ${done}/${list.length}`;
  $("quest-list").innerHTML = list.map(([k, d]) => `<li class="${d ? "done" : ""}">${d ? svg("check") : "<i></i>"}<span>${t(k)}</span></li>`).join("");
}
$("quest-hide").onclick = () => { progress.questsHidden = true; save(); notify(t("questsHidden")); };

// --- O‘quvchi (kitobni varaqlash) ---------------------------------------------------------------
const R = { book: null, faces: [], view: 0, spread: false, busy: false };
function formatText(text) {
  const parts = String(text).split("```");
  return parts.map((part, i) => {
    if (i % 2) return `<pre>${esc(part.replace(/^\n|\n$/g, ""))}</pre>`;
    return part.split(/\n{2,}/).map((para) => {
      const lines = para.split("\n").filter((l, k, arr) => l.trim() || (k > 0 && k < arr.length - 1));
      if (!lines.length) return "";
      let html = "";
      if (lines[0].startsWith("## ")) html += `<h3>${esc(lines.shift().slice(3))}</h3>`;
      if (lines.length) html += `<p>${lines.map((l) => esc(l).replace(/^ {2,}/, (m) => "&nbsp;".repeat(m.length))).join("<br>")}</p>`;
      return html;
    }).join("");
  }).join("");
}
function buildFaces(book, spread) {
  const loan = loans.find((l) => l.id === book.id);
  const yearLabel = /^\d/.test(book.year) ? t("written") : "";
  const pages = [
    { type: "title", html: `<div class="pg-title"><p class="pg-author">${esc(book.author)}</p><h2>${esc(book.title)}</h2><p class="pg-genre">${esc(book.genre)}</p><div class="orn" aria-hidden="true">✦ ✦ ✦</div><p class="pg-year">${yearLabel ? `${yearLabel}: ` : ""}${esc(book.year)}</p>
      <div class="lib-stamp" aria-hidden="true"><b>${esc(UNIVERSITY.short)}</b><span>ARM</span><small>${esc(book.inv)}</small></div>
      <p class="pg-pub">${esc(UNIVERSITY.name.uz)}<br>${esc(UNIVERSITY.library.uz)}</p></div>` },
    { type: "text", html: `<h3>${t("annotation")}</h3><p>${esc(book.note)}</p><p class="src-note">${srcNote(book)}</p><h4>${t("contents")}</h4><ol class="toc">${book.pages.map((p) => `<li>${esc((p.match(/^## (.+)/) || [, "…"])[1])}</li>`).join("")}</ol>` },
    ...book.pages.map((p) => ({ type: "text", html: formatText(p) })),
    { type: "end", html: `<div class="pg-end"><div class="orn" aria-hidden="true">✦</div><h3>${t("previewEnd")}</h3><p>${t("previewEndText")}</p><p class="hint">${esc(book.inv)} · ${esc(secName(book.sec))}</p></div>` },
  ];
  pages.forEach((p, i) => { p.num = i + 1; });
  const cover = { type: "cover", html: `<div class="cover-face" style="--c:${book.color}"><small>${esc(book.author)}</small><h2>${esc(book.title)}</h2><i aria-hidden="true"></i><em>${esc(UNIVERSITY.short)} · ARM</em></div>` };
  const rows = loan
    ? `<tr><td>${fmtDate(loan.issued)}</td><td>${esc(card?.id || "—")}</td><td>${fmtDate(loan.due)}</td></tr>`
    : `<tr><td>${fmtDate(new Date().toISOString())}</td><td>${esc(card?.id || "—")}</td><td>${t("inHall")}</td></tr>`;
  const endpaper = { type: "endpaper", html: `<div class="pocket"><h4>${t("bookForm")}</h4><p>${esc(book.title)} · ${esc(book.inv)}</p>
    <table><thead><tr><th>${t("issued")}</th><th>${t("cardNo")}</th><th>${t("returnBy")}</th></tr></thead><tbody>${rows}<tr><td></td><td></td><td></td></tr><tr><td></td><td></td><td></td></tr></tbody></table></div>
    <p class="ex-libris">Ex libris · ${esc(UNIVERSITY.short)} ARM</p>` };
  const faces = spread ? [{ type: "empty" }, cover, endpaper, ...pages] : [cover, endpaper, ...pages];
  if (spread && faces.length % 2) faces.push({ type: "blank" });
  return faces;
}
const faceHTML = (face) => face ? `${face.html || ""}${face.num && face.type !== "title" ? `<span class="pg-num">${face.num}</span>` : ""}` : "";
const faceClass = (face) => `page ${face?.type || "blank"}`;
const maxView = () => R.spread ? R.faces.length / 2 - 1 : R.faces.length - 1;
function visibleFaces(view = R.view) { return R.spread ? [R.faces[view * 2], R.faces[view * 2 + 1]] : [R.faces[view]]; }

function openReader(book) {
  if (!book) return;
  if (dialog.open) dialog.close();
  keys.clear();
  R.book = book;
  R.spread = innerWidth >= 860 && innerHeight >= 480;
  R.faces = buildFaces(book, R.spread);
  R.view = 0;
  R.busy = false;
  $("reader-title").textContent = book.title;
  $("reader-author").textContent = book.author;
  reader.dataset.theme = readerPrefs.theme;
  reader.style.setProperty("--fs", readerPrefs.font);
  if (!reader.open) reader.showModal();
  world?.setReading(book);
  world?.setHeld(null);
  renderView();
  $("r-next").focus();
  const h = history[book.id] ||= { seen: [], at: Date.now(), last: 0 };
  h.at = Date.now();
  if (!progress.read) { progress.read = 1; }
  save();
  rustle();
}
function closeReader() { if (reader.open) reader.close(); }
reader.addEventListener("close", () => {
  if (R.book && history[R.book.id]) {
    history[R.book.id].last = R.spread ? R.view : Math.floor(R.view / 2);
    save();
  }
  world?.setReading(null);
  world?.setHeld(held ? bookById.get(held) : null);
  R.book = null;
  keys.clear();
});
function markSeen() {
  const h = history[R.book.id];
  if (!h) return;
  for (const face of visibleFaces()) {
    if (face?.num && face.type === "text" && !h.seen.includes(face.num)) h.seen.push(face.num);
  }
  save();
}
function renderView() {
  const el = $("book3d");
  const faces = visibleFaces();
  el.className = `book3d ${R.spread ? "spread" : "single"}${R.view === 0 ? " closed" : ""}`;
  el.innerHTML = R.spread
    ? `<div class="${faceClass(faces[0])} left">${faceHTML(faces[0])}</div><div class="${faceClass(faces[1])} right">${faceHTML(faces[1])}</div>`
    : `<div class="${faceClass(faces[0])} solo">${faceHTML(faces[0])}</div>`;
  const nums = faces.filter((f) => f?.num).map((f) => f.num);
  const totalPages = R.faces.filter((f) => f.num).length;
  $("r-pos").textContent = R.view === 0 ? t("coverLabel") : nums.length ? `${nums.join("–")} / ${totalPages}` : t("insideCover");
  $("r-prev").disabled = R.view === 0;
  $("r-next").disabled = R.view >= maxView();
  $("r-next-label").textContent = R.view === 0 ? t("openBook") : t("nextPage");
  const last = history[R.book.id]?.last || 0;
  $("r-resume").hidden = !(R.view === 0 && last > 1);
  $("r-fav").setAttribute("aria-pressed", favs.has(R.book.id));
  $("r-fav").classList.toggle("on", favs.has(R.book.id));
  markSeen();
}
function flip(dir) {
  if (R.busy || !R.book) return;
  const next = R.view + dir;
  if (next < 0 || next > maxView()) return;
  rustle();
  if (reducedMotion) { R.view = next; renderView(); return; }
  R.busy = true;
  const el = $("book3d");
  const leaf = document.createElement("div");
  let className;
  if (R.spread) {
    if (dir > 0) {
      const under = R.faces[next * 2 + 1];
      const right = el.querySelector(".right");
      right.className = `${faceClass(under)} right`;
      right.innerHTML = faceHTML(under);
      className = "leaf to-left";
      leaf.innerHTML = `<div class="${faceClass(R.faces[R.view * 2 + 1])} leaf-front">${faceHTML(R.faces[R.view * 2 + 1])}</div><div class="${faceClass(R.faces[next * 2])} leaf-back">${faceHTML(R.faces[next * 2])}</div>`;
    } else {
      const under = R.faces[next * 2];
      const left = el.querySelector(".left");
      left.className = `${faceClass(under)} left`;
      left.innerHTML = faceHTML(under);
      className = "leaf to-right";
      leaf.innerHTML = `<div class="${faceClass(R.faces[R.view * 2])} leaf-front">${faceHTML(R.faces[R.view * 2])}</div><div class="${faceClass(R.faces[next * 2 + 1])} leaf-back">${faceHTML(R.faces[next * 2 + 1])}</div>`;
    }
  } else if (dir > 0) {
    const solo = el.querySelector(".solo");
    const under = R.faces[next];
    leaf.innerHTML = `<div class="${faceClass(R.faces[R.view])} leaf-front">${faceHTML(R.faces[R.view])}</div><div class="page blank leaf-back"></div>`;
    solo.className = `${faceClass(under)} solo`;
    solo.innerHTML = faceHTML(under);
    className = "leaf single-out";
  } else {
    leaf.innerHTML = `<div class="${faceClass(R.faces[next])} leaf-front">${faceHTML(R.faces[next])}</div><div class="page blank leaf-back"></div>`;
    className = "leaf single-in";
  }
  leaf.className = className;
  el.classList.remove("closed");
  if (R.spread && next === 0) el.classList.add("closing");
  el.append(leaf);
  requestAnimationFrame(() => requestAnimationFrame(() => leaf.classList.add("go")));
  setTimeout(() => { R.view = next; R.busy = false; renderView(); }, 640);
}
$("r-next").onclick = () => flip(1);
$("r-prev").onclick = () => flip(-1);
$("r-close").onclick = closeReader;
$("r-resume").onclick = () => {
  const last = history[R.book.id]?.last || 0;
  R.view = Math.min(maxView(), R.spread ? last : last * 2);
  rustle();
  renderView();
};
$("r-font").onclick = () => {
  const steps = [.9, 1, 1.12, 1.25];
  readerPrefs.font = steps[(steps.indexOf(readerPrefs.font) + 1) % steps.length] || 1;
  reader.style.setProperty("--fs", readerPrefs.font);
  writeJSON(KEY.reader, readerPrefs);
};
$("r-theme").onclick = () => {
  const order = ["sepia", "light", "dark"];
  readerPrefs.theme = order[(order.indexOf(readerPrefs.theme) + 1) % order.length];
  reader.dataset.theme = readerPrefs.theme;
  writeJSON(KEY.reader, readerPrefs);
};
$("r-fav").onclick = () => {
  if (!R.book) return;
  if (favs.has(R.book.id)) favs.delete(R.book.id); else favs.add(R.book.id);
  save();
  pop();
  renderView();
};
$("book3d").addEventListener("click", (event) => {
  if (R.busy || event.target.closest("a, button")) return;
  const r = event.currentTarget.getBoundingClientRect();
  flip(event.clientX < r.left + r.width * (R.spread ? .5 : .3) && R.view > 0 ? -1 : 1);
});
let swipe = null;
$("book3d").addEventListener("pointerdown", (event) => { swipe = { x: event.clientX, y: event.clientY }; });
$("book3d").addEventListener("pointerup", (event) => {
  if (!swipe) return;
  const dx = event.clientX - swipe.x, dy = event.clientY - swipe.y;
  swipe = null;
  if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) { event.preventDefault(); flip(dx < 0 ? 1 : -1); }
});

// --- O‘zaro ta’sir ----------------------------------------------------------------------------
function readHeld() {
  if (held) openReader(bookById.get(held));
  else notify(t("nothingHeld"));
}
function interact(target) {
  if (!target) return;
  if (target.book) takeBook(bookById.get(target.book));
  else if (target.desk) showDesk();
  else if (target.kiosk) showCatalog();
  else if (target.table !== undefined) {
    if (!world.sit(target.table)) return;
    if (held) setTimeout(() => readHeld(), 850);
    else notify(t("sitNoBook"), true);
  }
}

// --- Boshlash ---------------------------------------------------------------------------------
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
  world.begin(() => {
    notify(card ? t("welcomeBack", { name: card.first }) : t("welcome"), true);
    if (!card) guideToDesk();
  });
  renderQuests();
  renderHeld();
  $("help").focus({ preventScroll: true });
}
$("start").onclick = begin;
$("inspect").onclick = () => interact(currentTarget);
$("catalog").onclick = () => showCatalog();
$("formular").onclick = showFormular;
$("card-btn").onclick = showCard;
$("help").onclick = showHelp;
$("settings").onclick = showSettings;
$("time").onclick = cycleTime;
$("close").onclick = () => dialog.close();

window.addEventListener("keydown", (event) => {
  if (event.code === "ShiftLeft" || event.code === "ShiftRight") run = true;
  if (reader.open) {
    if (["ArrowRight", "PageDown", "Space"].includes(event.code)) { event.preventDefault(); flip(1); }
    if (["ArrowLeft", "PageUp"].includes(event.code)) { event.preventDefault(); flip(-1); }
    if (event.code === "Home" && R.view > 0) { R.view = 0; renderView(); }
    return;
  }
  if (dialog.open || !started || event.altKey || event.ctrlKey || event.metaKey) return;
  if (event.target instanceof HTMLInputElement) return;
  if (movement[event.code]) { event.preventDefault(); keys.add(movement[event.code]); return; }
  if (event.repeat) return;
  if (event.code === "KeyE") interact(currentTarget);
  if (event.code === "KeyR") readHeld();
  if (event.code === "KeyQ") putBack();
  if (event.code === "KeyG") clearGuide();
  if (event.code === "KeyN") cycleTime();
  if (event.code === "KeyB") showFormular();
  if (event.code === "KeyF") showCatalog();
  if (event.code === "KeyC") showCard();
  if (event.code === "KeyH") showHelp();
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

// Qarash: kursor ekran chetiga surilsa kamera buriladi; telefonda barmoq bilan tortish.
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

// --- Xarita -----------------------------------------------------------------------------------
const mapCanvas = $("map");
const mapCtx = mapCanvas.getContext("2d");
let mapBase;
let mapFns;
function buildMap() {
  const { rects, bounds, faces } = world.layout;
  const W = mapCanvas.width, H = mapCanvas.height;
  const sx = W / (bounds.x1 - bounds.x0), sz = H / (bounds.z1 - bounds.z0);
  const px = (x) => (x - bounds.x0) * sx, pz = (z) => (z - bounds.z0) * sz;
  mapBase = document.createElement("canvas");
  mapBase.width = W; mapBase.height = H;
  const c = mapBase.getContext("2d");
  c.fillStyle = "#56605a"; c.fillRect(0, pz(14), W, H - pz(14));
  c.fillStyle = "#3b4246"; c.fillRect(0, pz(19), W, H);
  c.fillStyle = "#3a2c22"; c.fillRect(px(-16), pz(-18), px(16) - px(-16), pz(14) - pz(-18));
  c.strokeStyle = "#e2b34a"; c.lineWidth = 1.5;
  c.strokeRect(px(-16), pz(-18), px(16) - px(-16), pz(14) - pz(-18));
  c.fillStyle = "#3a2c22"; c.fillRect(px(-1.6), pz(14) - 2, px(1.6) - px(-1.6), 4);
  const colors = { table: "#b08a5a", desk: "#e2b34a", kiosk: "#5aa0d0", display: "#d9b25a", locker: "#8895a0", plant: "#4f8f45", case: "#8a6a4a" };
  for (const r of rects) {
    c.fillStyle = r.kind === "case" && r.color ? r.color : colors[r.kind] || "#8a6a4a";
    c.fillRect(px(r.x - r.w / 2), pz(r.z - r.d / 2), Math.max(2, r.w * sx), Math.max(2, r.d * sz));
  }
  c.fillStyle = "#f4ecd8";
  c.font = "700 8px system-ui, sans-serif";
  c.textAlign = "center";
  c.textBaseline = "middle";
  for (const f of faces) c.fillText(String(f.face), px(f.x), pz(f.z));
  return { px, pz };
}
function drawMap() {
  if (!world) return;
  mapFns ??= buildMap();
  const { px, pz } = mapFns;
  const state = world.mapState();
  mapCtx.clearRect(0, 0, mapCanvas.width, mapCanvas.height);
  mapCtx.drawImage(mapBase, 0, 0);
  mapCtx.fillStyle = "#f0e6d2";
  for (const npc of state.npcs) { mapCtx.beginPath(); mapCtx.arc(px(npc.x), pz(npc.z), 2, 0, 7); mapCtx.fill(); }
  if (state.guide) {
    const pulse = 4 + Math.sin(performance.now() / 180) * 1.5;
    mapCtx.strokeStyle = "#ffd75e";
    mapCtx.lineWidth = 2;
    mapCtx.beginPath(); mapCtx.arc(px(state.guide.x), pz(state.guide.z), pulse, 0, 7); mapCtx.stroke();
  }
  const { x, z, yaw } = state.player;
  mapCtx.save();
  mapCtx.translate(px(x), pz(z));
  mapCtx.rotate(-yaw);
  mapCtx.fillStyle = "#ffd75e";
  mapCtx.strokeStyle = "#0d2747";
  mapCtx.lineWidth = 1.5;
  mapCtx.beginPath(); mapCtx.moveTo(0, -7); mapCtx.lineTo(5, 5); mapCtx.lineTo(0, 2.5); mapCtx.lineTo(-5, 5); mapCtx.closePath();
  mapCtx.stroke(); mapCtx.fill();
  mapCtx.restore();
}

// --- Asosiy sikl --------------------------------------------------------------------------------
let lastZone = "";
let wasSeated = false;
function targetLabel(target) {
  if (!target) return null;
  if (target.book) {
    const book = bookById.get(target.book);
    return [`${book.title} — ${book.author}`, "E"];
  }
  if (target.desk) return [t("talkLibrarian"), "E"];
  if (target.kiosk) return [t("openCatalogE"), "E"];
  if (target.table !== undefined) return [held ? t("sitRead") : t("sit"), "E"];
  return null;
}
let prev = performance.now();
let tick = 0;
function frame(time) {
  const dt = Math.min((time - prev) / 1000, .05);
  prev = time;
  if (world) {
    const input = { x: 0, y: 0, run: false };
    const canLook = started && !dialog.open && !reader.open;
    if (canLook) {
      cursorLook(dt);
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
      const target = cursor.used ? world.aim(cursor.x, cursor.y) : world.aim();
      placeAim();
      if (target !== currentTarget) {
        currentTarget = target;
        const label = targetLabel(target);
        $("inspect").hidden = !label;
        $("aim").classList.toggle("on", Boolean(label));
        if (label) { $("target-name").textContent = label[0]; $("target-key").textContent = label[1]; }
      }
      const seated = world.seated();
      if (seated !== wasSeated) {
        wasSeated = seated;
        $("hud").classList.toggle("seated", seated);
        if (seated) notify(held ? t("seatedHeld") : t("seatedHint"));
      }
      const zone = world.zone();
      const zoneText = zone.sec ? `${SECTIONS.findIndex((s) => s.id === zone.sec) + 1} · ${secName(zone.sec)}` : t(zone.key);
      if (zoneText !== lastZone) { lastZone = zoneText; $("location").textContent = zoneText; }
      tick = (tick + 1) % 4;
      if (tick % 2 === 0) drawMap();
      if (tick === 1) updateGuide();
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
    // Saqlangan holat: qo‘ldagi va uyga olingan kitoblar javonda ko‘rinmaydi
    if (held) { world.takeBook(held); world.setHeld(bookById.get(held)); }
    for (const loan of loans) world.takeBook(loan.id);
    document.documentElement.classList.add("world-ready");
    $("start").disabled = false;
    applyTexts();
    if (store.get(KEY.resume, "") === "1") { store.remove(KEY.resume); begin(); }
  } catch (error) {
    console.warn("3D sahnani ochib bo‘lmadi", error);
    fallback(t("noWorld"));
  }
})();
