<script>
/* ---------- app state ---------- */
const state = {
  mode: "example", lib: null, scope: "all", view: "profile", statsView: "films", stack: [], wn: "any", backupKeys: false,
  role: "c", sort: "most", catSort: "most", bestBy: "decade", relMode: "films", recentBy: "recent", peopleLimit: 50, diaryLimit: 40, crowd: null, insTab: "overview", yearTab: "overview", trend: "films",
  reviewQuery: "", reviewLimit: 30, cmp: null, cmpTab: "overview", cmpError: "", unfriend: null, drillLimit: 200,
};
let MY_LIB = null, EXAMPLE_LIB = null, STATS = null, YEARS = [], BASE_LIB = null, YEARS_OF = null;
const FILTER_VIEWS = new Set(["profile", "diary", "films", "people", "genres", "years", "crowd"]);
let IMG = imgBase(); // TMDB's picture server, or the relay where it can't be reached (05-core)
const showImages = !IN_VIEWER; // pages inside Claude can't load outside images
const VIEW_KEY = "cr-mview-v1";
const STATS_VIEWS = ["films", "people", "genres", "years", "crowd"];
const TOP_VIEWS = ["profile", "diary", ...STATS_VIEWS, "insights", "compare"];
const TITLES = { diary: "Diary", films: "Stats", people: "Stats", genres: "Stats", years: "Stats", crowd: "Stats", insights: "Insights", compare: "Compare" };
const REDUCED = matchMedia("(prefers-reduced-motion: reduce)").matches;
const svg = (body, sw = 2) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;
const CHEV = `<svg class="chev" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 3l5 5-5 5"/></svg>`;
const SEARCH_ICON = svg(`<circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5l5 5"/>`, 2.2);
const BACK = svg(`<path d="M15 5l-7 7 7 7"/>`, 2.4);
const CLOSE = svg(`<path d="M6 6l12 12M18 6L6 18"/>`, 2.4);
const ICON = {
  gear: svg(`<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>`, 1.8),
  review: svg(`<path d="M5 4h14a1 1 0 0 1 1 1v11a1 1 0 0 1-1 1H9l-4 3.5V5a1 1 0 0 1 1-1z"/><path d="M8.5 9h7M8.5 12.5h4.5"/>`, 1.9),
  next: svg(`<path d="M6 4.5v15l12-7.5z"/>`, 1.9),
  plus: svg(`<path d="M12 5v14M5 12h14"/>`, 2.2),
  heart: svg(`<path d="M12 20s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7.2a4.3 4.3 0 0 1 7.5 2.6C19.5 15.4 12 20 12 20z"/>`, 1.9),
  clock: svg(`<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>`, 1.9),
  rewatch: svg(`<path d="M4 12a8 8 0 0 1 13.7-5.6L20 8.5M20 4v4.5h-4.5M20 12a8 8 0 0 1-13.7 5.6L4 15.5M4 20v-4.5h4.5"/>`, 1.9),
  sparkle: svg(`<path d="M12 3l1.9 4.6L18.5 9.5l-4.6 1.9L12 16l-1.9-4.6L5.5 9.5l4.6-1.9z"/>`, 1.9),
  upload: svg(`<path d="M12 15V4M7.5 8.5L12 4l4.5 4.5"/><path d="M4 15.5v3A1.5 1.5 0 0 0 5.5 20h13a1.5 1.5 0 0 0 1.5-1.5v-3"/>`, 1.9),
  share: svg(`<path d="M12 3v12M7.5 7.5L12 3l4.5 4.5"/><path d="M5 12v6.5A1.5 1.5 0 0 0 6.5 20h11a1.5 1.5 0 0 0 1.5-1.5V12"/>`, 1.9),
  plus: svg(`<path d="M12 5v14M5 12h14"/>`, 2.2),
  filter: svg(`<path d="M4 5h16l-6.2 7.4V18l-3.6 1.8v-7.4z"/>`, 1.9), ticket: svg(`<path d="M3 9a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v1.5a1.5 1.5 0 0 0 0 3V15a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-1.5a1.5 1.5 0 0 0 0-3z"/><path d="M13 7v10"/>`, 1.9),
};

// (your own diary's films only ever take their own details: the example's few hand-written credits used to stand in
// for a film of the same name not looked up yet, so a guest with no key saw a handful of actors counted from those)
function metaOf(f) {
  if (f.fy) return f.fy; // a film of For you (06s) carries its own details
  if (f.listed) { const m = LMETA()[f.key]; return m && !m.miss ? m : null; } // a film only on your lists (06-lookup)
  if (state.mode === "example") return EXAMPLE_META[f.key] || null;
  const m = META[f.key];
  return m && !m.miss ? m : null;
}

