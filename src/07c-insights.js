<script>
/* ---------- desktop: Insights, a study of the diary (worked out in 06k-study.js) ---------- */
// The study is worked out again only when the diary, its film details or the crowd change.
let STUDY_CACHE = null;
const studyCrowd = () => state.crowd || defaultCrowd(state.lib, metaOf);
function desktopStudy(Y) {
  const k = studyCrowd(), sig = `${DATA_REV}|${k}|${Object.keys(META).length}|${Object.keys(LBX).length}`;
  if (!STUDY_CACHE || STUDY_CACHE.lib !== state.lib || STUDY_CACHE.sig !== sig) STUDY_CACHE = { lib: state.lib, sig, S: computeStudy(state.lib, metaOf, k), years: new Map() };
  const C = STUDY_CACHE;
  if (!Y) return C.S;
  if (!C.years.has(Y)) C.years.set(Y, computeYearStudy(state.lib, metaOf, k, Y, C.S));
  return C.years.get(Y);
}
// While nothing is happening on the stats page, the study behind Insights, so its page opens at once (it took 1.5 s the
// first time on a slow computer). Not while films are being looked up (each find would start it again), nor filtered.
let STUDY_WARM = false;
function warmStudy() {
  if (STUDY_WARM || job.running || !state.lib || state.lib.filtered || !state.lib.entries.length) return;
  STUDY_WARM = true;
  const lib = state.lib, idle = window.requestIdleCallback || ((fn) => setTimeout(fn, 1200));
  const go = () => idle(() => { STUDY_WARM = false; if (state.lib === lib && state.page === "stats" && !job.running) desktopStudy(); }, { timeout: 8000 });
  if (peopleLater(lib)) warmPeople(lib, metaOf).then(go); else go();
}
// Back in time (06r-asof): most watched as they stood on any day, and who led when. On Insights since 5 Nov 2026 (the
// owner: "move the history functionality of stars directors in insights page"); it was in the Stats page's People.
const asofSection = (lib, scope, id) => section(id, "Back in time", `Your most watched of all time as they stood on any day of your diary, and who led when${scope === "all" ? "" : `, from the end of ${esc(scope)}`}. Drag the slider, click the timeline, pick a date or jump to a year's end.`,
  lib.films.some((f) => metaOf(f)) ? asofSoon(lib, scope) : emptyMeta());
