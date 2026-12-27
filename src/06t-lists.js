<script>
/* ---------- your lists (asked 5 Nov 2026: "not done anything with lists"). buildLibrary reads them from the export's
   lists/ folder (lib.lists, newest first); the computer's main page has a Lists chapter, the phone's Profile a row of
   them. A list says how much of it you've seen and your average for those, and opens its films in its own order,
   those not seen yet marked. Lists count nothing in the stats, so they can't count anything twice. */
const listPct = (L) => Math.round(L.seen / L.items.length * 100);
const listSub = (L) => `${plural(L.items.length, "film")} · you've seen ${fmtN(L.seen)} (${listPct(L)}%)${L.avg ? ` · your average ★ ${L.avg.toFixed(2)}` : ""}`;
// the note under a film: not seen yet, the list's own note on it, or when you watched it
function listNote(x) {
  const n = x.f.entries.length, last = n ? x.f.entries[n - 1].date : null;
  return [x.seen ? (last ? `Watched ${fmtDate(last)}` : "Watched") : "Not seen yet", x.note].filter(Boolean).join(" · ");
}
// The whole list, in its order.
function listDrill(L) {
  const by = new Map(L.items.map((x) => [x.f, x]));
  return D.films(L.name, listSub(L), L.items.map((x) => x.f), { sort: "given", note: (f) => listNote(by.get(f)) });
}
// Only what's left to see, in the list's order.
function listToGo(L) {
  const left = L.items.filter((x) => !x.seen), by = new Map(left.map((x) => [x.f, x]));
  return D.films(`${L.name}: not seen yet`, `${plural(left.length, "film")} of ${fmtN(L.items.length)}, in the list's order`, left.map((x) => x.f), { sort: "given", note: (f) => listNote(by.get(f)) });
}
// One line over them all: how many lists and films, and how much of them you've seen (each film once).
function listsLine(lists) {
  const all = new Map();
  for (const L of lists) for (const x of L.items) all.set(x.f, x.seen);
  const seen = [...all.values()].filter(Boolean).length;
  return `${plural(lists.length, "list")} holding ${plural(all.size, "film")}: you've seen ${fmtN(seen)} of them (${Math.round(seen / Math.max(1, all.size) * 100)}%).`;
}
/* ---------- Personal Theatre Archive (built from any custom list matching "theatre" / "cinema") ---------- */
const THEATRE = { q: "", venue: "", person: "", tag: "all", sort: "recent" };
function theatreList(lib) {
  return (lib && lib.lists || []).find((L) => /theat(re|er)s?|cinema/i.test(L.name || "")) || null;
}
function normVenue(raw) {
  const s = String(raw || "").replace(/\(.*?\)/g, "").replace(/\b(shayad|maybe|approx)\b/gi, "").replace(/[.,;:\s]+$/g, "").trim();
  if (!s) return "";
  if (/cinepolis/i.test(s)) return "Cinepolis";
  if (/mona/i.test(s)) return "Mona";
  if (/regent/i.test(s)) return "Regent";
  if (/select\s*city/i.test(s)) return "Select Citywalk IMAX";
  if (/\bpvr\b/i.test(s)) return "PVR";
  if (/\binox\b/i.test(s)) return "INOX";
  return s.split(/\s+/).map((w) => w.length <= 3 && /^[a-z]+$/i.test(w) && /^(ihc|iic|pvr|afd|cp)$/i.test(w) ? w.toUpperCase() : w[0].toUpperCase() + w.slice(1).toLowerCase()).join(" ");
}
function parseTheatreItems(L) {
  const byDate = new Map();
  for (const x of L.items) {
    for (const e of (x.f.entries || [])) {
      if (!e.date) continue;
      byDate.set(e.date, (byDate.get(e.date) || 0) + 1);
    }
  }
  const stop = "(?=\\s+(?:watched(?:\\s+on)?|date|thea?tre|people|show\\s*time|ticket\\s*price|morning|afternoon|evening|night|hindi\\s+dubbed|first\\s+film|double\\s*bill|same\\s*day|re-?watched|rerelease|\\d+\\s*(?:pm|am|rupees))\\b|$)";
  const rDate = new RegExp("(?:watched(?:\\s+on)?|date)\\s*[-:]?\\s*(.+?)" + stop, "i");
  const rVenue = new RegExp("thea?tre\\s*[-:]\\s*(.+?)" + stop, "i");
  const rPeople = new RegExp("people\\s*[-:]\\s*(.+?)" + stop, "i");
  const skipName = new Set(["me", "and", "with", "at", "in", "on", "the", "others", "maybe", "approx", "group", "first", "cinema", "theatre", "cinepolis", "mona", "regent", "pvr", "imax"]);
  return L.items.map((x) => {
    const f = x.f, note = x.note || "";
    const dDates = (f.entries || []).map((e) => e.date).filter(Boolean).sort();
    const dDate = dDates[dDates.length - 1] || "";
    const mD = note.match(rDate), rawDate = mD ? mD[1].trim() : "";
    let year = dDate ? +dDate.slice(0, 4) : null;
    if (!year && rawDate) {
      const y4 = rawDate.match(/\b(19|20)\d{2}\b/), y2 = rawDate.match(/\/(\d{2})\b/);
      year = y4 ? +y4[0] : y2 ? 2000 + +y2[1] : null;
    }
    const dateLabel = dDate ? fmtDate(dDate) : rawDate;
    let venue = "";
    const mV = note.match(rVenue);
    if (mV) venue = normVenue(mV[1]);
    else if (/select\s*city/i.test(note)) venue = "Select Citywalk IMAX";
    else if (/cinepolis/i.test(note)) venue = "Cinepolis";
    else if (/regent\s*patna|\bregent\b/i.test(note)) venue = "Regent";
    else if (/\bmona\b/i.test(note)) venue = "Mona";
    else if (/\bpvr\b/i.test(note)) venue = "PVR";
    const people = [];
    const addPeople = (txt) => {
      const cleaned = String(txt || "").replace(/\(.*?\)/g, "");
      for (const part of cleaned.split(/[,&+/]|\band\b/i)) {
        const w = part.trim().replace(/^[^a-zA-Z]+|[^a-zA-Z]+$/g, "");
        if (!w || w.length < 2 || w.length > 22 || skipName.has(w.toLowerCase())) continue;
        const norm = w[0].toUpperCase() + w.slice(1).toLowerCase();
        if (!people.includes(norm)) people.push(norm);
      }
    };
    const mP = note.match(rPeople);
    if (mP) addPeople(mP[1]);
    else if (note && /^[a-zA-Z\s,]+$/.test(note) && note.includes(",") && note.length <= 45) addPeople(note);
    const doubleBill = (!!dDate && (byDate.get(dDate) || 0) >= 2) || /double\s*bill|same\s*day/i.test(note);
    const imax = /\bimax\b/i.test(note);
    const rerelease = /re[\s-]*release/i.test(note);
    const hasPrice = /rupees|ticket\s*price|₹/i.test(note);
    return { x, f, pos: x.pos, note, dDate, dateLabel, year, venue, people, doubleBill, imax, rerelease, hasPrice };
  });
}
function theatreFilterItems(items) {
  const q = THEATRE.q.trim().toLowerCase();
  let list = items.filter((it) => {
    if (THEATRE.venue && it.venue !== THEATRE.venue) return false;
    if (THEATRE.person && !it.people.includes(THEATRE.person)) return false;
    if (THEATRE.tag === "double" && !it.doubleBill) return false;
    if (THEATRE.tag === "imax" && !it.imax) return false;
    if (THEATRE.tag === "rerelease" && !it.rerelease) return false;
    if (THEATRE.tag === "notes" && !it.note) return false;
    if (THEATRE.tag === "price" && !it.hasPrice) return false;
    if (q) {
      const hay = `${it.f.name} ${it.f.year || ""} ${it.venue} ${it.people.join(" ")} ${it.dateLabel} ${it.note}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
  if (THEATRE.sort === "recent") list = list.slice().reverse();
  else if (THEATRE.sort === "rating") list = list.slice().sort((a, b) => (b.f.rating || 0) - (a.f.rating || 0) || b.pos - a.pos);
  return list;
}
function theatreCardsHtml(list, total, isMobile) {
  const active = !!(THEATRE.q.trim() || THEATRE.venue || THEATRE.person || THEATRE.tag !== "all");
  const count = `<p class="th-count" id="theatre-count">${active ? `${fmtN(list.length)} of ${plural(total, "screening")}` : plural(total, "screening")}${active ? ` <button class="dclear" type="button" data-thclear>Clear filters</button>` : ""}</p>`;
  if (!list.length) return count + `<div class="empty">No theatre screenings match these filters. <button class="linkish" type="button" data-thclear>Clear filters</button></div>`;
  const cards = list.map((it) => {
    const f = it.f, m = metaOf(f), p = (typeof showImages === "undefined" || showImages) && m && m.poster;
    const art = isMobile ? poster(f) : `<span class="th-art" aria-hidden="true">${p ? `<img src="${imgBase("w92")}${esc(p)}" alt="" loading="lazy">` : ""}</span>`;
    const chips = [
      it.dateLabel ? `<span class="th-meta">${esc(it.dateLabel)}</span>` : "",
      it.venue ? `<span class="th-meta th-v">${esc(it.venue)}</span>` : "",
      it.people.length ? `<span class="th-meta">With ${esc(it.people.join(", "))}</span>` : "",
      it.doubleBill ? `<span class="th-badge">Double bill</span>` : "",
      it.imax ? `<span class="th-badge">IMAX</span>` : "",
      it.rerelease ? `<span class="th-badge">Re-release</span>` : ""
    ].filter(Boolean).join("");
    return `<button class="th-card" type="button" ${dl(D.film(f))}>
      <span class="th-num">#${String(it.pos).padStart(3, "0")}</span>${art}
      <span class="th-main">
        <span class="th-top"><span class="th-title">${esc(f.name)} ${f.year ? `<small>${f.year}</small>` : ""}</span><span class="th-rate">${f.rating ? `<span class="stars">${stars(f.rating)}</span>` : ""}${f.liked ? `<span class="heart">♥</span>` : ""}</span></span>
        ${chips ? `<span class="th-chips">${chips}</span>` : ""}
        ${it.note ? `<span class="th-note">${esc(it.note)}</span>` : ""}
      </span>
    </button>`;
  }).join("");
  return count + `<div class="th-grid">${cards}</div>`;
}
function theatreArchiveHtml(lib, isMobile) {
  const L = theatreList(lib);
  if (!L) return `<div class="empty">Import a Letterboxd list named "Films Watched in Theatres" to build your personal cinema archive.</div>`;
  const items = parseTheatreItems(L);
  const years = items.map((i) => i.year).filter(Boolean).sort((a, b) => a - b);
  const span = years.length >= 2 ? `${years[0]}–${years[years.length - 1]}` : years.length ? String(years[0]) : "—";
  const vCounts = new Map(), pCounts = new Map();
  let doubles = 0, withNotes = 0;
  for (const it of items) {
    if (it.venue) vCounts.set(it.venue, (vCounts.get(it.venue) || 0) + 1);
    for (const p of it.people) pCounts.set(p, (pCounts.get(p) || 0) + 1);
    if (it.doubleBill) doubles++;
    if (it.note) withNotes++;
  }
  const topVenues = [...vCounts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, 8);
  const topPeople = [...pCounts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, 10);
  const stats = `<div class="th-stats">
    <div class="th-stat"><b>${fmtN(items.length)}</b><span>Screenings</span></div>
    <div class="th-stat"><b>${esc(span)}</b><span>Span</span></div>
    <div class="th-stat"><b>${fmtN(vCounts.size)}</b><span>Cinemas</span></div>
    <div class="th-stat"><b>${fmtN(doubles)}</b><span>Double-bill films</span></div>
    <div class="th-stat"><b>${fmtN(withNotes)}</b><span>With memories</span></div>
  </div>`;
  const tags = [["all", "All"], ["double", "Double bills"], ["imax", "IMAX"], ["rerelease", "Re-releases"], ["notes", "With notes"], ["price", "Ticket prices"]];
  const sorts = [["recent", "Latest first"], ["oldest", "Earliest first"], ["rating", "Highest rated"]];
  const controls = `<div class="th-bar">
    <input class="th-search" id="theatre-q" type="search" value="${esc(THEATRE.q)}" placeholder="Search films, cinemas, friends, or memories…" aria-label="Search theatre archive">
    <div class="th-sorts" role="group" aria-label="Sort screenings">${sorts.map(([k, l]) => `<button class="th-pill${THEATRE.sort === k ? " on" : ""}" type="button" data-thsort="${k}">${l}</button>`).join("")}</div>
  </div>
  <div class="th-row" role="group" aria-label="Filter by tag">${tags.map(([k, l]) => `<button class="th-pill${THEATRE.tag === k ? " on" : ""}" type="button" data-thtag="${k}">${l}</button>`).join("")}</div>
  ${topVenues.length ? `<div class="th-row" role="group" aria-label="Filter by cinema"><span class="th-lbl">Cinemas</span>${topVenues.map(([v, n]) => `<button class="th-pill${THEATRE.venue === v ? " on" : ""}" type="button" data-thvenue="${esc(v)}">${esc(v)} <small>${n}</small></button>`).join("")}</div>` : ""}
  ${topPeople.length ? `<div class="th-row" role="group" aria-label="Filter by companion"><span class="th-lbl">With</span>${topPeople.map(([p, n]) => `<button class="th-pill${THEATRE.person === p ? " on" : ""}" type="button" data-thperson="${esc(p)}">${esc(p)} <small>${n}</small></button>`).join("")}</div>` : ""}`;
  const desc = L.desc ? `<div class="th-special"><span class="th-lbl">Special &amp; film-society screenings</span><p>${esc(L.desc)}</p></div>` : "";
  const filtered = theatreFilterItems(items);
  return `<div class="th-wrap" data-thmobile="${isMobile ? "1" : "0"}">${stats}${controls}${desc}<div id="theatre-list">${theatreCardsHtml(filtered, items.length, isMobile)}</div></div>`;
}
function theatreRedraw() {
  const isM = typeof SITE_DEVICE !== "undefined" && SITE_DEVICE === "phone";
  if (isM) { render(); return; }
  if (state.page === "drill" && state.drill && state.drill.kind === "theatres") renderDrillPage();
}
document.addEventListener("click", (e) => {
  const t = e.target.closest && e.target.closest("[data-thvenue],[data-thperson],[data-thtag],[data-thsort],[data-thclear]");
  if (!t) return;
  if (t.hasAttribute("data-thclear")) { THEATRE.q = ""; THEATRE.venue = ""; THEATRE.person = ""; THEATRE.tag = "all"; theatreRedraw(); return; }
  if (t.dataset.thvenue != null) { THEATRE.venue = THEATRE.venue === t.dataset.thvenue ? "" : t.dataset.thvenue; theatreRedraw(); return; }
  if (t.dataset.thperson != null) { THEATRE.person = THEATRE.person === t.dataset.thperson ? "" : t.dataset.thperson; theatreRedraw(); return; }
  if (t.dataset.thtag != null) { THEATRE.tag = t.dataset.thtag; theatreRedraw(); return; }
  if (t.dataset.thsort != null) { THEATRE.sort = t.dataset.thsort; theatreRedraw(); return; }
});
document.addEventListener("input", (e) => {
  if (!e.target || e.target.id !== "theatre-q") return;
  THEATRE.q = e.target.value;
  const wrap = document.querySelector(".th-wrap"), box = document.getElementById("theatre-list");
  if (!wrap || !box) return;
  const isM = wrap.dataset.thmobile === "1";
  const lib = isM ? state.lib : (state.mode === "mine" && MY_LIB ? MY_LIB : EXAMPLE_LIB);
  const L = theatreList(lib);
  if (!L) return;
  const items = parseTheatreItems(L);
  box.innerHTML = theatreCardsHtml(theatreFilterItems(items), items.length, isM);
});
</script>