/* ---------- speed: results worked out once per change of data, and screens patched rather than redrawn ---------- */
let MEMO = new Map(), memoTag = [];
// The stats, insights and comparisons for this diary, worked out once until something in the data changes.
function memo(key, fn) {
  const tag = [state.lib, META, LBX, FRIENDS, DATA_REV];
  if (tag.some((x, i) => x !== memoTag[i])) { MEMO = new Map(); memoTag = tag; }
  if (!MEMO.has(key)) MEMO.set(key, fn());
  return MEMO.get(key);
}
const statsOf = (scope) => memo(`stats|${scope}`, () => computeStats(state.lib, metaOf, scope));
const memoReady = (key) => [state.lib, META, LBX, FRIENDS, DATA_REV].every((x, i) => x === memoTag[i]) && MEMO.has(key);
// A part of a screen worked out a moment after the screen shows, when you arrive on it and it isn't worked out yet with a
// big diary: the habits under Stats › Films and genres as you rate them under Breakdown (the whole diary's insights) held
// those views up for 0.6 s, 2.7 s on a slow phone, when the app reopened on them. A redraw of the screen you're on still
// works it out at once, so nothing blinks while films are looked up. Gives null until it's ready.
let ARRIVING = false, SOON_QUEUED = false;
function soon(key, fn) {
  if (!ARRIVING || memoReady(key) || !BASE_LIB || BASE_LIB.films.length < PEOPLE_QUICK_FROM) return memo(key, fn);
  if (!SOON_QUEUED) {
    SOON_QUEUED = true;
    const lib = state.lib, frame = () => new Promise((r) => requestAnimationFrame(() => setTimeout(r, 0)));
    (peopleLater(BASE_LIB) ? warmPeople(BASE_LIB, metaOf) : frame()).then(() => {
      SOON_QUEUED = false;
      if (state.lib === lib) memo(key, fn);
      render();
    });
  }
  return null;
}
const soonCard = (what) => `<div class="card soon"><p class="status">Working out ${what}…</p></div>`;
// Puts new HTML into place by changing only what differs: loaded posters stay, side-scrolled rows keep their
// place, and nothing flashes. Children with data-k keep their element when they move.
function morph(el, html) {
  const t = document.createElement("template");
  t.innerHTML = html;
  patchKids(el, t.content);
}
function patchKids(a, b) {
  const keyed = new Map();
  for (let c = a.firstChild; c; c = c.nextSibling) if (c.nodeType === 1 && c.hasAttribute("data-k")) keyed.set(c.getAttribute("data-k"), c);
  let x = a.firstChild, y = b.firstChild;
  while (y) {
    const next = y.nextSibling, k = y.nodeType === 1 ? y.getAttribute("data-k") : null;
    if (k != null) {
      const m = keyed.get(k);
      if (m && m.nodeName === y.nodeName) { keyed.delete(k); if (m === x) x = x.nextSibling; else a.insertBefore(m, x); patchNode(m, y); }
      else a.insertBefore(y, x);
    } else if (x && x.nodeType === y.nodeType && x.nodeName === y.nodeName && !(x.nodeType === 1 && x.hasAttribute("data-k"))) { patchNode(x, y); x = x.nextSibling; }
    else a.insertBefore(y, x);
    y = next;
  }
  while (x) { const n = x.nextSibling; a.removeChild(x); x = n; }
}
function patchNode(x, y) {
  if (x.nodeType !== 1) { if (x.nodeValue !== y.nodeValue) x.nodeValue = y.nodeValue; return; }
  if (x.nodeName === "IMG" && x.getAttribute("src") === y.getAttribute("src")) return;
  const was = x.getAttribute("value") || "", wasName = x.getAttribute("name");
  for (let i = x.attributes.length - 1; i >= 0; i--) { const n = x.attributes[i].name; if (!y.hasAttribute(n) && !(n === "open" && x.nodeName === "DETAILS")) x.removeAttribute(n); }
  for (const { name, value } of y.attributes) if (x.getAttribute(name) !== value) x.setAttribute(name, value);
  // a text box keeps what was typed into it, unless the app now wants something else there, or the box now stands for
  // another field (the screen shifted): then what was typed belongs to that other field, not this one
  if (x.nodeName === "INPUT") { const v = y.getAttribute("value") || ""; if (wasName !== y.getAttribute("name") || (x !== document.activeElement && x.value !== v && was !== v)) x.value = v; return; }
  patchKids(x, y);
}

let renderQueued = false;
// Film details or averages arrived: work everything out again, once per frame at most.
function scheduleRender() {
  DATA_REV++;
  if (renderQueued) return;
  renderQueued = true;
  requestAnimationFrame(() => { renderQueued = false; render(); });
}
function saveView() { store.set(VIEW_KEY, { scope: state.scope, mode: state.mode, view: state.view }); }
const tabOf = (view) => STATS_VIEWS.includes(view) ? "stats" : view;
let screenKey = "", SCROLL = {};

