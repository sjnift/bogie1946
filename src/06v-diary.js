<script>
/* ---------- the diary as Letterboxd shows it (asked 7 Nov 2026: "build a diary tab on website", then "build it like
   letterboxd with same filters"): every diary entry, newest first, with the filters of Letterboxd's diary page: Year
   (the year chips themselves), Month (within a year), Rating (exact or star range), Decade and Genre (the page's own
   filter, so the rest of the page follows and the strip says so), Show (liked, reviewed, rewatches), Visibility
   content filters (short films, documentaries, obscure films), and Sort by. The computer's Diary chapter (07-render-d)
   and the phone's Diary tab (m04-screens) draw it. Menus are plain buttons shown and hidden in place, never <select>s
   redrawn while in use (Safari froze on those, Oct 2026). They last until the page is closed, like the filters. */
const DIARY = { rating: "any", rMin: 0.5, rMax: 5, month: "all", sort: "watched", show: "all", shorts: "all", docs: "all", obscure: "all", menu: null, n: 0 };
const DIARY_PAGE = 100; // the computer's rows at first, and with each "Show more" (the phone keeps its own, diaryLimit)
const DIARY_MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
// Letterboxd's sorts, in its order and words
const DIARY_SORTS = [["When watched", [["watched", "Newest first"], ["watched-asc", "Earliest first"]]],
  ["Film name", [["name", "A to Z"], ["name-desc", "Z to A"]]],
  ["Release date", [["released", "Newest first"], ["released-asc", "Earliest first"]]],
  ["Your rating", [["rating", "Highest first"], ["rating-asc", "Lowest first"]]],
  ["Average rating", [["avg", "Highest first"], ["avg-asc", "Lowest first"]]],
  ["Film popularity", [["popular", "Most popular first"], ["popular-asc", "Least popular first"]]],
  ["Film length", [["length-asc", "Shortest first"], ["length", "Longest first"]]]];