function renderInsights() {
  const lib = state.lib;
  const ys = diaryYears(lib);
  if (state.insYear !== "all" && !ys.includes(state.insYear)) state.insYear = "all";
  $(".scopes-row").hidden = !ys.length;
  $("#scopes").innerHTML = ["all", ...[...ys].reverse()].map((y) =>
    `<button class="chip" type="button" data-insyear="${y}" aria-pressed="${y === state.insYear}">${y === "all" ? "All years" : y}</button>`).join("");
  if (state.insYear !== "all") return renderYearInsights(state.insYear);
  const S = desktopStudy();
  $("#hero-title").innerHTML = `Your <span class="accent">insights</span>`;
  $("#hero-sub").innerHTML = S.n.from ? `A study of ${dlink(D.entries("Your diary", entriesSub(lib.entries), lib.entries), plural(S.n.entries, "diary entry", "diary entries"))}, ${fmtDate(S.n.from)} to ${fmtDate(S.n.to)}: what stood apart, how your taste has moved, what your ratings follow, and the habits behind it all. Only clear patterns are reported, and every sentence opens the films behind it.`
    : "Insights come from your diary dates, and this diary has none yet.";
  $("#insights").innerHTML = [
    `<nav class="ins-jump" aria-label="Jump to section">${[["i-glance","In short"],["i-chapters","Chapters"],["i-asof","Back in time"],["i-months","Through the year"],["i-studios","Studios"],["i-tastes","Taste"],["i-people","People"],["i-blind","Blind spots"],["i-ratings","Ratings"],["i-threads","Threads"],["i-habits","Habits"],["i-trivia","Trivia"]].map(([id,lbl],i)=>`<button class="chip${i?"":" on"}" type="button" data-jump="${id}">${lbl}</button>`).join("")}</nav>`, section("i-glance", "In short", "The strongest finding of each kind.",(S.portrait ? '<p class="status" style="margin:0 0 18px;font-size:15px;line-height:1.55;color:var(--ink-2)">' + esc(S.portrait) + '</p>' : '') +  glanceBlock(S.overview, "No clear patterns yet. They'll show as your diary grows.")),
    section("i-chapters", "Chapters", "Stretches of your diary that stood apart from the rest of it.", chaptersBlock(S.chapters, S.n)),
    asofSection(lib, "all", "i-asof"),
    section("i-months", "Through the year", "How your watching runs month by month, and how that has changed over the years.", monthsInsBlock(S.months) + (S.seasonalTaste && S.seasonalTaste.length ? '<h3 class="sub-h">Seasonal taste</h3>' + findings(S.seasonalTaste, "") : "")),
    section("i-studios", "Studios", "Who made the films you watch: each film once, under its studio.", studiosHtml(lib.films, metaOf, "all", false)),
    section("i-tastes", "How your taste has moved", "Your first years of diary against your latest. Only clear, lasting changes are listed.", driftBlock(S.drift) + (S.worldJourney && S.worldJourney.length ? '<h3 class="sub-h">World-cinema journey</h3>' + findings(S.worldJourney, "") : "")), section("i-people", "People over time", "How the directors and actors you return to have shifted across your diary.", peopleInsBlock(S.people) + (S.career && S.career.length ? '<h3 class="sub-h">Early vs. late career</h3>' + findings(S.career, "") : "")),
    section("i-blind", "Blind spots & watchlist", "High-rated corners you've barely touched, stretches still unexplored, and how long films wait on your watchlist.", blindSpotsInsBlock(S.blindSpots)),
    section("i-ratings", "What your ratings follow", "What tells most about how you'll rate a film, and what you like beyond its reputation.", ratingsBlock(S.ratings) + (S.contrarian && S.contrarian.length ? '<h3 class="sub-h">You vs. the crowd over time</h3>' + findings(S.contrarian, "") : "") + (S.topMarks && S.topMarks.length ? '<h3 class="sub-h">What earns your top marks</h3>' + findings(S.topMarks, "") : "") + (S.consistency && S.consistency.length ? '<h3 class="sub-h">Safe bets vs. wild cards</h3>' + findings(S.consistency, "") : "") + (S.spread && S.spread.length ? '<h3 class="sub-h">Rating spread & rarest stars</h3>' + findings(S.spread, "") : "")),
    section("i-threads", "One film to the next", "How a film led you to more by the same people.", threadsBlock(S.threads)),
    section("i-habits", "Habits, and what they say", "How you watch, and how it shapes what you pick and how you rate it.", findings(S.habits, "No habit stands out clearly yet.") + (S.runtime && S.runtime.length ? '<h3 class="sub-h">Runtime & pacing</h3>' + findings(S.runtime, "") : "")) + (S.trivia && S.trivia.length ? section("i-trivia", "Diary trivia", "Odd coincidences, records, and quirks hidden in your watch dates.", findings(S.trivia, "Keep logging to unlock diary trivia.")) : ""),
  ].join("");
  syncHash();
}
// a sentence that opens the data it describes
const lineItems = (lines, mark) => `<ul class="trend-lines">${lines.map((l) => `<li><span class="mk" aria-hidden="true">${mark(l)}</span><span>${dline(l.to, esc(l.text))}</span></li>`).join("")}</ul>`;
// findings: a short name, then the sentence that opens its films
const findings = (list, empty) => list.length ? `<div class="findings">${list.map((f) => `<div class="finding"><span class="fk">${esc(f.big || "")}</span><span class="ft">${f.parts ? f.parts.map((p) => p.to ? dlink(p.to, esc(p.text)) : esc(p.text)).join("") : dline(f.to, esc(f.text))}</span></div>`).join("")}</div>`
  : `<div class="empty">${empty}</div>`;
// a poster that opens its film
const posterBtn = (f, cap) => `<button class="poster" type="button" ${dl(D.film(f))}>${artHtml(f)}${cap}</button>`;
const posterStrip = (films) => films.length ? `<div class="posters strip">${films.slice(0, 6).map((f) => posterBtn(f, `<span class="cap">${f.rating ? `<span class="stars">${stars(f.rating)}</span>` : ""}</span>`)).join("")}</div>` : "";