// Draws the current screen. `motion` is how it arrived: "push", "pop" or "tab".
const PEOPLE_VIEWS = new Set(["people", "years", "insights", "compare"]);
function render(motion) {
  if (state.mode === "mine" && !MY_LIB) state.mode = "example";
  state.lib = state.mode === "mine" ? MY_LIB : EXAMPLE_LIB;
  // nothing imported: an import screen, not the made-up example (that needs ?example in the address)
  const empty = !MY_LIB && !SHOW_EXAMPLE;
  document.body.classList.toggle("nodata", empty);
  if (empty && !state.stack.length) {
    renderTop(null, true);
    $("#screen").innerHTML = welcomeScreen(); screenKey = "welcome";
    siteRestore();
    syncHash();
    return;
  }
  BASE_LIB = state.lib;
  if (YEARS_OF !== BASE_LIB) { YEARS_OF = BASE_LIB; YEARS = [...new Set(BASE_LIB.entries.map((e) => e.date.slice(0, 4)))].sort().reverse(); }
  if (state.scope !== "all" && !YEARS.includes(state.scope)) state.scope = "all";
  // the filters narrow Profile, Diary and Stats (and what they open), not Insights or Compare
  if (FILTER_VIEWS.has(state.view)) state.lib = filteredLib(BASE_LIB, metaOf);
  STATS = statsOf(state.scope);
  LISTS = new Map();
  const d = state.stack[state.stack.length - 1];
  renderTop(d);
  // a screen that needs everyone's credits, first in a visit with a big diary: its top and a line, then the screen a
  // moment later (the app reopens on the last tab used; People, Years, Insights and Compare held it up for seconds)
  const cold = !d && PEOPLE_VIEWS.has(state.view) && peopleLater(BASE_LIB);
  const key = d ? `${state.stack.length}:${d.type}:${d.title}` : state.view;
  ARRIVING = key !== screenKey;
  // (a plain redraw: the stats' people lists are worked out when first asked for, so nothing already worked out is thrown away)
  if (cold) warmPeople(BASE_LIB, metaOf).then(() => render());
  let html = d ? detailScreen(d, STATS) : cold ? (STATS_VIEWS.includes(state.view) ? statsHead() : scopeBar()) + `<div class="card soon"><p class="status">Counting the people in your films…</p></div>`
    : SCREENS[state.view](STATS);
  // with a filter on, a heading over nothing ("No films…") is left out with its empty note
  if (state.lib.filtered) html = dropEmpties(html, (root) => { for (const e of root.querySelectorAll(".empty")) { const h = e.previousElementSibling; if (h && h.classList.contains("sh")) h.remove(); e.remove(); } });
  const el = $("#screen"), fresh = ARRIVING;
  ARRIVING = false;
  if (fresh) { el.innerHTML = html; screenKey = key; } else morph(el, html);
  siteRestore(); // what's typed in the diary-on-the-site boxes survives the redraw
  for (const b of document.querySelectorAll(".tabbar [data-view]")) {
    if (b.dataset.view === tabOf(state.view)) b.setAttribute("aria-current", "page"); else b.removeAttribute("aria-current");
  }
  if (fresh) {
    const cal = $(".cal-wrap", el);
    if (cal) cal.scrollLeft = cal.scrollWidth;
    for (const on of el.querySelectorAll(".scopes [aria-pressed=true], .chips [aria-pressed=true], .utabs [aria-pressed=true]")) {
      const bar = on.parentElement;
      if (on.offsetLeft + on.offsetWidth > bar.clientWidth) bar.scrollLeft = on.offsetLeft - 16;
    }
  }
  if (motion && !REDUCED) { el.classList.remove("enter-push", "enter-pop", "enter-tab"); void el.offsetWidth; el.classList.add(`enter-${motion}`); }
  fillFilmo(el);
  watchMore(el);
  syncHash();
  requestAnimationFrame(updateTop);
  warmUp();
}
// While nothing is happening, work out Insights for all years and the chosen year, so its tab opens at once: one piece
// per idle moment, so a tap in between isn't kept waiting behind all of it.
let warmQueued = false;
function warmUp() {
  if (warmQueued) return;
  warmQueued = true;
  const idle = window.requestIdleCallback || ((fn) => setTimeout(fn, 1200));
  const lib = state.lib, Y = state.scope !== "all" ? state.scope : YEARS[0];
  // and Back in time's working out, so People › Back in time opens at once (it took 1.9 s the first time on a slow phone)
  const steps = [allInsights, allStudy, ...(Y ? [() => yearInsights(Y), () => yearStudy(Y)] : []), () => asofIndex(lib)];
  const next = () => idle(() => {
    // stop if the diary changed meanwhile (the next redraw starts again) or isn't the whole diary (filters on)
    if (state.lib !== lib || !lib.entries.length || lib.filtered || !steps.length) { warmQueued = false; return; }
    steps.shift()();
    if (steps.length) next(); else warmQueued = false;
  }, { timeout: 5000 });
  // after everyone's credits are worked out (`warmPeople`), which these need: before, they did it in one go themselves
  if (peopleLater(BASE_LIB)) warmPeople(BASE_LIB, metaOf).then(next); else next();
}
$("#screen").addEventListener("animationend", (e) => { if (e.target.id === "screen") e.target.classList.remove("enter-push", "enter-pop", "enter-tab"); });

