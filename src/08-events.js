<script>
/* ---------- importing ---------- */
async function importFiles(files) {
  const err = $("#import-error"), done = $("#import-done"), btn = $("#btn-import"), again = $("#btn-import-3");
  err.hidden = true; done.hidden = true;
  btn.disabled = true; btn.textContent = "Reading export…";
  again.disabled = true; again.textContent = "Reading export…"; // the button in Settings, where it's imported again
  try {
    // a backup from another device restores everything it holds
    if (isBackupFile(files)) {
      done.textContent = await restoreBackup(files[0]);
      MY_LIB = myLibrary();
      Object.assign(state, { mode: "mine", scope: "all" });
      saveView(); render(); done.hidden = false;
      await refreshFeed(); autoLookup(allFilmsLib());
      return;
    }
    const rows = await readExport(files);
    const saved = store.set(KEYS.rows, rows);
    await store.flush();
    MY_LIB = myLibrary(); LOAD_ERROR = "";
    Object.assign(state, { mode: "mine", scope: "all", more: { cast: false, directors: false } });
    job.note = saved ? "" : "This browser wouldn't save your export, so you'll need to import it again next time.";
    job.err = !saved;
    saveView();
    render();
    done.innerHTML = `${esc(importSummary(rows, MY_LIB))}${MY_LIB.reviews.length ? ' <a href="#reviews">See your reviews</a>' : ""}`;
    done.hidden = false;
    await refreshFeed();
    autoLookup(allFilmsLib());
  } catch (e) {
    err.textContent = (e && e.message) || "Couldn't read that file. Import the ZIP from Letterboxd → Settings → Data.";
    err.hidden = false;
  } finally {
    btn.disabled = false; btn.textContent = "Import Letterboxd ZIP";
    again.disabled = false; again.textContent = "Import a newer export";
  }
}

/* ---------- wiring ---------- */
function bind() {
  const fileInput = $("#file-input");
  $("#btn-import").addEventListener("click", () => fileInput.click());
  $("#btn-import-2").addEventListener("click", () => fileInput.click());
  $("#btn-import-3").addEventListener("click", () => fileInput.click());
  // the title goes back to the stats, all time, from anywhere (a new tab opens it as it is)
  $("#home-link").addEventListener("click", (e) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.button) return;
    e.preventDefault();
    closePanelThen(() => { Object.assign(state, { page: "stats", scope: "all" }); saveView(); render(); window.scrollTo(0, 0); });
  });
  $("#btn-settings").addEventListener("click", () => { if (state.page === "settings") { state.page = "stats"; render(); window.scrollTo(0, 0); } else goSettings(); });
  document.addEventListener("click", (e) => { if (e.target.closest('[data-goto="settings"]')) goSettings(); });
  fileInput.addEventListener("change", () => { const files = [...fileInput.files]; fileInput.value = ""; if (files.length) importFiles(files); });
  $("#btn-log").addEventListener("click", () => openDrill(D.log())); // logging a film here (06u-log)
  $("#btn-stats")?.addEventListener("click", () => { closePanelThen(() => { state.page = "stats"; saveView(); render(); window.scrollTo(0, 0); }); }); $("#btn-diary")?.addEventListener("click", () => { const base = state.mode === "mine" && MY_LIB ? MY_LIB : EXAMPLE_LIB; if (base && base.entries.length) openDrillPage({ kind: "diary", title: "Your diary" }); }); $("#btn-trivia")?.addEventListener("click", () => { const base = state.mode === "mine" && MY_LIB ? MY_LIB : EXAMPLE_LIB; if (base && base.entries.length) openDrillPage({ kind: "trivia", title: "Diary trivia" }); }); 