function glanceBlock(glance, empty) {
  if (!glance.length) return `<div class="empty">${empty}</div>`;
  return `<div class="glance">${glance.map((g) => { const inner = `<span class="k">${esc(g.k)}</span><span class="big">${esc(g.big)}</span><span class="gp">${esc(g.text)}${g.to ? '<span class="go" aria-hidden="true">&nbsp;›</span>' : ""}</span>`;
    return g.to ? `<button class="gcard" type="button" ${dl(g.to)}>${inner}</button>` : `<div class="gcard">${inner}</div>`; }).join("")}</div>`;
}

function chaptersBlock(chs, n, strip = true) {
  if (!chs.length) return `<div class="empty">No stretch of your diary stands apart clearly enough yet: your watching has been even, or there isn't enough of it to tell.</div>`;
  const st = strip && n && n.from ? chapterStrip(chs, n.from, n.to) : null;
  const bar = st ? `<div class="ch-strip" aria-hidden="true">${st.years.map((y) => `<span class="yr" style="left:${(y.at * 100).toFixed(2)}%"><i>${y.y}</i></span>`).join("")}
    ${st.items.map((x) => `<button class="seg" type="button" tabindex="-1" ${dl(x.c.to)} style="left:${(x.left * 100).toFixed(2)}%;width:${(x.width * 100).toFixed(2)}%" data-tip="${esc(`${x.c.title} · ${x.c.span}`)}"></button>`).join("")}</div>` : "";
  return bar + `<div class="chapters">${chs.map((c) => `<article class="chapter"><span class="eyebrow">${esc(c.span)} · ${plural(c.n, "film")}</span>
    <h3 class="ch-title">${dlink(c.to, esc(c.title))}</h3><p>${dline(c.to, esc(c.text))}</p>${posterStrip(c.posters)}</article>`).join("")}</div>`;
}

// Through the year: each month's pace against your usual, the months that are reliably busier or quieter, how the
// year's shape has moved, what months bring, and months you rate differently.
function monthsInsBlock(M) {
  if (!M.enough) return `<div class="empty">This needs a year or more of diary, with every month of the year in it.</div>`;
  const leans = M.leans.map((d) => `<div class="thread"><p>${dline(d.to, esc(d.text))}</p>${posterStrip(d.posters)}</div>`).join("");
  return `<div class="mpace">${paceChart(M, 110)}</div><p class="status">How fast you watch in each month across your years, against your usual pace. Click a month to see its films.</p>` +
    findings(M.pace, "") + (M.shifts.length ? `<h3 class="sub-h">How your year has changed</h3>` + findings(M.shifts, "") : "") +
    (leans ? `<h3 class="sub-h">What the months bring</h3><div class="threads">${leans}</div>` : "") +
    (M.ratings.length ? `<h3 class="sub-h">Ratings through the year</h3>` + findings(M.ratings, "") : "");
}
function driftBlock(d) {
  if (!d.enough) return `<div class="empty">Changes in taste need a few years of diary, or a year or two with plenty of films in each stretch.</div>`;
  const rows = d.list.map((x) => { const c = driftCols(x);
    return `<div class="drift"><div class="dt"><h3>${dlink(x.to, esc(x.big))}</h3><p>${dline(x.to, esc(x.text))}</p></div><div class="dc">${colChart(c.cols, x.big, "", 64, c.opts)}</div></div>`; }).join("");
  const steady = d.steady.length ? `<h3 class="sub-h">What hasn't changed</h3>` + lineItems(d.steady, () => "=") : "";
  return (rows ? `<div class="drifts">${rows}</div><p class="status">Each column is a stretch of your diary; click one to see its films.</p>` : `<p class="lead">No clear, lasting change in what you watch: your taste has held its course.</p>`) + steady;
}