function renderTop(d, welcome) {
  $("#top").classList.toggle("detail", !!d);
  $("#nav-left").innerHTML = d ? `<button class="nav-btn" type="button" data-act="back">${BACK}<span class="sr-only">Back</span></button>`
    : welcome ? "" : `<button class="nav-btn" type="button" data-act="search">${SEARCH_ICON}<span class="sr-only">Search</span></button>`;
  const who = state.mode === "example" ? "Example diary" : state.lib.profile.username || "Your diary";
  $("#nav-title").textContent = welcome ? "Credits Roll" : d ? d.title : state.view === "profile" ? who : TITLES[state.view];
  // Profile, Diary and Stats can be filtered: the button lights up while a filter is on
  const filt = !welcome && !d && FILTER_VIEWS.has(state.view) ? `<button class="nav-btn filt${filterOn() ? " on" : ""}" type="button" ${dl(D.filters())}>${ICON.filter}<span class="sr-only">${filterOn() ? `Filter: ${esc(filterText())}` : "Filter"}</span></button>` : "";
  const thLog = !welcome && !d && typeof theatreEditable === "function" && theatreEditable() && typeof theatreList === "function" && theatreList(state.lib) ? `<button class="nav-btn" type="button" data-act="thlog" title="Quick log theatre screening">${ICON.ticket}<span class="sr-only">Log theatre screening</span></button>` : ""; const log = !welcome && !d && canLog() ? `<button class="nav-btn log" type="button" data-act="log">${ICON.plus}<span class="sr-only">Log a film</span></button>` : "";
  $("#nav-right").innerHTML = thLog + log + filt + (welcome || (!d && state.view === "profile") ? `<button class="nav-btn" type="button" data-act="settings">${ICON.gear}<span class="sr-only">Import &amp; settings</span></button>` : "");
}
// Nothing imported (or this browser lost hold of it): how to bring your diary in.
function welcomeScreen() {
  const why = LOAD_ERROR ? `<div class="card notice"><p class="title">Your saved diary couldn't be read</p><p class="status err">${esc(LOAD_ERROR)}</p><p class="status">Import your export again.</p></div>`
    : store.failed ? `<div class="card notice"><p class="title">Your diary isn't showing</p><p class="status">This browser's saved data couldn't be opened just now. Close the app completely and open it again. If it still isn't there, import your export or a backup file again.</p></div>` : "";
  return `<section class="hero"><div class="hero-bg" aria-hidden="true"></div><div class="hero-in">
      <span class="avatar xl" aria-hidden="true">${ICON.sparkle}</span><h2 class="hname">Credits Roll</h2></div></section>
    ${why}<div class="card glow notice"><p class="title">Import your diary</p>
      <ol class="steps"><li>On <a href="https://letterboxd.com/settings/data/" target="_blank" rel="noopener">letterboxd.com</a>, open Settings → Data and choose Export your data.</li>
        <li>Import the ZIP here.</li></ol>
      <button class="btn green block" type="button" data-act="import">${ICON.upload}Import Letterboxd ZIP</button><p class="note try-example">No export handy? <a href="?example">Try an example diary</a></p>
      ${state.importError ? `<p class="status err" role="alert">${esc(state.importError)}</p>` : ""}</div><div data-sitebox="open">${siteBox("open")}</div>
    ${IN_VIEWER ? `<p class="note">This Claude version keeps its own copy of an import. Your saved diary is on the website, <a href="https://sjnift.github.io/bogie1946/" target="_blank" rel="noopener">sjnift.github.io/bogie1946</a>.</p>` : ""}
    <div class="foot"><p class="stamp">Updated ${builtText()}${IN_VIEWER ? "" : ' · <a href="desktop.html">Desktop version</a>'}</p></div>`;
}
// The header frosts over once the screen scrolls under it.
function updateTop() { $("#top").classList.toggle("solid", window.scrollY > 12); }
window.addEventListener("scroll", () => { if (!renderQueued) requestAnimationFrame(updateTop); }, { passive: true });

// Switches tab (or Stats section), keeping where each one was scrolled to.
function goTo(view, opts = {}) {
  const same = state.view === view && !state.stack.length;
  if (same && !opts.force) { window.scrollTo({ top: 0, behavior: REDUCED ? "auto" : "smooth" }); return; }
  if (!state.stack.length) SCROLL[state.view] = window.scrollY;
  Object.assign(state, { view, stack: [], forgetArmed: false, importNote: opts.keepNote ? state.importNote : "" });
  if (STATS_VIEWS.includes(view)) state.statsView = view;
  if ($("#sheet").open) closeSheetThen();
  saveView();
  render("tab");
  window.scrollTo(0, opts.top ? 0 : SCROLL[view] || 0);
}
function push(entry) {
  entry.ret = window.scrollY;
  state.stack.push(entry);
  render("push");
  window.scrollTo(0, 0);
}
function pop() {
  const d = state.stack.pop();
  render("pop");
  window.scrollTo(0, d ? d.ret : 0);
}
// A "Show more" that loads itself when scrolled to.
let moreObs = null;
function watchMore(root) {
  if (!("IntersectionObserver" in window)) return;
  if (!moreObs) moreObs = new IntersectionObserver((xs) => { for (const x of xs) if (x.isIntersecting && x.target.isConnected) { moreObs.unobserve(x.target); loadMore(x.target); } }, { rootMargin: "600px 0px" });
  moreObs.disconnect();
  for (const b of root.querySelectorAll("[data-auto]")) moreObs.observe(b);
}