$("#btn-theatres")?.addEventListener("click", () => {
  const base = state.mode === "mine" && MY_LIB ? MY_LIB : EXAMPLE_LIB;
  if (theatreList(base)) openDrillPage({ kind: "theatres", title: "Theatre archive" });
});
document.addEventListener("click", (e) => { const j = e.target.closest("[data-jump]"); if (!j) return; const nav = j.closest(".ins-jump"); if (nav) nav.querySelectorAll(".chip").forEach((c) => c.classList.toggle("on", c === j)); document.getElementById(j.dataset.jump)?.scrollIntoView({ behavior: "smooth" }); }); let insScrollRaf = 0; window.addEventListener("scroll", () => { if (insScrollRaf) return; insScrollRaf = requestAnimationFrame(() => { insScrollRaf = 0; const box = $("#insights"); if (!box || box.hidden) return; const nav = box.querySelector(".ins-jump"); if (!nav) return; const chips = [...nav.querySelectorAll(".chip[data-jump]")]; if (!chips.length) return; let active = chips[0]; for (const c of chips) { const sec = document.getElementById(c.dataset.jump); if (sec && sec.getBoundingClientRect().top <= 110) active = c; } chips.forEach((c) => c.classList.toggle("on", c === active)); }); }, { passive: true }); $("#btn-insights").addEventListener("click", () => { state.page = state.page === "insights" ? "stats" : "insights"; saveView(); render(); window.scrollTo(0, 0); });
  $("#btn-foryou").addEventListener("click", () => { state.page = state.page === "foryou" ? "stats" : "foryou"; render(); window.scrollTo(0, 0); });
  $("#foryou").addEventListener("click", (e) => {
    const t = e.target.closest("[data-fy],[data-fyshow]"); if (!t) return;
    if (t.dataset.fy === "go") fyStart(state.lib, fyRedraw);
    else if (t.dataset.fyshow) { state.fyShow = t.dataset.fyshow; renderForYou(); }
  });
  $("#btn-compare").addEventListener("click", () => { state.page = state.page === "compare" ? "stats" : "compare"; saveView(); render(); window.scrollTo(0, 0); });
  const friendInput = $("#friend-input");
  friendInput.addEventListener("change", async () => {
    const files = [...friendInput.files]; friendInput.value = "";
    if (!files.length) return;
    try {
      state.cmp = await addFriend(files);
      Object.assign(state, { cmpError: "", mode: "mine" });
      autoLookup(allFilmsLib());
    } catch (e) { state.cmpError = (e && e.message) || "Couldn't read that export."; }
    render();
  });

  document.addEventListener("click", (e) => { const c = e.target.closest("[data-copycheck]"); if (c) copyDataCheck(c); });
  document.addEventListener("click", (e) => {
    const t = e.target.closest("[data-expand],[data-reimport],[data-insyear],#btn-add-friend,[data-cmp],[data-unfriend],[data-lb],[data-crowd],[data-scope],[data-tab],[data-more],[data-less],[data-list],[data-close],[data-dback],[data-drillpage],[data-drillback],[data-drillmore],[data-fix],[data-fixsave],[data-fixcancel],[data-wn],#btn-search,#search-clear,#btn-backup,[data-sharego],#btn-tmdb,#btn-change-key,#btn-omdb,#btn-change-omdb,#btn-claude,#btn-claude-retry,#btn-stop");
    if (!t) return;
    if (t.hasAttribute("data-expand")) {
      const text = t.previousElementSibling, open = text.classList.toggle("clamp") === false;
      t.textContent = open ? "Show less" : "Read more";
    }
    else if (t.hasAttribute("data-reimport")) $("#file-input").click();
    else if (t.dataset.insyear) { state.insYear = t.dataset.insyear; routeReplace = true; renderInsights(); routeReplace = false; $(`[data-insyear="${t.dataset.insyear}"]`)?.focus(); }
    else if (t.id === "btn-add-friend") $("#friend-input").click();
    else if (t.dataset.cmp) { state.cmp = t.dataset.cmp; state.unfriend = null; renderCompare(); $(`[data-cmp="${t.dataset.cmp}"]`)?.focus(); }
    else if (t.dataset.unfriend) {
      if (state.unfriend === t.dataset.unfriend) { removeFriend(t.dataset.unfriend); state.unfriend = null; }
      else state.unfriend = t.dataset.unfriend;
      renderCompare();
    }
    else if (t.dataset.lb) lbAction(t.dataset.lb, MY_LIB);
    else if (t.dataset.crowd) { state.crowd = t.dataset.crowd; render(); $(`[data-crowd="${t.dataset.crowd}"]`)?.focus(); }
    else if (t.dataset.scope) { state.scope = t.dataset.scope; state.more = { cast: false, directors: false }; saveView(); routeReplace = true; render(); routeReplace = false; }
    else if (t.dataset.tab) { state.tab[t.dataset.tab] = t.dataset.val; renderSections(STATS); $(`[data-tab="${t.dataset.tab}"][data-val="${t.dataset.val}"]`)?.focus(); }
    else if (t.dataset.more || t.dataset.less) {
      // the button stays where it was on screen, so a list closing up doesn't throw you somewhere else on the page
      const kind = t.dataset.more || t.dataset.less, sec = t.closest("section"), top = t.getBoundingClientRect().top;
      state.more[kind] = !!t.dataset.more; renderSections(STATS);
      const b = sec && document.getElementById(sec.id) && document.getElementById(sec.id).querySelector("[data-more], [data-less]");
      if (b) scrollBy(0, b.getBoundingClientRect().top - top);
    }
    else if (t.dataset.list) { const dlg = $("#dlg"); openDrill(drillGet(t.dataset.list), dlg.open && dlg.contains(t)); }
    else if (t.hasAttribute("data-close")) $("#dlg").close();
    else if (t.hasAttribute("data-dback")) history.back();
    else if (t.hasAttribute("data-drillpage")) openDrillPage(DSTACK[DSTACK.length - 1]);
    else if (t.hasAttribute("data-drillback")) history.back();
    else if (t.hasAttribute("data-drillmore")) { state.drillLimit += 300; renderDrillPage(); }
    else if (t.dataset.fix) { FIXING = t.dataset.fix; FIX_NOTE = { key: null, text: "" }; repaintDrill(); $("#fix-input")?.focus(); }
    else if (t.dataset.fixsave) runFix(t.dataset.fixsave, repaintDrill);
    else if (t.hasAttribute("data-fixcancel")) { FIXING = null; repaintDrill(); }
    else if (t.dataset.wn) { state.wn = t.dataset.wn; renderSections(STATS); $(`[data-wn="${t.dataset.wn}"]`)?.focus(); }
    else if (t.id === "btn-search") openSearch(); else if (t.id === "search-clear") { const inp = $("#search-q"), d = DSTACK[DSTACK.length - 1]; if (inp) { inp.value = ""; inp.focus(); } t.hidden = true; if (d && d.kind === "search") { d.q = ""; $("#search-results").innerHTML = inPanel(() => searchResultsHtml(d)); } }
    else if (t.dataset.sharego) shareGo(t.dataset.sharego);
    else if (t.id === "btn-backup") downloadBackup($("#backup-keys")?.checked);
    else if (t.id === "btn-tmdb") startTmdb(MY_LIB);
    else if (t.id === "btn-change-key") { editKey = true; renderLookup(); $("#tmdb-key")?.focus(); }
    else if (t.id === "btn-omdb") startOmdb(MY_LIB);
    else if (t.id === "btn-change-omdb") { editOmdb = true; renderLookup(); $("#omdb-key")?.focus(); }
    else if (t.id === "btn-claude") runClaude(MY_LIB);
    else if (t.id === "btn-claude-retry") retryClaudeMisses(MY_LIB);
    else if (t.id === "btn-stop") job.ctl && job.ctl.abort();
  });
  document.addEventListener("input", (e) => {
    if (e.target.id === "search-q") {
      const d = DSTACK[DSTACK.length - 1];
      const clr = $("#search-clear"); if (clr) clr.hidden = !e.target.value; if (d && d.kind === "search") { d.q = e.target.value; $("#search-results").innerHTML = inPanel(() => searchResultsHtml(d)); }
      return;
    }
    if (e.target.id !== "review-search") return;
    state.reviewQuery = e.target.value; refreshReviewList();
  });
  document.addEventListener("keydown", (e) => {
    // "/" searches from anywhere but a text box; Enter in search opens the first result
    if (e.key === "/" && !e.target.closest("input, textarea, select, [contenteditable]")) { e.preventDefault(); openSearch(); }
    else if (e.key === "Enter" && e.target.id === "search-q") { const first = $("#search-results [data-list]"); if (first) first.click(); }
    else if (e.key === "Enter" && e.target.id === "fix-input") { const b = $("[data-fixsave]"); if (b) b.click(); }
  });
  const dlg = $("#dlg");
  dlg.addEventListener("click", (e) => { if (e.target === dlg) dlg.close(); });
  dlg.addEventListener("close", onPanelClosed);
  window.addEventListener("popstate", onPopState);

  // forgetting everything takes two clicks
  let armed = null;
  $("#btn-forget").addEventListener("click", (e) => {
    const btn = e.currentTarget, status = $("#forget-status");
    if (!armed) {
      btn.textContent = "Click again to delete";
      status.textContent = "Removes your imported export and looked-up details from this browser, plus any keys you typed in. A copy of your diary on the site stays there.";
      armed = setTimeout(() => { armed = null; btn.textContent = "Delete saved data from this browser"; status.textContent = ""; }, 6000);
      return;
    }
    clearTimeout(armed); armed = null;
    if (job.running && job.ctl) job.ctl.abort();
    Object.values(KEYS).forEach((k) => store.del(k));
    META = {}; PHOTOS = {}; LBX = {}; FACTS = {}; FRIENDS = []; MY_LIB = null; siteForget();
    Object.assign(state, { mode: "example", scope: "all" });
    job.note = ""; job.err = false;
    btn.textContent = "Delete saved data from this browser";
    status.textContent = "Deleted.";
    render();
  });

  // tooltips for chart marks
  const tip = $("#tip");
  const place = (x, y) => {
    const r = tip.getBoundingClientRect();
    let left = x + 14, top = y - r.height - 12;
    if (left + r.width > innerWidth - 8) left = x - r.width - 14;
    if (top < 8) top = y + 20;
    tip.style.left = Math.max(8, left) + "px"; tip.style.top = top + "px";
  };
  document.addEventListener("pointerover", (e) => {
    const t = e.target.closest && e.target.closest("[data-tip]");
    if (!t) { tip.hidden = true; return; }
    tip.textContent = t.dataset.tip;
    if (t.dataset.tipH) { const b = document.createElement("b"); b.textContent = t.dataset.tipH; tip.prepend(b); }
    tip.hidden = false; place(e.clientX, e.clientY);
  });
  document.addEventListener("pointermove", (e) => { if (!tip.hidden) place(e.clientX, e.clientY); });
  document.addEventListener("pointerleave", () => { tip.hidden = true; });
  window.addEventListener("scroll", () => { tip.hidden = true; }, { passive: true });

  // drop an export anywhere
  const veil = $("#drop-veil");
  let depth = 0;
  const hasFiles = (e) => [...((e.dataTransfer && e.dataTransfer.types) || [])].includes("Files");
  window.addEventListener("dragenter", (e) => { if (!hasFiles(e)) return; e.preventDefault(); depth++; veil.hidden = false; });
  window.addEventListener("dragover", (e) => { if (hasFiles(e)) e.preventDefault(); });
  window.addEventListener("dragleave", () => { if (--depth <= 0) { depth = 0; veil.hidden = true; } });
  window.addEventListener("drop", (e) => {
    if (!hasFiles(e)) return;
    e.preventDefault(); depth = 0; veil.hidden = true;
    const files = [...e.dataTransfer.files];
    if (files.length) importFiles(files);
  });
}