function ratingsBlock(R) {
  if (R.n < 20) return `<div class="empty">This needs at least 20 rated films with cast &amp; crew details.</div>`;
  // bars against at least 25%, so a small share never fills the bar
  const shown = R.follow.filter((f) => f.pct >= FOLLOW_MIN), max = Math.max(25, ...shown.map((f) => f.pct));
  const follow = shown.length ? `<p class="lead">${esc(R.followText || "")}</p>
    ${rankRows(shown.map((f) => ({ ...f, name: f.label })), (f) => `${f.pct}%`, (f) => f.pct / max, 1, () => "")}
    <p class="status">How much of the ups and downs in your ratings each thing accounts for. Each film's rating is guessed from the other films that share it, never from itself. Click one to see your averages.</p>` : "";
  const B = R.beyond, them = B.vsCrowd ? "the crowd does" : "usual";
  const beyond = B.up.length || B.down.length ? `<div class="ins-grid">
    <div><h3>You like more than ${them}</h3>${B.up.length ? lineItems(B.up, () => "▲") : `<p class="status">Nothing clear.</p>`}</div>
    <div><h3>You like less than ${them}</h3>${B.down.length ? lineItems(B.down, () => "▼") : `<p class="status">Nothing clear.</p>`}</div></div>
    <p class="status">${B.vsCrowd ? "Your rating against the one a film's crowd score would predict for you, on average for the films that share something." : "Against your own average: crowd scores come with film details."}</p>` : "";
  const judge = R.judge.length ? `<h3 class="sub-h">Tougher, or choosier?</h3>` + findings(R.judge, "") : "";
  const dirs = R.steady.length || R.divide.length ? `<h3 class="sub-h">Directors</h3>` + lineItems([...R.steady.map((x) => ({ ...x, m: "★" })), ...R.divide.map((x) => ({ ...x, m: "↕" }))], (x) => x.m) : "";
  return follow + beyond + judge + dirs || `<div class="empty">Nothing clear in your ratings yet.</div>`;
}

function threadsBlock(T, empty = "No film has led to a run of others yet: four or more by one person within a few months.") {
  const gates = T.gateways.map((g) => `<div class="thread"><p>${dline(g.to, esc(g.text))}</p>${posterStrip(g.films)}</div>`).join("");
  const chains = (T.chains || []).map((c) => `<div class="thread"><p>${dline(c.to, esc(c.text))}</p>${posterStrip(c.films)}</div>`).join("");
  if (!gates && !chains) return `<div class="empty">${empty}</div>`;
  return (gates ? `<h3 class="sub-h">Doors that opened</h3><div class="threads">${gates}</div>` : "") +
    (chains ? `<h3 class="sub-h">Chains</h3><p class="status">Runs where each film shared someone with one you'd watched in the days before.</p><div class="threads">${chains}</div>` : "");
}

function blindSpotsInsBlock(BS) {
  if (!BS) return `<div class="empty">No blind spots or watchlist data yet.</div>`;
  const hh = (BS.highHitters || []).length ? `<h3 class="sub-h">Hidden high-hitters</h3>${findings(BS.highHitters, "")}` : "";
  const gaps = (BS.gaps || []).length ? `<h3 class="sub-h">Unexplored corners</h3>${findings(BS.gaps, "")}` : "";
  const wl = (BS.watchlist || []).length ? `<h3 class="sub-h">Watchlist patience</h3>${findings(BS.watchlist, "")}` : "";
  return hh + gaps + wl || `<div class="empty">No clear blind spots or watchlist patterns yet.</div>`;
}