/* ---------- pieces ---------- */
const sh = (label, right = "") => `<div class="sh"><h3>${label}</h3>${right}</div>`;
const seeAll = (attrs, label = "See all") => `<button class="more" type="button" ${attrs}>${label}${CHEV}</button>`;
const ltitle = (t, sub = "") => `<div class="lt"><div><h2 class="ltitle">${t}</h2>${sub ? `<p class="lt-sub">${sub}</p>` : ""}</div></div>`;
const scopeBar = (label = "All time") => `<div class="scopes" id="scopes" role="group" aria-label="Time period">${["all", ...YEARS].map((y) =>
  `<button class="scope" type="button" data-scope="${y}" aria-pressed="${y === state.scope}">${y === "all" ? label : y}</button>`).join("")}</div>` +
  (FILTER_VIEWS.has(state.view) && !state.stack.length ? filterStripHtml(STATS ? STATS.films.length : state.lib.films.length) : "");
const imgTag = (src) => `<img class="fade" src="${IMG}${esc(src)}" alt="" loading="lazy" decoding="async">`;
function avatar(p, size) {
  const ph = showImages && p.key && PHOTOS[p.key];
  return `<span class="avatar ${size}" aria-hidden="true">${esc(initials(p.name || "?"))}${ph ? imgTag(ph) : ""}</span>`;
}
function poster(f) {
  const m = metaOf(f);
  const pic = showImages && m && m.poster;
  return `<span class="poster${pic ? "" : " card"}"><span class="ph${titleFit(f.name)}"${pic ? "" : titleLenAttr(f.name)}>${esc(f.name)}<small>${f.year || ""}</small></span>${pic ? imgTag(m.poster) : ""}</span>`;
}
const likeMark = (f) => f.liked ? '<span class="heart" aria-label="liked">♥</span>' : "";
function posterItem(f, to, caption) {
  return `<button class="pitem" type="button" data-k="${esc(f.key)}" ${dl(to || D.film(f))} title="${esc(f.name)}${f.year ? ` (${f.year})` : ""}">${poster(f)}${caption ?? `<span class="pmeta"><span class="stars">${stars(f.rating)}</span>${likeMark(f)}</span>`}</button>`;
}
const posterGrid = (films, cls = "") => `<div class="pgrid ${cls}">${films.map((f) => posterItem(f)).join("")}</div>`;
const filmsTitle = (p) => `${plural(p.count, "film")}${p.avg ? ` · ★ ${p.avg.toFixed(2)} average` : ""}`;
function personRow(p, rank, sortBest) { // rank: its place, "=4" when shared (`tieRanks`)
  return `<button class="prow" type="button" data-k="${esc(p.name)}" data-list="${reg(p.name, filmsTitle(p), p.films, p)}">
    <span class="rk">${rank}</span>${avatar(p, "md")}
    <span style="min-width:0"><span class="nm">${esc(p.name)}</span><span class="sub">${sortBest ? plural(p.count, "film") : p.avg ? `★ ${p.avg.toFixed(2)} average` : "No ratings"}</span></span>
    <span class="val">${sortBest ? p.avg.toFixed(2) : fmtN(p.count)}</span>${CHEV}</button>`;
}
function catRow(c, max, sortBest) {
  const w = sortBest ? c.avg / 5 : c.count / max;
  return `<button class="prow cat" type="button" data-list="${reg(c.name, filmsTitle(c), c.films)}">
    <span class="nm">${esc(c.name)}</span><span class="mini" aria-hidden="true"><span style="width:${(w * 100).toFixed(1)}%"></span></span>
    <span class="val" style="text-align:right">${sortBest ? c.avg.toFixed(2) : fmtN(c.count)}</span>${CHEV}</button>`;
}
const needMeta = () => `<div class="card glow" style="margin-top:16px"><p class="title">No cast or crew yet</p>
  <p class="status">Letterboxd's export lists your films, dates and ratings, but not who's in them. Fill them in once, in Settings.</p>
  <button class="btn green" type="button" data-act="settings">Fill in cast &amp; crew</button></div>`;
const segBar = (key, items, cur, cls = "") => `<div class="seg ${cls}" role="group">${items.map(([v, l]) => `<button type="button" data-${key}="${v}" aria-pressed="${v === cur}">${l}</button>`).join("")}</div>`;
const chipBar = (key, items, cur) => `<div class="chips" role="group">${items.map(([v, l]) => `<button class="chip" type="button" data-${key}="${v}" aria-pressed="${v === cur}">${l}</button>`).join("")}</div>`;
const utabs = (key, items, cur) => `<div class="utabs" role="group">${items.map(([v, l]) => `<button class="utab" type="button" data-${key}="${v}" aria-pressed="${v === cur}">${l}</button>`).join("")}</div>`;