const DIARY_RATINGS = [5, 4.5, 4, 3.5, 3, 2.5, 2, 1.5, 1, 0.5];
const diarySortName = (v) => { for (const [g, xs] of DIARY_SORTS) for (const [k, l] of xs) if (k === v) return `${g}${k === "watched" ? "" : `, ${l.toLowerCase()}`}`; return ""; };
// What to show: rewatches only where the diary marks them, "logged here" only where there are some.
function diaryShows(lib) {
  return [["all", "Every entry"], ["liked", "Liked films"], ["notliked", "Not liked"], ["reviewed", "Reviewed"], ["notreviewed", "Not reviewed"],
    ...(everRewatched(lib) ? [["rewatch", "Rewatches"], ["first", "First watches"]] : []),
    ...(lib.entries.some((e) => e.local) ? [["here", "Logged on this site"]] : [])];
}
const diaryVisCount = () => (DIARY.shorts !== "all" ? 1 : 0) + (DIARY.docs !== "all" ? 1 : 0) + (DIARY.obscure !== "all" ? 1 : 0);
const diaryFiltered = () => DIARY.rating !== "any" || DIARY.month !== "all" || DIARY.show !== "all" || diaryVisCount() > 0;
function diaryPasses(e) {
  if (DIARY.rating === "none") { if (e.rating) return false; }
  else if (DIARY.rating === "range") { if (!e.rating || e.rating < DIARY.rMin || e.rating > DIARY.rMax) return false; }
  else if (DIARY.rating !== "any" && e.rating !== +DIARY.rating) return false;
  if (DIARY.month !== "all" && String(e.date || "").slice(5, 7) !== DIARY.month) return false;
  if (DIARY.show !== "all") {
    const ok = DIARY.show === "liked" ? e.film.liked : DIARY.show === "notliked" ? !e.film.liked
      : DIARY.show === "reviewed" ? e.review : DIARY.show === "notreviewed" ? !e.review
      : DIARY.show === "rewatch" ? e.rewatch : DIARY.show === "first" ? !e.rewatch
      : DIARY.show === "here" ? !!e.local : true;
    if (!ok) return false;
  }
  if (DIARY.shorts !== "all") {
    const r = (metaOf(e.film) || {}).r, isShort = !!r && r <= 40;
    if (DIARY.shorts === "hide" ? isShort : !isShort) return false;
  }
  if (DIARY.docs !== "all") {
    const g = (metaOf(e.film) || {}).g || [], isDoc = g.includes("Documentary");
    if (DIARY.docs === "hide" ? isDoc : !isDoc) return false;
  }
  if (DIARY.obscure !== "all") {
    const n = crowdSize(e.film);
    if (DIARY.obscure === "hide" && n != null && n < 10000) return false;
    if (DIARY.obscure === "only" && (n == null || n >= 10000)) return false;
    if (DIARY.obscure === "hide-very" && n != null && n < 1000) return false;
    if (DIARY.obscure === "only-very" && (n == null || n >= 1000)) return false;
  }
  return true;
}
// Leading articles don't count in a name sort, as on Letterboxd ("The Godfather" under G).
const sortTitle = (n) => String(n || "").replace(/^(the|a|an)\s+/i, "");
// Letterboxd's average where it's known, else TMDB's score in stars; how widely seen: Letterboxd's ratings, else TMDB's votes.
const crowdStars = (f) => { const x = LBX[f.key], m = metaOf(f); return x && x.r ? x.r : m && m.va ? m.va / 2 : null; };
const crowdSize = (f) => { const x = LBX[f.key], m = metaOf(f); return x && x.n ? x.n : m && m.vc ? m.vc : null; };
const byWatched = (a, b) => a.date < b.date ? -1 : a.date > b.date ? 1 : (a.order || 0) - (b.order || 0);
// The entries to show, in the order picked; anything without the value sorted on goes last, newest first among equals.
function diaryList(entries) {
  const list = entries.filter(diaryPasses), S = DIARY.sort, up = /-asc$/.test(S), k = S.replace(/-(asc|desc)$/, "");
  if (k === "watched") return up ? list : list.reverse();
  if (k === "name") return list.sort((a, b) => byName(sortTitle(a.film.name), sortTitle(b.film.name)) * (S === "name-desc" ? -1 : 1) || byWatched(b, a));
  const val = { released: (e) => e.film.year || null, rating: (e) => e.rating || null, avg: (e) => crowdStars(e.film),
    popular: (e) => crowdSize(e.film), length: (e) => (metaOf(e.film) || {}).r || null }[k];
  const vs = new Map(list.map((e) => [e, val(e)]));
  return list.sort((a, b) => { const x = vs.get(a), y = vs.get(b);
    if (x == null || y == null) return (x == null) - (y == null) || byWatched(b, a);
    return (up ? x - y : y - x) || byWatched(b, a); });
}
// The bar of menus over the diary. `lib` is the whole diary (the choices), `s` the stats of what's on show.
function diaryBarHtml(s) {
  const lib = wholeLib(), years = diaryYears(lib).reverse();
  if (s.scope === "all") DIARY.month = "all";
  const opt = (attrs, text, on) => `<button class="dd-opt" type="button" role="menuitemradio" aria-checked="${!!on}" ${attrs}>${text}</button>`;
  const head = (t) => `<span class="dd-h" role="presentation">${t}</span>`;
  const dd = (id, label, value, opts, on, aria) => { const open = DIARY.menu === id;
    return `<div class="dd${on ? " on" : ""}"><button class="dd-btn" type="button" data-dmenu="${id}" aria-haspopup="menu" aria-expanded="${open}"${aria ? ` aria-label="${aria}"` : ""}>${label}${value ? ` <b>${value}</b>` : ""}<span class="dd-caret" aria-hidden="true">▾</span></button>
      <div class="dd-menu" role="menu" aria-label="${aria || label}"${open ? "" : " hidden"}>${opts}</div></div>`; };
  const pick = (k, v) => `data-dpick="${k}" data-dval="${esc(v)}"`;
  const one = (k, what) => FILTER[k].length === 1 ? esc(FILTER[k][0]) : FILTER[k].length ? `${FILTER[k].length} ${what}` : "";
  const year = dd("year", "Year", s.scope === "all" ? "" : esc(s.scope),
    opt(`data-dpick="year" data-scope="all"`, "All years", s.scope === "all") + years.map((y) => opt(`data-dpick="year" data-scope="${esc(y)}"`, esc(y), s.scope === y)).join(""), s.scope !== "all");
  const months = s.scope === "all" ? [] : [...new Set(s.entries.map((e) => String(e.date || "").slice(5, 7)).filter((m) => /^\d{2}$/.test(m)))].sort().reverse();
  if (DIARY.month !== "all" && !months.includes(DIARY.month)) DIARY.month = "all";
  const mName = (m) => DIARY_MONTHS[+m - 1] || m;
  const month = months.length > 1 ? dd("month", "Month", DIARY.month === "all" ? "" : mName(DIARY.month),
    opt(pick("month", "all"), "All months", DIARY.month === "all") + months.map((m) => opt(pick("month", m), mName(m), DIARY.month === m)).join(""), DIARY.month !== "all") : "";
  const rVal = DIARY.rating === "any" ? "" : DIARY.rating === "none" ? "None"
    : DIARY.rating === "range" ? (DIARY.rMin === DIARY.rMax ? `<span class="stars">${stars(DIARY.rMin)}</span>` : `<span class="stars">${stars(DIARY.rMin)}</span>–<span class="stars">${stars(DIARY.rMax)}</span>`)
    : `<span class="stars">${stars(+DIARY.rating)}</span>`;
  const rStep = (which, label, val) => `<div class="dd-rrow"><span class="dd-rlbl">${label}</span>`
    + `<button class="dd-step" type="button" data-drange="${which}" data-dstep="-0.5" aria-label="Lower ${label.toLowerCase()} rating"${val <= 0.5 ? " disabled" : ""}>−</button>`
    + `<span class="stars">${stars(val)}</span>`
    + `<button class="dd-step" type="button" data-drange="${which}" data-dstep="0.5" aria-label="Raise ${label.toLowerCase()} rating"${val >= 5 ? " disabled" : ""}>+</button></div>`;
  const rating = dd("rating", "Rating", rVal,
    opt(pick("rating", "any"), "Any rating", DIARY.rating === "any") + opt(pick("rating", "none"), "No rating", DIARY.rating === "none")
      + head("Rating range") + `<div class="dd-range">${rStep("min", "From", DIARY.rMin)}${rStep("max", "To", DIARY.rMax)}</div>`
      + head("Exact rating") + DIARY_RATINGS.map((r) => opt(pick("rating", r), `<span class="stars">${stars(r)}</span><span class="sr-only"> ${r} stars</span>`, DIARY.rating !== "range" && DIARY.rating !== "any" && DIARY.rating !== "none" && +DIARY.rating === r)).join(""), DIARY.rating !== "any");
  const decades = filterOptions(lib, metaOf, "d").map(([v]) => v).reverse();
  const decade = decades.length ? dd("decade", "Decade", one("d", "decades"),
    opt(pick("d", ""), "Any decade", !FILTER.d.length) + decades.map((v) => opt(pick("d", v), esc(v), FILTER.d.length === 1 && FILTER.d[0] === v)).join(""), FILTER.d.length > 0) : "";
  const genres = filterOptions(lib, metaOf, "g").map(([v]) => v).sort(byName);
  const genre = genres.length ? dd("genre", "Genre", one("g", "genres"),
    opt(pick("g", ""), "Any genre", !FILTER.g.length) + genres.map((v) => opt(pick("g", v), esc(v), FILTER.g.length === 1 && FILTER.g[0] === v)).join(""), FILTER.g.length > 0) : "";
  const shows = diaryShows(lib), cur = shows.find(([k]) => k === DIARY.show) || shows[0];
  const show = dd("show", "Show", cur[0] === "all" ? "" : cur[1], shows.map(([k, l]) => opt(pick("show", k), l, cur[0] === k)).join(""), cur[0] !== "all");
  const visN = diaryVisCount();
  const eye = `<svg class="dd-eye" viewBox="0 0 20 20" width="15" height="15" aria-hidden="true"><path d="M10 4.5C5.6 4.5 2.1 7.2 1 10c1.1 2.8 4.6 5.5 9 5.5s7.9-2.7 9-5.5c-1.1-2.8-4.6-5.5-9-5.5zm0 8.8a3.3 3.3 0 1 1 0-6.6 3.3 3.3 0 0 1 0 6.6zm0-5.2a1.9 1.9 0 1 0 0 3.8 1.9 1.9 0 0 0 0-3.8z" fill="currentColor"/></svg>`;
  const vis = dd("vis", `${eye} Filters`, visN ? String(visN) : "",
    (visN ? opt(pick("vis-reset", "1"), "Remove content filters", false) : "")
      + head("Short films (≤40m)")
      + opt(pick("shorts", DIARY.shorts === "hide" ? "all" : "hide"), "Hide short films", DIARY.shorts === "hide")
      + opt(pick("shorts", DIARY.shorts === "only" ? "all" : "only"), "Show only short films", DIARY.shorts === "only")
      + head("Documentaries")
      + opt(pick("docs", DIARY.docs === "hide" ? "all" : "hide"), "Hide documentaries", DIARY.docs === "hide")
      + opt(pick("docs", DIARY.docs === "only" ? "all" : "only"), "Show only documentaries", DIARY.docs === "only")
      + head("Obscure films")
      + opt(pick("obscure", DIARY.obscure === "hide" ? "all" : "hide"), "Hide obscure (<10k)", DIARY.obscure === "hide")
      + opt(pick("obscure", DIARY.obscure === "only" ? "all" : "only"), "Show only obscure (<10k)", DIARY.obscure === "only")
      + opt(pick("obscure", DIARY.obscure === "hide-very" ? "all" : "hide-very"), "Hide very obscure (<1k)", DIARY.obscure === "hide-very")
      + opt(pick("obscure", DIARY.obscure === "only-very" ? "all" : "only-very"), "Show only very obscure (<1k)", DIARY.obscure === "only-very"),
    visN > 0, "Content filters");
  const sort = dd("sort", "Sort by", esc(diarySortName(DIARY.sort)),
    DIARY_SORTS.map(([g, xs]) => head(g) + xs.map(([k, l]) => opt(pick("sort", k), l, DIARY.sort === k)).join("")).join(""), false);
  return `<div class="dfilt" role="group" aria-label="Filter and sort the diary">${year}${month}${rating}${decade}${genre}${show}${vis}<span class="dfilt-gap"></span>${sort}</div>`;
}
// The line over the entries: how many, of how many, and a way back to all of them.
function diaryCountHtml(shown, s) {
  const lib = wholeLib(), all = s.scope === "all" ? lib.entries.length : lib.entries.filter((e) => e.date.startsWith(s.scope)).length;
  const narrowed = diaryFiltered() || filterOn();
  return `<p class="dcount" role="status">${narrowed ? `${fmtN(shown)} of ${plural(all, "diary entry", "diary entries")}` : plural(shown, "diary entry", "diary entries")}${s.scope === "all" ? "" : ` in ${esc(s.scope)}`}${narrowed ? ` <button class="dclear" type="button" data-dclear>Clear filters</button>` : ""}</p>`;
}
// Opening or closing a menu changes nothing else, so nothing is redrawn (and a click elsewhere still does what it does).
function diaryMenu(id, focus) {
  DIARY.menu = id;
  for (const d of document.querySelectorAll(".dd")) {
    const b = d.querySelector("[data-dmenu]"), m = d.querySelector(".dd-menu"), on = !!b && b.dataset.dmenu === id;
    if (!b || !m) continue;
    b.setAttribute("aria-expanded", on); m.hidden = !on;
    if (on) { const o = m.querySelector('[aria-checked="true"]') || m.querySelector(".dd-opt"); if (o) { m.scrollTop = Math.max(0, o.offsetTop - 48); if (focus) o.focus({ preventScroll: true }); } }
  }
}
const diaryRedraw = () => SITE_DEVICE === "phone" ? render() : (state.page === "drill" && state.drill && state.drill.kind === "diary" ? renderDrillPage() : renderSections(STATS));
document.addEventListener("click", (e) => {
  const t = e.target.closest && e.target.closest("[data-dmenu],[data-dpick],[data-drange],[data-dmore],[data-dclear]");
  if (!t) { if (DIARY.menu && !(e.target.closest && e.target.closest(".dd"))) diaryMenu(null); return; }
  if (t.dataset.dmenu) { diaryMenu(DIARY.menu === t.dataset.dmenu ? null : t.dataset.dmenu, e.detail === 0); return; }
  if (t.hasAttribute("data-dmore")) { DIARY.n += DIARY_PAGE; diaryRedraw(); return; }
  if (t.dataset.drange) {
    const step = +t.dataset.dstep, clamp = (v) => Math.max(0.5, Math.min(5, Math.round(v * 2) / 2));
    if (t.dataset.drange === "min") { DIARY.rMin = clamp(DIARY.rMin + step); if (DIARY.rMin > DIARY.rMax) DIARY.rMax = DIARY.rMin; }
    else { DIARY.rMax = clamp(DIARY.rMax + step); if (DIARY.rMax < DIARY.rMin) DIARY.rMin = DIARY.rMax; }
    DIARY.rating = "range"; DIARY.n = 0; if (typeof state.diaryLimit === "number") state.diaryLimit = 40;
    DIARY.menu = "rating"; diaryRedraw(); return;
  }
  DIARY.menu = null; DIARY.n = 0;
  if (typeof state.diaryLimit === "number") state.diaryLimit = 40; // the phone's list starts again from the top
  if (t.hasAttribute("data-dclear")) {
    DIARY.rating = "any"; DIARY.rMin = 0.5; DIARY.rMax = 5; DIARY.month = "all"; DIARY.show = "all"; DIARY.shorts = "all"; DIARY.docs = "all"; DIARY.obscure = "all";
    if (filterOn()) { clearFilters(); refreshFilters(); } else diaryRedraw(); return;
  }
  const k = t.dataset.dpick, v = t.dataset.dval;
  if (k === "year") { DIARY.month = "all"; return; } // the year chips' own handler (data-scope) redraws the page for that year
  if (k === "vis-reset") { DIARY.shorts = DIARY.docs = DIARY.obscure = "all"; diaryRedraw(); return; }
  if (k === "shorts" || k === "docs" || k === "obscure") { DIARY[k] = v; DIARY.menu = "vis"; diaryRedraw(); return; }
  if (k === "d" || k === "g") { FILTER[k] = v ? [v] : []; if (k in FILTER_ALL) FILTER_ALL[k] = false; refreshFilters(); return; }
  DIARY[k] = v; diaryRedraw();
});
// Keys: Escape closes the menu (back to its button), the arrows move along its choices.
document.addEventListener("keydown", (e) => {
  if (!DIARY.menu) return;
  const m = document.querySelector(".dd-menu:not([hidden])");
  if (!m) return;
  if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); const id = DIARY.menu; diaryMenu(null); document.querySelector(`[data-dmenu="${id}"]`)?.focus(); return; }
  if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
  const os = [...m.querySelectorAll(".dd-opt")], i = os.indexOf(document.activeElement);
  e.preventDefault(); os[(i + (e.key === "ArrowDown" ? 1 : -1) + os.length) % os.length]?.focus();
}, true);
</script>