function peopleInsBlock(P) { if (!P) return `<div class="empty">No people data yet.</div>`; const phases = (P.phases || []).length ? `<h3 class="sub-h">Director &amp; actor phases</h3><div class="chapters">${P.phases.map((x) => `<article class="chapter chap"><span class="eyebrow">${esc(x.span)} · ${plural(x.count, "film")}${x.avg != null ? ` · ${x.avg.toFixed(2)}★` : ""}</span><h3 class="ch-title">${dlink(x.to, esc(x.name))}</h3><p>${dline(x.to, esc(x.text))}</p>${posterStrip(x.films)}</article>`).join("")}</div>` : ""; const pairs = (P.pairs || []).length ? `<h3 class="sub-h">Creative pairs</h3><div class="chapters">${P.pairs.map((x) => { const role = x.kind === "cast" ? "Director & actor" : x.kind === "cinematographer" ? "Director & cinematographer" : "Director & composer"; return `<article class="chapter chap"><span class="eyebrow">${esc(role)} · ${plural(x.count, "film")}${x.avg != null ? ` · ${x.avg.toFixed(2)}★` : ""}</span><h3 class="ch-title">${dlink(x.to, esc(`${x.a} & ${x.b}`))}</h3><p>${dline(x.to, esc(x.text))}</p>${posterStrip(x.films)}</article>`; }).join("")}</div>` : ""; const rising = (P.rising || []).length ? `<h3 class="sub-h">New regulars</h3>${findings(P.rising, "")}` : ""; const fading = (P.fading || []).length ? `<h3 class="sub-h">Faded favourites</h3>${findings(P.fading, "")}` : ""; const constants = (P.constants || []).length ? `<h3 class="sub-h">Constants</h3>${findings(P.constants, "")}` : ""; const shifts = (P.shifts || []).length ? `<h3 class="sub-h">Changing ratings</h3>${findings(P.shifts, "")}` : ""; const rows = (P.byYear || []).map((r) => { const parts = []; if (r.dir) parts.push(`Director: ${dlink(r.dir.to, esc(`${r.dir.name} (${r.dir.count}${r.dir.avg != null ? `, ${r.dir.avg.toFixed(2)}★` : ""})`))}`); if (r.actor) parts.push(`Actor: ${dlink(r.actor.to, esc(`${r.actor.name} (${r.actor.count}${r.actor.avg != null ? `, ${r.actor.avg.toFixed(2)}★` : ""})`))}`); return `<li><span class="mk" aria-hidden="true">${esc(r.year)}</span><span>${parts.join(" · ")}</span></li>`; }).join(""); const across = rows ? `<h3 class="sub-h">Across the years</h3><ul class="trend-lines">${rows}</ul>` : ""; return phases + pairs + rising + fading + constants + shifts + across || `<div class="empty">No clear shift in the directors or actors you watch yet.</div>`; } function yearPeopleInsBlock(P, Y) { if (!P) return `<div class="empty">No director or actor stood out in ${esc(Y)} yet.</div>`; const disc = (P.discoveries || []).length ? `<h3 class="sub-h">First-time discoveries</h3><div class="chapters">${P.discoveries.map((x) => `<article class="chapter chap"><span class="eyebrow">${x.role === "d" ? "Director" : "Actor"} · ${plural(x.count, "film")}${x.avg != null ? ` · ${x.avg.toFixed(2)}★` : ""}</span><h3 class="ch-title">${dlink(x.to, esc(x.big))}</h3><p>${dline(x.to, esc(x.text))}</p>${posterStrip(x.films)}</article>`).join("")}</div>` : ""; const ret = (P.returning || []).length ? `<h3 class="sub-h">Returning favourites</h3>${findings(P.returning, "")}` : ""; return disc + ret || `<div class="empty">No director or actor stood out in ${esc(Y)} yet.</div>`; } /* ----- one year, against the rest of the diary ----- */
// the year's chapters, then what each season leaned toward against the rest of the year
function monthsBlock(R, Y) {
  const seasons = R.seasons.length ? (R.chapters.length ? `<h3 class="sub-h">Season by season</h3>` : "") + lineItems(R.seasons, () => "◆") : "";
  if (!R.chapters.length && !seasons) return `<div class="empty">No stretch of ${esc(Y)} stands apart: you kept much the same mix all year.</div>`;
  return (R.chapters.length ? chaptersBlock(R.chapters, null, false) : "") + seasons;
}
function renderYearInsights(Y) {
  const lib = state.lib, R = desktopStudy(Y);
  $("#hero-title").innerHTML = `<span class="accent">${esc(Y)}</span> insights`;
  $("#hero-sub").innerHTML = `How ${dlink(D.entries(`Diary of ${Y}`, entriesSub(lib.entries.filter((e) => e.date.startsWith(Y))), lib.entries.filter((e) => e.date.startsWith(Y))), `${esc(Y)}'s ${plural(R.n.entries, "diary entry", "diary entries")}`)} compared with the rest of your diary.`;
  const differ = R.differ.length ? `<div class="threads">${R.differ.map((d) => `<div class="thread"><p>${dline(d.to, esc(d.text))}</p>${posterStrip(d.posters)}</div>`).join("")}</div>`
    : `<div class="empty">${R.first ? `${esc(Y)} is where your diary starts, so there's little to compare it with.` : `Nothing about ${esc(Y)} stands out clearly from your other years.`}</div>`;
  const newOnes = (label, list, field) => list.length ? `${label}: ${list.map((v) => { const fs = [...new Set(lib.entries.filter((e) => e.date.startsWith(Y)).map((e) => e.film))].filter((f) => { const m = metaOf(f); return m && (field === "l" ? m.l === v : m[field].includes(v)); });
    return dlink(D.films(`${v} in ${Y}`, filmsSub(fs), fs, { scope: Y }), esc(v)); }).join(", ")}.` : "";
  const places = R.newCountries.length || R.newLangs.length ? `<p class="lead" style="margin-top:14px">${newOnes(`First seen in ${esc(Y)}: countries`, R.newCountries, "k")} ${newOnes("Languages", R.newLangs, "l")}</p>` : "";
  $("#insights").innerHTML = [
    `<nav class="ins-jump" aria-label="Jump to section">${[["y-glance",`${esc(Y)} in short`],["y-differ","What set it apart"],["y-studios","Studios"],["y-people","People"],["y-asof","Back in time"],["y-chapters","Months"],["y-ratings","Ratings"],["y-threads","Threads"],["y-habits","Habits"]].map(([id,lbl],i)=>`<button class="chip${i?"":" on"}" type="button" data-jump="${id}">${lbl}</button>`).join("")}</nav>`, section("y-glance", `${esc(Y)} in short`, "The year's clearest differences.", (R.n.entries ? `<div class="hero-btns in-sec">${actButtons(Y, false)}</div>` : "") + (R.portrait ? `<p class="status" style="margin:0 0 18px;font-size:15px;line-height:1.55;color:var(--ink-2)">${esc(R.portrait)}</p>` : "") + glanceBlock(R.overview, `Nothing about ${esc(Y)} stands out clearly from your other years yet.`)),
    section("y-differ", "What set it apart", `What ${esc(Y)}'s films were made of, against your other years.`, differ + places),
    section("y-studios", `Studios in ${esc(Y)}`, `Who made the films you watched in ${esc(Y)}: each film once, under its studio.`, studiosHtml([...new Set(lib.entries.filter((e) => e.date.startsWith(Y)).map((e) => e.film))], metaOf, Y, false)),
    section("y-people", `People in ${esc(Y)}`, "Directors and actors you met for the first time, and familiar ones you came back to.", yearPeopleInsBlock(R.people, Y) + (R.pairs && R.pairs.length ? `<h3 class="sub-h">Creative pairs</h3><div class="chapters">${R.pairs.map((p) => `<article class="chapter chap"><span class="eyebrow">${esc(p.kind)} · ${plural(p.count, "film")}${p.avg != null ? ` · ${p.avg.toFixed(2)}★` : ""}</span><h3 class="ch-title">${dlink(p.to, esc(`${p.a} & ${p.b}`))}</h3><p>${dline(p.to, esc(p.text))}</p>${posterStrip(p.films)}</article>`).join("")}</div>` : "")), asofSection(lib, Y, "y-asof"),
    section("y-chapters", `${esc(Y)}, month by month`, "Stretches of the year that stood apart, and what each season leaned toward.", monthsBlock(R, Y) + (R.seasonalTaste && R.seasonalTaste.length ? '<h3 class="sub-h">Seasonal taste</h3>' + findings(R.seasonalTaste, "") : "")),
    section("y-ratings", `Ratings in ${esc(Y)}`, "The year against your usual, with the crowd's view of the same films.", findings(R.ratings, `Not enough rated films in ${esc(Y)}.`) + (R.topMarks && R.topMarks.length ? '<h3 class="sub-h">What earns your top marks</h3>' + findings(R.topMarks, "") : "") + (R.consistency && R.consistency.length ? '<h3 class="sub-h">Safe bets vs. wild cards</h3>' + findings(R.consistency, "") : "")),
    section("y-threads", `Threads in ${esc(Y)}`, "Runs of films by the same people that began this year.", threadsBlock(R.threads, `No run of films by one person began in ${esc(Y)}.`)),
    section("y-habits", `Habits in ${esc(Y)}`, "How the year's watching differed from your usual.", findings(R.habits, `${esc(Y)} was much like your other years.`) + (R.runtime && R.runtime.length ? '<h3 class="sub-h">Runtime & pacing</h3>' + findings(R.runtime, "") : "")),
  ].join("");
  syncHash();
}
</script>