/* ---------- Profile ---------- */
function profileScreen(s) {
  const ex = state.mode === "example", lib = state.lib;
  const name = ex ? "Example diary" : lib.profile.name || lib.profile.username || "Your diary";
  const joined = !ex && lib.profile.joined ? `Member since ${MONTHS_LONG[+lib.profile.joined.slice(5, 7) - 1]} ${lib.profile.joined.slice(0, 4)}` : "";
  const handle = ex ? `<span class="pill">Example</span>` : [lib.profile.name && lib.profile.username ? `@${esc(lib.profile.username)}` : "", joined].filter(Boolean).join(" · ");
  const hours = Math.round(s.minutes / 60);
  const stat = (to, v, label) => to ? `<button type="button" ${dl(to)}><b>${v}</b><span>${label}</span></button>` : `<div><b>${v}</b><span>${label}</span></div>`;
  // the backdrop: the best-rated films with posters, blurred
  const pics = showImages ? s.films.filter((f) => f.rating && metaOf(f) && metaOf(f).poster).sort((a, b) => b.rating - a.rating || lastSeen(b).localeCompare(lastSeen(a))).slice(0, 3) : [];
  const hero = `<section class="hero"><div class="hero-bg" aria-hidden="true">${pics.map((f) => `<img src="${IMG}${esc(metaOf(f).poster)}" alt="" decoding="async">`).join("")}</div>
    <div class="hero-in">${avatar({ name: ex ? "Example" : lib.profile.username || "You" }, "xl")}<h2 class="hname">${esc(name)}</h2><p class="hhandle">${handle}</p>
    <div class="hstats">${stat(s.films.length && DR.films(s), fmtN(s.films.length), "Films")}${stat(s.timed && DR.runtime(s), s.timed ? fmtN(hours) : "—", "Hours")}
      ${stat(s.entries.length && DR.diary(s), fmtN(s.entries.length), "Entries")}${stat(s.rated && DR.rated(s), s.avgRating ? s.avgRating.toFixed(2) : "—", "Average")}</div></div></section>`;
  const notice = ex ? `<div class="card glow notice"><p class="title">This is an example diary, not yours.</p>
      <p class="status">Export your data from Letterboxd (Settings → Data → Export your data), then import the ZIP here. Your files stay in this browser.</p>
      <button class="btn green block" type="button" data-act="import">${ICON.upload}Import your export</button></div>` : "";
  const note = state.importNote ? `<div class="card notice"><p class="status" style="color:var(--ink-1)">${esc(state.importNote)}</p>${MY_LIB && MY_LIB.reviews.length ? `<button class="btn block" type="button" data-act="reviews">See your reviews</button>` : ""}</div>` : "";
  const total = lib.films.length, have = lib.films.filter((f) => metaOf(f)).length;
  // only while there's something to do: films never looked up (not ones TMDB has no match for)
  const todo = IN_VIEWER ? new Set(lib.films) : new Set(needsLookup(lib, "tmdb"));
  const fill = !ex && (job.running || lib.films.some((f) => !metaOf(f) && todo.has(f))) ? `<button class="banner" type="button" data-act="settings"><span class="ico g">${ICON.sparkle}</span>
      <span><b>${job.running ? "Looking up cast &amp; crew" : "Fill in cast &amp; crew"}</b><small>${job.running ? `${fmtN(job.done)} of ${fmtN(job.total)} films` : `${fmtN(have)} of ${plural(total, "film")} have details`}</small>
      <span class="meter" aria-hidden="true"><span style="width:${Math.round((job.running ? job.done / Math.max(1, job.total) : have / Math.max(1, total)) * 100)}%"></span></span></span>${CHEV}</button>`
    : !ex && MY_LIB && partsNotice(MY_LIB).length ? `<button class="banner" type="button" data-act="settings"><span class="ico o">${ICON.sparkle}</span>
      <span><b>${plural(partsNotice(MY_LIB).length, "part")} to check</b><small>${partsNotice(MY_LIB).length === 1 ? "A famous name far down a big cast, left out as a walk-on" : "Famous names far down a big cast, left out as walk-ons"}</small></span>${CHEV}</button>` : "";
  const nReviews = lib.reviewTextMissing ? s.reviews : reviewsIn(lib, s.scope === "all" ? null : s.scope).length;
  const tile = (attrs, ico, cls, label, sub) => `<button class="tile" type="button" ${attrs}><span class="ico ${cls}">${ico}</span><span style="min-width:0"><b>${label}</b><small>${sub}</small></span></button>`;
  const tiles = `<div class="tiles">${tile(`data-act="reviews"`, ICON.review, "b", "Reviews", plural(nReviews, "review"))}
    ${tile(lib.watchlistFilms.length ? `data-act="watchnext"` : `${dl(DR.watchlist(lib))}`, ICON.next, "g", "Watch next", lib.watchlistFilms.length ? `${fmtN(lib.watchlistFilms.length)} on your watchlist` : "Needs a watchlist")}
    ${tile(s.likes ? dl(DR.liked(s)) : `data-act="liked"`, ICON.heart, "r", "Liked", plural(s.likes, "film"))}
    ${everRewatched(BASE_LIB || lib) ? tile(s.rewatches ? dl(DR.rewatches(s)) : `data-view="diary"`, ICON.rewatch, "s", "Rewatches", plural(s.rewatches, "rewatch", "rewatches"))
      // a diary that never marks a rewatch: Back in time, which was a chip off the screen under Stats › People (Nov 2026)
      : tile(`data-act="asof"`, ICON.clock, "s", "Back in time", "Who led when")}</div>`;
  const recent = s.entries.slice(-12).reverse();
  // Recently watched, or (its other tab, 6 Nov 2026) the four best rated of the last six months
  const favs = state.recentBy === "fav", R = favs && recent.length ? recentFavs(s.entries, s.scope) : null;
  const recentSw = segBar("recentby", [["recent", "Recently watched"], ["fav", "Recent favourites"]], favs ? "fav" : "recent", "small");
  const recentRow = !recent.length ? "" : favs
    ? sh("Recent favourites") + recentSw + (R.films.length ? `<div class="pgrid favs">${R.films.map((c) => posterItem(c.f, D.film(c.f, { entry: c.entry }), `<span class="pmeta">${c.rating ? `<span class="stars">${stars(c.rating)}</span>` : ""}${likeMark(c.f)}</span><span class="mdate">${fmtDate(c.last)}</span>`)).join("")}</div>`
      : `<div class="empty">${R.watched ? "Nothing you watched" : "Nothing watched"} from ${fmtDate(R.start)} to ${fmtDate(R.end)} has a rating or a like yet.</div>`) + `<p class="status favs-note">${esc(favsLine(R))}</p>`
    : sh(s.scope === "all" ? "Recently watched" : `Last watched in ${s.scope}`, seeAll(`data-view="diary"`, "Diary")) + recentSw +
    `<div class="scroller">${recent.map((e) => posterItem(e.film, D.film(e.film, { entry: e }), `<span class="pmeta"><span class="stars">${stars(e.rating)}</span>${e.rewatch ? '<span class="rewatch" aria-label="rewatch">↻</span>' : ""}${likeMark(e.film)}</span><span class="mdate">${fmtDate(e.date)}</span>`)).join("")}</div>`;
  const T = s.scope === "all" ? onThisDay(lib) : null;
  const otd = T && T.entries.length ? sh(esc(T.title), T.entries.length > 4 ? seeAll(dl(T.to)) : "") +
    `<div class="scroller">${T.entries.slice(0, 12).map((e) => posterItem(e.film, D.film(e.film, { entry: e }), `<span class="pmeta"><span class="stars">${stars(e.rating)}</span></span><span class="mdate">${T.week ? fmtDate(e.date) : e.date.slice(0, 4)}</span>`)).join("")}</div>` : "";
  const ratings = s.rated ? sh("Ratings", `<span class="count">${plural(s.rated, "film")} · ★ ${s.avgRating.toFixed(2)}</span>`) + `<div class="card">` +
    colChart(s.spread.map((x) => ({ a: x.count, b: 0, label: x.r === 0.5 ? "½" : x.r % 1 ? "" : `${x.r}★`, tip: `${stars(x.r)} · ${plural(x.count, "film")}`, to: x.count && DR.rating(s.films, x.r) })), "How many films you gave each rating", "", 84, { y: "Films", x: "Rating given" })
      .replace('class="chart"', 'class="chart slate"') + `</div>` : "";
  const strip = (label, data, role) => {
    const list = data.most.slice(0, 12);
    if (!list.length) return "";
    return sh(label, seeAll(`data-act="people" data-role="${role}"`)) +
      `<div class="scroller">${list.map((p) => `<button class="pcard" type="button" data-k="${esc(p.name)}" data-list="${reg(p.name, filmsTitle(p), p.films, p)}">
        ${avatar(p, "lg")}<span class="nm">${esc(p.name)}</span><span class="ct">${plural(p.count, "film")}</span></button>`).join("")}</div>`;
  };
  // with a big diary, the first drawing of a visit has the people a moment after the rest (they took most of its time)
  const later = s.withMeta && peopleLater(BASE_LIB || lib);
  if (later) warmPeople(BASE_LIB || lib, metaOf).then(() => render());
  const people = !s.withMeta ? "" : later ? `<div class="card soon"><p class="status">Counting the people in your films…</p></div>`
    : strip("Most watched actors", s.cast, "c") + strip("Most watched directors", s.directors, "d");
  const reimport = !ex && lib.reviewTextMissing ? mReimport() : "";
  const onSite = ex ? "" : `<div data-sitebox="open">${siteBox("open")}</div>`; // a newer copy of the diary is on the site
  const iosTip = iosTipDue() ? `<div class="card notice"><p class="title">Add Credits Roll to your Home Screen</p><p class="status">${esc(IOS_TIP_TEXT)}</p>
    <button class="btn block" type="button" data-iostip>Got it</button></div>` : "";
  const when = s.scope === "all" ? "all time" : s.scope;
  const storyRow = BASE_LIB && BASE_LIB.entries.length ? `<div class="storyrow"><button class="btn green" type="button" ${dl(D.story(s.scope))}>${ICON.next}Play ${esc(when)} as a story</button>
    <button class="btn" type="button" ${dl(D.share(s.scope))}>${ICON.share}<span class="sr-only">Share ${esc(when)} as a picture</span></button>
    <button class="btn quizbtn" type="button" ${dl(D.quiz(s.scope))}>${ICON.sparkle}Take the quiz on ${esc(when)}</button></div>` : "";
  // the best-rated decade, featured, then the second and third (the owner's call, Oct 2026)
  const fav = favouriteCards(s, 3), decade = fav ? `<div style="margin-top:22px">${fav}</div>` : "";
  // For you (06s): a hundred films you'd love, a screen of its own
  const fyRow = !ex && MY_LIB ? `<button class="banner fy" type="button" data-act="foryou"><span class="ico g">${ICON.sparkle}</span><span><b>100 films you'd love</b><small>${FY && FY.user === (MY_LIB.profile.username || "") ? `Picked ${esc(fmtDate(FY.at.slice(0, 10)))} from your ratings and likes` : "Picked from your ratings, likes and favourite people"}</small></span>${CHEV}</button>` : "";
  // your lists (06t-lists), the same whatever the year (a filter narrows them)
  const lists = lib.lists || [];
  const listRow = lists.length ? sh("Lists", `<span class="count">${plural(lists.length, "list")}</span>`) + `<div class="scroller lists">${lists.map((L) =>
    `<button class="lcard" type="button" data-k="${esc(L.name)}" ${dl(listDrill(L))}><span class="lstack" aria-hidden="true">${L.items.slice(0, 4).map((x) => poster(x.f)).join("")}</span>
      <span class="nm">${esc(L.name)}</span><span class="ct">Seen ${fmtN(L.seen)} of ${fmtN(L.items.length)}</span><span class="lbar" aria-hidden="true"><span style="width:${listPct(L)}%"></span></span></button>`).join("")}</div>` : "";
  return hero + scopeBar() + onSite + notice + note + iosTip + reimport + fill + tiles + fyRow + storyRow + recentRow + otd + decade + listRow + ratings + people;
}