// Title cards (a poster that couldn't load) size their words for the font they're in: narrow Big Shoulders once it has
// loaded, a wide stand-in until then or without it (the class picks; 02-style).
function fontWatch() {
  try {
    // a loaded face of that family, not fonts.check(), which says yes when the font's stylesheet never arrived at all
    const f = '800 17px "Big Shoulders Display"', set = () => document.documentElement.classList.toggle("narrow-font", [...document.fonts].some((x) => x.family.replace(/["']/g, "") === "Big Shoulders Display" && x.status === "loaded"));
    set(); document.fonts.load(f).then(set, () => {}); document.fonts.ready.then(set, () => {});
  } catch {}
}
async function init() {
  fontWatch();
  for (const e of document.querySelectorAll("[data-built]")) e.textContent = builtText(); // the footer, in the viewer's own time zone
  performance.mark("cr-start");
  await store.init();
  performance.mark("cr-stored"); // saved data read (marks for speed checks: start, stored, built, drawn)
  META = store.get(KEYS.meta, {}); PHOTOS = store.get(KEYS.photos, {}); LBX = store.get(KEYS.lbx, {}); FACTS = store.get(KEYS.facts, {});
  fyLoad(); // For you's last list (06s), made again by itself when the diary has changed
  setTimeout(fyAutoCheck, 20000); setInterval(fyAutoCheck, 15 * 60 * 1000);
  if (showImages) imgProbe(); // can this device reach TMDB's pictures, or only the relay? (05-core)
  // the made-up example only with ?example in the address (it was built at every start, for nothing)
  const ex = SHOW_EXAMPLE ? buildExample() : { rows: {}, meta: {} };
  EXAMPLE_FRIENDS = SHOW_EXAMPLE ? buildExampleFriends().map((f) => ({ ...f, lib: buildLibrary(f.rows) })) : [];
  loadFriends();
  EXAMPLE_META = Object.fromEntries(Object.entries(ex.meta).map(([k, m]) => [k, cleanMeta(m)]));
  EXAMPLE_LIB = buildLibrary(ex.rows);
  FEED = feedCached(); // the last feed this device saw, so the first drawing has its entries (06h-more)
  try { MY_LIB = myLibrary(); } catch (e) { MY_LIB = null; LOAD_ERROR = (e && e.message) || "unknown error"; }
  performance.mark("cr-built");
  // a device that opened the diary on the site before but has nothing saved now: bring it in before the first screen
  if (!MY_LIB && SITE && SITE_ON) await siteCheck(false);
  const view = store.get(KEYS.view, {});
  state.mode = MY_LIB ? "mine" : "example"; // your diary whenever there is one
  if (view.scope) state.scope = view.scope;
  if (view.chapter) state.chapter = view.chapter; // the main page's chapter, as it was left
  if (view.page === "insights" || view.page === "compare") state.page = view.page;
  bind();
  routeFromHash(true);
  render();
  performance.mark("cr-drawn");
  const film = hashParts().film;
  try { history.replaceState(null, "", film ? filmHash(film) : routeBase()); } catch {}
  routeReady = true;
  openRouteFilm();
  // the site owner's ratings, when they let visitors compare with them (and on their own device, kept up to date)
  loadTasteCard().then(() => { if (!TASTE) return; if (tasteRefresh()) DATA_REV++; siteSettled().then(tasteFollow); render(); });
  loadSharedKey().then(() => { if (SHARED_TMDB) renderLookup(); }); // the key boxes and reminders know about it
  siteStart();
  // New diary entries from the daily feed, then a saved key picks up films not yet looked up.
  // (lookups wait until this device has what the site has, so nothing found elsewhere is looked up again)
  if (MY_LIB) { await refreshFeed(); siteSettled().then(() => autoLookup(allFilmsLib())); pollLetterboxd(MY_LIB); pollCastCheck(MY_LIB); }
  countVisit(); // (06j-site)
}
// Loads the feed for the imported member and redraws with any entries it adds.
async function refreshFeed() {
  if (!MY_LIB || !(await feedFresh(MY_LIB.profile.username))) return false;
  MY_LIB = myLibrary(); SEARCH_INDEX = null;
  render();
  return true;
}
init(); (() => { const pdf = $("#btn-pdf"); if (pdf) pdf.addEventListener("click", () => window.print()); const top = $("#back-top"); if (top) { top.addEventListener("click", () => window.scrollTo({ top: 0, behavior: "smooth" })); window.addEventListener("scroll", () => { top.hidden = window.scrollY < 500; }, { passive: true }); } })();
</script>
