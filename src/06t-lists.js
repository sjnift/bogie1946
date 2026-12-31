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
/* ---------- Personal Theatre Archive (horizontal tactile poster shelf + detail popup, editable when unlocked) ---------- */
const THEATRE = { q: "", venue: "", person: "", tag: "all", sort: "recent", open: null, edit: null, editDesc: false };
const THEATRE_BOOKINGS = [
  { t: "dunepartthree", y: 2026, d: "24 Dec 2026", v: "PVR Priya IMAX, Delhi", p: "₹530 (paid ₹128.65)", imax: 1, db: 1 },
  { t: "king", y: 2026, d: "24 Dec 2026", v: "Miraj Maximum, Gurgaon", p: "₹500 (paid ₹94.40)", db: 1 },
  { t: "ramayana", y: 2026, d: "24 Nov 2026", v: "PVR MGF, Gurgaon", p: "₹396 for 4 (paid ₹485.68)" },
  { t: "martysupreme", y: 2025, d: "27 Jan 2026", v: "PVR Select Citywalk, Delhi", p: "₹447 for 3 (paid ₹400.88)" },
  { t: "avatarfireandash", y: 2025, d: "31 Dec 2025", v: "PVR Priya IMAX, Delhi", p: "₹470 (paid ₹87.32)", imax: 1 },
  { t: "dhurandhar", y: 2025, d: "9 Dec 2025", v: "Delite Cinema, Delhi", p: "₹315 for 3 (paid ₹318.85)" },
  { t: "onebattleafteranother", y: 2025, d: "30 Sep 2025", v: "PVR Priya IMAX, Delhi", p: "₹996 for 4 (paid ₹1,137.60)", imax: 1 },
  { t: "weapons", y: 2025, d: "12 Aug 2025", v: "PVR Anupam, Delhi", p: "₹198 for 2 (paid ₹193.34)" },
  { t: "finaldestinationbloodlines", y: 2025, d: "20 May 2025", v: "INOX AIPL Joy Street, Gurgaon", p: "" },
  { t: "sinners", y: 2025, d: "22 Apr 2025", v: "PVR Select Citywalk IMAX, Delhi", p: "₹597 for 3 (paid ₹689.04)", imax: 1 },
  { t: "duneparttwo", y: 2024, d: "29 Feb 2024", v: "PVR Priya IMAX, Delhi", p: "₹500 for 2 (paid ₹584.96)", imax: 1 },
  { t: "veerzaara", y: 2004, d: "14 Feb 2024", v: "PVR Promenade, Delhi", p: "₹112 (paid ₹135.52)" },
  { t: "animal", y: 2023, d: "1 Dec 2023", v: "Miraj Maximum, Gurgaon", p: "₹1,050 for 3 (paid ₹1,205.76)" },
  { t: "jawan", y: 2023, d: "9 Sep 2023", v: "PVR Priya IMAX, Delhi", p: "₹450 (paid ₹511.36)", imax: 1 },
  { t: "oppenheimer", y: 2023, d: "9 Aug 2023", v: "PVR Priya IMAX, Delhi", p: "₹200 (paid ₹231.86)", imax: 1 },
  { t: "interstellar", y: 2014, d: "18 Jul 2023", v: "PVR Select Citywalk, Delhi", p: "₹150 (paid ₹175.96)" },
  { t: "thedarkknight", y: 2008, d: "17 Jul 2023", v: "PVR Select Citywalk, Delhi", p: "₹150 (paid ₹140.82)" },
  { t: "tar", y: 2022, d: "13 Mar 2023", v: "PVR Select Citywalk, Delhi", p: "₹150 (paid ₹178.32)" },
  { t: "thebatman", y: 2022, d: "8 Mar 2022", v: "Cinepolis P&M Mall, Patna", p: "₹220 (paid ₹254.22)" },
  { t: "spidermannowayhome", y: 2021, d: "16 Dec 2021", v: "Mona 70mm, Patna", p: "₹720 for 3 (paid ₹715.58)" },
  { t: "dune", y: 2021, d: "28 Oct 2021", v: "Cinepolis P&M Mall, Patna", p: "₹290 (paid ₹255.12)", db: 1 },
  { t: "thelastduel", y: 2021, d: "28 Oct 2021", v: "Cinepolis P&M Mall, Patna", p: "₹250 (paid ₹215.12)", db: 1 },
  { t: "notimetodie", y: 2021, d: "30 Sep 2021", v: "PVR MGF, Gurgaon", p: "₹250 (paid ₹215.12)" },
  { t: "shangchiandthelegendofthetenrings", y: 2021, d: "11 Sep 2021", v: "Cinepolis P&M Mall, Patna", p: "₹1,080 for 4 (paid ₹1,140.48)" },
  { t: "godzillavskong", y: 2021, d: "28 Mar 2021", v: "Cinepolis P&M Mall, Patna", p: "₹920 for 4 (paid ₹956.88)" },
  { t: "shubhmangalzyadasaavdhan", y: 2020, d: "8 Mar 2020", v: "PVR Celebration Mall, Udaipur", p: "₹320 for 2 (paid ₹466.64)" },
  { t: "littlewomen", y: 2019, d: "26 Feb 2020", v: "PVR Logix, Noida", p: "₹368 for 2 (paid ₹424.64)" },
  { t: "jawaanijaaneman", y: 2020, d: "13 Feb 2020", v: "PVR ECX Chanakyapuri, Delhi", p: "₹460 for 2 (paid ₹68.44)" },
  { t: "aamis", y: 2019, d: "27 Nov 2019", v: "Cinepolis DLF Place, Saket", p: "₹200 (paid ₹129.50)" },
  { t: "titanic", y: 1997, d: "24 Oct 2019", v: "Cinepolis DLF Place, Saket", p: "₹112 (paid ₹41.50)" },
  { t: "joker", y: 2019, d: "11 Oct 2019", v: "Cinepolis P&M Mall, Patna", p: "₹750 for 3 (paid ₹613.28)" },
  { t: "freesolo", y: 2018, d: "15 Apr 2019", v: "PVR MGF, Gurgaon", p: "₹253 (paid ₹290.76)" },
  { t: "superdeluxe", y: 2019, d: "1 Apr 2019", v: "PVR MGF, Gurgaon", p: "₹184 (paid ₹210.96)" },
  { t: "gullyboy", y: 2019, d: "22 Feb 2019", v: "PVR Anupam, Delhi", p: "₹276 for 2 (paid ₹316.12)" },
  { t: "spidermanintothespiderverse", y: 2018, d: "14 Dec 2018", v: "PVR Anupam, Delhi", p: "₹350 for 2 (paid ₹226.92)" },
  { t: "andhadhun", y: 2018, d: "5 Oct 2018", v: "PVR Anupam, Delhi", p: "₹130 (paid ₹150.06)" },
  { t: "manmarziyaan", y: 2018, d: "14 Sep 2018", v: "PVR Anupam, Delhi", p: "₹260 for 2 (paid ₹300.12)" },
  { t: "missionimpossiblefallout", y: 2018, d: "2 Aug 2018", v: "PVR Plaza-CP, Delhi", p: "₹175 (paid ₹208.04)" },
  { t: "avengersinfinitywar", y: 2018, d: "27 Apr 2018", v: "PVR Promenade, Delhi", p: "₹880 for 2 (paid ₹696.08)" },
  { t: "thepost", y: 2017, d: "23 Jan 2018", v: "PVR Anupam, Delhi", p: "₹300 for 2 (paid ₹216.08)" },
  { t: "tigerzindahai", y: 2017, d: "29 Dec 2017", v: "Regent Theatre, Patna", p: "₹480 for 3 (paid ₹557.88)" },
  { t: "newton", y: 2017, d: "24 Sep 2017", v: "PVR Anupam, Delhi", p: "₹350 for 2 (paid ₹243.08)" },
  { t: "it", y: 2017, d: "18 Sep 2017", v: "PVR Anupam, Delhi", p: "₹300 for 2 (paid ₹216.08)" },
  { t: "jabharrymetsejal", y: 2017, d: "4 Aug 2017", v: "PVR Plaza-CP, Delhi", p: "₹400 (paid ₹334.04)" },
  { t: "dunkirk", y: 2017, d: "22 Jul 2017", v: "Cinepolis P&M Mall, Patna", p: "₹400 for 2 (paid ₹363.72)" },
  { t: "jaggajasoos", y: 2017, d: "15 Jul 2017", v: "Regent Theatre, Patna", p: "₹280 for 2 (paid ₹180.12)" },
  { t: "raees", y: 2017, d: "25 Jan 2017", v: "PVR Plaza-CP, Delhi", p: "₹375 (paid ₹404.76)" },
  { t: "lalaland", y: 2016, d: "19 Dec 2016", v: "PVR Anupam, Delhi", p: "₹150 for 2 (paid ₹134.52)" },
  { t: "fantasticbeastsandwheretofindthem", y: 2016, d: "24 Nov 2016", v: "PVR Plaza-CP, Delhi", p: "₹350 for 2 (paid ₹309.52)" },
  { t: "pk", y: 2014, d: "19 Dec 2014", v: "Mona 70mm, Patna", p: "₹280 for 2 (paid ₹313.70)" },
];
const thNormTitle = (s) => String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "");
function matchTheatreBooking(name, year) {
  const nt = thNormTitle(name);
  if (!nt) return null;
  for (const b of THEATRE_BOOKINGS) {
    if (b.t !== nt) continue;
    if (b.y && year && Math.abs(+year - b.y) > 1) continue;
    return b;
  }
  return null;
}
function theatreList(lib) { return (lib && lib.lists || []).find((L) => /theat(re|er)s?|cinema/i.test(L.name || "")) || null; }
const theatreUser = () => String((MY_LIB && MY_LIB.profile && MY_LIB.profile.Username) || "").toLowerCase();
const theatreId = (k) => `th_${hash32(String(k || "")).toString(36)}`;
function theatreEdits() { if (typeof store === "undefined" || typeof KEYS === "undefined") return { byKey: new Map(), added: [], desc: null }; const u = theatreUser(), logs = store.get(KEYS.logs, []) || []; const byKey = new Map(), added = []; let desc = null; for (const x of logs) { if (!x || x.deleted) continue; if (x.user && u && x.user.toLowerCase() !== u) continue; if (x.kind === "theatre-desc") desc = x; else if (x.kind === "theatre") { if (x.added) added.push(x); else if (x.k) byKey.set(x.k, x); } } return { byKey, added, desc }; }
function theatreSaveRec(rec) { const next = mergeLogs(store.get(KEYS.logs, []) || [], [rec]); store.set(KEYS.logs, next); store.flush(); theatreRedraw(); }
function normVenue(raw) {
  const s = String(raw || "").replace(/\(.*?\)/g, "").replace(/\b(shayad|maybe|approx)\b/gi, "").replace(/[.,;:\s]+$/g, "").trim();
  if (!s) return "";
  if (/,/.test(s)) return s;
  if (/cinepolis/i.test(s)) return "Cinepolis";
  if (/mona/i.test(s)) return "Mona";
  if (/regent/i.test(s)) return "Regent";
  if (/select\s*city/i.test(s)) return "PVR Select Citywalk, Delhi";
  if (/\bpvr\b/i.test(s)) return "PVR";
  if (/\binox\b/i.test(s)) return "INOX";
  return s.split(/\s+/).map((w) => w.length <= 3 && /^[a-z]+$/i.test(w) && /^(ihc|iic|pvr|afd|cp)$/i.test(w) ? w.toUpperCase() : w[0].toUpperCase() + w.slice(1).toLowerCase()).join(" ");
}
function splitPeopleList(txt) { const skipName = new Set(["me", "and", "with", "at", "in", "on", "the", "others", "maybe", "approx", "group", "first", "cinema", "theatre", "cinepolis", "mona", "regent", "pvr", "imax"]); const out = [], cleaned = String(txt || "").replace(/\(.*?\)/g, ""); for (const part of cleaned.split(/[,&+/]|\band\b/i)) { const w = part.trim().replace(/^[^a-zA-Z]+|[^a-zA-Z]+$/g, ""); if (!w || w.length < 2 || w.length > 22 || skipName.has(w.toLowerCase())) continue; const norm = w[0].toUpperCase() + w.slice(1).toLowerCase(); if (!out.includes(norm)) out.push(norm); } return out; }
function parseTheatreItems(L, lib) {
  const edits = theatreEdits();
  const byDate = new Map();
  for (const x of L.items) { for (const e of (x.f.entries || [])) { if (e.date) byDate.set(e.date, (byDate.get(e.date) || 0) + 1); } }
  const stop = "(?=\\s+(?:watched(?:\\s+on)?|date|thea?tre|people|show\\s*time|ticket\\s*price|morning|afternoon|evening|night|hindi\\s+dubbed|first\\s+film|double\\s*bill|same\\s*day|re-?watched|rerelease|\\d+\\s*(?:pm|am|rupees))\\b|$)";
  const rDate = new RegExp("(?:watched(?:\\s+on)?|date)\\s*[-:]?\\s*(.+?)" + stop, "i");
  const rVenue = new RegExp("thea?tre\\s*[-:]\\s*(.+?)" + stop, "i");
  const rPeople = new RegExp("people\\s*[-:]\\s*(.+?)" + stop, "i");
  const rShow = new RegExp("show\\s*time\\s*[-:]\\s*(.+?)" + stop, "i");
  const rPrice = new RegExp("ticket\\s*price\\s*[-:]\\s*(.+?)" + stop, "i");
  const genericVenues = new Set(["", "PVR", "Cinepolis", "INOX", "Mona", "Regent", "Select Citywalk IMAX"]);
  const out = [];
  for (const x of L.items) {
    const f = x.f, note = x.note || "", ov = edits.byKey.get(f.key);
    if (ov && ov.hidden) continue;
    const dDates = (f.entries || []).map((e) => e.date).filter(Boolean).sort();
    const dDate = dDates[dDates.length - 1] || "";
    const mD = note.match(rDate), rawDate = mD ? mD[1].trim() : "";
    let dateLabel = dDate ? fmtDate(dDate) : rawDate;
    let venue = "";
    const mV = note.match(rVenue);
    if (mV) venue = normVenue(mV[1]);
    else if (/select\s*city/i.test(note)) venue = "PVR Select Citywalk, Delhi";
    else if (/cinepolis/i.test(note)) venue = "Cinepolis";
    else if (/regent\s*patna|\bregent\b/i.test(note)) venue = "Regent";
    else if (/\bmona\b/i.test(note)) venue = "Mona";
    else if (/\bpvr\b/i.test(note)) venue = "PVR";
    const mP = note.match(rPeople);
    let people = mP ? splitPeopleList(mP[1]) : (note && /^[a-zA-Z\s,]+$/.test(note) && note.includes(",") && note.length <= 45 ? splitPeopleList(note) : []);
    const mS = note.match(rShow) || note.match(/\b(\d{1,2}(?::\d{2})?\s*(?:am|pm)\s*show|morning\s+show|afternoon\s+show|evening\s+show|night\s+show)\b/i);
    let showtime = mS ? mS[1].trim() : "";
    const mPr = note.match(rPrice) || note.match(/\b(\d+\s*rupees(?:\s*ticket)?|ticket\s*price\s*of\s*\d+)\b/i);
    let price = mPr ? mPr[1].trim() : "";
    let title = f.name, releaseYear = f.year, finalNote = note;
    let doubleBill = (!!dDate && (byDate.get(dDate) || 0) >= 2) || /double\s*bill|same\s*day/i.test(note);
    let imax = /\bimax\b/i.test(note), rerelease = /re[\s-]*release/i.test(note);
    const bk = matchTheatreBooking(f.name, f.year);
    if (bk) {
      if (bk.v && genericVenues.has(venue)) venue = bk.v;
      if (bk.p && !price) price = bk.p;
      if (bk.d && !dateLabel) dateLabel = bk.d;
      if (bk.imax) imax = true;
      if (bk.db) doubleBill = true;
    }
    if (ov) {
      if (ov.title) title = ov.title;
      if (ov.year) releaseYear = ov.year;
      dateLabel = ov.date;
      venue = normVenue(ov.venue) || ov.venue;
      people = splitPeopleList(ov.people);
      showtime = ov.showtime;
      price = ov.price;
      doubleBill = !!ov.doubleBill;
      imax = !!ov.imax;
      rerelease = !!ov.rerelease;
      finalNote = ov.note;
    }
    let year = dDate && !ov ? +dDate.slice(0, 4) : null;
    if (!year && dateLabel) { const y4 = dateLabel.match(/\b(19|20)\d{2}\b/), y2 = dateLabel.match(/\/(\d{2})\b/); year = y4 ? +y4[0] : y2 ? 2000 + +y2[1] : null; }
    if (!year && dDate) year = +dDate.slice(0, 4);
    const hasPrice = !!price || /rupees|ticket\s*price|₹/i.test(finalNote);
    out.push({ editKey: f.key, editId: ov ? ov.id : theatreId(f.key), edited: !!ov, added: false, f, title, releaseYear, pos: x.pos, note: finalNote, dDate, dateLabel, year, venue, people, showtime, price, doubleBill, imax, rerelease, hasPrice });
  }
  const filmsByTitle = new Map(((lib && lib.films) || []).map((f) => [titleKey(f.name, f.year), f]));
  let nextPos = L.items.length;
  for (const rec of edits.added.slice().sort((a, b) => String(a.at || "").localeCompare(String(b.at || "")))) {
    if (rec.hidden) continue;
    nextPos++;
    const matched = filmsByTitle.get(titleKey(rec.title, rec.year)) || { key: rec.k || filmKey(rec.title, rec.year), name: rec.title, year: rec.year, rating: null, liked: false, entries: [], reviews: 0, uri: "", listed: true };
    const dateLabel = rec.date || "";
    const y4 = dateLabel.match(/\b(19|20)\d{2}\b/), y2 = dateLabel.match(/\/(\d{2})\b/);
    const year = y4 ? +y4[0] : y2 ? 2000 + +y2[1] : null;
    const venue = normVenue(rec.venue) || rec.venue || "";
    const people = splitPeopleList(rec.people);
    const hasPrice = !!rec.price || /rupees|ticket\s*price|₹/i.test(rec.note || "");
    out.push({ editKey: rec.id, editId: rec.id, edited: true, added: true, f: matched, title: rec.title, releaseYear: rec.year, pos: nextPos, note: rec.note || "", dDate: "", dateLabel, year, venue, people, showtime: rec.showtime || "", price: rec.price || "", doubleBill: !!rec.doubleBill, imax: !!rec.imax, rerelease: !!rec.rerelease, hasPrice });
  }
  return out;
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
      const hay = `${it.title} ${it.releaseYear || ""} ${it.venue} ${it.people.join(" ")} ${it.dateLabel} ${it.showtime} ${it.price} ${it.note}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
  if (THEATRE.sort === "recent") list = list.slice().reverse();
  else if (THEATRE.sort === "rating") list = list.slice().sort((a, b) => (b.f.rating || 0) - (a.f.rating || 0) || b.pos - a.pos);
  return list;
}
function theatreEditFormHtml(it) {
  const isNew = !it;
  return `<form class="th-form" data-thform="${isNew ? "__new__" : esc(it.editKey)}" data-thid="${isNew ? "" : esc(it.editId)}" data-thadded="${isNew || it.added ? "1" : "0"}"><div class="th-fhead"><b>${isNew ? "Add theatre screening" : `Edit #${String(it.pos).padStart(3, "0")}`}</b></div><div class="th-fgrid"><label class="th-field"><span>Film title</span><input name="title" type="text" required value="${esc(isNew ? "" : it.title)}" placeholder="e.g. Dune: Part Three"></label><label class="th-field"><span>Release year</span><input name="year" type="number" min="1880" max="2035" value="${isNew ? "" : (it.releaseYear || "")}" placeholder="2026"></label><label class="th-field"><span>Watch date</span><input name="date" type="text" value="${esc(isNew ? "" : it.dateLabel)}" placeholder="e.g. 24 Dec 2026 or Nov 2012"></label><label class="th-field"><span>Cinema / Venue</span><input name="venue" type="text" value="${esc(isNew ? "" : it.venue)}" placeholder="e.g. PVR Priya IMAX, Delhi"></label><label class="th-field"><span>Companions (comma-separated)</span><input name="people" type="text" value="${esc(isNew ? "" : it.people.join(", "))}" placeholder="e.g. Mayur, Ashu, Vishal"></label><label class="th-field"><span>Showtime</span><input name="showtime" type="text" value="${esc(isNew ? "" : it.showtime)}" placeholder="Optional"></label><label class="th-field"><span>Ticket price</span><input name="price" type="text" value="${esc(isNew ? "" : it.price)}" placeholder="e.g. ₹260"></label></div><div class="th-checks"><label><input name="doubleBill" type="checkbox"${!isNew && it.doubleBill ? " checked" : ""}> Double bill</label><label><input name="imax" type="checkbox"${!isNew && it.imax ? " checked" : ""}> IMAX</label><label><input name="rerelease" type="checkbox"${!isNew && it.rerelease ? " checked" : ""}> Re-release</label></div><label class="th-field"><span>Personal memory / Note</span><textarea name="note" rows="3" placeholder="Any memory, format, or note…">${esc(isNew ? "" : it.note)}</textarea></label><div class="th-factions"><button class="th-btn-save" type="submit">Save</button><button class="th-pill" type="button" data-thcancel>Cancel</button>${!isNew && it.edited && !it.added ? `<button class="th-pill" type="button" data-threset="${esc(it.editId)}">Reset to import</button>` : ""}${!isNew ? `<button class="th-pill th-danger" type="button" data-thremove="${esc(it.editKey)}" data-thid="${esc(it.editId)}" data-thadded="${it.added ? "1" : "0"}">Remove</button>` : ""}</div></form>`;
}
function theatrePosterImg(f, title, year) {
  const m = metaOf(f), p = (typeof showImages === "undefined" || showImages) && m && m.poster;
  if (p) return `<img src="${imgBase("w342")}${esc(p)}" alt="${esc(title)}" loading="lazy">`;
  return `<span class="th-pblank"><b>${esc(title)}</b>${year ? `<small>${year}</small>` : ""}</span>`;
}
function theatreModalHtml(items, editable) {
  if (editable && THEATRE.edit === "__new__") {
    return `<div class="th-modal-bg" data-thclosebg><div class="th-modal" role="dialog" aria-modal="true" aria-label="Add theatre screening"><button class="th-mclose" type="button" data-thclose aria-label="Close">×</button>${theatreEditFormHtml(null)}</div></div>`;
  }
  if (!THEATRE.open) return "";
  const it = items.find((x) => x.editKey === THEATRE.open);
  if (!it) return "";
  if (editable && THEATRE.edit === it.editKey) {
    return `<div class="th-modal-bg" data-thclosebg><div class="th-modal" role="dialog" aria-modal="true" aria-label="Edit ${esc(it.title)}"><button class="th-mclose" type="button" data-thclose aria-label="Close">×</button>${theatreEditFormHtml(it)}</div></div>`;
  }
  const f = it.f;
  const rows = [
    it.dateLabel ? ["Date", it.dateLabel] : null,
    it.venue ? ["Cinema", it.venue] : null,
    it.price ? ["Ticket price", it.price] : null,
    it.people.length ? ["With", it.people.join(", ")] : null,
    it.showtime ? ["Showtime", it.showtime] : null,
  ].filter(Boolean);
  const badges = [
    it.imax ? `<span class="th-badge">IMAX</span>` : "",
    it.doubleBill ? `<span class="th-badge">Double bill</span>` : "",
    it.rerelease ? `<span class="th-badge">Re-release</span>` : "",
  ].filter(Boolean).join("");
  return `<div class="th-modal-bg" data-thclosebg><div class="th-modal" role="dialog" aria-modal="true" aria-label="${esc(it.title)}"><button class="th-mclose" type="button" data-thclose aria-label="Close">×</button><div class="th-mgrid"><div class="th-mart">${theatrePosterImg(f, it.title, it.releaseYear)}</div><div class="th-mbody"><div class="th-mnum">#${String(it.pos).padStart(3, "0")}</div><h3 class="th-mtitle">${esc(it.title)} ${it.releaseYear ? `<small>${it.releaseYear}</small>` : ""}</h3>${f.rating || f.liked ? `<div class="th-mrate">${f.rating ? `<span class="stars">${stars(f.rating)}</span>` : ""}${f.liked ? `<span class="heart">♥</span>` : ""}</div>` : ""}${badges ? `<div class="th-chips">${badges}</div>` : ""}${rows.length ? `<dl class="th-mdetails">${rows.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join("")}</dl>` : `<p class="th-mempty">No booking details added yet.</p>`}${it.note ? `<p class="th-mnote">${esc(it.note)}</p>` : ""}<div class="th-mactions"><button class="th-btn-save" type="button" data-thclose ${dl(D.film(f))}>Open film page</button>${editable ? `<button class="th-pill" type="button" data-thedit="${esc(it.editKey)}">Edit details</button>` : ""}</div></div></div></div></div>`;
}
function theatreCardsHtml(list, total, isMobile, allItems) {
  const editable = typeof canLog === "function" && canLog();
  const active = !!(THEATRE.q.trim() || THEATRE.venue || THEATRE.person || THEATRE.tag !== "all");
  const count = `<div class="th-headbar"><p class="th-count" id="theatre-count">${active ? `${fmtN(list.length)} of ${plural(total, "screening")}` : plural(total, "screening")}${active ? ` <button class="dclear" type="button" data-thclear>Clear filters</button>` : ""}</p>${!isMobile && list.length > 3 ? `<div class="th-arrows"><button class="th-arr" type="button" data-thscroll="-1" aria-label="Scroll left">‹</button><button class="th-arr" type="button" data-thscroll="1" aria-label="Scroll right">›</button></div>` : ""}</div>`;
  const modal = theatreModalHtml(allItems || list, editable);
  if (!list.length) return count + `<div class="empty">No theatre screenings match these filters. <button class="linkish" type="button" data-thclear>Clear filters</button></div>` + modal;
  const cards = list.map((it) => {
    const f = it.f;
    const sub = [it.venue, it.price].filter(Boolean).join(" · ");
    const tag = it.imax ? "IMAX" : it.doubleBill ? "2×" : "";
    return `<button class="th-poster" type="button" data-thopen="${esc(it.editKey)}" aria-label="${esc(it.title)} details"><span class="th-pframe">${theatrePosterImg(f, it.title, it.releaseYear)}<span class="th-pnum">#${String(it.pos).padStart(3, "0")}</span>${tag ? `<span class="th-ptag">${tag}</span>` : ""}${f.rating || f.liked ? `<span class="th-prate">${f.rating ? stars(f.rating) : ""}${f.liked ? " ♥" : ""}</span>` : ""}</span><span class="th-pcap"><span class="th-ptitle">${esc(it.title)}</span><span class="th-pmeta">${esc(it.dateLabel || (it.releaseYear ? String(it.releaseYear) : ""))}</span>${sub ? `<span class="th-psub">${esc(sub)}</span>` : ""}</span></button>`;
  }).join("");
  return count + `<div class="th-strip" id="theatre-strip">${cards}</div>` + modal;
}
function theatreArchiveHtml(lib, isMobile) {
  const L = theatreList(lib);
  if (!L) return `<div class="empty">Import a Letterboxd list named "Films Watched in Theatres" to build your personal cinema archive.</div>`;
  const editable = typeof canLog === "function" && canLog();
  const items = parseTheatreItems(L, lib);
  const edits = theatreEdits();
  const descText = edits.desc ? edits.desc.text : (L.desc || "");
  const years = items.map((i) => i.year).filter(Boolean).sort((a, b) => a - b);
  const span = years.length >= 2 ? `${years[0]}–${years[years.length - 1]}` : years.length ? String(years[0]) : "—";
  const vCounts = new Map(), pCounts = new Map();
  let doubles = 0, withPrice = 0;
  for (const it of items) {
    if (it.venue) vCounts.set(it.venue, (vCounts.get(it.venue) || 0) + 1);
    for (const p of it.people) pCounts.set(p, (pCounts.get(p) || 0) + 1);
    if (it.doubleBill) doubles++;
    if (it.hasPrice) withPrice++;
  }
  const topVenues = [...vCounts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, 10);
  const topPeople = [...pCounts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, 10);
  const stats = `<div class="th-stats"><div class="th-stat"><b>${fmtN(items.length)}</b><span>Screenings</span></div><div class="th-stat"><b>${esc(span)}</b><span>Span</span></div><div class="th-stat"><b>${fmtN(vCounts.size)}</b><span>Cinemas</span></div><div class="th-stat"><b>${fmtN(doubles)}</b><span>Double-bill films</span></div><div class="th-stat"><b>${fmtN(withPrice)}</b><span>With ticket price</span></div></div>`;
  const tags = [["all", "All"], ["double", "Double bills"], ["imax", "IMAX"], ["rerelease", "Re-releases"], ["notes", "With notes"], ["price", "Ticket prices"]];
  const sorts = [["recent", "Latest first"], ["oldest", "Earliest first"], ["rating", "Highest rated"]];
  const controls = `<div class="th-bar"><input class="th-search" id="theatre-q" type="search" value="${esc(THEATRE.q)}" placeholder="Search films, cinemas, friends, or memories…" aria-label="Search theatre archive"><div class="th-sorts" role="group" aria-label="Sort screenings">${sorts.map(([k, l]) => `<button class="th-pill${THEATRE.sort === k ? " on" : ""}" type="button" data-thsort="${k}">${l}</button>`).join("")}${editable ? `<button class="th-btn-save" type="button" data-thadd>+ Add screening</button>` : ""}</div></div><div class="th-row" role="group" aria-label="Filter by tag">${tags.map(([k, l]) => `<button class="th-pill${THEATRE.tag === k ? " on" : ""}" type="button" data-thtag="${k}">${l}</button>`).join("")}</div>${topVenues.length ? `<div class="th-row" role="group" aria-label="Filter by cinema"><span class="th-lbl">Cinemas</span>${topVenues.map(([v, n]) => `<button class="th-pill${THEATRE.venue === v ? " on" : ""}" type="button" data-thvenue="${esc(v)}">${esc(v)} <small>${n}</small></button>`).join("")}</div>` : ""}${topPeople.length ? `<div class="th-row" role="group" aria-label="Filter by companion"><span class="th-lbl">With</span>${topPeople.map(([p, n]) => `<button class="th-pill${THEATRE.person === p ? " on" : ""}" type="button" data-thperson="${esc(p)}">${esc(p)} <small>${n}</small></button>`).join("")}</div>` : ""}`;
  const desc = editable && THEATRE.editDesc ? `<form class="th-form" data-thdescform><div class="th-fhead"><b>Special &amp; film-society screenings</b></div><label class="th-field"><textarea name="text" rows="4" placeholder="Film society screenings, festivals, 35mm notes…">${esc(descText)}</textarea></label><div class="th-factions"><button class="th-btn-save" type="submit">Save</button><button class="th-pill" type="button" data-thdesccancel>Cancel</button>${edits.desc ? `<button class="th-pill" type="button" data-thdescreset>Reset to import</button>` : ""}</div></form>` : (descText || editable) ? `<div class="th-special"><div class="th-special-h"><span class="th-lbl">Special &amp; film-society screenings</span>${editable ? `<button class="th-edit-btn" type="button" data-theditdesc>Edit</button>` : ""}</div>${descText ? `<p>${esc(descText)}</p>` : `<p class="muted">Add notes for film society screenings, festivals, or 35mm shows.</p>`}</div>` : "";
  const filtered = theatreFilterItems(items);
  return `<div class="th-wrap" data-thmobile="${isMobile ? "1" : "0"}">${stats}${controls}${desc}<div id="theatre-list">${theatreCardsHtml(filtered, items.length, isMobile, items)}</div></div>`;
}
function theatreRedraw() { const isM = typeof SITE_DEVICE !== "undefined" && SITE_DEVICE === "phone"; if (isM) { render(); return; } if (state.page === "drill" && state.drill && state.drill.kind === "theatres") renderDrillPage(); }
document.addEventListener("click", (e) => {
  if (e.target && e.target.hasAttribute && e.target.hasAttribute("data-thclosebg")) { THEATRE.open = null; THEATRE.edit = null; theatreRedraw(); return; }
  const t = e.target.closest && e.target.closest("[data-thopen],[data-thclose],[data-thscroll],[data-thvenue],[data-thperson],[data-thtag],[data-thsort],[data-thclear],[data-thedit],[data-thadd],[data-thcancel],[data-threset],[data-thremove],[data-theditdesc],[data-thdesccancel],[data-thdescreset]");
  if (!t) return;
  if (t.dataset.thopen != null) { THEATRE.open = t.dataset.thopen; THEATRE.edit = null; theatreRedraw(); return; }
  if (t.hasAttribute("data-thclose")) { THEATRE.open = null; THEATRE.edit = null; if (!t.hasAttribute("data-drill")) theatreRedraw(); return; }
  if (t.dataset.thscroll != null) { const s = document.getElementById("theatre-strip"); if (s) s.scrollBy({ left: +t.dataset.thscroll * Math.max(320, s.clientWidth * 0.72), behavior: "smooth" }); return; }
  if (t.hasAttribute("data-thclear")) { THEATRE.q = ""; THEATRE.venue = ""; THEATRE.person = ""; THEATRE.tag = "all"; theatreRedraw(); return; }
  if (t.dataset.thvenue != null) { THEATRE.venue = THEATRE.venue === t.dataset.thvenue ? "" : t.dataset.thvenue; theatreRedraw(); return; }
  if (t.dataset.thperson != null) { THEATRE.person = THEATRE.person === t.dataset.thperson ? "" : t.dataset.thperson; theatreRedraw(); return; }
  if (t.dataset.thtag != null) { THEATRE.tag = t.dataset.thtag; theatreRedraw(); return; }
  if (t.dataset.thsort != null) { THEATRE.sort = t.dataset.thsort; theatreRedraw(); return; }
  if (t.hasAttribute("data-thadd")) { THEATRE.open = null; THEATRE.edit = "__new__"; THEATRE.editDesc = false; theatreRedraw(); return; }
  if (t.dataset.thedit != null) { THEATRE.open = t.dataset.thedit; THEATRE.edit = t.dataset.thedit; THEATRE.editDesc = false; theatreRedraw(); return; }
  if (t.hasAttribute("data-thcancel")) { THEATRE.edit = null; theatreRedraw(); return; }
  if (t.hasAttribute("data-theditdesc")) { THEATRE.editDesc = true; THEATRE.edit = null; THEATRE.open = null; theatreRedraw(); return; }
  if (t.hasAttribute("data-thdesccancel")) { THEATRE.editDesc = false; theatreRedraw(); return; }
  if (t.hasAttribute("data-thdescreset")) { THEATRE.editDesc = false; theatreSaveRec({ id: "th_desc", deleted: true, at: new Date().toISOString() }); return; }
  if (t.dataset.threset) { THEATRE.edit = null; theatreSaveRec({ id: t.dataset.threset, deleted: true, at: new Date().toISOString() }); return; }
  if (t.dataset.thremove != null) { const id = t.dataset.thid, isAdded = t.dataset.thadded === "1", k = t.dataset.thremove; THEATRE.edit = null; THEATRE.open = null; if (isAdded) theatreSaveRec({ id, deleted: true, at: new Date().toISOString() }); else theatreSaveRec({ id: id || theatreId(k), kind: "theatre", user: theatreUser(), k, hidden: true, at: new Date().toISOString() }); return; }
});
document.addEventListener("keydown", (e) => { if (e.key === "Escape" && (THEATRE.open || THEATRE.edit === "__new__")) { THEATRE.open = null; THEATRE.edit = null; theatreRedraw(); } });
document.addEventListener("submit", (e) => {
  const f = e.target;
  if (!f || (!f.hasAttribute("data-thform") && !f.hasAttribute("data-thdescform"))) return;
  e.preventDefault();
  if (f.hasAttribute("data-thdescform")) { THEATRE.editDesc = false; theatreSaveRec({ id: "th_desc", kind: "theatre-desc", user: theatreUser(), text: f.elements.text.value.trim(), at: new Date().toISOString() }); return; }
  const key = f.dataset.thform, isNew = key === "__new__", isAdded = f.dataset.thadded === "1";
  const title = f.elements.title.value.trim();
  if (!title) return;
  const year = parseInt(f.elements.year.value, 10) || null;
  const id = isNew ? `tha_${Date.now().toString(36)}` : (f.dataset.thid || theatreId(key));
  THEATRE.edit = null;
  THEATRE.open = isNew ? id : key;
  theatreSaveRec({ id, kind: "theatre", user: theatreUser(), k: isNew ? filmKey(title, year) : key, added: isNew || isAdded, hidden: false, title, year, date: f.elements.date.value.trim(), venue: f.elements.venue.value.trim(), people: f.elements.people.value.trim(), showtime: f.elements.showtime.value.trim(), price: f.elements.price.value.trim(), doubleBill: !!f.elements.doubleBill.checked, imax: !!f.elements.imax.checked, rerelease: !!f.elements.rerelease.checked, note: f.elements.note.value.trim(), at: new Date().toISOString() });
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
  const items = parseTheatreItems(L, lib);
  box.innerHTML = theatreCardsHtml(theatreFilterItems(items), items.length, isM, items);
});
</script>