/* ---------- Stats: films, people, genres ---------- */
const statsHead = () => ltitle("Stats") + scopeBar() + segBar("view", [["films", "Films"], ["people", "People"], ["genres", "Breakdown"], ["years", "Years"], ["crowd", "vs. Others"]], state.view, "five");
function peopleScreen(s) {
  if (state.role === "asof") state.role = "c"; // Back in time moved to Insights (5 Nov 2026)
  const role = state.role;
  const data = { c: s.cast, v: s.voice, d: s.directors, w: s.writers, p: s.dop, m: s.music }[role] || s.cast;
  const best = state.sort === "best";
  const list = best ? data.best : data.most;
  const chips = statsHead() + chipBar("role", [["c", "Actors"], ["v", "Voices"], ["d", "Directors"], ["w", "Writers"], ["p", "Camera"], ["m", "Music"]], role);
  const head = chips + segBar("sort", [["most", "Most watched"], ["best", "Highest rated"]], state.sort, "small");
  if (!s.withMeta) return head + needMeta();
  const note = role === "c" ? castRuleShort() : role === "v" ? "Voice roles in animation, narration and the like, counted apart from on-screen acting. Additional voices and cameos don't count." : "";
  const bestNote = best ? `${note ? " " : ""}${role === "c" ? castBarText(s) : `Highest rated needs ${s.minRated} or more rated films.`}` : "";
  const val = (p) => best ? `★ ${p.avg.toFixed(2)}` : plural(p.count, "film");
  const R = tieRanks(list, best ? (p) => p.avg.toFixed(2) : (p) => p.count);
  const podium = list.length >= 3 ? `<div class="podium">${[1, 0, 2].map((i) => { const p = list[i];
    return `<button class="pod${i ? "" : " first"}" type="button" data-list="${reg(p.name, filmsTitle(p), p.films, p)}">${avatar(p, "lg")}<span class="rkb">${R[i]}</span><span class="nm">${esc(p.name)}</span><span class="ct">${val(p)}</span></button>`; }).join("")}</div>` : "";
  const from = podium ? 3 : 0;
  const rows = list.slice(from, state.peopleLimit).map((p, i) => personRow(p, R[i + from], best)).join("");
  const more = (list.length > state.peopleLimit ? `<button class="row" type="button" data-act="more-people" data-auto><span>Show more</span><span class="count">${fmtN(list.length - state.peopleLimit)} more</span>${CHEV}</button>` : "")
    + (state.peopleLimit > 50 && list.length > 50 ? `<button class="row" type="button" data-act="less-people"><span>Show less</span><span class="count">back to the first 50</span>${CHEV}</button>` : "");
  const label = { c: "actors", v: "voice actors", d: "directors", w: "writers", p: "cinematographers", m: "composers" }[role];
  return head + (list.length ? podium + sh(`${fmtN(list.length)} ${label}`) + (note + bestNote ? `<div class="status" style="margin:-6px 0 10px">${esc(note + bestNote)}${role === "c" && !IN_VIEWER ? ` <details class="howcount"><summary>How people are counted</summary><p>${esc(castRuleText())}</p></details>` : ""}</div>` : "") +
    (rows ? `<div class="group">${rows}${more}</div>` : "") : `<div class="empty">Nobody to show for this period.${bestNote ? ` ${esc(bestNote)}` : ""}</div>`);
}
</script>
