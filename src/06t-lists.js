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
/* ---------- Personal Theatre Archive (editorial poster wall + minimal toolbar + detail popup, editable when unlocked) ---------- */
const THEATRE = { tab: "archive", q: "", year: "", venue: "", person: "", showtime: "", tag: "all", sort: "recent", open: null, edit: null, editDesc: false, selectMode: false, selected: new Set(), bulkMsg: "", showMissing: false, filtersOpen: false, groupByYear: false, buddy: null, venueModal: null, cleanModal: false, driveModal: false, driveMsg: "", wrappedYr: "all", monthMode: "trips", spinKey: null, mapCity: "", bracket: null, brSize: 8, colScope: "all", colRatio: "phone", colFooter: true, webMode: "all", webFocus: "" };
const THEATRE_BOOKINGS = [
  { t: "dunepartthree", name: "Dune: Part Three", y: 2026, d: "24 Dec 2026", v: "PVR Priya, Delhi", p: "₹530 (paid ₹128.65)", imax: 1, db: 1, s: "Evening" },
  { t: "king", name: "King", y: 2026, d: "24 Dec 2026", v: "Miraj Maximum, Gurgaon", p: "₹500 (paid ₹94.40)", db: 1, s: "Afternoon", tmdb: 1145110, poster: "/mCeqj456ZX9ylpdgOfUAdffF8xM.jpg" },
  { t: "ramayana", name: "Ramayana", y: 2026, d: "24 Nov 2026", v: "PVR MGF, Gurgaon", p: "₹396 for 4 (paid ₹485.68)", s: "Afternoon", tmdb: 656908, poster: "/vBQ7wks68OhJKlb3RnXSl2yXBXK.jpg" },
  { alias: 1, t: "ramayanariseofalegend", y: 2026, d: "24 Nov 2026", v: "PVR MGF, Gurgaon", p: "₹396 for 4 (paid ₹485.68)", s: "Afternoon", tmdb: 656908, poster: "/vBQ7wks68OhJKlb3RnXSl2yXBXK.jpg" },
  { t: "topgunmaverick", name: "Top Gun: Maverick", y: 2022, d: "20 May 2026", v: "PVR Priya, Delhi", p: "₹299 (paid ₹63.72)", imax: 1, rr: 1, s: "Night" },
  { t: "martysupreme", name: "Marty Supreme", y: 2025, d: "27 Jan 2026", v: "PVR Select Citywalk, Delhi", p: "₹447 for 3 (paid ₹400.88)", s: "Evening" },
  { t: "avatarfireandash", name: "Avatar: Fire and Ash", y: 2025, d: "31 Dec 2025", v: "PVR Priya, Delhi", p: "₹470 (paid ₹87.32)", imax: 1, s: "Evening" },
  { t: "dhurandhar", name: "Dhurandhar", y: 2025, d: "9 Dec 2025", v: "Delite Cinema, Delhi", p: "₹315 for 3 (paid ₹318.85)", s: "Afternoon" },
  { t: "onebattleafteranother", name: "One Battle After Another", y: 2025, d: "30 Sep 2025", v: "PVR Priya, Delhi", p: "₹996 for 4 (paid ₹1,137.60)", imax: 1, s: "Night" },
  { t: "weapons", name: "Weapons", y: 2025, d: "12 Aug 2025", v: "PVR Anupam Saket, Delhi", p: "₹198 for 2 (paid ₹193.34)", s: "Morning" },
  { t: "finaldestinationbloodlines", name: "Final Destination Bloodlines", y: 2025, d: "20 May 2025", v: "INOX AIPL Joy Street, Gurgaon", p: "", s: "Evening" },
  { t: "sinners", name: "Sinners", y: 2025, d: "22 Apr 2025", v: "PVR Select Citywalk, Delhi", p: "₹597 for 3 (paid ₹689.04)", imax: 1, s: "Night" },
  { t: "duneparttwo", name: "Dune: Part Two", y: 2024, d: "29 Feb 2024", v: "PVR Priya, Delhi", p: "₹500 for 2 (paid ₹584.96)", imax: 1, s: "Morning" },
  { t: "veerzaara", name: "Veer-Zaara", y: 2004, d: "14 Feb 2024", v: "PVR Promenade, Delhi", p: "₹112 (paid ₹135.52)", s: "Evening" },
  { t: "animal", name: "Animal", y: 2023, d: "1 Dec 2023", v: "Miraj Maximum, Gurgaon", p: "₹1,050 for 3 (paid ₹1,205.76)", s: "Afternoon" },
  { t: "jawan", name: "Jawan", y: 2023, d: "9 Sep 2023", v: "PVR Priya, Delhi", p: "₹450 (paid ₹511.36)", imax: 1, s: "Morning" },
  { t: "oppenheimer", name: "Oppenheimer", y: 2023, d: "9 Aug 2023", v: "PVR Priya, Delhi", p: "₹200 (paid ₹231.86)", imax: 1, s: "Morning" },
  { t: "interstellar", name: "Interstellar", y: 2014, d: "18 Jul 2023", v: "PVR Select Citywalk, Delhi", p: "₹150 (paid ₹175.96)", s: "Evening" },
  { t: "thedarkknight", name: "The Dark Knight", y: 2008, d: "17 Jul 2023", v: "PVR Select Citywalk, Delhi", p: "₹150 (paid ₹140.82)", s: "Evening" },
  { t: "tar", name: "Tár", y: 2022, d: "13 Mar 2023", v: "PVR Select Citywalk, Delhi", p: "₹150 (paid ₹178.32)", s: "Evening" },
  { t: "thebatman", name: "The Batman", y: 2022, d: "8 Mar 2022", v: "Cinepolis P&M Mall, Patna", p: "₹220 (paid ₹254.22)", s: "Afternoon" },
  { t: "spidermannowayhome", name: "Spider-Man: No Way Home", y: 2021, d: "16 Dec 2021", v: "Mona 70mm, Patna", p: "₹720 for 3 (paid ₹715.58)", s: "Evening" },
  { t: "dune", name: "Dune", y: 2021, d: "28 Oct 2021", v: "Cinepolis P&M Mall, Patna", p: "₹290 (paid ₹255.12)", db: 1, s: "Evening" },
  { t: "thelastduel", name: "The Last Duel", y: 2021, d: "28 Oct 2021", v: "Cinepolis P&M Mall, Patna", p: "₹250 (paid ₹215.12)", db: 1, s: "Afternoon" },
  { t: "notimetodie", name: "No Time to Die", y: 2021, d: "30 Sep 2021", v: "PVR MGF, Gurgaon", p: "₹250 (paid ₹215.12)", s: "Morning" },
  { t: "shangchiandthelegendofthetenrings", name: "Shang-Chi and the Legend of the Ten Rings", y: 2021, d: "11 Sep 2021", v: "Cinepolis P&M Mall, Patna", p: "₹1,080 for 4 (paid ₹1,140.48)", s: "Afternoon" },
  { t: "godzillavskong", name: "Godzilla vs. Kong", y: 2021, d: "28 Mar 2021", v: "Cinepolis P&M Mall, Patna", p: "₹920 for 4 (paid ₹956.88)", s: "Afternoon" },
  { t: "shubhmangalzyadasaavdhan", name: "Shubh Mangal Zyada Saavdhan", y: 2020, d: "8 Mar 2020", v: "PVR Celebration Mall, Udaipur", p: "₹320 for 2 (paid ₹466.64)", s: "Morning" },
  { t: "littlewomen", name: "Little Women", y: 2019, d: "26 Feb 2020", v: "PVR Logix, Noida", p: "₹368 for 2 (paid ₹424.64)", s: "Afternoon" },
  { t: "jawaanijaaneman", name: "Jawaani Jaaneman", y: 2020, d: "13 Feb 2020", v: "PVR Chanakya, Delhi", p: "₹460 for 2 (paid ₹68.44)", s: "Night" },
  { t: "aamis", name: "Aamis", y: 2019, d: "27 Nov 2019", v: "Cinepolis DLF Avenue, Saket", p: "₹200 (paid ₹129.50)", s: "Evening" },
  { t: "titanic", name: "Titanic", y: 1997, d: "24 Oct 2019", v: "Cinepolis DLF Avenue, Saket", p: "₹112 (paid ₹41.50)", s: "Afternoon" },
  { t: "joker", name: "Joker", y: 2019, d: "11 Oct 2019", v: "Cinepolis P&M Mall, Patna", p: "₹750 for 3 (paid ₹613.28)", s: "Evening" },
  { t: "freesolo", name: "Free Solo", y: 2018, d: "15 Apr 2019", v: "PVR MGF, Gurgaon", p: "₹253 (paid ₹290.76)", s: "Evening" },
  { t: "superdeluxe", name: "Super Deluxe", y: 2019, d: "1 Apr 2019", v: "PVR MGF, Gurgaon", p: "₹184 (paid ₹210.96)", s: "Morning" },
  { t: "gullyboy", name: "Gully Boy", y: 2019, d: "22 Feb 2019", v: "PVR Anupam Saket, Delhi", p: "₹276 for 2 (paid ₹316.12)", s: "Morning" },
  { t: "spidermanintothespiderverse", name: "Spider-Man: Into the Spider-Verse", y: 2018, d: "14 Dec 2018", v: "PVR Anupam Saket, Delhi", p: "₹350 for 2 (paid ₹226.92)", s: "Afternoon" },
  { t: "andhadhun", name: "Andhadhun", y: 2018, d: "5 Oct 2018", v: "PVR Anupam Saket, Delhi", p: "₹130 (paid ₹150.06)", s: "Morning" },
  { t: "manmarziyaan", name: "Manmarziyaan", y: 2018, d: "14 Sep 2018", v: "PVR Anupam Saket, Delhi", p: "₹260 for 2 (paid ₹300.12)", s: "Morning" },
  { t: "missionimpossiblefallout", name: "Mission: Impossible – Fallout", y: 2018, d: "2 Aug 2018", v: "PVR Plaza, CP, Delhi", p: "₹175 (paid ₹208.04)", s: "Evening" },
  { t: "avengersinfinitywar", name: "Avengers: Infinity War", y: 2018, d: "27 Apr 2018", v: "PVR Promenade, Delhi", p: "₹880 for 2 (paid ₹696.08)", s: "Afternoon" },
  { t: "thepost", name: "The Post", y: 2017, d: "23 Jan 2018", v: "PVR Anupam Saket, Delhi", p: "₹300 for 2 (paid ₹216.08)", s: "Evening" },
  { t: "tigerzindahai", name: "Tiger Zinda Hai", y: 2017, d: "29 Dec 2017", v: "Regent Theatre, Patna", p: "₹480 for 3 (paid ₹557.88)", s: "Afternoon" },
  { t: "newton", name: "Newton", y: 2017, d: "24 Sep 2017", v: "PVR Anupam Saket, Delhi", p: "₹350 for 2 (paid ₹243.08)", s: "Afternoon" },
  { t: "it", name: "It", y: 2017, d: "18 Sep 2017", v: "PVR Anupam Saket, Delhi", p: "₹300 for 2 (paid ₹216.08)", s: "Evening" },
  { t: "jabharrymetsejal", name: "Jab Harry Met Sejal", y: 2017, d: "4 Aug 2017", v: "PVR Plaza, CP, Delhi", p: "₹400 (paid ₹334.04)", s: "Morning" },
  { t: "dunkirk", name: "Dunkirk", y: 2017, d: "22 Jul 2017", v: "Cinepolis P&M Mall, Patna", p: "₹400 for 2 (paid ₹363.72)", s: "Evening" },
  { t: "jaggajasoos", name: "Jagga Jasoos", y: 2017, d: "15 Jul 2017", v: "Regent Theatre, Patna", p: "₹280 for 2 (paid ₹180.12)", s: "Evening" },
  { t: "raees", name: "Raees", y: 2017, d: "25 Jan 2017", v: "PVR Plaza, CP, Delhi", p: "₹375 (paid ₹404.76)", s: "Morning" },
  { t: "lalaland", name: "La La Land", y: 2016, d: "19 Dec 2016", v: "PVR Anupam Saket, Delhi", p: "₹150 for 2 (paid ₹134.52)", s: "Morning" },
  { t: "fantasticbeastsandwheretofindthem", name: "Fantastic Beasts and Where to Find Them", y: 2016, d: "24 Nov 2016", v: "PVR Plaza, CP, Delhi", p: "₹350 for 2 (paid ₹309.52)", s: "Evening" },
  { t: "pk", name: "PK", y: 2014, d: "19 Dec 2014", v: "Mona 70mm, Patna", p: "₹280 for 2 (paid ₹313.70)", s: "Morning" },
];
const THEATRE_WATCH_YEAR = {
  zero: "c. 21 Dec 2018", themanwhofeelsnopain: "c. 21 Mar 2019", mardkodardnahihota: "c. 21 Mar 2019", tenet: "c. 4 Dec 2020",
  anactionhero: "c. 2 Dec 2022", avatarthewayofwater: "c. 16 Dec 2022", inception: "c. Jul 2023", batmanbegins: "c. Jul 2023", talktome: "c. 4 Aug 2023",
  parinda: "c. Nov 2023", dunki: "c. 21 Dec 2023", anatomyofafall: "c. 2 Feb 2024", thezoneofinterest: "c. 1 Mar 2024",
  lostladies: "c. 1 Mar 2024", laapataaladies: "c. 1 Mar 2024", tumbbad: "c. Aug 2024", nosferatu: "c. 10 Jan 2025",
}; 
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
function theatreSaveMany(recs) { if (!recs || !recs.length) return; const next = mergeLogs(store.get(KEYS.logs, []) || [], recs); store.set(KEYS.logs, next); store.flush(); theatreRedraw(); }
const TH_SHOWTIMES = ["Morning", "Afternoon", "Evening", "Night"];
function normShowtime(raw) {
  const s = String(raw || "").trim();
  if (!s) return "";
  if (/morning/i.test(s)) return "Morning";
  if (/afternoon/i.test(s)) return "Afternoon";
  if (/evening/i.test(s)) return "Evening";
  if (/night/i.test(s)) return "Night";
  const m = s.match(/(\d{1,2})(?::(\d{2}))?\s*(am|pm)?/i);
  if (m) {
    let h = parseInt(m[1], 10);
    const ap = (m[3] || "").toLowerCase();
    if (ap === "pm" && h < 12) h += 12;
    else if (ap === "am" && h === 12) h = 0;
    else if (!ap && h >= 1 && h <= 11 && h < 8) h += 12;
    if (h < 12) return "Morning";
    if (h < 17) return "Afternoon";
    if (h < 21) return "Evening";
    return "Night";
  }
  return "";
}
function normCity(raw) {
  const s = String(raw || "").trim().replace(/[.,;:\s]+$/g, "");
  if (!s) return "";
  if (/^(new\s*)?delhi(\s*ncr)?$|^saket$|^cp$/i.test(s)) return "Delhi";
  if (/^gur(u?gram|gaon)$/i.test(s)) return "Gurgaon";
  return s.split(/\s+/).map((w) => w[0].toUpperCase() + w.slice(1).toLowerCase()).join(" ");
}
function extractCity(venue) {
  const v = String(venue || "").trim();
  if (!v) return "";
  if (v.includes(",")) {
    const last = v.split(",").pop().trim();
    if (last) return normCity(last);
  }
  if (/^(delhi|new delhi|gurgaon|gurugram|patna|noida|ghaziabad|udaipur|mumbai|kolkata|bengaluru|bangalore|jaipur|chandigarh|pune|hyderabad|chennai)$/i.test(v)) return normCity(v);
  return "";
}
function splitVenues(raw) {
  const out = [];
  for (const part of String(raw || "").split(/[;|\n]+/)) {
    const t = part.trim();
    if (!t) continue;
    const v = normVenue(t) || t;
    if (v && !out.includes(v)) out.push(v);
  }
  return out;
}
function splitCities(raw) {
  const out = [];
  for (const part of String(raw || "").split(/[;|\n]+/)) {
    const c = normCity(part);
    if (c && !out.includes(c)) out.push(c);
  }
  return out;
}
function splitShowtimes(raw) {
  const out = [];
  for (const part of String(raw || "").split(/[;|\n]+/)) {
    const st = normShowtime(part);
    if (st && !out.includes(st)) out.push(st);
  }
  return out;
}
function isHindiOriginal(f) {
  const m = f ? metaOf(f) : null;
  if (!m) return false;
  if (m.l) return m.l.toLowerCase() === "hindi";
  if (m.il && m.il.length) return String(m.il[0] || "").toLowerCase() === "hindi";
  return false;
}
function normVenue(raw) {
  let s = String(raw || "").replace(/\(.*?\)/g, "").replace(/\b(shayad|maybe|approx|imax)\b/gi, "").replace(/[.,;:\s]+$/g, "").replace(/\s{2,}/g, " ").trim();
  if (!s) return "";
  if (/anupam|pvr\s*saket/i.test(s)) return "PVR Anupam Saket, Delhi";
  if (/select\s*city/i.test(s)) return "PVR Select Citywalk, Delhi";
  if (/priya/i.test(s)) return "PVR Priya, Delhi";
  if (/plaza\s*[-,]?\s*cp|cp\s*plaza|pv\s*plaza/i.test(s)) return "PVR Plaza, CP, Delhi";
  if (/chanakya/i.test(s)) return "PVR Chanakya, Delhi";
  if (/promenade/i.test(s)) return "PVR Promenade, Delhi";
  if (/mgf/i.test(s)) return "PVR MGF, Gurgaon";
  if (/logix/i.test(s)) return "PVR Logix, Noida";
  if (/celebration\s*mall/i.test(s)) return "PVR Celebration Mall, Udaipur";
  if (/pvr.*ghaziabad/i.test(s)) return "PVR, Ghaziabad";
  if (/ghaziabad/i.test(s)) return "Ghaziabad";
  if (/aipl|joy\s*street/i.test(s)) return "INOX AIPL Joy Street, Gurgaon";
  if (/dlf\s*(avenue|place)/i.test(s)) return "Cinepolis DLF Avenue, Saket";
  if (/v3s|fun\s*cinema/i.test(s)) return "Cinepolis V3S Mall, Delhi";
  if (/cinepolis/i.test(s)) return "Cinepolis P&M Mall, Patna";
  if (/mona|eliphistone|elphinstone/i.test(s)) return "Mona 70mm, Patna";
  if (/regent/i.test(s)) return "Regent Theatre, Patna";
  if (/delite/i.test(s)) return "Delite Cinema, Delhi";
  if (/miraj/i.test(s)) return "Miraj Maximum, Gurgaon";
  if (/,/.test(s)) return s;
  if (/\bpvr\b/i.test(s)) return "PVR";
  if (/\binox\b/i.test(s)) return "INOX";
  return s.split(/\s+/).map((w) => w.length <= 3 && /^[a-z]+$/i.test(w) && /^(ihc|iic|pvr|afd|cp)$/i.test(w) ? w.toUpperCase() : w[0].toUpperCase() + w.slice(1).toLowerCase()).join(" ");
}
const TH_PERSON_ALIAS = { akki: "Akshay", akshaypg: "Akshay", aand: "Anand", shreyeshkr: "Shreyesh", alone: "Solo", solo: "Solo", peoplealone: "Solo" };
const TH_KNOWN_PEOPLE = ["solo", "alone", "peoplealone", "akshay", "akki", "mayur", "ashu", "vishal", "rishi", "yashu", "anand", "aand", "sumit", "shantanu", "abhishek", "gaurav", "rishabh", "mubba", "varun", "mayank", "shreyeshkr"];
function splitPeopleList(txt) {
  const skipName = new Set(["me", "and", "with", "at", "in", "on", "the", "others", "maybe", "approx", "group", "first", "film", "cinema", "theatre", "cinepolis", "mona", "regent", "pvr", "imax", "two", "guys", "from", "mac", "animation", "pg", "his", "friends", "not", "sure", "check", "confusion", "left", "after", "half", "jnu", "delhi", "once", "twice", "watched", "times", "same", "day", "double", "bill", "re", "release", "tamil", "hindi", "dubbed"]);
  const out = [], s0 = String(txt || "");
  if (/\(\s*(?:alone|solo)\s*\)/i.test(s0)) out.push("Solo");
  const cleaned = s0.replace(/\(.*?\)/g, "");
  for (const part of cleaned.split(/[,&+/]|\band\b/i)) {
    const raw = part.trim().replace(/\bpg\b/gi, "").replace(/^[^a-zA-Z]+|[^a-zA-Z]+$/g, "").trim();
    if (!raw || raw.length < 2) continue;
    const low = raw.toLowerCase();
    if (skipName.has(low)) continue;
    if (/\s/.test(raw) && !/^raja\s+bhayia$/i.test(raw)) {
      for (const tok of raw.split(/\s+/)) {
        const tl = tok.toLowerCase();
        if (skipName.has(tl) || tok.length < 2) continue;
        if (TH_KNOWN_PEOPLE.includes(tl)) {
          const norm = TH_PERSON_ALIAS[tl] || (tok[0].toUpperCase() + tok.slice(1).toLowerCase());
          if (!out.includes(norm)) out.push(norm);
        }
      }
      continue;
    }
    if (raw.length > 22) continue;
    const key = low.replace(/\s+/g, "");
    const norm = TH_PERSON_ALIAS[key] || raw.split(/\s+/).map((w) => w[0].toUpperCase() + w.slice(1).toLowerCase()).join(" ");
    if (!out.includes(norm)) out.push(norm);
  }
  return out;
}
function extractWatchYear(dateLabel) {
  if (!dateLabel) return null;
  if (/\b216\b|\b206\b/.test(dateLabel)) return 2016;
  const dmy = dateLabel.match(/\b\d{1,2}\/\d{1,2}\/(\d{2,4})\b/);
  if (dmy) { const y = dmy[1].length === 2 ? 2000 + +dmy[1] : +dmy[1]; return y >= 2012 ? y : null; }
  const y4 = dateLabel.match(/\b(20\d{2})\b/);
  if (y4) { const y = +y4[1]; return y >= 2012 ? y : null; }
  return null;
}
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
  const genericVenues = new Set(["", "PVR", "Cinepolis", "INOX", "Mona", "Regent", "Select Citywalk IMAX", "Cinepolis P&M Mall, Patna", "Mona 70mm, Patna", "Regent Theatre, Patna"]);
  const out = [], matchedBk = new Set();
  for (const x of L.items) {
    const f = x.f, note = x.note || "", ov = edits.byKey.get(f.key);
    if (ov && ov.hidden) continue;
    const dDates = (f.entries || []).map((e) => e.date).filter(Boolean).sort();
    const dDate = dDates[dDates.length - 1] || "";
    const mD = note.match(rDate) || note.match(/\b(\d{1,2}\/\d{1,2}\/\d{2,4})\b/), rawDate = mD ? mD[1].trim() : "";
    let dateLabel = dDate ? fmtDate(dDate) : rawDate;
    let venue = "";
    const mV = note.match(rVenue);
    if (mV) venue = normVenue(mV[1]);
    else if (/select\s*city/i.test(note)) venue = "PVR Select Citywalk, Delhi";
    else if (/dlf\s*(avenue|place)/i.test(note)) venue = "Cinepolis DLF Avenue, Saket";
    else if (/chanakya/i.test(note)) venue = "PVR Chanakya, Delhi";
    else if (/anupam|pvr\s*saket/i.test(note)) venue = "PVR Anupam Saket, Delhi";
    else if (/plaza\s*[-,]?\s*cp|cp\s*plaza|pv\s*plaza/i.test(note)) venue = "PVR Plaza, CP, Delhi";
    else if (/v3s|fun\s*cinema/i.test(note)) venue = "Cinepolis V3S Mall, Delhi";
    else if (/cinepolis/i.test(note)) venue = "Cinepolis P&M Mall, Patna";
    else if (/regent/i.test(note)) venue = "Regent Theatre, Patna";
    else if (/\bmona\b|eliphistone|elphinstone/i.test(note)) venue = "Mona 70mm, Patna";
    else if (/\bpvr\b/i.test(note)) venue = "PVR";
    const mP = note.match(rPeople);
    let people = mP ? splitPeopleList(mP[1]) : [];
    if (!people.length && note) {
      const stripped = note.replace(/\(.*?\)/g, "").trim();
      if (/^[a-zA-Z\s,]+$/.test(stripped) && stripped.length <= 45) people = splitPeopleList(stripped);
      else if (/\b(solo|alone|peoplealone|akki|akshay|mayur|ashu|vishal|rishi|yashu|anand|rishabh|mubba|varun|mayank)\b/i.test(note)) people = splitPeopleList(note);
    }
    const mS = note.match(rShow) || note.match(/\b(\d{1,2}(?::\d{2})?\s*(?:am|pm)\s*show|morning\s+show|afternoon\s+show|evening\s+show|night\s+show|late\s+night\s+show)\b/i);
    let showtime = normShowtime(mS ? mS[1].trim() : "");
    const mPr = note.match(rPrice) || note.match(/\b(\d+\s*rupees(?:\s*ticket)?|ticket\s*price\s*of\s*\d+)\b/i);
    let price = mPr ? mPr[1].trim() : "";
    let title = f.name, releaseYear = f.year, finalNote = note;
    let doubleBill = (!!dDate && (byDate.get(dDate) || 0) >= 2) || /double\s*bill|same\s*day/i.test(note);
    const origHindi = isHindiOriginal(f);
    let imax = /\bimax\b/i.test(note), rerelease = /re[\s-]*release/i.test(note), hindiDub = !origHindi && /\b(hindi\s*dub(?:bed)?|dubbed\s*in\s*hindi)\b/i.test(note);
    const mTimes = note.match(/\b(\d+)\s*times\b/i);
    let watchCount = mTimes ? Math.max(2, +mTimes[1]) : (/\b(twice|re-?watched|2\s*times)\b/i.test(note) ? 2 : 1);
    let rewatch = watchCount > 1;
    const bk = matchTheatreBooking(f.name, f.year);
    if (bk) {
      matchedBk.add(bk.t); if (bk.t === "ramayanariseofalegend") matchedBk.add("ramayana");
      if (bk.v && genericVenues.has(venue)) venue = bk.v;
      if (bk.p && !price) price = bk.p;
      if (bk.d && !dateLabel) dateLabel = bk.d;
      if (bk.imax) imax = true;
      if (bk.db) doubleBill = true;
      if (bk.rr) rerelease = true;
      if (bk.s && !showtime) showtime = bk.s;
    }
    let venues = splitVenues(venue);
    venue = venues[0] || "";
    let city = extractCity(venue);
     const wy = THEATRE_WATCH_YEAR[thNormTitle(f.name)];
     if (!rawDate && !(bk && bk.d)) {
       const wyYr = typeof wy === "number" ? wy : extractWatchYear(String(wy || ""));
      if (wy && (!dDate || +dDate.slice(0, 4) !== wyYr)) dateLabel = String(wy);
       else if (!dateLabel && releaseYear) dateLabel = String(releaseYear);
     }
    if (ov) {
      if (ov.title) title = ov.title;
      if (ov.year) releaseYear = ov.year;
      dateLabel = ov.date;
      const ovVs = splitVenues(ov.venue);
      venue = ovVs[0] || "";
      venues = ovVs;
      const ovCs = splitCities(ov.city);
      city = ovCs.length ? ovCs.join(" ; ") : (extractCity(venue) || "");
      people = splitPeopleList(ov.people);
      const ovSs = splitShowtimes(ov.showtime);
      showtime = ovSs.length ? ovSs.join(" ; ") : showtime;
      price = ov.price;
      doubleBill = !!ov.doubleBill;
      imax = !!ov.imax;
      rerelease = !!ov.rerelease;
      hindiDub = !origHindi && !!ov.hindiDub;
      rewatch = !!ov.rewatch || (+ov.watchCount > 1);
      watchCount = rewatch ? Math.max(2, parseInt(ov.watchCount, 10) || 2) : 1;
      finalNote = ov.note;
    }
    let year = extractWatchYear(dateLabel);
    if (!year && dDate && !ov) { const dy = +dDate.slice(0, 4); if (dy >= 2012) year = dy; }
    let dateApprox = /^c\.\s+/i.test(dateLabel || "");
    if (!dateApprox && thCanUseInRel({ rerelease, dDate, dateLabel, year, releaseYear })) {
      const relIso = theatreInRelCache()[f.key];
      const ry = relIso ? +relIso.slice(0, 4) : 0;
      if (relIso && ry >= 2012 && (!year || Math.abs(ry - year) <= 1)) {
        dateLabel = thFmtCircaDate(relIso);
        year = ry;
        dateApprox = true;
      }
    }
    const hasPrice = !!price || /rupees|ticket\s*price|₹/i.test(finalNote);
    const cities = [...new Set([...splitCities(city), ...venues.map(extractCity)].filter(Boolean))];
    const showtimes = splitShowtimes(showtime);
    out.push({ editKey: f.key, editId: ov ? ov.id : theatreId(f.key), edited: !!ov, added: false, f, title, releaseYear, pos: x.pos, note: finalNote, dDate, dateLabel, dateApprox, year, venue, venues, city: cities[0] || "", cities, people, showtime: showtimes[0] || "", showtimes, price, doubleBill, imax, rerelease, origHindi, hindiDub, rewatch, watchCount, hasPrice });
  }
  const filmsByTitle = new Map(((lib && lib.films) || []).map((f) => [titleKey(f.name, f.year), f]));
  let nextPos = L.items.length;
  for (const rec of edits.added.slice().sort((a, b) => String(a.at || "").localeCompare(String(b.at || "")))) {
    if (rec.hidden) continue;
    nextPos++;
    const matched = filmsByTitle.get(titleKey(rec.title, rec.year)) || { key: rec.k || filmKey(rec.title, rec.year), name: rec.title, year: rec.year, rating: null, liked: false, entries: [], reviews: 0, uri: "", listed: true };
    let dateLabel = rec.date || "";
    let year = extractWatchYear(dateLabel);
    let dateApprox = /^c\.\s+/i.test(dateLabel);
    if (!dateApprox && thCanUseInRel({ rerelease: !!rec.rerelease, dDate: "", dateLabel, year, releaseYear: rec.year })) {
      const relIso = theatreInRelCache()[rec.id];
      const ry = relIso ? +relIso.slice(0, 4) : 0;
      if (relIso && ry >= 2012 && (!year || Math.abs(ry - year) <= 1)) {
        dateLabel = thFmtCircaDate(relIso);
        year = ry;
        dateApprox = true;
      }
    }
    const venues = splitVenues(rec.venue);
    const venue = venues[0] || "";
    const cities = [...new Set([...splitCities(rec.city), ...venues.map(extractCity)].filter(Boolean))];
    const city = cities[0] || "";
    const people = splitPeopleList(rec.people);
const bkAdd = matchTheatreBooking(rec.title, rec.year);
    if (bkAdd) { matchedBk.add(bkAdd.t); if (bkAdd.t === "ramayanariseofalegend") matchedBk.add("ramayana"); }
const addShowtimes = splitShowtimes(rec.showtime);
    if (!addShowtimes.length && bkAdd && bkAdd.s) addShowtimes.push(bkAdd.s);
    const hasPrice = !!rec.price || /rupees|ticket\s*price|₹/i.test(rec.note || "");
    out.push({ editKey: rec.id, editId: rec.id, edited: true, added: true, f: matched, title: rec.title, releaseYear: rec.year, pos: nextPos, note: rec.note || "", dDate: "", dateLabel, dateApprox, year, venue, venues, city, cities, people, showtime: addShowtimes[0] || "", showtimes: addShowtimes, price: rec.price || "", doubleBill: !!rec.doubleBill, imax: !!rec.imax, rerelease: !!rec.rerelease, origHindi: isHindiOriginal(matched), hindiDub: !isHindiOriginal(matched) && !!rec.hindiDub, rewatch: !!rec.rewatch || (+rec.watchCount > 1), watchCount: (!!rec.rewatch || (+rec.watchCount > 1)) ? Math.max(2, parseInt(rec.watchCount, 10) || 2) : 1, hasPrice });
  }
  for (const bk of THEATRE_BOOKINGS.slice().reverse()) {
    if (!bk.name || bk.alias || matchedBk.has(bk.t)) continue;
    const matched = filmsByTitle.get(titleKey(bk.name, bk.y)) || { key: filmKey(bk.name, bk.y), name: bk.name, year: bk.y, rating: null, liked: false, entries: [], reviews: 0, uri: "", listed: true };
    const autoKey = matched.key;
    const ov = edits.byKey.get(autoKey) || null;
    if (ov && ov.hidden) continue;
    nextPos++;
    let title = bk.name, releaseYear = bk.y, dateLabel = bk.d || "", venues = splitVenues(bk.v), venue = venues[0] || "";
    let city = extractCity(venue), people = [], showtime = normShowtime(bk.s), price = bk.p || "";
    let doubleBill = !!bk.db, imax = !!bk.imax, rerelease = !!bk.rr, rewatch = false, watchCount = 1, finalNote = "";
    const origHindi = isHindiOriginal(matched);
    let hindiDub = false;
    if (ov) {
      if (ov.title) title = ov.title;
      if (ov.year) releaseYear = ov.year;
      dateLabel = ov.date;
      const ovVs = splitVenues(ov.venue);
      venue = ovVs[0] || "";
      venues = ovVs;
      const ovCs = splitCities(ov.city);
      city = ovCs.length ? ovCs.join(" ; ") : (extractCity(venue) || "");
      people = splitPeopleList(ov.people);
      const ovSs = splitShowtimes(ov.showtime);
      showtime = ovSs.length ? ovSs.join(" ; ") : showtime;
      price = ov.price;
      doubleBill = !!ov.doubleBill;
      imax = !!ov.imax;
      rerelease = !!ov.rerelease;
      hindiDub = !origHindi && !!ov.hindiDub;
      rewatch = !!ov.rewatch || (+ov.watchCount > 1);
      watchCount = rewatch ? Math.max(2, parseInt(ov.watchCount, 10) || 2) : 1;
      finalNote = ov.note;
    }
    const year = extractWatchYear(dateLabel);
    const cities = [...new Set([...splitCities(city), ...venues.map(extractCity)].filter(Boolean))];
    const showtimes = splitShowtimes(showtime);
    const hasPrice = !!price || /rupees|ticket\s*price|₹/i.test(finalNote);
    out.push({ editKey: autoKey, editId: ov ? ov.id : theatreId(autoKey), edited: !!ov, added: false, f: matched, title, releaseYear, pos: nextPos, note: finalNote, dDate: "", dateLabel, year, venue, venues, city: cities[0] || "", cities, people, showtime: showtimes[0] || "", showtimes, price, doubleBill, imax, rerelease, origHindi, hindiDub, rewatch, watchCount, hasPrice });
  }
  return out;
}
function theatreFilterItems(items) {
  const q = THEATRE.q.trim().toLowerCase();
  let list = items.filter((it) => {
    if (THEATRE.year && String(it.year || "") !== String(THEATRE.year)) return false;
    if (THEATRE.venue && !(it.venues || []).includes(THEATRE.venue)) return false;
    if (THEATRE.person && !it.people.includes(THEATRE.person)) return false;
    if (THEATRE.showtime && !(it.showtimes || []).includes(THEATRE.showtime)) return false;
    if (THEATRE.tag === "double" && !it.doubleBill) return false;
    if (THEATRE.tag === "imax" && !it.imax) return false;
    if (THEATRE.tag === "rewatch" && !it.rewatch) return false;
    if (THEATRE.tag === "rerelease" && !it.rerelease) return false;
    if (THEATRE.tag === "dubbed" && !it.hindiDub) return false;
    if (THEATRE.tag === "notes" && !it.note) return false;
    if (THEATRE.tag === "price" && !it.hasPrice) return false;
    if (THEATRE.tag === "missing" && !theatreMissingFields(it).length) return false;
    if (q) {
      const hay = `${it.title} ${it.releaseYear || ""} ${(it.venues || []).join(" ")} ${(it.cities || []).join(" ")} ${it.people.join(" ")} ${it.dateLabel} ${(it.showtimes || []).join(" ")} ${it.hindiDub ? "hindi dubbed" : ""} ${it.price} ${it.note}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
  if (THEATRE.sort === "recent") list = list.slice().reverse();
  else if (THEATRE.sort === "year-desc") list = list.slice().sort((a, b) => (b.year || 0) - (a.year || 0) || b.pos - a.pos);
  else if (THEATRE.sort === "year-asc") list = list.slice().sort((a, b) => (a.year || 9999) - (b.year || 9999) || a.pos - b.pos);
  else if (THEATRE.sort === "rating") list = list.slice().sort((a, b) => (b.f.rating || 0) - (a.f.rating || 0) || b.pos - a.pos);
  return list;
}
function theatreSuggestions(allItems) {
  const srcList = allItems || [];
  const freq = (vals) => { const m = new Map(); for (const v of vals) if (v) m.set(v, (m.get(v) || 0) + 1); return [...m.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).map(([k]) => k); };
  const venues = freq(srcList.flatMap((x) => x.venues || (x.venue ? [x.venue] : [])));
  const cities = freq(["Delhi", "Gurgaon", "Patna", "Noida", "Ghaziabad", "Udaipur", ...srcList.flatMap((x) => x.cities || (x.city ? [x.city] : []))]);
  const people = ["Solo", ...freq(srcList.flatMap((x) => x.people || [])).filter((p) => p !== "Solo")];
  const years = [...new Set(srcList.map((x) => x.year).filter((y) => y && y >= 2012))].sort((a, b) => b - a).map(String);
  const prices = freq(srcList.map((x) => x.price)).slice(0, 20);
  return { venues, cities, people, years, prices };
}
function theatreEditFormHtml(it, allItems) {
  const isNew = !it;
  const { venues, cities, people, years, prices } = theatreSuggestions(allItems);
  const dlist = (id, arr) => arr.length ? `<datalist id="${id}">${arr.map((v) => `<option value="${esc(v)}"></option>`).join("")}</datalist>` : "";
  const curP = new Set(!isNew && it.people ? it.people : []);
  const now = new Date(), defDate = `${now.getDate()} ${TH_MON_S[now.getMonth()]} ${now.getFullYear()}`, defYear = now.getFullYear(), defShow = now.getHours() < 12 ? "Morning" : now.getHours() < 16 ? "Afternoon" : now.getHours() < 20 ? "Evening" : "Night", curS = !isNew ? normShowtime(it.showtime) : defShow; let diaryStrip = ""; if (isNew) { const activeLib = typeof theatreCurrentLib === "function" ? theatreCurrentLib() : null, entries = (activeLib && activeLib.entries) || []; if (entries.length) { const thKeys = new Set((allItems || []).map((x) => x.f && x.f.key).filter(Boolean)), thNorms = new Set((allItems || []).map((x) => thNormTitle(x.title)).filter(Boolean)), seenD = new Set(), picks = [], sorted = entries.slice().sort((a, b) => String(b.date || "").localeCompare(String(a.date || "")) || (b.order || 0) - (a.order || 0)); for (const e of sorted) { if (!e || !e.film || !e.film.name) continue; const fk = e.film.key || "", nt = thNormTitle(e.film.name); if ((fk && thKeys.has(fk)) || (nt && thNorms.has(nt)) || seenD.has(fk || nt)) continue; seenD.add(fk || nt); let fmtD = defDate; const dm = String(e.date || "").match(/^(\d{4})-(\d{2})-(\d{2})$/); if (dm) fmtD = `${parseInt(dm[3], 10)} ${TH_MON_S[parseInt(dm[2], 10) - 1] || ""} ${dm[1]}`; picks.push({ t: e.film.name, y: e.film.year || "", d: fmtD }); if (picks.length >= 5) break; } if (picks.length) diaryStrip = `<div style="margin:2px 0 6px;"><div style="font-size:11px;color:var(--muted);margin:0 0 4px;">From your recent diary (tap to fill)</div><div class="th-qp" aria-label="Recent diary quick pick">${picks.map((x) => `<button class="th-qchip" type="button" data-thpick-diary data-t="${esc(x.t)}" data-y="${esc(x.y)}" data-d="${esc(x.d)}">${esc(x.t)}${x.y ? ` (${x.y})` : ""}</button>`).join("")}</div></div>`; } } const vCityMap = new Map(); for (const x of (allItems || [])) { const vs = x.venues && x.venues.length ? x.venues : (x.venue ? [x.venue] : []), cs = x.cities && x.cities.length ? x.cities : (x.city ? [x.city] : []); vs.forEach((vn, idx) => { if (vn && !vCityMap.has(vn)) vCityMap.set(vn, extractCity(vn) || cs[idx] || cs[0] || ""); }); } const vChips = isNew && venues.length ? `<div style="margin:2px 0 4px;"><div style="font-size:11px;color:var(--muted);margin:0 0 4px;">Top cinemas</div><div class="th-qp" aria-label="Quick pick cinema">${venues.slice(0, 6).map((v) => `<button class="th-qchip" type="button" data-thpick-venue="${esc(v)}" data-c="${esc(vCityMap.get(v) || extractCity(v) || "")}">${esc(v)}</button>`).join("")}</div></div>` : "";
  const pChips = people.length ? `<div class="th-qp" aria-label="Quick add companions">${people.slice(0, 12).map((p) => `<button class="th-qchip${curP.has(p) ? " is-on" : ""}" type="button" data-thpick-person="${esc(p)}">${esc(p)}</button>`).join("")}</div>` : "";
  const showOpts = `<option value="">— Not set —</option>${TH_SHOWTIMES.map((st) => `<option value="${st}"${curS === st ? " selected" : ""}>${st}</option>`).join("")}`;
  const extraVs = !isNew && it.venues && it.venues.length > 1 ? it.venues.slice(1) : [];
  const extraCs = !isNew && it.cities && it.cities.length > 1 ? it.cities.slice(1) : [];
  const extraSs = !isNew && it.showtimes && it.showtimes.length > 1 ? it.showtimes.slice(1) : [];
  const extraN = Math.max(extraVs.length, extraCs.length, extraSs.length);
  const showExtra = (!isNew && it.rewatch) || extraN > 0;
  const mkExtraRow = (v, c, st) => `<div class="th-evrow"><input name="extraVenue" type="text" list="th-dl-venues" autocomplete="off" value="${esc(v || "")}" placeholder="Additional cinema…"><input name="extraCity" type="text" list="th-dl-cities" autocomplete="off" value="${esc(c || "")}" placeholder="City…"><select name="extraShowtime" aria-label="Additional showtime"><option value="">Showtime</option>${TH_SHOWTIMES.map((x) => `<option value="${x}"${st === x ? " selected" : ""}>${x}</option>`).join("")}</select><button class="th-btn-ghost th-sm" type="button" data-thdel-venue aria-label="Remove visit">×</button></div>`;
  const extraRows = (extraN ? Array.from({ length: extraN }, (_, i) => mkExtraRow(extraVs[i], extraCs[i], extraSs[i])) : (showExtra ? [mkExtraRow("", "", "")] : [])).join("");
  const missList = !isNew ? theatreMissingFields(it) : [];
  const missLblMap = new Map(TH_MISS_META.map((x) => [x[0], x[1]]));
  const missHint = missList.length ? `<span class="th-fmiss">Missing: ${esc(missList.map((k) => missLblMap.get(k)).join(", "))}</span>` : "";
  let nextMissKey = "";
  if (!isNew && allItems && allItems.length > 1) {
    const curIdx = allItems.findIndex((x) => x.editKey === it.editKey);
    for (let step = 1; step < allItems.length; step++) {
      const cand = allItems[(curIdx + step) % allItems.length];
      if (cand && cand.editKey !== it.editKey && theatreMissingFields(cand).length > 0) { nextMissKey = cand.editKey; break; }
    }
  }
  const extraBox = `<div class="th-extra-venues${showExtra ? "" : " is-hide"}" data-thextra-venues><div class="th-evhead"><span>Additional visits (rewatch: theatre, city, showtime)</span><button class="th-btn-ghost th-sm" type="button" data-thadd-venue>+ Add another visit</button></div><div class="th-evlist" data-thev-list>${extraRows}</div></div>`;
  return `<form class="th-form" data-thform="${isNew ? "__new__" : esc(it.editKey)}" data-thid="${isNew ? "" : esc(it.editId)}" data-thadded="${isNew || it.added ? "1" : "0"}"><div class="th-fhead"><b>${isNew ? "Add theatre screening" : `Edit #${String(it.pos).padStart(3, "0")}`}</b>${missHint}</div>${diaryStrip}<div class="th-fgrid"><label class="th-field"><span>Film title</span><input name="title" type="text" required value="${esc(isNew ? "" : it.title)}" placeholder="e.g. Dune: Part Three"></label><label class="th-field"><span>Release year</span><input name="year" type="number" min="1880" max="2035" value="${isNew ? defYear : (it.releaseYear || "")}" placeholder="${defYear}"></label><label class="th-field"><span>Watch date / year</span><input name="date" type="text" list="th-dl-years" autocomplete="off" value="${esc(isNew ? defDate : it.dateLabel)}" placeholder="e.g. 24 Dec 2026 or 2024"></label><label class="th-field"><span>Cinema / Venue</span><input name="venue" type="text" list="th-dl-venues" autocomplete="off" value="${esc(isNew ? "" : it.venue)}" placeholder="Select or type cinema…"></label><label class="th-field"><span>City</span><input name="city" type="text" list="th-dl-cities" autocomplete="off" value="${esc(isNew ? "" : it.city)}" placeholder="e.g. Delhi, Gurgaon, Patna"></label><label class="th-field"><span>Showtime</span><select name="showtime">${showOpts}</select></label><label class="th-field"><span>Companions (comma-separated)</span><input name="people" type="text" list="th-dl-people" autocomplete="off" value="${esc(isNew ? "" : it.people.join(", "))}" placeholder="e.g. Mayur, Akshay"></label><label class="th-field"><span>Ticket price</span><input name="price" type="text" list="th-dl-prices" autocomplete="off" value="${esc(isNew ? "" : it.price)}" placeholder="e.g. ₹260"></label></div>${vChips}${pChips}<div class="th-checks"><label><input name="rewatch" type="checkbox"${!isNew && it.rewatch ? " checked" : ""}> Watched more than once</label><label class="th-wcnt"><span>Visits</span><input name="watchCount" type="number" min="1" max="20" value="${!isNew && it.rewatch ? (it.watchCount || 2) : 1}"></label><label><input name="doubleBill" type="checkbox"${!isNew && it.doubleBill ? " checked" : ""}> Double bill</label><label><input name="imax" type="checkbox"${!isNew && it.imax ? " checked" : ""}> IMAX</label><label><input name="rerelease" type="checkbox"${!isNew && it.rerelease ? " checked" : ""}> Re-release</label>${(isNew || !it.origHindi) ? `<label><input name="hindiDub" type="checkbox"${!isNew && it.hindiDub ? " checked" : ""}> Watched in Hindi dubbed</label>` : ""}</div>${extraBox}<label class="th-field"><span>Personal memory / Note</span><textarea name="note" rows="3" placeholder="Any memory, format, or note…">${esc(isNew ? "" : it.note)}</textarea></label><div class="th-factions"><button class="th-btn-save" type="submit">Save</button>${nextMissKey ? `<button class="th-btn-ghost" type="submit" data-thnext="${esc(nextMissKey)}">Save &amp; Next missing →</button>` : ""}<button class="th-btn-ghost" type="button" data-thcancel>Cancel</button>${!isNew && it.edited && !it.added ? `<button class="th-btn-ghost" type="button" data-threset="${esc(it.editId)}">Reset to import</button>` : ""}${!isNew ? `<button class="th-btn-ghost th-danger" type="button" data-thremove="${esc(it.editKey)}" data-thid="${esc(it.editId)}" data-thadded="${it.added ? "1" : "0"}">Remove</button>` : ""}</div>${dlist("th-dl-venues", venues)}${dlist("th-dl-cities", cities)}${dlist("th-dl-years", years)}${dlist("th-dl-people", people)}${dlist("th-dl-prices", prices)}</form>`;
}
function theatreBulkBarHtml(shownList, allItems) {
  const { venues, cities, people, years } = theatreSuggestions(allItems);
  const dlist = (id, arr) => arr.length ? `<datalist id="${id}">${arr.map((v) => `<option value="${esc(v)}"></option>`).join("")}</datalist>` : "";
  const selN = THEATRE.selected.size;
  const pChips = people.length ? `<div class="th-qp" aria-label="Quick add companions">${people.slice(0, 12).map((p) => `<button class="th-qchip" type="button" data-thpick-person="${esc(p)}">${esc(p)}</button>`).join("")}</div>` : "";
  const showOpts = `<option value="">Keep existing</option>${TH_SHOWTIMES.map((st) => `<option value="${st}">${st}</option>`).join("")}`;
  return `<form class="th-bulk" data-thbulkform><div class="th-bulk-top"><div class="th-bulk-info"><span class="th-bulk-cnt" id="th-bulk-cnt"><b>${selN}</b> selected</span>${THEATRE.bulkMsg ? `<span class="th-bulk-msg">${esc(THEATRE.bulkMsg)}</span>` : `<span class="th-bulk-hint">Click posters below, then fill only the fields you want to update</span>`}</div><div class="th-bulk-btns"><button class="th-btn-ghost th-sm" type="button" data-thselect-all>Select all shown (${shownList.length})</button><button class="th-btn-ghost th-sm" type="button" data-thselect-clear>Clear</button><button class="th-btn-ghost th-sm" type="button" data-thselect-toggle>Done</button></div></div><div class="th-bulk-grid"><label class="th-field th-bulk-ppl"><span>Cinema / Venue</span><div class="th-bulk-pwrap"><input name="venue" type="text" list="th-bdl-venues" autocomplete="off" placeholder="Leave blank to keep"><select name="venueMode" aria-label="Cinema update mode"><option value="replace">Replace</option><option value="add">Add</option></select></div></label><label class="th-field"><span>City</span><input name="city" type="text" list="th-bdl-cities" autocomplete="off" placeholder="e.g. Delhi, Gurgaon, Patna"></label><label class="th-field"><span>Showtime</span><select name="showtime">${showOpts}</select></label><label class="th-field"><span>Watch year / date</span><input name="date" type="text" list="th-bdl-years" autocomplete="off" placeholder="Leave blank to keep"></label><label class="th-field th-bulk-ppl"><span>Companions</span><div class="th-bulk-pwrap"><input name="people" type="text" list="th-bdl-people" autocomplete="off" placeholder="e.g. Solo or Mayur, Akshay"><select name="peopleMode" aria-label="Companion update mode"><option value="add">Add</option><option value="replace">Replace</option></select></div></label></div>${pChips}<div class="th-bulk-foot"><div class="th-checks"><label><input name="imax" type="checkbox"> IMAX</label><label><input name="doubleBill" type="checkbox"> Double bill</label><label><input name="rerelease" type="checkbox"> Re-release</label><label><input name="rewatch" type="checkbox"> Watched more than once</label><label><input name="hindiDub" type="checkbox"> Watched in Hindi dubbed</label></div><button class="th-btn-save" type="submit" id="th-bulk-apply"${selN ? "" : " disabled"}>Apply to ${selN} ${selN === 1 ? "film" : "films"}</button></div>${dlist("th-bdl-venues", venues)}${dlist("th-bdl-cities", cities)}${dlist("th-bdl-years", years)}${dlist("th-bdl-people", people)}</form>`;
}
const THEATRE_TMDB_TRIED = new Set();
let THEATRE_TMDB_BUSY = false;
async function theatreFetchMissingTmdb(items) {
  if (THEATRE_TMDB_BUSY || (typeof IN_VIEWER !== "undefined" && IN_VIEWER)) return;
  if (typeof tmdbKey !== "function" || typeof LMETA !== "function" || typeof listLight !== "function") return;
  const todo = (items || []).filter((it) => it && it.f && it.f.listed && !metaOf(it.f) && !THEATRE_TMDB_TRIED.has(it.f.key));
  if (!todo.length) return;
  THEATRE_TMDB_BUSY = true;
  try {
    if (typeof sharedKeyReady !== "undefined" && sharedKeyReady && typeof sharedKeyReady.then === "function") await sharedKeyReady;
    const key = tmdbKey();
    if (!key) return;
    let changed = false;
    for (const it of todo) {
      if (metaOf(it.f) || THEATRE_TMDB_TRIED.has(it.f.key)) continue;
      THEATRE_TMDB_TRIED.add(it.f.key);
      const bk = matchTheatreBooking(it.title, it.releaseYear);
      let res = null;
      try {
        res = bk && bk.tmdb && typeof tmdbDetails === "function"
          ? await tmdbDetails(bk.tmdb, key, undefined, { noPhotos: true })
          : (typeof tmdbFilm === "function" ? await tmdbFilm(it.f, key, undefined, undefined, { noPhotos: true }) : null);
      } catch (e) { if ((e && e.code === "auth") || e instanceof TypeError) break; }
      if (res) {
        LMETA()[it.f.key] = listLight(res);
        if (!res.miss) changed = true;
      }
    }
    if (changed) {
      store.set(KEYS.lmeta, LMETA());
      if (typeof DATA_REV !== "undefined") DATA_REV++;
      theatreRedraw();
    }
  } finally { THEATRE_TMDB_BUSY = false; }
}
const TH_INREL_LS = "cr_th_inrel_v1";
const TH_MON_S = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
let THEATRE_INREL_CACHE = null;
const THEATRE_INREL_TRIED = new Set();
let THEATRE_INREL_BUSY = false;
function theatreInRelCache() {
  if (THEATRE_INREL_CACHE) return THEATRE_INREL_CACHE;
  try { THEATRE_INREL_CACHE = JSON.parse(localStorage.getItem(TH_INREL_LS) || "{}") || {}; }
  catch (_) { THEATRE_INREL_CACHE = {}; }
  return THEATRE_INREL_CACHE;
}
function theatreSaveInRelCache() {
  try { if (THEATRE_INREL_CACHE) localStorage.setItem(TH_INREL_LS, JSON.stringify(THEATRE_INREL_CACHE)); } catch (_) {}
}
function thHasExactDate(s) {
  const t = String(s || "").trim();
  if (!t || /^c\.\s+/i.test(t)) return false;
  return /\b\d{1,2}\s+[A-Za-z]{3,9}\s+\d{4}\b/.test(t) || /^\d{4}-\d{2}-\d{2}/.test(t) || /\b\d{1,2}\/\d{1,2}\/\d{2,4}\b/.test(t);
}
function thFmtCircaDate(iso) {
  const m = String(iso || "").match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!m) return "";
  const mo = TH_MON_S[+m[2] - 1];
  return mo ? `c. ${+m[3]} ${mo} ${m[1]}` : "";
}
function thCanUseInRel(it) {
  if (!it || it.rerelease || it.dDate || thHasExactDate(it.dateLabel)) return false;
  if (it.year && it.releaseYear && Math.abs(it.year - it.releaseYear) > 1) return false;
  if (!it.year && (!it.releaseYear || it.releaseYear < 2012)) return false;
  return true;
}
function thPickIndiaRelease(data) {
  const res = (data && data.results) || [];
  const inBlock = res.find((r) => r && r.iso_3166_1 === "IN");
  const list = (inBlock && inBlock.release_dates) || [];
  const byTypes = (types) => list
    .filter((d) => d && d.release_date && types.includes(d.type))
    .map((d) => String(d.release_date).slice(0, 10))
    .filter((s) => /^\d{4}-\d{2}-\d{2}$/.test(s))
    .sort()[0] || "";
  return byTypes([3]) || byTypes([2, 1]) || byTypes([3, 2, 1, 4, 5, 6]) || "";
}
async function theatreFetchIndianReleases(items) {
  if (THEATRE_INREL_BUSY || (typeof IN_VIEWER !== "undefined" && IN_VIEWER)) return;
  if (typeof tmdbKey !== "function" || typeof tmdbGet !== "function") return;
  const cache = theatreInRelCache();
  const todo = (items || []).filter((it) => {
    if (!thCanUseInRel(it) || THEATRE_INREL_TRIED.has(it.editKey)) return false;
    if (Object.prototype.hasOwnProperty.call(cache, it.editKey)) return false;
    const m = metaOf(it.f);
    return !!(m && m.id && !m.tv);
  });
  if (!todo.length) return;
  THEATRE_INREL_BUSY = true;
  try {
    if (typeof sharedKeyReady !== "undefined" && sharedKeyReady && typeof sharedKeyReady.then === "function") await sharedKeyReady;
    const key = tmdbKey();
    if (!key) return;
    let changed = false, done = 0;
    const runOne = async (it) => {
      THEATRE_INREL_TRIED.add(it.editKey);
      const m = metaOf(it.f);
      if (!m || !m.id || m.tv) return;
      let iso = "";
      try {
        const rd = await tmdbGet(`/movie/${m.id}/release_dates`, {}, key);
        iso = thPickIndiaRelease(rd);
        if (!iso) {
          const det = await tmdbGet(`/movie/${m.id}`, {}, key);
          if (det && det.release_date && /^\d{4}-\d{2}-\d{2}$/.test(det.release_date)) iso = det.release_date;
        }
      } catch (e) { if ((e && e.code === "auth") || e instanceof TypeError) throw e; }
      cache[it.editKey] = iso;
      if (iso) changed = true;
      done++;
    };
    for (let i = 0; i < todo.length; i += 4) {
      try { await Promise.all(todo.slice(i, i + 4).map(runOne)); }
      catch (_) { break; }
      if (changed && done % 8 === 0) { theatreSaveInRelCache(); theatreRedraw(); }
    }
    theatreSaveInRelCache();
    if (changed) theatreRedraw();
  } finally { THEATRE_INREL_BUSY = false; }
}
const TH_INTH_LS = "cr_th_inth_v1";
let THEATRE_INTH_CACHE = null;
const THEATRE_INTH_TRIED = new Set();
let THEATRE_INTH_BUSY = false;
function theatreInThCache() {
  if (THEATRE_INTH_CACHE) return THEATRE_INTH_CACHE;
  try { THEATRE_INTH_CACHE = JSON.parse(localStorage.getItem(TH_INTH_LS) || "{}") || {}; }
  catch (_) { THEATRE_INTH_CACHE = {}; }
  return THEATRE_INTH_CACHE;
}
function theatreSaveInThCache() {
  try { if (THEATRE_INTH_CACHE) localStorage.setItem(TH_INTH_LS, JSON.stringify(THEATRE_INTH_CACHE)); } catch (_) {}
}
function thHasIndiaTheatrical(data) {
  const res = (data && data.results) || [];
  const inBlock = res.find((r) => r && r.iso_3166_1 === "IN");
  const list = (inBlock && inBlock.release_dates) || [];
  return list.some((d) => d && (d.type === 3 || d.type === 2));
}
function theatreMissedCandidates(items, lib) {
  const thKeys = new Set((items || []).map((i) => i.f && i.f.key).filter(Boolean));
  const home = ((lib && lib.films) || []).filter((f) => f && !thKeys.has(f.key) && f.rating >= 4 && f.year >= 2012);
  const specGenres = new Set(["Science Fiction", "Action", "Adventure", "War", "History", "Fantasy", "Thriller"]);
  return home.map((f) => {
    const m = metaOf(f) || {};
    const spec = (m.g || []).some((g) => specGenres.has(g)) ? 1 : 0;
    return { f, rt: m.r || 0, spec, score: f.rating * 100 + spec * 15 + Math.min(40, (m.r || 0) / 5) };
  }).sort((a, b) => b.f.rating - a.f.rating || b.score - a.score);
}
async function theatreFetchMissedIndiaTheatrical(items, lib) {
  if (THEATRE_INTH_BUSY || (typeof IN_VIEWER !== "undefined" && IN_VIEWER)) return;
  if (typeof tmdbKey !== "function" || typeof tmdbGet !== "function") return;
  const cache = theatreInThCache();
  const todo = theatreMissedCandidates(items, lib).filter((x) => {
    if (THEATRE_INTH_TRIED.has(x.f.key) || Object.prototype.hasOwnProperty.call(cache, x.f.key)) return false;
    const m = metaOf(x.f);
    return !!(m && m.id && !m.tv);
  }).slice(0, 60);
  if (!todo.length) return;
  THEATRE_INTH_BUSY = true;
  try {
    if (typeof sharedKeyReady !== "undefined" && sharedKeyReady && typeof sharedKeyReady.then === "function") await sharedKeyReady;
    const key = tmdbKey();
    if (!key) return;
    let changed = false, done = 0;
    const runOne = async (x) => {
      THEATRE_INTH_TRIED.add(x.f.key);
      const m = metaOf(x.f);
      if (!m || !m.id || m.tv) return;
      let ok = 0;
      try {
        const rd = await tmdbGet(`/movie/${m.id}/release_dates`, {}, key);
        ok = thHasIndiaTheatrical(rd) ? 1 : 0;
      } catch (e) { if ((e && e.code === "auth") || e instanceof TypeError) throw e; return; }
      cache[x.f.key] = ok;
      if (ok) changed = true;
      done++;
    };
    for (let i = 0; i < todo.length; i += 4) {
      try { await Promise.all(todo.slice(i, i + 4).map(runOne)); }
      catch (_) { break; }
      if (changed && done % 8 === 0) { theatreSaveInThCache(); theatreRedraw(); }
    }
    theatreSaveInThCache();
    theatreRedraw();
  } finally { THEATRE_INTH_BUSY = false; }
}
function theatrePosterImg(f, title, year) {
  const m = metaOf(f), bk = (!m || !m.poster) ? matchTheatreBooking(title, year) : null;
  const p = (typeof showImages === "undefined" || showImages) && ((m && m.poster) || (bk && bk.poster));
  if (p) return `<img src="${imgBase("w342")}${esc(p)}" alt="${esc(title)}" loading="lazy">`;
  return `<span class="th-pblank"><b>${esc(title)}</b>${year ? `<small>${year}</small>` : ""}</span>`;
}
/* ---------- Theatre Archive Pro Pack: Buddy Dossier, Ticket Stub, Theatre Wrapped, Double-Feature & Rewatch Spotlight ---------- */
function theatreBuddyModalHtml(name, items) {
  const withB = items.filter((i) => i.people.includes(name));
  if (!withB.length) return "";
  const rated = withB.filter((i) => i.f && i.f.rating);
  const bAvg = rated.length ? avg(rated.map((i) => i.f.rating)) : null;
  const allRated = items.filter((i) => i.f && i.f.rating);
  const allAvg = allRated.length ? avg(allRated.map((i) => i.f.rating)) : null;
  const diff = bAvg != null && allAvg != null ? bAvg - allAvg : null;
  const yrs = withB.map((i) => i.year).filter((y) => y && y >= 2012).sort((a, b) => a - b);
  const span = yrs.length >= 2 && yrs[0] !== yrs[yrs.length - 1] ? `${yrs[0]}–${yrs[yrs.length - 1]}` : (yrs[0] ? String(yrs[0]) : "");
  const vMap = new Map(), gMap = new Map();
  let eng = 0, langN = 0;
  for (const it of withB) {
    for (const vn of (it.venues || [])) vMap.set(vn, (vMap.get(vn) || 0) + 1);
    const m = metaOf(it.f);
    if (m) {
      for (const g of (m.g || [])) gMap.set(g, (gMap.get(g) || 0) + 1);
      if (m.l) { langN++; if (m.l === "English") eng++; }
    }
  }
  const topV = [...vMap.entries()].sort((a, b) => b[1] - a[1])[0];
  const topG = [...gMap.entries()].sort((a, b) => b[1] - a[1])[0];
  const engPct = langN >= 2 ? Math.round((eng / langN) * 100) : null;
  const sortedR = rated.slice().sort((a, b) => b.f.rating - a.f.rating || b.pos - a.pos);
  const best = sortedR[0] || null;
  const low = sortedR.length >= 3 ? sortedR[sortedR.length - 1] : null;
  const stat = (lbl, val, sub) => `<div class="th-bstat"><span>${esc(lbl)}</span><b>${esc(val)}</b>${sub ? `<small>${esc(sub)}</small>` : ""}</div>`;
  const strip = withB.slice().reverse().map((it) => `<button class="th-bfilm" type="button" data-thjump="${esc(it.editKey)}" title="${esc(it.title)}"><span class="th-bposter">${theatrePosterImg(it.f, it.title, it.releaseYear)}${it.f.rating ? `<i class="th-bstar">${stars(it.f.rating)}</i>` : ""}</span><span class="th-bfttl">${esc(it.title)}</span></button>`).join("");
  return `<div class="th-modal-bg" data-thclosebg><div class="th-modal th-bmodal" role="dialog" aria-modal="true" aria-label="${esc(name)} companion profile"><button class="th-mclose" type="button" data-thclose aria-label="Close">×</button><div class="th-bhead"><span class="th-bav">${esc(thInitials(name))}</span><div><span class="th-st-kicker">Companion dossier</span><h3>${esc(name)}</h3><p>${plural(withB.length, "screening")} together${span ? ` · ${span}` : ""}</p></div></div><div class="th-bstats">${stat("Average rating", bAvg != null ? `★ ${bAvg.toFixed(2)}` : "—", diff != null ? `${diff >= 0 ? "+" : ""}${diff.toFixed(2)}★ vs norm` : "")}${stat("Top cinema", topV ? topV[0].split(",")[0] : "—", topV ? plural(topV[1], "visit") : "")}${stat("Signature genre", topG ? topG[0] : "—", engPct != null ? `${engPct}% English` : "")}${stat("Highest memory", best ? best.title : "—", best ? `★ ${best.f.rating}` : "")}</div>${low && best && low.editKey !== best.editKey ? `<p class="th-bnote">Toughest outing together: <b>${esc(low.title)}</b> (${low.f.rating}★).</p>` : ""}<div class="th-bstrip-h"><span>All screenings together (${withB.length})</span><button class="th-btn-ghost th-sm" type="button" data-thclose ${dl(D.films(`Watched with ${name}`, `${plural(withB.length, "film")}${bAvg ? ` · ★ ${bAvg.toFixed(2)}` : ""}`, withB.map((i) => i.f), { sort: "rating" }))}>Open full list</button></div><div class="th-bstrip">${strip}</div></div></div>`;
}
function theatreVenueModalHtml(vName, items) { const atV = items.filter((i) => (i.venues && i.venues.includes(vName)) || i.venue === vName); if (!atV.length) return ""; const rated = atV.filter((i) => i.f && i.f.rating); const vAvg = rated.length ? avg(rated.map((i) => i.f.rating)) : null; const allRated = items.filter((i) => i.f && i.f.rating); const allAvg = allRated.length ? avg(allRated.map((i) => i.f.rating)) : null; const diff = vAvg != null && allAvg != null ? vAvg - allAvg : null; const yrs = atV.map((i) => i.year).filter((y) => y && y >= 2012).sort((a, b) => a - b); const span = yrs.length >= 2 && yrs[0] !== yrs[yrs.length - 1] ? `${yrs[0]}–${yrs[yrs.length - 1]}` : (yrs[0] ? String(yrs[0]) : ""); const imaxN = atV.filter((i) => i.imax).length; const imaxPct = Math.round((imaxN / atV.length) * 100); let spend = 0, spendN = 0; const pMap = new Map(); for (const it of atV) { const amt = theatrePaidAmt(it.price, it.note); if (amt > 0) { spend += amt; spendN++; } for (const p of (it.people || [])) if (p !== "Solo") pMap.set(p, (pMap.get(p) || 0) + 1); } const topP = [...pMap.entries()].sort((a, b) => b[1] - a[1])[0]; const sortedR = rated.slice().sort((a, b) => b.f.rating - a.f.rating || b.pos - a.pos); const best = sortedR[0] || null; const city = extractCity(vName) || (atV.find((i) => i.city) || {}).city || ""; const dated = atV.filter((i) => i.dateLabel).slice().sort((a, b) => (a.year || 9999) - (b.year || 9999) || a.pos - b.pos); const firstD = dated[0] ? `${dated[0].title} (${dated[0].dateLabel})` : ""; const lastD = dated.length > 1 ? `${dated[dated.length - 1].title} (${dated[dated.length - 1].dateLabel})` : ""; const stat = (lbl, val, sub) => `<div class="th-bstat"><span>${esc(lbl)}</span><b>${esc(val)}</b>${sub ? `<small>${esc(sub)}</small>` : ""}</div>`; const strip = atV.slice().reverse().map((it) => `<button class="th-bfilm" type="button" data-thjump="${esc(it.editKey)}" title="${esc(it.title)}"><span class="th-bposter">${theatrePosterImg(it.f, it.title, it.releaseYear)}${it.f.rating ? `<i class="th-bstar">${stars(it.f.rating)}</i>` : ""}</span><span class="th-bfttl">${esc(it.title)}</span></button>`).join(""); return `<div class="th-modal-bg" data-thclosebg><div class="th-modal th-bmodal" role="dialog" aria-modal="true" aria-label="${esc(vName)} cinema dossier"><button class="th-mclose" type="button" data-thclose aria-label="Close">×</button><div class="th-bhead"><span class="th-bav">${esc(thInitials(vName.split(",")[0]))}</span><div><span class="th-st-kicker">Cinema hall dossier</span><h3>${esc(vName.split(",")[0])}</h3><p>${plural(atV.length, "visit")}${city ? ` · ${esc(city)}` : ""}${span ? ` · ${span}` : ""}</p></div></div><div class="th-bstats">${stat("Average rating", vAvg != null ? `★ ${vAvg.toFixed(2)}` : "—", diff != null ? `${diff >= 0 ? "+" : ""}${diff.toFixed(2)}★ vs norm` : "")}${stat("Tracked spend", spendN ? `₹${fmtN(Math.round(spend))}` : "—", spendN ? `₹${Math.round(spend / spendN)} avg (${spendN})` : `${imaxN} IMAX (${imaxPct}%)`)}${stat("IMAX & format", imaxN ? `${imaxN} IMAX` : "Standard", imaxN ? `${imaxPct}% of visits` : (topP ? `Top buddy: ${topP[0]}` : "—"))}${stat("Highest memory", best ? best.title : "—", best ? `★ ${best.f.rating}` : "")}</div>${firstD ? `<p class="th-bnote">First logged: <b>${esc(firstD)}</b>${lastD ? ` · Latest: <b>${esc(lastD)}</b>` : ""}.</p>` : ""}<div class="th-bstrip-h"><span>All screenings here (${atV.length})</span><button class="th-btn-ghost th-sm" type="button" data-thclose ${dl(D.films(vName, `${plural(atV.length, "visit")}${vAvg ? ` · ★ ${vAvg.toFixed(2)}` : ""}`, atV.map((i) => i.f), { sort: "rating" }))}>Open full list</button></div><div class="th-bstrip">${strip}</div></div></div>`; } function theatreCityChaptersHtml(items) { const cMap = new Map(); for (const it of items) { const cs = (it.cities && it.cities.length) ? it.cities : (it.city ? [it.city] : []); for (const c of cs) { if (!c) continue; if (!cMap.has(c)) cMap.set(c, { name: c, items: [], years: new Set(), venues: new Map(), spend: 0, spendN: 0, eng: 0, langN: 0 }); const g = cMap.get(c); g.items.push(it); if (it.year && it.year >= 2012) g.years.add(it.year); for (const vn of (it.venues || [])) { if (!extractCity(vn) || extractCity(vn) === c) g.venues.set(vn, (g.venues.get(vn) || 0) + 1); } const amt = theatrePaidAmt(it.price, it.note); if (amt > 0) { g.spend += amt; g.spendN++; } const m = metaOf(it.f); if (m && m.l) { g.langN++; if (m.l === "English") g.eng++; } } } const list = [...cMap.values()].filter((g) => g.items.length >= 1).sort((a, b) => b.items.length - a.items.length); if (list.length < 2) return ""; const cards = list.slice(0, 6).map((g) => { const yrs = [...g.years].sort((a, b) => a - b); const span = yrs.length >= 2 && yrs[0] !== yrs[yrs.length - 1] ? `${yrs[0]}–${yrs[yrs.length - 1]}` : (yrs[0] ? String(yrs[0]) : ""); const rated = g.items.filter((i) => i.f && i.f.rating); const aR = rated.length ? avg(rated.map((i) => i.f.rating)) : null; const topV = [...g.venues.entries()].sort((a, b) => b[1] - a[1])[0]; const avgP = g.spendN ? `₹${Math.round(g.spend / g.spendN)} avg` : ""; const engPct = g.langN >= 2 ? `${Math.round((g.eng / g.langN) * 100)}% English` : ""; const meta = [avgP, engPct].filter(Boolean).join(" · "); return `<button class="th-city-card" type="button" ${dl(D.films(`${g.name} cinema trips`, `${plural(g.items.length, "screening")}${aR ? ` · ★ ${aR.toFixed(2)}` : ""}`, g.items.map((i) => i.f), { sort: "given" }))}><div class="th-city-top"><b>${esc(g.name)}</b><span>${span || "—"}</span></div><div class="th-city-num"><strong>${g.items.length}</strong><small>${g.items.length === 1 ? "screening" : "screenings"}${aR ? ` · ★ ${aR.toFixed(2)}` : ""}</small></div>${topV ? `<div class="th-city-hall">Top hall: <b>${esc(topV[0].split(",")[0])}</b> (${topV[1]})</div>` : ""}${meta ? `<div class="th-city-meta">${esc(meta)}</div>` : ""}</button>`; }).join(""); return `<section class="th-st-sec"><div class="th-st-sh"><div><span class="th-st-kicker">Geography</span><h2>City chapters</h2></div><span class="th-st-meta">${plural(list.length, "city")} logged · tap any city to browse its trips</span></div><div class="th-city-grid">${cards}</div></section>`; } function theatreSpendTrackerHtml(items) { const priced = items.map((it) => { const paid = theatrePaidAmt(it.price, it.note); const mFace = String(it.price || "").match(/₹\s*([\d,]+(?:\.\d+)?)/); const face = mFace ? (parseFloat(mFace[1].replace(/,/g, "")) || 0) : 0; const isMulti = /\bfor\s*\d+\b/i.test(it.price || ""); return { it, paid, face: !isMulti && face > paid ? face : 0 }; }).filter((x) => x.paid > 0); if (priced.length < 5) return ""; const total = priced.reduce((s, x) => s + x.paid, 0); const avgPaid = total / priced.length; const disc = priced.filter((x) => x.face > x.paid); const saved = disc.reduce((s, x) => s + (x.face - x.paid), 0); const imaxP = priced.filter((x) => x.it.imax), regP = priced.filter((x) => !x.it.imax); const imaxAvg = imaxP.length ? avg(imaxP.map((x) => x.paid)) : null; const regAvg = regP.length ? avg(regP.map((x) => x.paid)) : null; const byYr = new Map(); for (const x of priced) { const y = x.it.year; if (!y || y < 2012) continue; if (!byYr.has(y)) byYr.set(y, []); byYr.get(y).push(x); } const yrRows = [...byYr.entries()].sort((a, b) => a[0] - b[0]).map(([y, arr]) => ({ y, arr, avg: avg(arr.map((x) => x.paid)), tot: arr.reduce((s, x) => s + x.paid, 0) })); const maxAvg = Math.max(1, ...yrRows.map((r) => r.avg)); const bars = yrRows.map((r) => { const pct = Math.max(12, Math.round((r.avg / maxAvg) * 100)); return `<button class="th-inf-col" type="button" ${dl(D.films(`${r.y} priced tickets`, `₹${Math.round(r.avg)} avg · ${plural(r.arr.length, "booking")}`, r.arr.map((x) => x.it.f), { sort: "given" }))} title="${r.y}: ₹${Math.round(r.avg)} avg across ${r.arr.length}"><span class="th-inf-val">₹${Math.round(r.avg)}</span><span class="th-inf-bar"><i style="height:${pct}%"></i></span><span class="th-inf-yr">${String(r.y).slice(2)}</span></button>`; }).join(""); const bestVal = priced.filter((x) => x.it.f && x.it.f.rating >= 4).sort((a, b) => (a.paid / a.it.f.rating) - (b.paid / b.it.f.rating) || b.it.f.rating - a.it.f.rating).slice(0, 5); const valRows = bestVal.map((x) => `<button class="th-rwrow" type="button" data-thjump="${esc(x.it.editKey)}"><span class="th-dbimg">${theatrePosterImg(x.it.f, x.it.title, x.it.releaseYear)}</span><span class="th-rwinfo"><b>${esc(x.it.title)}</b><small>${esc([x.it.venue ? x.it.venue.split(",")[0] : "", x.it.dateLabel || ""].filter(Boolean).join(" · "))}</small></span><span class="th-rwr">₹${Math.round(x.paid)} · ★ ${x.it.f.rating}</span></button>`).join(""); const kpi = (k, v, s) => `<div class="th-bstat"><span>${esc(k)}</span><b>${esc(v)}</b>${s ? `<small>${esc(s)}</small>` : ""}</div>`; return `<section class="th-st-sec"><div class="th-st-sh"><div><span class="th-st-kicker">Box Office Ledger</span><h2>Ticket spend &amp; inflation</h2></div><span class="th-st-meta">${plural(priced.length, "priced booking")} tracked</span></div><div class="th-bstats">${kpi("Lifetime spend", `₹${fmtN(Math.round(total))}`, `${priced.length} bookings`)}${kpi("Average ticket", `₹${Math.round(avgPaid)}`, yrRows.length >= 2 ? `${yrRows[0].y}: ₹${Math.round(yrRows[0].avg)} → ${yrRows[yrRows.length - 1].y}: ₹${Math.round(yrRows[yrRows.length - 1].avg)}` : "")}${kpi("Offer savings", saved > 0 ? `₹${fmtN(Math.round(saved))}` : "—", disc.length ? `${disc.length} discounted trips` : "No discounts tracked")}${kpi("IMAX vs standard", imaxAvg != null && regAvg != null ? `₹${Math.round(imaxAvg)} / ₹${Math.round(regAvg)}` : "—", imaxP.length ? `${imaxP.length} IMAX priced` : "")}</div><div class="th-st-grid2"><section class="th-st-card"><div class="th-st-h"><h3>Average paid by year</h3><span>Tap any year</span></div><div class="th-inf-bars">${bars}</div></section>${valRows ? `<section class="th-st-card"><div class="th-st-h"><h3>Best value per star</h3><span>4★+ bargains</span></div><div class="th-spot-list">${valRows}</div></section>` : ""}</div></section>`; } function theatreMissedRegretHtml(items, lib) { const cands = theatreMissedCandidates(items, lib); const cache = theatreInThCache(); const missed = cands.filter((x) => cache[x.f.key] === 1); const pending = !missed.length && cands.some((x) => { if (THEATRE_INTH_TRIED.has(x.f.key) || Object.prototype.hasOwnProperty.call(cache, x.f.key)) return false; const m = metaOf(x.f); return !!(m && m.id && !m.tv); }) && typeof tmdbKey === "function" && (THEATRE_INTH_BUSY || !!tmdbKey()); const letdowns = items.filter((i) => i.f && i.f.rating && i.f.rating <= 3).sort((a, b) => a.f.rating - b.f.rating || b.pos - a.pos); if (!missed.length && !pending && !letdowns.length) return ""; const missCard = missed.length ? `<section class="th-st-card"><div class="th-st-h"><h3>Wish I'd seen in theatres</h3><button class="th-btn-ghost th-sm" type="button" ${dl(D.films("Missed Indian theatrical releases (2012+)", `${plural(missed.length, "film")} released in Indian cinemas`, missed.map((x) => x.f), { sort: "rating" }))}>All ${missed.length}</button></div><div class="th-spot-list">${missed.slice(0, 6).map((x) => `<button class="th-rwrow" type="button" ${dl(D.film(x.f))}><span class="th-dbimg">${theatrePosterImg(x.f, x.f.name, x.f.year)}</span><span class="th-rwinfo"><b>${esc(x.f.name)}</b><small>${esc([x.f.year ? String(x.f.year) : "", x.rt ? `${x.rt} min` : ""].filter(Boolean).join(" · "))}</small></span><span class="th-rwr">★ ${x.f.rating}</span></button>`).join("")}</div></section>` : pending ? `<section class="th-st-card"><div class="th-st-h"><h3>Wish I'd seen in theatres</h3><span>India releases</span></div><div class="th-mempty">Checking Indian theatrical releases…</div></section>` : ""; const regCard = letdowns.length ? `<section class="th-st-card"><div class="th-st-h"><h3>Biggest theatre letdowns</h3><button class="th-btn-ghost th-sm" type="button" ${dl(D.films("Lowest-rated theatre trips", plural(letdowns.length, "screening"), letdowns.map((i) => i.f), { sort: "given" }))}>All ${letdowns.length}</button></div><div class="th-spot-list">${letdowns.slice(0, 6).map((it) => `<button class="th-rwrow" type="button" data-thjump="${esc(it.editKey)}"><span class="th-dbimg">${theatrePosterImg(it.f, it.title, it.releaseYear)}</span><span class="th-rwinfo"><b>${esc(it.title)}</b><small>${esc([it.venue ? it.venue.split(",")[0] : "", it.dateLabel || "", it.price || ""].filter(Boolean).join(" · "))}</small></span><span class="th-rwr is-low">★ ${it.f.rating}</span></button>`).join("")}</div></section>` : ""; return `<section class="th-st-sec"><div class="th-st-sh"><div><span class="th-st-kicker">Hindsight</span><h2>Missed big screens &amp; theatre letdowns</h2></div></div><div class="${missCard && regCard ? "th-st-grid2" : ""}">${missCard}${regCard}</div></section>`; } function theatreHeatmapHtml(items) { const MON = { jan: 0, feb: 1, mar: 2, apr: 3, may: 4, jun: 5, jul: 6, aug: 7, sep: 8, oct: 9, nov: 10, dec: 11 }; const byYM = new Map(); let minY = 9999, maxY = 0, totalDated = 0, peak = null; for (const it of items) { const s = (it.dateApprox ? it.dateLabel : (it.dDate || it.dateLabel)) || ""; let y = 0, mo = -1; let m = s.match(/^(\d{4})-(\d{2})-(\d{2})/); if (m) { y = +m[1]; mo = +m[2] - 1; } else if ((m = s.match(/(\d{1,2})\s+([A-Za-z]{3,9})\s+(\d{4})/))) { y = +m[3]; mo = MON[m[2].slice(0, 3).toLowerCase()]; } else if ((m = s.match(/\b([A-Za-z]{3,9})\s+(\d{4})\b/))) { y = +m[2]; mo = MON[m[1].slice(0, 3).toLowerCase()]; } if (!y || y < 2012 || mo == null || mo < 0 || mo > 11) continue; totalDated++; if (y < minY) minY = y; if (y > maxY) maxY = y; const k = `${y}-${mo}`; if (!byYM.has(k)) byYM.set(k, []); byYM.get(k).push(it); } if (totalDated < 8 || minY > maxY) return ""; for (const [k, arr] of byYM.entries()) { if (!peak || arr.length > peak.arr.length) { const [y, mo] = k.split("-").map(Number); peak = { y, mo, arr }; } } const headRow = `<div class="th-hm-row is-head"><span class="th-hm-ylbl"></span>${TH_MON_S.map((m) => `<span class="th-hm-mlbl">${m}</span>`).join("")}<span class="th-hm-tot">Tot</span></div>`; const rows = []; for (let y = maxY; y >= minY; y--) { let ySum = 0; const cells = []; for (let mo = 0; mo < 12; mo++) { const arr = byYM.get(`${y}-${mo}`) || []; ySum += arr.length; const lvl = arr.length === 0 ? 0 : arr.length === 1 ? 1 : arr.length === 2 ? 2 : arr.length === 3 ? 3 : 4; if (arr.length) { cells.push(`<button class="th-hm-cell lvl-${lvl}" type="button" ${dl(D.films(`${TH_MON_S[mo]} ${y} cinema trips`, plural(arr.length, "screening"), arr.map((i) => i.f), { sort: "given" }))} title="${TH_MON_S[mo]} ${y}: ${plural(arr.length, "screening")}">${arr.length}</button>`); } else { cells.push(`<span class="th-hm-cell lvl-0" title="${TH_MON_S[mo]} ${y}: 0"></span>`); } } rows.push(`<div class="th-hm-row"><span class="th-hm-ylbl">${y}</span>${cells.join("")}<span class="th-hm-tot">${ySum || "·"}</span></div>`); } const peakTxt = peak ? `Busiest month: ${TH_MON_S[peak.mo]} ${peak.y} (${peak.arr.length})` : ""; return `<section class="th-st-sec"><div class="th-st-sh"><div><span class="th-st-kicker">Calendar</span><h2>Cinema heatmap</h2></div><span class="th-st-meta">${peakTxt ? `${esc(peakTxt)} · ` : ""}tap any active month</span></div><div class="th-st-card th-hm-card"><div class="th-hm-wrap">${headRow}${rows.join("")}</div><div class="th-hm-leg"><span>Quiet</span><i class="lvl-0"></i><i class="lvl-1"></i><i class="lvl-2"></i><i class="lvl-3"></i><i class="lvl-4"></i><span>Binge (4+)</span></div></div></section>`; } function theatreMonthlyRhythmHtml(items) { const MON = { jan: 0, feb: 1, mar: 2, apr: 3, may: 4, jun: 5, jul: 6, aug: 7, sep: 8, oct: 9, nov: 10, dec: 11 }; const byM = Array.from({ length: 12 }, (_, m) => ({ m, items: [], ratings: [], eng: 0, langN: 0 })); const byIdx = new Map(); let exactN = 0, approxN = 0; const yearsSet = new Set(); for (const it of items) { const s = (it.dateApprox ? it.dateLabel : (it.dDate || it.dateLabel)) || ""; let y = 0, mo = -1; let m = s.match(/^(\d{4})-(\d{2})-(\d{2})/); if (m) { y = +m[1]; mo = +m[2] - 1; } else if ((m = s.match(/(\d{1,2})\s+([A-Za-z]{3,9})\s+(\d{4})/))) { y = +m[3]; mo = MON[m[2].slice(0, 3).toLowerCase()]; } else if ((m = s.match(/\b([A-Za-z]{3,9})\s+(\d{4})\b/))) { y = +m[2]; mo = MON[m[1].slice(0, 3).toLowerCase()]; } if (!y || y < 2012 || mo == null || mo < 0 || mo > 11) continue; if (it.dateApprox) approxN++; else exactN++; yearsSet.add(y); const b = byM[mo]; b.items.push(it); if (it.f && it.f.rating) b.ratings.push(it.f.rating); const meta = metaOf(it.f); if (meta && meta.l) { b.langN++; if (meta.l === "English") b.eng++; } const ym = y * 12 + mo; if (!byIdx.has(ym)) byIdx.set(ym, []); byIdx.get(ym).push(it); } const total = exactN + approxN; if (total < 12) return ""; const mode = THEATRE.monthMode || "trips"; const vals = byM.map((b) => { if (mode === "rating") return b.ratings.length >= 2 ? avg(b.ratings) : 0; if (mode === "lang") return b.langN >= 2 ? Math.round((b.eng / b.langN) * 100) : 0; return b.items.length; }); const maxV = Math.max(mode === "rating" ? 5 : mode === "lang" ? 100 : 1, ...vals); const peakV = Math.max(...vals); const bars = byM.map((b, i) => { const v = vals[i]; const pct = v > 0 ? Math.max(10, Math.round((v / maxV) * 100)) : 4; const lbl = mode === "rating" ? (v ? `${v.toFixed(1)}★` : "—") : mode === "lang" ? (b.langN >= 2 ? `${v}%` : "—") : String(v); const isPeak = v > 0 && v === peakV; const sub = `${plural(b.items.length, "screening")}${b.ratings.length ? ` · ★ ${avg(b.ratings).toFixed(2)}` : ""}`; return b.items.length ? `<button class="th-mr-col${isPeak ? " is-peak" : ""}" type="button" ${dl(D.films(`${TH_MON_S[i]} cinema trips (all years)`, sub, b.items.map((x) => x.f), { sort: "given" }))} title="${TH_MON_S[i]}: ${sub}"><span class="th-mr-val">${lbl}</span><span class="th-mr-bar"><i style="height:${pct}%"></i></span><span class="th-mr-lbl">${TH_MON_S[i]}</span></button>` : `<div class="th-mr-col is-zero"><span class="th-mr-val">0</span><span class="th-mr-bar"><i style="height:4%"></i></span><span class="th-mr-lbl">${TH_MON_S[i]}</span></div>`; }).join(""); const sortedByN = byM.slice().sort((a, b) => b.items.length - a.items.length); const busiest = sortedByN[0]; const quietest = sortedByN.slice().reverse().find((x) => x.items.length >= 0); const bestRated = byM.filter((b) => b.ratings.length >= 3).sort((a, b) => avg(b.ratings) - avg(a.ratings) || b.ratings.length - a.ratings.length)[0]; const activeMonths = [...byIdx.keys()].sort((a, b) => a - b); let bestRun = { start: 0, end: 0, len: 0 }, curStart = activeMonths[0], curPrev = activeMonths[0]; for (let i = 1; i <= activeMonths.length; i++) { const cur = activeMonths[i]; if (cur === curPrev + 1) { curPrev = cur; continue; } const len = curPrev - curStart + 1; if (len > bestRun.len) bestRun = { start: curStart, end: curPrev, len }; curStart = cur; curPrev = cur; } const fmtYM = (idx) => `${TH_MON_S[idx % 12]} ${Math.floor(idx / 12)}`; const runFilms = []; for (let k = bestRun.start; k <= bestRun.end; k++) for (const it of (byIdx.get(k) || [])) runFilms.push(it.f); let maxGap = null, pandGap = null; for (let i = 1; i < activeMonths.length; i++) { const gap = activeMonths[i] - activeMonths[i - 1] - 1; if (gap <= 0) continue; const a = activeMonths[i - 1], b = activeMonths[i]; const isPandemic = a <= 2020 * 12 + 3 && b >= 2020 * 12 + 8; if (isPandemic) { if (!pandGap || gap > pandGap.gap) pandGap = { a, b, gap }; } else { if (!maxGap || gap > maxGap.gap) maxGap = { a, b, gap }; } } const yrsSorted = [...yearsSet].sort((a, b) => a - b); let shiftCard = ""; if (yrsSorted.length >= 6) { const mid = Math.floor(yrsSorted.length / 2); const eSet = new Set(yrsSorted.slice(0, mid)), lSet = new Set(yrsSorted.slice(mid)); const qNames = ["Jan–Mar", "Apr–Jun", "Jul–Sep", "Oct–Dec"]; const qCount = (ySet) => { const qs = [[], [], [], []]; for (const [ym, arr] of byIdx.entries()) { const y = Math.floor(ym / 12), mo = ym % 12; if (ySet.has(y)) qs[Math.floor(mo / 3)].push(...arr); } const tot = qs.reduce((s, a) => s + a.length, 0) || 1; const best = qs.map((arr, qi) => ({ qi, arr, pct: Math.round((arr.length / tot) * 100) })).sort((a, b) => b.arr.length - a.arr.length)[0]; return { best, tot }; }; const eQ = qCount(eSet), lQ = qCount(lSet); const eLbl = `${yrsSorted[0]}–${String(yrsSorted[mid - 1]).slice(2)}`, lLbl = `${yrsSorted[mid]}–${String(yrsSorted[yrsSorted.length - 1]).slice(2)}`; const shifted = eQ.best.qi !== lQ.best.qi; shiftCard = `<button class="th-ins-card ${shifted ? "is-warm" : "is-cool"}" type="button" ${dl(D.films(`${qNames[lQ.best.qi]} trips (${lLbl})`, `${lQ.best.arr.length} of ${lQ.tot} recent trips`, lQ.best.arr.map((x) => x.f), { sort: "given" }))}><span class="th-ins-k">Seasonal shift</span><strong class="th-ins-big">${shifted ? `${qNames[eQ.best.qi]} → ${qNames[lQ.best.qi]}` : `Steady ${qNames[lQ.best.qi]} peak`}</strong><span class="th-ins-txt">In ${eLbl}, your busiest quarter was ${qNames[eQ.best.qi]} (${eQ.best.pct}%); in ${lLbl}, it's ${qNames[lQ.best.qi]} (${lQ.best.pct}%).</span></button>`; } const cards = [ `<button class="th-ins-card is-warm" type="button" ${dl(D.films(`${TH_MON_S[busiest.m]} cinema trips`, plural(busiest.items.length, "screening"), busiest.items.map((x) => x.f), { sort: "given" }))}><span class="th-ins-k">Busiest vs quietest</span><strong class="th-ins-big">${TH_MON_S[busiest.m]} (${busiest.items.length}) · ${TH_MON_S[quietest.m]} (${quietest.items.length})</strong><span class="th-ins-txt">${TH_MON_S[busiest.m]} leads with ${Math.round((busiest.items.length / total) * 100)}% of all dated cinema trips, while ${TH_MON_S[quietest.m]} is your quietest month.</span></button>`, bestRated ? `<button class="th-ins-card is-up" type="button" ${dl(D.films(`${TH_MON_S[bestRated.m]} cinema trips`, `★ ${avg(bestRated.ratings).toFixed(2)} avg`, bestRated.items.map((x) => x.f), { sort: "rating" }))}><span class="th-ins-k">Highest-rated month</span><strong class="th-ins-big">${TH_MON_S[bestRated.m]} (★ ${avg(bestRated.ratings).toFixed(2)})</strong><span class="th-ins-txt">Your strongest calendar month for film quality across ${plural(bestRated.ratings.length, "rated screening")}.</span></button>` : "", bestRun.len >= 3 ? `<button class="th-ins-card is-cool" type="button" ${dl(D.films(`Longest streak: ${fmtYM(bestRun.start)}–${fmtYM(bestRun.end)}`, `${bestRun.len} straight months · ${plural(runFilms.length, "film")}`, runFilms, { sort: "given" }))}><span class="th-ins-k">Streaks &amp; dry spells</span><strong class="th-ins-big">${bestRun.len} straight months</strong><span class="th-ins-txt">Longest active run: ${fmtYM(bestRun.start)}–${fmtYM(bestRun.end)} (${plural(runFilms.length, "film")}).${maxGap ? ` Longest non-lockdown gap: ${maxGap.gap} mo (${fmtYM(maxGap.a)}–${fmtYM(maxGap.b)}).` : ""}${pandGap ? ` Pandemic pause: ${pandGap.gap} mo.` : ""}</span></button>` : "", shiftCard, ].filter(Boolean).join(""); const tabs = [["trips", "Trips"], ["rating", "Avg rating"], ["lang", "English %"]].map(([k, l]) => `<button class="th-btn-ghost th-sm${mode === k ? " is-on" : ""}" type="button" data-thmmode="${k}">${l}</button>`).join(""); const splitLbl = approxN ? `${exactN} exact · ${approxN} estimated` : `${exactN} exact dates`; return `<section class="th-st-sec"><div class="th-st-sh"><div><span class="th-st-kicker">Seasonality</span><h2>Monthly rhythm across the years</h2></div><span class="th-st-meta">${esc(splitLbl)} · tap any month</span></div><div class="th-st-card"><div class="th-st-h"><h3>Jan–Dec profile</h3><div class="th-mr-tabs">${tabs}</div></div><div class="th-mr-bars">${bars}</div></div>${cards ? `<div class="th-ins-grid th-mr-cards">${cards}</div>` : ""}</section>`; } function theatreSpotlightHtml(items) {
  const byDay = new Map();
  for (const it of items) {
    if (it.dateApprox) continue;
    const dk = (it.dDate || it.dateLabel || "").trim();
    if (!dk || /^\d{4}$/.test(dk)) continue;
    const norm = dk.toLowerCase();
    if (!byDay.has(norm)) byDay.set(norm, { label: dk, items: [] });
    byDay.get(norm).items.push(it);
  }
  const dbDays = [...byDay.values()].filter((g) => g.items.length >= 2).sort((a, b) => (b.items[0].pos || 0) - (a.items[0].pos || 0));
  const rwList = items.filter((i) => i.rewatch).sort((a, b) => (b.watchCount || 2) - (a.watchCount || 2) || (b.f.rating || 0) - (a.f.rating || 0));
  if (!dbDays.length && !rwList.length) return "";
  const dbCard = dbDays.length ? `<section class="th-st-card"><div class="th-st-h"><h3>Double-feature days</h3><span>${plural(dbDays.length, "day")}</span></div><div class="th-spot-list">${dbDays.slice(0, 8).map((g) => `<div class="th-dbday"><div class="th-dbdate">${esc(g.label)}</div><div class="th-dbpair">${g.items.map((it) => `<button class="th-dbitem" type="button" data-thjump="${esc(it.editKey)}"><span class="th-dbimg">${theatrePosterImg(it.f, it.title, it.releaseYear)}</span><span class="th-dbinfo"><b>${esc(it.title)}</b><small>${esc([it.venue ? it.venue.split(",")[0] : "", it.showtime || "", it.f.rating ? `★ ${it.f.rating}` : ""].filter(Boolean).join(" · "))}</small></span></button>`).join("")}</div></div>`).join("")}</div></section>` : "";
  const rwCard = rwList.length ? `<section class="th-st-card"><div class="th-st-h"><h3>Theatre rewatches</h3><span>${plural(rwList.length, "film")}</span></div><div class="th-spot-list">${rwList.slice(0, 10).map((it) => {
    const visits = (it.venues && it.venues.length ? it.venues : (it.venue ? [it.venue] : [])).map((v, idx) => {
      const st = (it.showtimes && it.showtimes[idx]) || "";
      return `${v.split(",")[0]}${st ? ` (${st})` : ""}`;
    }).join(" → ");
    return `<button class="th-rwrow" type="button" data-thjump="${esc(it.editKey)}"><span class="th-dbimg">${theatrePosterImg(it.f, it.title, it.releaseYear)}</span><span class="th-rwinfo"><b>${esc(it.title)} <i>${it.watchCount || 2}×</i></b><small>${esc(visits || it.dateLabel || "Multiple cinema visits")}</small></span>${it.f.rating ? `<span class="th-rwr">★ ${it.f.rating}</span>` : ""}</button>`;
  }).join("")}</div></section>` : "";
  return `<section class="th-st-sec"><div class="th-st-sh"><div><span class="th-st-kicker">Memories</span><h2>Double features &amp; rewatches</h2></div></div><div class="${dbCard && rwCard ? "th-st-grid2" : ""}">${dbCard}${rwCard}</div></section>`;
}
function theatreDownloadPng(canvas, filename) {
  try {
    const url = canvas.toDataURL("image/png");
    const old = document.getElementById("th-png-preview");
    if (old) old.remove();
    const isCol = /collage|wallpaper/i.test(filename || "");
    const isWrap = /wrapped/i.test(filename || "");
    const title = isCol ? "Poster Collage" : isWrap ? "Theatre Wrapped" : "Ticket Stub";
    const bg = document.createElement("div");
    bg.id = "th-png-preview";
    bg.style.cssText = "position:fixed;inset:0;z-index:9999;background:rgba(8,7,12,.86);backdrop-filter:blur(8px);display:flex;align-items:center;justify-content:center;padding:16px;";
    const box = document.createElement("div");
    box.setAttribute("role", "dialog");
    box.setAttribute("aria-modal", "true");
    box.setAttribute("aria-label", title);
    box.style.cssText = "background:#14121a;border:1px solid rgba(232,193,112,.35);border-radius:16px;padding:16px;max-width:min(94vw,860px);max-height:92vh;display:flex;flex-direction:column;gap:12px;box-shadow:0 24px 64px rgba(0,0,0,.65);";
    box.innerHTML = `<div style="display:flex;align-items:center;justify-content:space-between;gap:12px;"><b style="font:650 16px/1.2 Georgia,serif;color:#f7f4ec;">${esc(title)}</b><button type="button" data-thpng-close aria-label="Close" style="background:none;border:0;color:#c9c3b8;font-size:24px;line-height:1;cursor:pointer;padding:2px 6px;">×</button></div><div style="overflow:auto;display:flex;justify-content:center;"><img src="${url}" alt="${esc(title)}" style="max-width:100%;max-height:74vh;width:auto;height:auto;border-radius:10px;display:block;border:1px solid rgba(255,255,255,.1);"></div><div style="display:flex;align-items:center;justify-content:flex-end;gap:8px;"><a href="${url}" download="${esc(filename)}" class="th-btn-save" style="text-decoration:none;display:inline-flex;align-items:center;">Download PNG</a><button type="button" class="th-btn-ghost" data-thpng-close>Close</button></div>`;
    const close = () => { bg.remove(); document.removeEventListener("keydown", onKey); };
    const onKey = (ev) => { if (ev.key === "Escape") close(); };
    bg.addEventListener("click", (ev) => { if (ev.target === bg || (ev.target.closest && ev.target.closest("[data-thpng-close]"))) close(); });
    document.addEventListener("keydown", onKey);
    bg.appendChild(box);
    document.body.appendChild(bg);
  } catch (_) {}
}
function theatreDownloadStub(it) {
  const W = 960, H = 500, cv = document.createElement("canvas");
  cv.width = W; cv.height = H;
  const g = cv.getContext("2d");
  if (!g) return;
  g.fillStyle = "#0e0d12"; g.fillRect(0, 0, W, H);
  const gr = g.createLinearGradient(0, 0, W, H);
  gr.addColorStop(0, "#1a1722"); gr.addColorStop(1, "#100f14");
  g.fillStyle = gr; g.fillRect(24, 24, W - 48, H - 48);
  g.strokeStyle = "rgba(232,193,112,0.55)"; g.lineWidth = 2;
  g.strokeRect(24, 24, W - 48, H - 48);
  const sx = 670;
  g.save(); g.setLineDash([7, 7]); g.strokeStyle = "rgba(232,193,112,0.38)"; g.lineWidth = 2;
  g.beginPath(); g.moveTo(sx, 36); g.lineTo(sx, H - 36); g.stroke(); g.restore();
  g.fillStyle = "#0e0d12";
  for (const cy of [24, H - 24]) { g.beginPath(); g.arc(sx, cy, 18, 0, Math.PI * 2); g.fill(); }
  g.fillStyle = "#e8c170"; g.font = "600 15px system-ui, -apple-system, sans-serif";
  g.fillText(`ADMIT ONE · SCREENING #${String(it.pos).padStart(3, "0")}`, 58, 72);
  g.fillStyle = "#f7f4ec"; g.font = "700 40px Georgia, serif";
  const titleStr = it.title.length > 26 ? it.title.slice(0, 25) + "…" : it.title;
  g.fillText(titleStr, 58, 128);
  const subParts = [it.releaseYear ? String(it.releaseYear) : "", it.f && it.f.rating ? `★ ${it.f.rating}` : "", it.imax ? "IMAX" : "", it.doubleBill ? "DOUBLE BILL" : "", it.rewatch ? `${it.watchCount || 2}× REWATCH` : ""].filter(Boolean);
  g.fillStyle = "#e8c170"; g.font = "600 18px system-ui, -apple-system, sans-serif";
  g.fillText(subParts.join("  ·  "), 58, 166);
  const rows = [
    ["CINEMA", (it.venues && it.venues.length ? it.venues.join(" / ") : it.venue) || "—"],
    ["DATE & SLOT", [it.dateLabel, (it.showtimes && it.showtimes.length ? it.showtimes.join(" / ") : it.showtime)].filter(Boolean).join(" · ") || "—"],
    ["WITH", it.people && it.people.length ? it.people.join(", ") : "—"],
    ["TICKET", it.price || "—"],
  ];
  let y = 222;
  for (const [k, v] of rows) {
    g.fillStyle = "rgba(247,244,236,0.52)"; g.font = "600 12px system-ui, sans-serif";
    g.fillText(k, 58, y);
    g.fillStyle = "#f7f4ec"; g.font = "500 20px system-ui, sans-serif";
    const vv = String(v).length > 42 ? String(v).slice(0, 41) + "…" : String(v);
    g.fillText(vv, 58, y + 26);
    y += 62;
  }
  g.fillStyle = "#e8c170"; g.font = "700 14px system-ui, sans-serif";
  g.fillText("CREDITS ROLL", sx + 34, 82);
  g.fillStyle = "rgba(247,244,236,0.65)"; g.font = "500 13px system-ui, sans-serif";
  g.fillText("THEATRE ARCHIVE", sx + 34, 104);
  g.fillStyle = "#f7f4ec"; g.font = "700 44px Georgia, serif";
  g.fillText(it.year ? String(it.year) : (it.releaseYear ? String(it.releaseYear) : "★"), sx + 34, 190);
  if (it.city) {
    g.fillStyle = "#e8c170"; g.font = "600 18px system-ui, sans-serif";
    g.fillText(it.city.toUpperCase(), sx + 34, 232);
  }
  if (it.imax) {
    g.strokeStyle = "#e8c170"; g.lineWidth = 2; g.strokeRect(sx + 34, 260, 96, 36);
    g.fillStyle = "#e8c170"; g.font = "800 18px system-ui, sans-serif"; g.fillText("IMAX", sx + 56, 285);
  }
  g.fillStyle = "rgba(247,244,236,0.75)";
  for (let i = 0; i < 34; i++) {
    const bw = (i * 7 + it.pos) % 3 === 0 ? 4 : 2;
    g.fillRect(sx + 34 + i * 6, 370, bw, 68);
  }
  const slug = String(it.title || "ticket").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  theatreDownloadPng(cv, `${slug}-ticket-stub.png`);
}
function theatreDownloadWrapped(items, yrKey) {
  const sub = yrKey && yrKey !== "all" ? items.filter((i) => String(i.year || "") === String(yrKey)) : items;
  if (!sub.length) return;
  const W = 1080, H = 1350, cv = document.createElement("canvas");
  cv.width = W; cv.height = H;
  const g = cv.getContext("2d");
  if (!g) return;
  const bg = g.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, "#121018"); bg.addColorStop(0.55, "#191521"); bg.addColorStop(1, "#0d0c11");
  g.fillStyle = bg; g.fillRect(0, 0, W, H);
  g.strokeStyle = "rgba(232,193,112,0.45)"; g.lineWidth = 3; g.strokeRect(36, 36, W - 72, H - 72);
  const rated = sub.filter((i) => i.f && i.f.rating);
  const avgRVal = rated.length ? avg(rated.map((i) => i.f.rating)) : null;
  let mins = 0, eng = 0, langN = 0;
  const vMap = new Map(), pMap = new Map(), gMap = new Map();
  for (const it of sub) {
    const m = metaOf(it.f);
    if (m && m.r) mins += m.r;
    if (m && m.l) { langN++; if (m.l === "English") eng++; }
    for (const gr of (m && m.g) || []) gMap.set(gr, (gMap.get(gr) || 0) + 1);
    for (const v of (it.venues || [])) vMap.set(v, (vMap.get(v) || 0) + 1);
    for (const p of (it.people || [])) if (p !== "Solo") pMap.set(p, (pMap.get(p) || 0) + 1);
  }
  const topV = [...vMap.entries()].sort((a, b) => b[1] - a[1])[0];
  const topP = [...pMap.entries()].sort((a, b) => b[1] - a[1])[0];
  const topG = [...gMap.entries()].sort((a, b) => b[1] - a[1])[0];
  const imaxN = sub.filter((i) => i.imax).length;
  const topFilms = rated.slice().sort((a, b) => b.f.rating - a.f.rating || b.pos - a.pos).slice(0, 4);
  g.fillStyle = "#e8c170"; g.font = "700 22px system-ui, sans-serif";
  g.fillText("CREDITS ROLL · THEATRE WRAPPED", 84, 114);
  g.fillStyle = "#f7f4ec"; g.font = "700 84px Georgia, serif";
  g.fillText(yrKey === "all" ? "All-Time Archive" : String(yrKey), 84, 212);
  g.fillStyle = "rgba(247,244,236,0.6)"; g.font = "400 26px system-ui, sans-serif";
  g.fillText(`${sub.length} big-screen trips · ${Math.round(mins / 60)} hours in the dark`, 84, 260);
  const box = (x, y, w, h, k, v, s) => {
    g.fillStyle = "rgba(255,255,255,0.045)"; g.fillRect(x, y, w, h);
    g.strokeStyle = "rgba(255,255,255,0.12)"; g.lineWidth = 1.5; g.strokeRect(x, y, w, h);
    g.fillStyle = "#e8c170"; g.font = "600 17px system-ui, sans-serif"; g.fillText(k.toUpperCase(), x + 28, y + 42);
    g.fillStyle = "#f7f4ec"; g.font = "700 42px Georgia, serif";
    const vs = String(v).length > 18 ? String(v).slice(0, 17) + "…" : String(v);
    g.fillText(vs, x + 28, y + 98);
    if (s) { g.fillStyle = "rgba(247,244,236,0.62)"; g.font = "400 19px system-ui, sans-serif"; g.fillText(s, x + 28, y + 132); }
  };
  box(84, 310, 440, 160, "Screenings", String(sub.length), imaxN ? `${imaxN} in IMAX` : `${vMap.size} cinemas visited`);
  box(556, 310, 440, 160, "Average rating", avgRVal ? `★ ${avgRVal.toFixed(2)}` : "—", `${rated.length} rated films`);
  box(84, 496, 440, 160, "Home cinema", topV ? topV[0].split(",")[0] : "—", topV ? `${topV[1]} visits` : "");
  box(556, 496, 440, 160, "Top companion", topP ? topP[0] : "Solo", topP ? `${topP[1]} trips together` : "");
  box(84, 682, 440, 160, "Signature genre", topG ? topG[0] : "—", topG ? `${topG[1]} screenings` : "");
  box(556, 682, 440, 160, "English share", langN ? `${Math.round((eng / langN) * 100)}%` : "—", langN ? `${eng} of ${langN} films` : "");
  g.fillStyle = "#e8c170"; g.font = "700 20px system-ui, sans-serif";
  g.fillText("HIGHEST-RATED BIG-SCREEN MEMORIES", 84, 916);
  let fy = 970;
  for (let i = 0; i < topFilms.length; i++) {
    const it = topFilms[i];
    g.fillStyle = "#f7f4ec"; g.font = "600 30px Georgia, serif";
    const t = it.title.length > 34 ? it.title.slice(0, 33) + "…" : it.title;
    g.fillText(`${i + 1}. ${t}`, 84, fy);
    g.fillStyle = "#e8c170"; g.font = "700 26px system-ui, sans-serif";
    g.fillText(`★ ${it.f.rating}`, 910, fy);
    fy += 66;
  }
  g.fillStyle = "rgba(247,244,236,0.42)"; g.font = "500 18px system-ui, sans-serif";
  g.fillText("Generated from Credits Roll · Personal Theatre Archive", 84, 1276);
  theatreDownloadPng(cv, `theatre-wrapped-${yrKey || "all"}.png`);
}
function theatreBuildCsv(items){const escCsv=(v)=>{const s=String(v==null?"":v);return (s.includes(",")||s.includes('"')||s.includes(String.fromCharCode(10))||s.includes(String.fromCharCode(13)))?'"'+s.replace(/"/g,'""')+'"':s;};const head=["Pos","Title","ReleaseYear","WatchDate","Venue","City","Showtime","Companions","Price","Rating","IMAX","DoubleBill","Rewatch","ReRelease","HindiDub","Note"];const rows=(items||[]).slice().sort((a,b)=>a.pos-b.pos).map((it)=>[it.pos,it.title,it.releaseYear||"",it.dateLabel||"",(it.venues&&it.venues.length?it.venues.join(" ; "):it.venue)||"",(it.cities&&it.cities.length?it.cities.join(" ; "):it.city)||"",(it.showtimes&&it.showtimes.length?it.showtimes.join(" ; "):it.showtime)||"",(it.people||[]).join(", "),it.price||"",(it.f&&it.f.rating)||"",it.imax?"Yes":"",it.doubleBill?"Yes":"",it.rewatch?(it.watchCount>2?`${it.watchCount}x`:"Yes"):"",it.rerelease?"Yes":"",it.hindiDub?"Yes":"",it.note||""].map(escCsv).join(","));return "\uFEFF"+[head.join(","),...rows].join(String.fromCharCode(13,10));} function theatreExportCsv(items){const blob=new Blob([theatreBuildCsv(items)],{type:"text/csv;charset=utf-8"}),url=URL.createObjectURL(blob),a=document.createElement("a");a.href=url;a.download=`theatre-archive-${new Date().toISOString().slice(0,10)}.csv`;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1500);} const TH_DRIVE_LS="cr_th_drive_v1",TH_DRIVE_DAYS=90; let THEATRE_DRIVE_CHECKED=false; function theatreDriveCfg(){try{return JSON.parse(localStorage.getItem(TH_DRIVE_LS)||"null")||{url:"",lastAt:0};}catch(_){return {url:"",lastAt:0};}} function theatreSaveDriveCfg(cfg){try{localStorage.setItem(TH_DRIVE_LS,JSON.stringify(cfg));}catch(_){}} function theatreBuildFullDiaryCsv(lib){const escCsv=(v)=>{const s=String(v==null?"":v);return (s.includes(",")||s.includes('"')||s.includes(String.fromCharCode(10))||s.includes(String.fromCharCode(13)))?'"'+s.replace(/"/g,'""')+'"':s;};const revByED=new Map(),revByF=new Map();for(const r of ((lib&&lib.reviews)||[])){if(!r||!r.film)continue;const k=r.film.key;if(r.date&&!revByED.has(k+"|"+r.date))revByED.set(k+"|"+r.date,r);if(!revByF.has(k))revByF.set(k,r);}const head=["WatchedDate","Title","Year","Rating","Liked","Rewatch","Tags","Review"],rows=[],seenF=new Set();const entries=((lib&&lib.entries)||[]).slice().sort((a,b)=>String(b.date||"").localeCompare(String(a.date||""))||(b.order||0)-(a.order||0));for(const e of entries){if(!e||!e.film)continue;const f=e.film;seenF.add(f.key);const rv=revByED.get(f.key+"|"+(e.date||""))||(e.review?revByF.get(f.key):null);rows.push([e.date||"",f.name||"",f.year||"",e.rating!=null?e.rating:(f.rating!=null?f.rating:""),f.liked?"Yes":"",e.rewatch?"Yes":"",(rv&&rv.tags)||"",(rv&&rv.text)||""].map(escCsv).join(","));}for(const f of ((lib&&lib.films)||[])){if(!f||seenF.has(f.key))continue;const rv=revByF.get(f.key);rows.push(["",f.name||"",f.year||"",f.rating!=null?f.rating:"",f.liked?"Yes":"","",(rv&&rv.tags)||"",(rv&&rv.text)||""].map(escCsv).join(","));}return {csv:String.fromCharCode(65279)+[head.join(","),...rows].join(String.fromCharCode(13,10)),count:rows.length};} async function theatrePushDriveCsv(items,silent){const cfg=theatreDriveCfg();if(!cfg.url)return false;const withFile=(u,n)=>u+(u.includes("?")?"&":"?")+"file="+encodeURIComponent(n);try{await fetch(withFile(cfg.url,"Credits-Roll-Theatre-Archive.csv"),{method:"POST",mode:"no-cors",headers:{"Content-Type":"text/plain;charset=utf-8"},body:theatreBuildCsv(items)});const lib=typeof theatreCurrentLib==="function"?theatreCurrentLib():null;let diaryN=0;if(lib&&((lib.entries&&lib.entries.length)||(lib.films&&lib.films.length))){const d=theatreBuildFullDiaryCsv(lib);diaryN=d.count;await fetch(withFile(cfg.url,"Credits-Roll-Full-Diary.csv"),{method:"POST",mode:"no-cors",headers:{"Content-Type":"text/plain;charset=utf-8"},body:d.csv});}cfg.lastAt=Date.now();theatreSaveDriveCfg(cfg);if(!silent){THEATRE.driveMsg=diaryN?`Backed up ${items.length} theatre screenings & ${diaryN} diary rows to Drive just now.`:`Backed up ${items.length} screenings to Drive just now.`;theatreRedraw();}return true;}catch(_){if(!silent){THEATRE.driveMsg="Could not reach your Drive backup link. Check the URL and try again.";theatreRedraw();}return false;}} function theatreMaybeAutoBackup(items,editable){if(!editable||THEATRE_DRIVE_CHECKED||!items||!items.length)return;THEATRE_DRIVE_CHECKED=true;const cfg=theatreDriveCfg();if(cfg.url&&Date.now()-(cfg.lastAt||0)>=TH_DRIVE_DAYS*86400000)theatrePushDriveCsv(items,true);} function theatreDriveModalHtml(){const cfg=theatreDriveCfg(),fmtDt=(ms)=>{const d=new Date(ms);return `${d.getDate()} ${TH_MON_S[d.getMonth()]} ${d.getFullYear()}`;};let status="Not connected yet.";if(cfg.url&&cfg.lastAt){const nextMs=cfg.lastAt+TH_DRIVE_DAYS*86400000,daysLeft=Math.max(0,Math.ceil((nextMs-Date.now())/86400000));status=`Last backup: ${fmtDt(cfg.lastAt)} · Next auto-backup in ${daysLeft} ${daysLeft===1?"day":"days"} (${fmtDt(nextMs)}).`;}else if(cfg.url)status="Connected · waiting for first backup.";return `<div class="th-modal-bg" data-thclosebg><div class="th-modal" role="dialog" aria-modal="true" aria-label="Google Drive auto-backup"><button class="th-mclose" type="button" data-thclose aria-label="Close">×</button><form class="th-form" data-thdriveform><div class="th-fhead"><b>Google Drive auto-backup</b></div><p style="font-size:12px;color:var(--muted);margin:0 0 10px;">Overwrites <b>Credits-Roll-Theatre-Archive.csv</b> and <b>Credits-Roll-Full-Diary.csv</b> in your Drive automatically every 90 days when you open the site.</p><p style="font-size:12px;margin:0 0 12px;">${esc(status)}</p>${THEATRE.driveMsg?`<p style="font-size:12px;color:var(--gold-ink,#e8c170);margin:0 0 10px;">${esc(THEATRE.driveMsg)}</p>`:""}<label class="th-field"><span>Google Apps Script Web App URL</span><input name="url" type="url" value="${esc(cfg.url)}" placeholder="Paste your Apps Script Web App URL…" required></label><div class="th-factions" style="margin-top:12px;"><button class="th-btn-save" type="submit">Save &amp; back up now</button>${cfg.url?`<button class="th-btn-ghost th-danger" type="button" data-thdrive-clear>Disconnect</button>`:""}<button class="th-btn-ghost" type="button" data-thclose>Done</button></div></form></div></div>`;} function theatreFindDupes(items){const vMap=new Map(),pMap=new Map();for(const it of (items||[])){for(const v of (it.venues&&it.venues.length?it.venues:(it.venue?[it.venue]:[])))if(v)vMap.set(v,(vMap.get(v)||0)+1);for(const p of (it.people||[]))if(p&&p!=="Solo")pMap.set(p,(pMap.get(p)||0)+1);}const norm=(s)=>String(s||"").toLowerCase().replace(/[^a-z0-9]/g,"");const lev=(a,b)=>{if(a===b)return 0;if(!a.length)return b.length;if(!b.length)return a.length;if(Math.abs(a.length-b.length)>3)return 99;const dp=Array.from({length:a.length+1},(_,i)=>Array.from({length:b.length+1},(_,j)=>i===0?j:j===0?i:0));for(let i=1;i<=a.length;i++)for(let j=1;j<=b.length;j++){const c=a[i-1]===b[j-1]?0:1;dp[i][j]=Math.min(dp[i-1][j]+1,dp[i][j-1]+1,dp[i-1][j-1]+c);if(i>1&&j>1&&a[i-1]===b[j-2]&&a[i-2]===b[j-1])dp[i][j]=Math.min(dp[i][j],dp[i-2][j-2]+1);}return dp[a.length][b.length];};const scan=(map,isV)=>{const arr=[...map.entries()].sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0])),out=[],seen=new Set();for(let i=0;i<arr.length;i++)for(let j=i+1;j<arr.length;j++){const [a,ca]=arr[i],[b,cb]=arr[j];if(seen.has(b))continue;const na=norm(a),nb=norm(b);if(!na||!nb)continue;const minL=Math.min(na.length,nb.length),maxL=Math.max(na.length,nb.length);let hit=false;if(na===nb)hit=true;else if(minL>=4&&lev(na,nb)<=(minL>=7?2:1))hit=true;else if(isV){const ha=norm(a.split(",")[0]),hb=norm(b.split(",")[0]);if(ha.length>=4&&hb.length>=4&&(ha===hb||lev(ha,hb)<=1))hit=true;else if(minL>=5&&(na.includes(nb)||nb.includes(na))&&minL/maxL>=0.55)hit=true;}else{const wa=a.trim().toLowerCase().split(/\s+/)[0],wb=b.trim().toLowerCase().split(/\s+/)[0];if(wa.length>=4&&wa===wb&&a.toLowerCase()!==b.toLowerCase())hit=true;}if(hit){seen.add(b);out.push({from:b,fromCount:cb,to:a,toCount:ca});}}return {pairs:out,all:arr};};return {venues:scan(vMap,true),people:scan(pMap,false)};} function theatreCleanModalHtml(items){const {venues,people}=theatreFindDupes(items),rp=(kind,pairs)=>pairs.map((p)=>`<div style="display:flex;align-items:center;justify-content:space-between;gap:10px;padding:8px 10px;border:1px solid var(--line);border-radius:8px;margin-bottom:6px;flex-wrap:wrap;"><span style="font-size:13px;"><b>${esc(p.from)}</b> <small style="color:var(--muted);">(${p.fromCount})</small> → <b>${esc(p.to)}</b> <small style="color:var(--muted);">(${p.toCount})</small></span><button class="th-btn-save th-sm" type="button" data-thclean-merge="${kind}" data-from="${esc(p.from)}" data-to="${esc(p.to)}">Merge</button></div>`).join(""),vOpts=venues.all.map(([n,c])=>`<option value="${esc(n)}">${esc(n)} (${c})</option>`).join(""),pOpts=people.all.map(([n,c])=>`<option value="${esc(n)}">${esc(n)} (${c})</option>`).join(""),autoBlock=(venues.pairs.length+people.pairs.length)?`${venues.pairs.length?`<div style="margin-bottom:12px;"><div style="font-size:11px;text-transform:uppercase;letter-spacing:.08em;color:var(--muted);margin-bottom:6px;">Similar cinemas</div>${rp("venue",venues.pairs)}</div>`:""}${people.pairs.length?`<div style="margin-bottom:12px;"><div style="font-size:11px;text-transform:uppercase;letter-spacing:.08em;color:var(--muted);margin-bottom:6px;">Similar companions</div>${rp("person",people.pairs)}</div>`:""}`:`<p class="th-mempty" style="margin:6px 0 14px;">All clean — no near-duplicate cinema or companion names detected.</p>`,mrow=(k,l,o)=>o?`<div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;margin-bottom:8px;"><select class="th-sel" data-thclean-from="${k}" aria-label="Rename ${l}"><option value="">Merge ${l}…</option>${o}</select><span style="color:var(--muted);font-size:12px;">into</span><select class="th-sel" data-thclean-to="${k}" aria-label="Target ${l}"><option value="">Keep this name…</option>${o}</select><button class="th-btn-ghost th-sm" type="button" data-thclean-manual="${k}">Merge</button></div>`:"";return `<div class="th-modal-bg" data-thclosebg><div class="th-modal" role="dialog" aria-modal="true" aria-label="Clean cinema and companion names"><button class="th-mclose" type="button" data-thclose aria-label="Close">×</button><div class="th-fhead"><b>Clean cinema &amp; companion names</b></div><p style="font-size:12px;color:var(--muted);margin:0 0 12px;">Merge spelling variants across every matching screening in one tap.</p>${autoBlock}<div style="padding-top:10px;border-top:1px solid var(--line);"><div style="font-size:11px;text-transform:uppercase;letter-spacing:.08em;color:var(--muted);margin-bottom:6px;">Manual merge</div>${mrow("venue","cinema",vOpts)}${mrow("person","companion",pOpts)}</div><div class="th-factions" style="margin-top:10px;"><button class="th-btn-ghost" type="button" data-thclose>Done</button></div></div></div>`;} function theatreMergeName(items,kind,fromVal,toVal){if(!fromVal||!toVal||fromVal===toVal)return 0;const now=new Date().toISOString(),u=theatreUser(),recs=[];for(const it of (items||[])){if(kind==="venue"){const vs=it.venues&&it.venues.length?it.venues:(it.venue?[it.venue]:[]);if(!vs.includes(fromVal))continue;const nextVs=[...new Set(vs.map((v)=>v===fromVal?toVal:v))],nextCs=[...new Set([...nextVs.map(extractCity),...(it.cities||[])].filter(Boolean))];recs.push({id:it.editId||theatreId(it.editKey),kind:"theatre",user:u,k:it.added?(it.f.key||filmKey(it.title,it.releaseYear)):it.editKey,added:!!it.added,hidden:false,title:it.title,year:it.releaseYear,date:it.dateLabel,venue:nextVs.join(" ; "),city:nextCs.join(" ; "),people:(it.people||[]).join(", "),showtime:(it.showtimes||[]).join(" ; "),price:it.price,doubleBill:it.doubleBill,imax:it.imax,rerelease:it.rerelease,hindiDub:it.hindiDub,rewatch:it.rewatch,watchCount:it.watchCount||(it.rewatch?2:1),note:it.note,at:now});}else if(kind==="person"){const ps=it.people||[];if(!ps.includes(fromVal))continue;const nextPs=[...new Set(ps.map((p)=>p===fromVal?toVal:p))];recs.push({id:it.editId||theatreId(it.editKey),kind:"theatre",user:u,k:it.added?(it.f.key||filmKey(it.title,it.releaseYear)):it.editKey,added:!!it.added,hidden:false,title:it.title,year:it.releaseYear,date:it.dateLabel,venue:(it.venues&&it.venues.length?it.venues:(it.venue?[it.venue]:[])).join(" ; "),city:(it.cities||[]).join(" ; "),people:nextPs.join(", "),showtime:(it.showtimes||[]).join(" ; "),price:it.price,doubleBill:it.doubleBill,imax:it.imax,rerelease:it.rerelease,hindiDub:it.hindiDub,rewatch:it.rewatch,watchCount:it.watchCount||(it.rewatch?2:1),note:it.note,at:now});}}if(recs.length)theatreSaveMany(recs);return recs.length;} function theatreModalHtml(items, editable) { if (editable && THEATRE.driveModal) return theatreDriveModalHtml(); if (editable && THEATRE.cleanModal) return theatreCleanModalHtml(items);
  if (editable && THEATRE.edit === "__new__") {
    return `<div class="th-modal-bg" data-thclosebg><div class="th-modal" role="dialog" aria-modal="true" aria-label="Add theatre screening"><button class="th-mclose" type="button" data-thclose aria-label="Close">×</button>${theatreEditFormHtml(null, items)}</div></div>`;
  }
  if (THEATRE.venueModal) return theatreVenueModalHtml(THEATRE.venueModal, items); if (THEATRE.buddy) return theatreBuddyModalHtml(THEATRE.buddy, items); if (!THEATRE.open) return "";
  const it = items.find((x) => x.editKey === THEATRE.open);
  if (!it) return "";
  if (editable && THEATRE.edit === it.editKey) {
    return `<div class="th-modal-bg" data-thclosebg><div class="th-modal" role="dialog" aria-modal="true" aria-label="Edit ${esc(it.title)}"><button class="th-mclose" type="button" data-thclose aria-label="Close">×</button>${theatreEditFormHtml(it, items)}</div></div>`;
  }
  const f = it.f;
  const vList = it.venues && it.venues.length ? it.venues : (it.venue ? [it.venue] : []);
  const vJoined = vList.join(" · ");
  const rows = [
    it.dateLabel ? ["Date", it.dateLabel] : null,
    vList.length ? [vList.length > 1 ? "Cinemas" : "Cinema", vList.map((vn) => `<button class="th-blink" type="button" data-thvenue="${esc(vn)}">${esc(vn)}</button>`).join(" · "), true] : null,
    (() => { const cs = it.cities && it.cities.length ? it.cities : (it.city ? [it.city] : []); const cJ = cs.join(" · "); return cs.length && (cs.length > 1 || !vJoined || !vJoined.toLowerCase().includes(cs[0].toLowerCase())) ? [cs.length > 1 ? "Cities" : "City", cJ] : null; })(),
    (() => { const ss = it.showtimes && it.showtimes.length ? it.showtimes : (it.showtime ? [it.showtime] : []); return ss.length ? [ss.length > 1 ? "Showtimes" : "Showtime", ss.join(" · ")] : null; })(),
    it.people.length ? ["With", it.people.map((p) => p === "Solo" ? "Solo" : `<button class="th-blink" type="button" data-thbuddy="${esc(p)}">${esc(p)}</button>`).join(", "), true] : null,
    it.price ? ["Ticket price", it.price] : null,
  ].filter(Boolean);
  const badges = [
    it.imax ? `<span class="th-badge">IMAX</span>` : "",
    it.doubleBill ? `<span class="th-badge">Double bill</span>` : "",
    it.rewatch ? `<span class="th-badge">${it.watchCount > 2 ? `${it.watchCount}× in theatre` : "Theatre rewatch"}</span>` : "",
    it.rerelease ? `<span class="th-badge">Re-release</span>` : "",
    it.hindiDub ? `<span class="th-badge">Hindi dubbed</span>` : "",
  ].filter(Boolean).join("");
  return `<div class="th-modal-bg" data-thclosebg><div class="th-modal" role="dialog" aria-modal="true" aria-label="${esc(it.title)}"><button class="th-mclose" type="button" data-thclose aria-label="Close">×</button><div class="th-mgrid"><div class="th-mart">${theatrePosterImg(f, it.title, it.releaseYear)}</div><div class="th-mbody"><div class="th-mnum">Screening #${String(it.pos).padStart(3, "0")}</div><h3 class="th-mtitle">${esc(it.title)} ${it.releaseYear ? `<small>${it.releaseYear}</small>` : ""}</h3>${f.rating || f.liked ? `<div class="th-mrate">${f.rating ? `<span class="stars">${stars(f.rating)}</span>` : ""}${f.liked ? `<span class="heart">♥</span>` : ""}</div>` : ""}${badges ? `<div class="th-chips">${badges}</div>` : ""}${rows.length ? `<dl class="th-mdetails">${rows.map(([k, v, raw]) => `<div><dt>${esc(k)}</dt><dd>${raw ? v : esc(v)}</dd></div>`).join("")}</dl>` : `<p class="th-mempty">No booking details added yet.</p>`}${it.note ? `<p class="th-mnote">${esc(it.note)}</p>` : ""}<div class="th-mactions"><button class="th-btn-save" type="button" data-thclose ${dl(D.film(f))}>Open film page</button>${editable ? `<button class="th-btn-ghost" type="button" data-thedit="${esc(it.editKey)}">Edit details</button>` : ""}<button class="th-btn-ghost" type="button" data-thstub="${esc(it.editKey)}">Ticket stub</button></div></div></div></div></div>`;
}
const TH_MISS_META = [
  ["venue", "Cinema", `<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="3" width="12" height="8.5" rx="1.5"/><path d="M5.5 14h5M8 11.5V14"/></svg>`],
  ["city", "City", `<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M8 14s4.5-4.1 4.5-7.5a4.5 4.5 0 1 0-9 0C3.5 9.9 8 14 8 14z"/><circle cx="8" cy="6.5" r="1.4"/></svg>`],
  ["date", "Date", `<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><rect x="2.2" y="3.2" width="11.6" height="10.6" rx="1.5"/><path d="M5.2 2v2.4M10.8 2v2.4M2.2 6.5h11.6"/></svg>`],
  ["showtime", "Showtime", `<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="8" cy="8" r="5.6"/><path d="M8 5v3.2l2.1 1.4"/></svg>`],
  ["people", "Companions", `<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="8" cy="5.5" r="2.4"/><path d="M3.2 13.5a4.8 4.8 0 0 1 9.6 0"/></svg>`],
  ["price", "Price", `<span class="th-mico-rs">₹</span>`],
];
function theatreMissingFields(it) {
  const out = [];
  if (!(it.venues && it.venues.length)) out.push("venue");
  if (!(it.cities && it.cities.length)) out.push("city");
  if (!it.dateLabel && !it.year) out.push("date");
  if (!(it.showtimes && it.showtimes.length)) out.push("showtime");
  if (!(it.people && it.people.length)) out.push("people");
  if (!it.hasPrice) out.push("price");
  return out;
}
function theatreMissingIconsHtml(it, hasRate) {
  const miss = theatreMissingFields(it);
  if (!miss.length) return "";
  const byK = new Map(TH_MISS_META.map((x) => [x[0], x]));
  const tip = `Missing: ${miss.map((k) => byK.get(k)[1]).join(", ")}`;
  return `<span class="th-pmiss${hasRate ? "" : " is-bot"}" title="${esc(tip)}" aria-label="${esc(tip)}">${miss.map((k) => { const x = byK.get(k); return `<i class="th-mico" title="Missing ${x[1]}" aria-hidden="true">${x[2]}</i>`; }).join("")}</span>`;
}
function theatreMissingLegendHtml(list) {
  const nMiss = list.filter((it) => theatreMissingFields(it).length > 0).length;
  return `<div class="th-miss-bar"><span class="th-miss-ttl">Missing (${nMiss}/${list.length})</span><span class="th-miss-keys">${TH_MISS_META.map(([, lbl, ico]) => `<span class="th-miss-key"><i class="th-mico" aria-hidden="true">${ico}</i>${lbl}</span>`).join("")}</span><button class="th-btn-ghost th-sm" type="button" data-thmissing-toggle>Hide</button></div>`;
}
function theatreCardsHtml(list, total, isMobile, allItems) {
  const editable = typeof canLog === "function" && canLog();
  const selMode = editable && THEATRE.selectMode;
  const active = !!(THEATRE.q.trim() || THEATRE.year || THEATRE.venue || THEATRE.person || THEATRE.showtime || THEATRE.tag !== "all");
  const count = active ? `<p class="th-count" id="theatre-count">Showing ${fmtN(list.length)} of ${plural(total, "screening")} · <button class="th-reset" type="button" data-thclear>Reset</button></p>` : "";
  const modal = theatreModalHtml(allItems || list, editable);
  if (!list.length) return count + `<div class="empty">No theatre screenings match these filters. <button class="linkish" type="button" data-thclear>Reset filters</button></div>` + modal;
  const cardsArr = list.map((it) => {
    const f = it.f;
    const isSel = selMode && THEATRE.selected.has(it.editKey);
    const tag = it.imax ? "IMAX" : it.rewatch ? `${it.watchCount || 2}×` : it.doubleBill ? "DB" : it.hindiDub ? "DUB" : "";
    const vBase = it.venue ? it.venue.split(",")[0] : "";
    const meta = vBase ? (it.venues && it.venues.length > 1 ? `${vBase} +${it.venues.length - 1}` : vBase) : (it.city || it.dateLabel || (it.releaseYear ? String(it.releaseYear) : ""));
    const missHtml = editable && THEATRE.showMissing ? theatreMissingIconsHtml(it, !!(f.rating || f.liked)) : "";
    return `<button class="th-poster${selMode ? " is-pick" : ""}${isSel ? " is-sel" : ""}" type="button" data-thopen="${esc(it.editKey)}" aria-pressed="${isSel ? "true" : "false"}" aria-label="${esc(it.title)}${selMode ? " select" : " details"}"><span class="th-pframe">${theatrePosterImg(f, it.title, it.releaseYear)}${selMode ? `<span class="th-psel" aria-hidden="true">${isSel ? "✓" : ""}</span>` : ""}${tag ? `<span class="th-ptag">${tag}</span>` : ""}${missHtml}${f.rating || f.liked ? `<span class="th-prate">${f.rating ? stars(f.rating) : ""}${f.liked ? " ♥" : ""}</span>` : ""}</span><span class="th-pcap"><span class="th-ptitle">${esc(it.title)}</span>${meta ? `<span class="th-pmeta">${esc(meta)}</span>` : ""}</span></button>`;
  });
  const legend = editable && THEATRE.showMissing ? theatreMissingLegendHtml(list) : "";
  let body = `<div class="th-wall">${cardsArr.join("")}</div>`;
  if (THEATRE.groupByYear) {
    const grps = new Map();
    for (let i = 0; i < list.length; i++) {
      const it = list[i], k = (it.year && it.year >= 2012) ? String(it.year) : "Undated";
      if (!grps.has(k)) grps.set(k, { key: k, items: [], cards: [] });
      const g = grps.get(k); g.items.push(it); g.cards.push(cardsArr[i]);
    }
    const ordered = [...grps.values()].sort((a, b) => a.key === "Undated" ? 1 : b.key === "Undated" ? -1 : (+b.key - +a.key));
    body = ordered.map((g) => {
      const rs = g.items.map((x) => x.f && x.f.rating).filter(Boolean);
      const aStr = rs.length ? ` · ★ ${avg(rs).toFixed(2)}` : "";
      const imaxN = g.items.filter((x) => x.imax).length;
      const iStr = imaxN ? ` · ${imaxN} IMAX` : "";
      return `<section class="th-yrgrp"><div class="th-yrhead"><h3>${esc(g.key)}</h3><span>${plural(g.items.length, "screening")}${aStr}${iStr}</span></div><div class="th-wall">${g.cards.join("")}</div></section>`;
    }).join("");
  }
  return count + legend + body + modal;
}
function theatrePaidAmt(price, note) {
  const s = `${price || ""} ${note || ""}`;
  const mPaid = s.match(/paid\s*₹\s*([\d,]+(?:\.\d+)?)/i);
  if (mPaid) return parseFloat(mPaid[1].replace(/,/g, "")) || 0;
  const mRs = s.match(/₹\s*([\d,]+(?:\.\d+)?)/) || s.match(/\b(\d[\d,]*)\s*rupees\b/i) || s.match(/ticket\s*price\s*of\s*(\d[\d,]*)/i);
  return mRs ? parseFloat(mRs[1].replace(/,/g, "")) || 0 : 0;
}
function theatreFmtMin(m) {
  if (!m) return "";
  const h = Math.floor(m / 60), r = Math.round(m % 60);
  return h ? `${h}h ${r}m` : `${r}m`;
}
const thInitials = (n) => String(n || "").split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join("").toUpperCase();
function thPersonFace(p, cls) {
  const ph = (typeof showImages === "undefined" || showImages) && typeof PHOTOS !== "undefined" && PHOTOS[p.key];
  return `<span class="${cls}">${ph ? `<img src="${imgBase("w185")}${esc(ph)}" alt="${esc(p.name)}" loading="lazy">` : `<i>${esc(thInitials(p.name))}</i>`}</span>`;
}
function theatreInsightsHtml(items, lib, ctx) { const { avgAll, ratedItems, yrList, genres, langs, venues, companions, actors, actresses, directors, imaxItems, soloItems, showGroups, rewatchItems, reItems, doubleItems, dubbedItems } = ctx; const chapters = []; const addCh = (id, kicker, title, sub, cards) => { const clean = (cards || []).filter(Boolean); if (clean.length) chapters.push({ id, kicker, title, sub, cards: clean }); }; const card = (kicker, big, text, drill, tone, bar) => (kicker && big && text ? { kicker, big, text, drill: drill || null, tone: tone || "", bar: bar || null } : null); const meter = (pct, label, sub) => ({ kind: "meter", pct: Math.max(4, Math.min(100, Math.round(pct))), label, sub: sub || "" }); const shift = (a, b, aLbl, bLbl) => ({ kind: "shift", a: Math.max(0, Math.min(100, Math.round(a))), b: Math.max(0, Math.min(100, Math.round(b))), aLbl, bLbl }); const shift3 = (a, m, b, aLbl, mLbl, bLbl) => ({ kind: "shift3", a: Math.max(0, Math.min(100, Math.round(a))), m: Math.max(0, Math.min(100, Math.round(m))), b: Math.max(0, Math.min(100, Math.round(b))), aLbl, mLbl, bLbl }); const split = (aPct, aLbl, bLbl) => ({ kind: "split", a: Math.max(4, Math.min(96, Math.round(aPct))), aLbl, bLbl }); const thKeys = new Set(items.map((i) => i.f && i.f.key).filter(Boolean)); const allLibFilms = (lib && lib.films) || []; const homeFilms = allLibFilms.filter((f) => f && !thKeys.has(f.key)); const MON = { jan: 0, feb: 1, mar: 2, apr: 3, may: 4, jun: 5, jul: 6, aug: 7, sep: 8, oct: 9, nov: 10, dec: 11 }; const MON_S = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]; const thDateOf = (it) => { const s = (it.dateApprox ? it.dateLabel : (it.dDate || it.dateLabel)) || ""; let m = s.match(/^(\d{4})-(\d{2})-(\d{2})/); if (m) { const d = new Date(+m[1], +m[2] - 1, +m[3]); return { y: +m[1], m: +m[2] - 1, d: +m[3], dow: d.getDay() }; } m = s.match(/(\d{1,2})\s+([A-Za-z]{3,9})\s+(\d{4})/); if (m) { const mo = MON[m[2].slice(0, 3).toLowerCase()]; if (mo != null) { const d = new Date(+m[3], mo, +m[1]); return { y: +m[3], m: mo, d: +m[1], dow: d.getDay() }; } } m = s.match(/\b([A-Za-z]{3,9})\s+(\d{4})\b/); if (m) { const mo = MON[m[1].slice(0, 3).toLowerCase()]; if (mo != null) return { y: +m[2], m: mo, d: 0, dow: -1 }; } return null; }; const langOf = (f) => { const m = metaOf(f); return (m && m.l) || ""; }; const avgR = (arr) => { const rs = arr.map((x) => (x && x.f ? x.f.rating : x && x.rating)).filter(Boolean); return rs.length ? avg(rs) : null; }; const topGenreOf = (arr) => { const gm = new Map(); for (const it of arr) { const m = metaOf(it.f); for (const g of (m && m.g) || []) gm.set(g, (gm.get(g) || 0) + 1); } const s = [...gm.entries()].sort((a, b) => b[1] - a[1]); return s.length ? s[0][0] : ""; }; const engShareOf = (arr) => { let e = 0, d = 0; for (const it of arr) { const l = langOf(it.f); if (!l) continue; d++; if (l === "English") e++; } return d >= 3 ? (e / d) * 100 : null; }; /* ===== CHAPTER 1: WHAT PULLS YOU TO A THEATRE ===== */ const c1 = []; const thWithG = items.filter((i) => { const m = metaOf(i.f); return m && m.g && m.g.length; }); const hmWithG = homeFilms.filter((f) => { const m = metaOf(f); return m && m.g && m.g.length; }); if (thWithG.length >= 15 && hmWithG.length >= 30) { const hmG = new Map(); for (const f of hmWithG) for (const g of metaOf(f).g) hmG.set(g, (hmG.get(g) || 0) + 1); const lifts = []; for (const g of genres) { const hc = hmG.get(g.name) || 0; if (g.count < 6 || hc < 8) continue; const ts = (g.count / thWithG.length) * 100, hs = (hc / hmWithG.length) * 100; lifts.push({ ...g, ts, hs, lift: ts / Math.max(0.5, hs) }); } const magnet = lifts.slice().sort((a, b) => b.lift - a.lift)[0]; if (magnet && magnet.lift >= 1.25) { c1.push(card("Theatre magnet", `${magnet.name} (${magnet.lift.toFixed(1)}× pull)`, `${Math.round(magnet.ts)}% of your cinema trips include ${magnet.name}, vs ${Math.round(magnet.hs)}% of your home diary — your strongest trigger to buy a ticket.`, D.films(`${magnet.name} in theatres`, `${plural(magnet.count, "film")} · ${magnet.lift.toFixed(1)}× home rate`, magnet.films, { sort: "rating" }), "is-up", shift(magnet.hs, magnet.ts, `Home ${Math.round(magnet.hs)}%`, `Theatre ${Math.round(magnet.ts)}%`))); } const homeOnly = [...hmG.entries()].filter(([, hc]) => hc >= 18).map(([gName, hc]) => { const thG = genres.find((x) => x.name === gName); const tc = thG ? thG.count : 0; const ts = (tc / thWithG.length) * 100, hs = (hc / hmWithG.length) * 100; return { name: gName, tc, hc, ts, hs, lift: ts / Math.max(0.5, hs), films: thG ? thG.films : [] }; }).filter((x) => x.lift <= 0.65 && (!magnet || x.name !== magnet.name)).sort((a, b) => a.lift - b.lift || b.hc - a.hc)[0]; if (homeOnly) { c1.push(card("Saved for home", homeOnly.name, `You watch ${homeOnly.name} at ${Math.round(homeOnly.hs)}% of home watches (${homeOnly.hc} films), but only ${Math.round(homeOnly.ts)}% of cinema trips (${homeOnly.tc}) — a genre you save for the couch.`, homeOnly.films.length ? D.films(`${homeOnly.name} in theatres`, plural(homeOnly.tc, "film"), homeOnly.films, { sort: "rating" }) : null, "is-cool", shift(homeOnly.hs, homeOnly.ts, `Home ${Math.round(homeOnly.hs)}%`, `Theatre ${Math.round(homeOnly.ts)}%`))); } } if (allLibFilms.length >= 40) { const convFor = (role, minLib, minTh) => { const libMap = new Map(); for (const f of allLibFilms) { const m = metaOf(f); if (!m) continue; const names = roleNames(m, role), keys = roleKeys(m, role); const seen = new Set(); for (let i = 0; i < names.length; i++) { const k = keys[i]; if (!k || seen.has(k)) continue; seen.add(k); let p = libMap.get(k); if (!p) { p = { key: k, name: names[i], total: 0, th: [] }; libMap.set(k, p); } p.total++; if (thKeys.has(f.key)) p.th.push(f); } } return [...libMap.values()].filter((p) => p.total >= minLib && p.th.length >= minTh) .map((p) => ({ ...p, rate: (p.th.length / p.total) * 100, avg: avgR(p.th) })) .sort((a, b) => b.rate - a.rate || b.th.length - a.th.length); }; const topDirPull = convFor("d", 4, 3)[0]; if (topDirPull && topDirPull.rate >= 45) { c1.push(card("Director pull", `${topDirPull.name} · ${Math.round(topDirPull.rate)}%`, `You've watched ${topDirPull.th.length} of your ${topDirPull.total} ${topDirPull.name} diary films in a cinema${topDirPull.avg ? ` (${topDirPull.avg.toFixed(2)}★ avg)` : ""} — an automatic theatre draw.`, D.films(`${topDirPull.name} in theatres`, `${topDirPull.th.length} of ${topDirPull.total} diary films`, topDirPull.th, { sort: "rating" }), "is-warm", meter(topDirPull.rate, `${topDirPull.th.length}/${topDirPull.total} in theatres`))); } const topStarPull = convFor("c", 5, 3)[0]; if (topStarPull && topStarPull.rate >= 45) { c1.push(card("Star ticket magnet", `${topStarPull.name} · ${Math.round(topStarPull.rate)}%`, `${Math.round(topStarPull.rate)}% of your ${topStarPull.name} watches (${topStarPull.th.length} of ${topStarPull.total}) happened on a big screen${topStarPull.avg ? `, averaging ${topStarPull.avg.toFixed(2)}★` : ""}.`, D.films(`${topStarPull.name} in theatres`, `${topStarPull.th.length} of ${topStarPull.total} diary films`, topStarPull.th, { sort: "rating" }), "is-warm", meter(topStarPull.rate, `${topStarPull.th.length}/${topStarPull.total} in theatres`))); } } const thRt = items.map((i) => ({ it: i, r: (metaOf(i.f) || {}).r })).filter((x) => x.r > 0); const hmRt = homeFilms.map((f) => (metaOf(f) || {}).r).filter((r) => r > 0); if (thRt.length >= 15 && hmRt.length >= 30) { const tAvgR = avg(thRt.map((x) => x.r)), hAvgR = avg(hmRt), diffR = Math.round(tAvgR - hAvgR); const thEpics = thRt.filter((x) => x.r >= 150), hmEpicPct = (hmRt.filter((r) => r >= 150).length / hmRt.length) * 100; const thEpicPct = (thEpics.length / thRt.length) * 100; const epicLift = hmEpicPct > 0 ? thEpicPct / hmEpicPct : 0; if (Math.abs(diffR) >= 6 || epicLift >= 1.4) { c1.push(card("Runtime threshold", diffR >= 0 ? `+${diffR} min longer in theatres` : `${diffR} min shorter in theatres`, `Theatre watches average ${Math.round(tAvgR)} min vs ${Math.round(hAvgR)} min at home.${epicLift >= 1.3 && thEpics.length >= 5 ? ` Epics (150+ min) are ${epicLift.toFixed(1)}× more likely to be cinema trips (${Math.round(thEpicPct)}% vs ${Math.round(hmEpicPct)}%).` : ""}`, thEpics.length ? D.films("Theatre epics (150+ min)", plural(thEpics.length, "film"), thEpics.map((x) => x.it.f), { sort: "rating" }) : null, "is-cool", shift(hmEpicPct, thEpicPct, `Home 150m+ (${Math.round(hmEpicPct)}%)`, `Theatre 150m+ (${Math.round(thEpicPct)}%)`))); } } const datedRel = items.filter((i) => i.year && i.releaseYear && i.year >= 2012); if (datedRel.length >= 15) { const fresh = datedRel.filter((i) => i.year - i.releaseYear <= 1 && !i.rerelease); const older = datedRel.filter((i) => i.year - i.releaseYear > 1 || i.rerelease); if (older.length >= 3) { const fPct = Math.round((fresh.length / datedRel.length) * 100); const fAvg = avgR(fresh), oAvg = avgR(older); c1.push(card("New releases vs classics", `${fPct}% first-run releases`, `${fresh.length} of ${datedRel.length} dated trips were new theatrical releases${fAvg ? ` (${fAvg.toFixed(2)}★)` : ""}, while ${older.length} were older films or re-releases${oAvg ? ` (${oAvg.toFixed(2)}★)` : ""}.`, D.films("Older & re-release theatre trips", plural(older.length, "screening"), older.map((i) => i.f), { sort: "rating" }), oAvg && fAvg && oAvg > fAvg + 0.2 ? "is-up" : "is-cool", split(fPct, `New ${fPct}%`, `Classic ${100 - fPct}%`))); } } addCh("pull", "Cinema magnetism", "What pulls you to a theatre", "Your theatre picks benchmarked against what you watch at home.", c1); /* ===== CHAPTER 2: CHANGING TRENDS & ERAS ===== */ const c2 = []; const allYrs = yrList.filter((y) => y.count >= 1); const usableYrs = allYrs.length >= 6 ? allYrs : yrList; if (usableYrs.length >= 4) { const nY = usableYrs.length; const yrLbl = (g) => g.length > 1 ? `${g[0].year}–${String(g[g.length - 1].year).slice(2)}` : String(g[0].year); const use3 = nY >= 6; const k1 = use3 ? Math.floor(nY / 3) : Math.floor(nY / 2); const k2 = use3 ? Math.floor((2 * nY) / 3) : nY; const eras = use3 ? [usableYrs.slice(0, k1), usableYrs.slice(k1, k2), usableYrs.slice(k2)] : [usableYrs.slice(0, k1), usableYrs.slice(k1)]; const eLabels = eras.map(yrLbl), eItemLists = eras.map((g) => g.flatMap((y) => y.items)); const E0 = eLabels[0], M0 = use3 ? eLabels[1] : "", L0 = eLabels[eLabels.length - 1]; const eItems = eItemLists[0], mItems = use3 ? eItemLists[1] : [], lItems = eItemLists[eItemLists.length - 1]; const eraBar = (vals) => use3 ? shift3(vals[0], vals[1], vals[2], `${E0} ${Math.round(vals[0])}%`, `${M0} ${Math.round(vals[1])}%`, `${L0} ${Math.round(vals[2])}%`) : shift(vals[0], vals[1], `${E0} ${Math.round(vals[0])}%`, `${L0} ${Math.round(vals[1])}%`); const slopeOf = (pts) => { if (pts.length < 4) return 0; const mx = avg(pts.map((p) => p.x)), my = avg(pts.map((p) => p.y)); let num = 0, den = 0; for (const p of pts) { num += (p.x - mx) * (p.y - my); den += (p.x - mx) * (p.x - mx); } return den ? (num / den) * (pts[pts.length - 1].x - pts[0].x) : 0; }; const eEngVals = eItemLists.map(engShareOf); const engAll = items.filter((i) => langOf(i.f) === "English"), hinAll = items.filter((i) => langOf(i.f) === "Hindi"); if (eEngVals.every((v) => v != null)) { const s0 = eEngVals[0], sM = use3 ? eEngVals[1] : null, s1 = eEngVals[eEngVals.length - 1], dEng = s1 - s0; const engPts = usableYrs.map((y) => ({ x: y.year, y: engShareOf(y.items) })).filter((p) => p.y != null); const trSlope = slopeOf(engPts); const engAvg = avgR(engAll), hinAvg = avgR(hinAll); const rateBit = engAvg != null && hinAvg != null ? ` English averages ${engAvg.toFixed(2)}★ vs ${hinAvg.toFixed(2)}★ for Hindi.` : ""; const dubBit = dubbedItems && dubbedItems.length >= 2 ? ` (${dubbedItems.length} watched Hindi-dubbed.)` : ""; const arcTxt = use3 ? `${Math.round(s0)}% (${E0}) → ${Math.round(sM)}% (${M0}) → ${Math.round(s1)}% (${L0})` : `${Math.round(s0)}% (${E0}) → ${Math.round(s1)}% (${L0})`; const shapeBit = use3 && sM > Math.max(s0, s1) + 8 ? " Peaked in your middle years before balancing out." : (use3 && sM < Math.min(s0, s1) - 8 ? " Dipped mid-timeline before rebounding." : (Math.abs(trSlope) >= 10 ? ` Full-timeline trend: ${trSlope > 0 ? "+" : ""}${Math.round(trSlope)} pts across all ${nY} years.` : "")); const head = Math.abs(dEng) >= 6 ? (dEng > 0 ? `More English films (+${Math.round(dEng)} pts)` : `More Indian/non-English (+${Math.round(-dEng)} pts)`) : `Steady English share (${Math.round(s1)}%)`; c2.push(card("Language evolution · all years", head, `English share across every era: ${arcTxt}.${shapeBit}${rateBit}${dubBit}`, D.groups("English films across all eras", `${E0} to ${L0}`, eras.map((_, idx) => D.films(`English · ${eLabels[idx]}`, `${Math.round(eEngVals[idx])}% share`, eItemLists[idx].filter((i) => langOf(i.f) === "English").map((i) => i.f), { sort: "rating" })).reverse()), dEng >= 6 ? "is-up" : dEng <= -6 ? "is-warm" : "is-cool", eraBar(eEngVals))); } const gShare = (arr, gName) => { let n = 0, d = 0; for (const it of arr) { const m = metaOf(it.f); if (!m || !m.g || !m.g.length) continue; d++; if (m.g.includes(gName)) n++; } return d >= 2 ? (n / d) * 100 : null; }; const moves = []; for (const g of genres.slice(0, 10)) { const vals = eItemLists.map((arr) => gShare(arr, g.name)); if (vals.some((v) => v == null)) continue; const pts = usableYrs.map((y) => ({ x: y.year, y: gShare(y.items, g.name) })).filter((p) => p.y != null); const sl = slopeOf(pts); const s0 = vals[0], sM = use3 ? vals[1] : null, s1 = vals[vals.length - 1]; const midPeak = use3 ? sM - Math.max(s0, s1) : 0; moves.push({ g: g.name, vals, s0, sM, s1, d: s1 - s0, sl, midPeak }); } const rising = moves.filter((x) => x.d >= 7 && x.sl >= 5).sort((a, b) => b.sl - a.sl || b.d - a.d)[0] || moves.filter((x) => x.d >= 8).sort((a, b) => b.d - a.d)[0]; const fading = moves.filter((x) => x.d <= -7 && x.sl <= -5).sort((a, b) => a.sl - b.sl || a.d - b.d)[0] || moves.filter((x) => x.d <= -8).sort((a, b) => a.d - b.d)[0]; const midPhase = use3 ? moves.filter((x) => x.midPeak >= 9 && (!rising || x.g !== rising.g) && (!fading || x.g !== fading.g)).sort((a, b) => b.midPeak - a.midPeak)[0] : null; const gDrill = (gName, vals) => D.groups(`${gName} across all eras`, `${E0} to ${L0}`, eras.map((_, idx) => D.films(eLabels[idx], `${Math.round(vals[idx])}% share`, eItemLists[idx].filter((i) => ((metaOf(i.f) || {}).g || []).includes(gName)).map((i) => i.f), { sort: "given" })).reverse()); if (rising) { const arc = use3 ? `${Math.round(rising.s0)}% → ${Math.round(rising.sM)}% → ${Math.round(rising.s1)}%` : `${Math.round(rising.s0)}% → ${Math.round(rising.s1)}%`; c2.push(card("Rising genre · all years", `More ${rising.g} (+${Math.round(rising.d)} pts)`, `${rising.g} moved ${arc} across ${eLabels.join(", ")} (full-timeline trend ${rising.sl > 0 ? "+" : ""}${Math.round(rising.sl)} pts).`, gDrill(rising.g, rising.vals), "is-up", eraBar(rising.vals))); } if (fading) { const arc = use3 ? `${Math.round(fading.s0)}% → ${Math.round(fading.sM)}% → ${Math.round(fading.s1)}%` : `${Math.round(fading.s0)}% → ${Math.round(fading.s1)}%`; c2.push(card("Fading genre · all years", `Less ${fading.g} (${Math.round(fading.d)} pts)`, `${fading.g} moved ${arc} across ${eLabels.join(", ")} (full-timeline trend ${Math.round(fading.sl)} pts).`, gDrill(fading.g, fading.vals), "is-down", eraBar(fading.vals))); } if (midPhase) { c2.push(card("Mid-era peak", `${midPhase.g} in ${M0} (${Math.round(midPhase.sM)}%)`, `${midPhase.g} surged to ${Math.round(midPhase.sM)}% during ${M0}, compared to ${Math.round(midPhase.s0)}% in ${E0} and ${Math.round(midPhase.s1)}% in ${L0} — a distinct middle-years phase.`, gDrill(midPhase.g, midPhase.vals), "is-warm", eraBar(midPhase.vals))); } const eRates = eras.map((g) => avg(g.flatMap((y) => y.ratings))); const ePaces = eras.map((g, idx) => eItemLists[idx].length / g.length); if (eRates.every((r) => r != null)) { const rDiff = eRates[eRates.length - 1] - eRates[0]; const rArc = eRates.map((r, idx) => `${r.toFixed(2)}★ (${eLabels[idx]})`).join(" → "); const pArc = ePaces.map((p) => `${p.toFixed(1)}`).join(" → "); const up = rDiff >= 0; c2.push(card("Grading & pace · all years", Math.abs(rDiff) >= 0.15 ? (up ? `Kinder lately (+${rDiff.toFixed(2)}★)` : `Tougher lately (${rDiff.toFixed(2)}★)`) : `Steady standards (${eRates[eRates.length - 1].toFixed(2)}★)`, `Ratings across every era: ${rArc}. Annual pace: ${pArc} films/yr.`, D.groups("Theatre ratings across all eras", `${E0} to ${L0}`, eras.map((_, idx) => D.films(eLabels[idx], `★ ${eRates[idx].toFixed(2)} avg · ${ePaces[idx].toFixed(1)}/yr`, eItemLists[idx].filter((i) => i.f.rating).map((i) => i.f), { sort: "rating" })).reverse()), Math.abs(rDiff) >= 0.15 ? (up ? "is-up" : "is-down") : "is-cool")); } const cityTop = (arr) => { const cm = new Map(); for (const it of arr) for (const c of (it.cities || [])) cm.set(c, (cm.get(c) || 0) + 1); const s = [...cm.entries()].sort((a, b) => b[1] - a[1]); return s.length ? { name: s[0][0], n: s[0][1], tot: [...cm.values()].reduce((a, b) => a + b, 0) } : null; }; const eCities = eItemLists.map(cityTop); const validC = eCities.map((c, idx) => c && c.n >= 3 ? { ...c, lbl: eLabels[idx] } : null).filter(Boolean); const uniqHubs = []; for (const c of validC) if (!uniqHubs.length || uniqHubs[uniqHubs.length - 1].name !== c.name) uniqHubs.push(c); if (uniqHubs.length >= 2) { const pathStr = uniqHubs.map((c) => c.name).join(" → "); const detailStr = validC.map((c) => `${c.name} (${Math.round((c.n / c.tot) * 100)}% in ${c.lbl})`).join(" → "); c2.push(card("City migration · all years", pathStr, `Your main cinema hub evolved across eras: ${detailStr}.`, D.groups("Cinema hubs across eras", pathStr, [...new Set(uniqHubs.map((c) => c.name))].reverse().map((cn) => D.films(`${cn} screenings`, plural(items.filter((i) => (i.cities || []).includes(cn)).length, "trip"), items.filter((i) => (i.cities || []).includes(cn)).map((i) => i.f), { sort: "given" }))), "is-warm")); } } const datedAll = items.map((it) => ({ it, dt: thDateOf(it) })).filter((x) => x.dt); if (datedAll.length >= 16) { const byM = Array.from({ length: 12 }, () => []); for (const x of datedAll) byM[x.dt.m].push(x.it); let best2 = null; for (let m = 0; m < 12; m++) { const m2 = (m + 1) % 12, arr = [...byM[m], ...byM[m2]]; if (!best2 || arr.length > best2.arr.length) best2 = { m, m2, arr }; } const pct2 = Math.round((best2.arr.length / datedAll.length) * 100); if (pct2 >= 21) { c2.push(card("Peak cinema window", `${MON_S[best2.m]}–${MON_S[best2.m2]} (${pct2}%)`, `${best2.arr.length} of your ${datedAll.length} dated cinema trips fall in ${MON_S[best2.m]}–${MON_S[best2.m2]} — your busiest 2-month stretch of the year.`, D.films(`${MON_S[best2.m]}–${MON_S[best2.m2]} theatre trips`, plural(best2.arr.length, "screening"), best2.arr.map((i) => i.f), { sort: "given" }), "is-cool", meter(pct2, `${best2.arr.length}/${datedAll.length} dated trips`))); } } addCh("trends", "Evolution", "Changing trends & eras", "Full-timeline 3-era breakdown covering every year — no middle years dropped.", c2); /* ===== CHAPTER 3: COMPANIONSHIP & SOCIAL DYNAMICS ===== */ const c3 = []; const taggedCo = items.filter((i) => i.people && i.people.length > 0); const withOthers = taggedCo.filter((i) => i.people.some((p) => p !== "Solo")); if (soloItems.length >= 2 && withOthers.length >= 2) { const sPct = Math.round((soloItems.length / taggedCo.length) * 100); const sAvg = avgR(soloItems), cAvg = avgR(withOthers); const sEng = engShareOf(soloItems), cEng = engShareOf(withOthers); const sG = topGenreOf(soloItems), cG = topGenreOf(withOthers); const parts = []; if (sAvg != null && cAvg != null) parts.push(`Solo averages ${sAvg.toFixed(2)}★ vs ${cAvg.toFixed(2)}★ with company.`); if (sEng != null && cEng != null && Math.abs(sEng - cEng) >= 8) parts.push(`Solo leans ${Math.round(sEng)}% English vs ${Math.round(cEng)}% in company.`); if (sG && cG && sG !== cG) parts.push(`Top genre shifts from ${sG} solo to ${cG} with others.`); c3.push(card("Solo vs company DNA", sPct >= 45 ? `Solo-leaning (${sPct}%)` : `Social-leaning (${100 - sPct}% company)`, `${soloItems.length} solo vs ${withOthers.length} accompanied screenings logged. ${parts.join(" ")}`, D.groups("Solo vs with company", `${sPct}% solo`, [ D.films("Solo theatre watches", `${plural(soloItems.length, "trip")}${sAvg ? ` · ★ ${sAvg.toFixed(2)}` : ""}`, soloItems.map((i) => i.f), { sort: "rating" }), D.films("With company", `${plural(withOthers.length, "trip")}${cAvg ? ` · ★ ${cAvg.toFixed(2)}` : ""}`, withOthers.map((i) => i.f), { sort: "rating" }), ]), sAvg != null && cAvg != null && sAvg > cAvg + 0.15 ? "is-up" : "is-cool", split(sPct, `Solo ${sPct}%`, `Company ${100 - sPct}%`))); const duos = withOthers.filter((i) => i.people.filter((p) => p !== "Solo").length === 1); const groups = withOthers.filter((i) => i.people.filter((p) => p !== "Solo").length >= 2); if (duos.length >= 2 && groups.length >= 2) { const dAvg = avgR(duos), gAvg = avgR(groups); c3.push(card("Group size effect", `${duos.length} duo · ${groups.length} group`, `Out of ${taggedCo.length} company-tagged trips: ${soloItems.length} solo${sAvg ? ` (${sAvg.toFixed(2)}★)` : ""}, ${duos.length} one-on-one${dAvg ? ` (${dAvg.toFixed(2)}★)` : ""}, and ${groups.length} group outings (3+ people${gAvg ? `, ${gAvg.toFixed(2)}★` : ""}).`, D.groups("By group size", `${taggedCo.length} tagged screenings`, [ D.films("One-on-one (duo)", plural(duos.length, "screening"), duos.map((i) => i.f), { sort: "rating" }), D.films("Group outings (3+)", plural(groups.length, "screening"), groups.map((i) => i.f), { sort: "rating" }), ]), "is-cool")); } const datedCo = taggedCo.filter((i) => i.year && i.year >= 2012).sort((a, b) => a.year - b.year); if (datedCo.length >= 12) { const half = Math.floor(datedCo.length / 2); const eCo = datedCo.slice(0, half), lCo = datedCo.slice(half); const eS = (eCo.filter((i) => i.people.includes("Solo")).length / eCo.length) * 100; const lS = (lCo.filter((i) => i.people.includes("Solo")).length / lCo.length) * 100; if (Math.abs(lS - eS) >= 12) { const moreSolo = lS > eS; c3.push(card("Social trend", moreSolo ? `Going more solo (+${Math.round(lS - eS)} pts)` : `Going more social (+${Math.round(eS - lS)} pts)`, `Solo trips moved from ${Math.round(eS)}% in your earlier tagged visits to ${Math.round(lS)}% in your recent half.`, D.films("Recent solo trips", plural(lCo.filter((i) => i.people.includes("Solo")).length, "trip"), lCo.filter((i) => i.people.includes("Solo")).map((i) => i.f), { sort: "given" }), moreSolo ? "is-cool" : "is-warm", shift(eS, lS, `Earlier ${Math.round(eS)}%`, `Recent ${Math.round(lS)}%`))); } } } const buddyList = (companions || []).filter((p) => p.name !== "Solo" && p.ratings && p.ratings.length >= 3 && p.avg != null); if (buddyList.length && avgAll != null) { const buddyStats = buddyList.map((p) => { const pItems = items.filter((i) => i.people.includes(p.name)); return { ...p, diff: p.avg - avgAll, topG: topGenreOf(pItems), eng: engShareOf(pItems) }; }); const bestB = buddyStats.slice().sort((a, b) => b.diff - a.diff || b.count - a.count)[0]; if (bestB && bestB.diff >= 0.12) { const lane = [bestB.topG, bestB.eng != null ? `${Math.round(bestB.eng)}% English` : ""].filter(Boolean).join(" · "); c3.push(card("Best movie chemistry", `${bestB.name} (${bestB.avg.toFixed(2)}★)`, `Screenings with ${bestB.name} average +${bestB.diff.toFixed(2)}★ above your theatre baseline across ${plural(bestB.count, "film")}${lane ? ` (${lane})` : ""}.`, D.films(`Watched with ${bestB.name}`, `★ ${bestB.avg.toFixed(2)} avg · ${plural(bestB.count, "film")}`, bestB.films, { sort: "rating" }), "is-up")); } const lowB = buddyStats.filter((p) => p.diff <= -0.18 && (!bestB || p.name !== bestB.name)).sort((a, b) => a.diff - b.diff)[0]; if (lowB) { c3.push(card("Popcorn companion", `${lowB.name} (${lowB.avg.toFixed(2)}★)`, `Your crowd-pleaser / fun-outing buddy: ${plural(lowB.count, "film")} together${lowB.topG ? ` (mostly ${lowB.topG})` : ""}, averaging ${Math.abs(lowB.diff).toFixed(2)}★ below your theatre norm.`, D.films(`Watched with ${lowB.name}`, `★ ${lowB.avg.toFixed(2)} avg · ${plural(lowB.count, "film")}`, lowB.films, { sort: "rating" }), "is-warm")); } } addCh("company", "Companionship", "Who you go with & how it shapes taste", "Solo vs company DNA, group dynamics, and companion chemistry.", c3); /* ===== CHAPTER 4: ACTOR & DIRECTOR MAGNETISM ===== */ const c4 = []; const allStars = [ ...directors.map((p) => ({ ...p, role: "director" })), ...actors.map((p) => ({ ...p, role: "actor" })), ...actresses.map((p) => ({ ...p, role: "actress" })), ].filter((p) => p.ratings && p.ratings.length >= 3 && p.avg != null); if (allStars.length && avgAll != null) { const topStar = allStars.slice().sort((a, b) => b.avg - a.avg || b.ratings.length - a.ratings.length)[0]; if (topStar && topStar.avg >= avgAll + 0.25) { c4.push(card("Highest-payoff regular", `${topStar.name} (${topStar.avg.toFixed(2)}★)`, `Your most rewarding theatre ${topStar.role}: +${(topStar.avg - avgAll).toFixed(2)}★ above your cinema average across ${plural(topStar.ratings.length, "rated film")}.`, D.films(`${topStar.name} (theatres)`, `★ ${topStar.avg.toFixed(2)} avg · ${plural(topStar.count, "film")}`, topStar.films, { sort: "rating" }), "is-up")); } const trap = allStars.filter((p) => p.count >= 4 && p.avg <= avgAll - 0.22 && (!topStar || p.name !== topStar.name)) .sort((a, b) => a.avg - b.avg || b.count - a.count)[0]; if (trap) { c4.push(card("Star-power trap", `${trap.name} (${trap.avg.toFixed(2)}★)`, `You've bought ${trap.count} cinema tickets for ${trap.name}, yet their theatre watches average ${Math.abs(trap.avg - avgAll).toFixed(2)}★ below your norm — star power beats reviews.`, D.films(`${trap.name} (theatres)`, `★ ${trap.avg.toFixed(2)} avg · ${plural(trap.count, "film")}`, trap.films, { sort: "rating" }), "is-down")); } } const yrByPerson = new Map(); for (const it of items) { if (!it.year || it.year < 2012) continue; const m = metaOf(it.f); if (!m) continue; const seenInFilm = new Set(); for (const field of ["d", "c"]) { const names = roleNames(m, field), keys = roleKeys(m, field); for (let i = 0; i < names.length; i++) { const k = keys[i]; if (!k || seenInFilm.has(k)) continue; seenInFilm.add(k); let p = yrByPerson.get(k); if (!p) { p = { name: names[i], years: new Set(), films: [] }; yrByPerson.set(k, p); } p.years.add(it.year); p.films.push(it.f); } } } const longestRun = [...yrByPerson.values()].filter((p) => p.years.size >= 4).sort((a, b) => b.years.size - a.years.size || b.films.length - a.films.length)[0]; if (longestRun) { const yrsSorted = [...longestRun.years].sort((a, b) => a - b); c4.push(card("Multi-year loyalty", `${longestRun.name} · ${longestRun.years.size} years`, `Brought you back to a theatre in ${longestRun.years.size} separate years (${yrsSorted[0]}–${yrsSorted[yrsSorted.length - 1]}, ${plural(longestRun.films.length, "film")}).`, D.films(`${longestRun.name} across the years`, `${longestRun.years.size} years · ${plural(longestRun.films.length, "film")}`, longestRun.films, { sort: "given" }), "is-warm")); } const pairMap = new Map(); for (const it of items) { const m = metaOf(it.f); if (!m) continue; const ds = roleNames(m, "d"), cs = roleNames(m, "c").slice(0, 6); const seenP = new Set(); for (const d of ds) for (const c of cs) { if (!d || !c || d === c) continue; const pk = `da|${d}|${c}`; if (seenP.has(pk)) continue; seenP.add(pk); let pr = pairMap.get(pk); if (!pr) { pr = { a: d, b: c, kind: "director–actor", films: [] }; pairMap.set(pk, pr); } pr.films.push(it.f); } for (let i = 0; i < cs.length; i++) for (let j = i + 1; j < cs.length; j++) { const [a, b] = cs[i] < cs[j] ? [cs[i], cs[j]] : [cs[j], cs[i]]; const pk = `cc|${a}|${b}`; if (seenP.has(pk)) continue; seenP.add(pk); let pr = pairMap.get(pk); if (!pr) { pr = { a, b, kind: "co-stars", films: [] }; pairMap.set(pk, pr); } pr.films.push(it.f); } } const bestPair = [...pairMap.values()].filter((p) => p.films.length >= 3).sort((a, b) => b.films.length - a.films.length || (avgR(b.films) || 0) - (avgR(a.films) || 0))[0]; if (bestPair) { const pAvg = avgR(bestPair.films); c4.push(card("Big-screen pairing", `${bestPair.a} & ${bestPair.b}`, `You've caught this ${bestPair.kind} duo ${bestPair.films.length} times in theatres${pAvg ? `, averaging ${pAvg.toFixed(2)}★` : ""}.`, D.films(`${bestPair.a} & ${bestPair.b} in theatres`, `${plural(bestPair.films.length, "film")}${pAvg ? ` · ★ ${pAvg.toFixed(2)}` : ""}`, bestPair.films, { sort: "rating" }), "is-warm")); } addCh("stars", "Talent & draw", "Actor & director magnetism", "Who delivers on the big screen, who beats your standards, and who keeps bringing you back.", c4); /* ===== CHAPTER 5: HABITS, TIMING & TICKET ECONOMICS ===== */ const c5 = []; const exactDated = datedAll.filter((x) => !x.it.dateApprox && x.dt.dow >= 0); if (exactDated.length >= 12) { const fri = exactDated.filter((x) => x.dt.dow === 5).map((x) => x.it); const satSun = exactDated.filter((x) => x.dt.dow === 0 || x.dt.dow === 6).map((x) => x.it); const wknd = [...fri, ...satSun]; const wkdy = exactDated.filter((x) => x.dt.dow >= 1 && x.dt.dow <= 4).map((x) => x.it); if (wknd.length >= 3 && wkdy.length >= 3) { const wPct = Math.round((wknd.length / exactDated.length) * 100), fPct = Math.round((fri.length / exactDated.length) * 100); const fAvg = avgR(fri), ssAvg = avgR(satSun), wdAvg = avgR(wkdy); const friTxt = fri.length >= 2 ? ` Opening-day Fridays: ${fri.length} (${fPct}%${fAvg != null ? `, ${fAvg.toFixed(2)}★` : ""}); Sat–Sun: ${satSun.length}${ssAvg != null ? ` (${ssAvg.toFixed(2)}★)` : ""}; Mon–Thu: ${wkdy.length}${wdAvg != null ? ` (${wdAvg.toFixed(2)}★)` : ""}.` : ""; c5.push(card("Opening day vs word-of-mouth", fPct >= 22 ? `Opening-day regular (${fPct}% Fri)` : (wPct >= 55 ? `Weekend regular (${wPct}%)` : `Weekday catch-up (${100 - wPct}%)`), `${wknd.length} of ${exactDated.length} exact-dated visits were Fri–Sun vs ${wkdy.length} on Mon–Thu.${friTxt}`, D.groups("Opening day, weekend & weekday", `${wPct}% Fri–Sun`, [ ...(fri.length ? [D.films("Opening-day Fridays", plural(fri.length, "screening"), fri.map((i) => i.f), { sort: "rating" })] : []), D.films("Sat–Sun weekend", plural(satSun.length, "screening"), satSun.map((i) => i.f), { sort: "rating" }), D.films("Mon–Thu weekday", plural(wkdy.length, "screening"), wkdy.map((i) => i.f), { sort: "rating" }), ]), "is-cool", split(wPct, `Fri–Sun ${wPct}%`, `Mon–Thu ${100 - wPct}%`))); } } const showTotal = showGroups.reduce((s, g) => s + g.count, 0); if (showGroups.length >= 2 && showTotal >= 8) { const topS = showGroups.slice().sort((a, b) => b.count - a.count)[0]; const sPct = Math.round((topS.count / showTotal) * 100); const ratedShows = showGroups.map((g) => ({ ...g, rated: g.films.filter((f) => f.rating).length, avg: avgR(g.films) })).filter((g) => g.rated >= 3).sort((a, b) => b.avg - a.avg); const bestS = ratedShows[0]; const topItems = items.filter((i) => (i.showtimes || []).includes(topS.name)); const topEng = engShareOf(topItems); const extra = bestS && bestS.name !== topS.name && ratedShows.length >= 2 && (bestS.avg - ratedShows[ratedShows.length - 1].avg >= 0.22) ? ` Highest-rated slot: ${bestS.name} (${bestS.avg.toFixed(2)}★).` : (bestS && bestS.name === topS.name ? ` Averages ${bestS.avg.toFixed(2)}★.` : ""); c5.push(card("Showtime fingerprint", `${topS.name} regular (${sPct}%)`, `${plural(topS.count, "show")} of ${showTotal} timed bookings are ${topS.name.toLowerCase()} shows${topEng != null ? ` (${Math.round(topEng)}% English)` : ""}.${extra}`, D.films(`${topS.name} theatre shows`, plural(topS.count, "screening"), topS.films, { sort: "given" }), "is-cool", meter(sPct, `${topS.name} · ${topS.count}/${showTotal}`))); } if (imaxItems.length >= 3) { const imaxRated = imaxItems.filter((i) => i.f && i.f.rating); const regRated = ratedItems.filter((i) => !i.imax); const imaxPct = Math.round((imaxItems.length / Math.max(1, items.length)) * 100); const imaxEng = engShareOf(imaxItems); const engTxt = imaxEng != null ? ` ${Math.round(imaxEng)}% of your IMAX picks are English.` : ""; if (imaxRated.length >= 3 && regRated.length >= 5) { const iAvg = avg(imaxRated.map((i) => i.f.rating)), rAvg = avg(regRated.map((i) => i.f.rating)), diff = iAvg - rAvg; const big = diff >= 0.15 ? `IMAX pays off (+${diff.toFixed(2)}★)` : diff <= -0.15 ? `Standard screens win (${diff.toFixed(2)}★)` : `IMAX regular (${imaxItems.length} films)`; c5.push(card("IMAX ROI", big, `Your ${imaxItems.length} IMAX trips (${imaxPct}% of list) average ${iAvg.toFixed(2)}★ vs ${rAvg.toFixed(2)}★ on standard screens.${engTxt}`, D.films("IMAX screenings", `★ ${iAvg.toFixed(2)} avg · ${plural(imaxItems.length, "screening")}`, imaxItems.map((i) => i.f), { sort: "rating" }), diff >= 0.15 ? "is-up" : diff <= -0.15 ? "is-down" : "is-cool", meter(imaxPct, `${imaxItems.length} IMAX (${imaxPct}%)`))); } else { c5.push(card("IMAX ROI", `${imaxItems.length} IMAX screenings (${imaxPct}%)`, `${imaxItems.length} films watched in IMAX.${engTxt}`, D.films("IMAX screenings", plural(imaxItems.length, "screening"), imaxItems.map((i) => i.f), { sort: "given" }), "is-cool", meter(imaxPct, `${imaxItems.length} IMAX`))); } } const totalVenueVisits = venues.reduce((s, v) => s + v.count, 0); if (venues.length >= 3 && totalVenueVisits >= 12) { const top3N = venues.slice(0, 3).reduce((s, v) => s + v.count, 0), top3Pct = Math.round((top3N / totalVenueVisits) * 100); const lucky = venues.filter((v) => v.ratings && v.ratings.length >= 4 && v.avg != null).sort((a, b) => b.avg - a.avg || b.count - a.count)[0]; const luckyTxt = lucky ? ` Highest-rated hall: ${lucky.name.split(",")[0]} (${lucky.avg.toFixed(2)}★ across ${lucky.ratings.length} rated).` : ""; c5.push(card("Venue loyalty", `Top 3 cinemas = ${top3Pct}%`, `${venues[0].name.split(",")[0]} leads with ${venues[0].count} visits across ${venues.length} total cinemas logged.${luckyTxt}`, D.films(lucky ? lucky.name : venues[0].name, plural((lucky || venues[0]).count, "visit"), (lucky || venues[0]).films, { sort: "rating" }), "is-warm", meter(top3Pct, `Top 3 halls · ${top3N}/${totalVenueVisits} visits`))); } const priced = items.map((it) => { const paid = theatrePaidAmt(it.price, it.note); const mFace = String(it.price || "").match(/₹\s*([\d,]+(?:\.\d+)?)/); const face = mFace ? (parseFloat(mFace[1].replace(/,/g, "")) || 0) : 0; const isMulti = /\bfor\s*\d+\b/i.test(it.price || ""); return { it, paid, face: !isMulti && face > paid ? face : 0 }; }).filter((x) => x.paid > 0); if (priced.length >= 6) { const avgPaid = avg(priced.map((x) => x.paid)); const disc = priced.filter((x) => x.face > x.paid); const saved = disc.reduce((s, x) => s + (x.face - x.paid), 0); const imaxP = priced.filter((x) => x.it.imax), regP = priced.filter((x) => !x.it.imax); const imaxBit = imaxP.length >= 3 && regP.length >= 3 ? ` IMAX averages ₹${Math.round(avg(imaxP.map((x) => x.paid)))} vs ₹${Math.round(avg(regP.map((x) => x.paid)))} standard.` : ""; const discBit = disc.length >= 3 ? ` Offers saved you ₹${fmtN(Math.round(saved))} across ${disc.length} discounted bookings.` : ""; const bestVal = priced.filter((x) => x.it.f && x.it.f.rating >= 4).sort((a, b) => a.paid - b.paid || b.it.f.rating - a.it.f.rating)[0]; const valBit = bestVal ? ` Best value: ${bestVal.it.title} (${bestVal.it.f.rating}★ for ₹${Math.round(bestVal.paid)}).` : ""; c5.push(card("Ticket economics", `₹${Math.round(avgPaid)} avg paid`, `Across ${priced.length} priced bookings (₹${fmtN(Math.round(priced.reduce((s, x) => s + x.paid, 0)))} total).${discBit}${imaxBit}${valBit}`, D.films("Priced cinema bookings", `₹${Math.round(avgPaid)} avg across ${priced.length}`, priced.map((x) => x.it.f), { sort: "rating" }), "is-up")); } if ((rewatchItems && rewatchItems.length >= 2) || (doubleItems && doubleItems.length >= 2)) { const rwAvg = avgR(rewatchItems || []), sglAvg = avgR(items.filter((i) => !i.rewatch)); if (rewatchItems && rewatchItems.length >= 2) { const liftTxt = rwAvg != null && sglAvg != null ? ` averaging ${rwAvg.toFixed(2)}★ (+${(rwAvg - sglAvg).toFixed(2)}★ over single-visit watches)` : ""; const dbTxt = doubleItems && doubleItems.length >= 2 ? ` Plus ${doubleItems.length} double-bill screenings.` : ""; c5.push(card("Rewatch conviction", `${rewatchItems.length} theatre rewatches`, `Films you paid to experience on the big screen more than once${liftTxt}.${dbTxt}`, D.films("Theatre rewatches", plural(rewatchItems.length, "film"), rewatchItems.map((i) => i.f), { sort: "rating" }), "is-warm")); } } addCh("habits", "Behavior & economics", "Cinema habits, timing & ticket value", "When you go, where you're loyal, and what your tickets actually buy.", c5); /* ===== CHAPTER 6: THE CRITIC'S MIRROR ===== */ const c6 = []; const homeRated = homeFilms.filter((f) => f && f.rating); const homeAvg = homeRated.length >= 15 ? avg(homeRated.map((f) => f.rating)) : null; if (avgAll != null && homeAvg != null && ratedItems.length >= 8) { const diff = avgAll - homeAvg; const thEngAvg = avgR(items.filter((i) => langOf(i.f) === "English")); const hmEngAvg = avgR(homeFilms.filter((f) => langOf(f) === "English")); const engDiff = thEngAvg != null && hmEngAvg != null ? thEngAvg - hmEngAvg : null; const engNote = engDiff != null && Math.abs(engDiff) >= 0.15 ? ` On English films alone, the gap is ${engDiff > 0 ? "+" : ""}${engDiff.toFixed(2)}★.` : ""; const head = Math.abs(diff) >= 0.10 ? (diff > 0 ? `+${diff.toFixed(2)}★ big-screen halo` : `${diff.toFixed(2)}★ tougher in cinemas`) : "Zero big-screen bias"; c6.push(card("Theatre vs home", head, `You average ${avgAll.toFixed(2)}★ across ${fmtN(ratedItems.length)} rated theatre watches vs ${homeAvg.toFixed(2)}★ across ${fmtN(homeRated.length)} home watches.${engNote}`, D.films("Rated theatre films", `★ ${avgAll.toFixed(2)} theatre vs ★ ${homeAvg.toFixed(2)} home`, ratedItems.map((i) => i.f), { sort: "rating" }), diff >= 0.10 ? "is-up" : diff <= -0.10 ? "is-down" : "is-cool")); } const crowd = typeof CROWDS !== "undefined" && CROWDS.tmdb ? CROWDS.tmdb : null; if (crowd) { const vs = []; for (const it of ratedItems) { const m = metaOf(it.f); const cs = m ? crowd.score(m, it.f) : null; if (cs) vs.push({ it, f: it.f, gap: it.f.rating - cs / 2, cs: cs / 2 }); } if (vs.length >= 8) { const meanGap = avg(vs.map((x) => x.gap)); const topUp = vs.slice().sort((a, b) => b.gap - a.gap)[0]; const topDn = vs.slice().sort((a, b) => a.gap - b.gap)[0]; if (Math.abs(meanGap) >= 0.12) { c6.push(card("Against the crowd", meanGap > 0 ? `+${meanGap.toFixed(2)}★ warmer than TMDB` : `${meanGap.toFixed(2)}★ tougher than TMDB`, `Across ${fmtN(vs.length)} rated theatre films, you score ${Math.abs(meanGap).toFixed(2)}★ ${meanGap > 0 ? "above" : "below"} TMDB viewers on average.`, typeof crowdDrill === "function" ? crowdDrill(vs.map((x) => x.f), "tmdb", "Theatre watches vs TMDB") : D.films("Theatre watches vs TMDB", plural(vs.length, "film"), vs.map((x) => x.f), { sort: "rating" }), meanGap > 0 ? "is-up" : "is-down")); } if (topUp && topUp.gap >= 0.9) { c6.push(card("Biggest hot take", `${topUp.it.title} (+${topUp.gap.toFixed(1)}★)`, `You gave it ${topUp.f.rating}★ in cinemas while TMDB sits at ${topUp.cs.toFixed(1)}★ — your boldest big-screen defence.`, D.film(topUp.f), "is-warm")); } if (topDn && topDn.gap <= -0.9) { c6.push(card("Hype immunity", `${topDn.it.title} (${topDn.gap.toFixed(1)}★)`, `You scored it ${topDn.f.rating}★ against TMDB's ${topDn.cs.toFixed(1)}★ — your sharpest theatre reality check.`, D.film(topDn.f), "is-down")); } } } addCh("critic", "The critic's mirror", "Big-screen bias & crowd contrarianism", "How a dark room changes your ratings compared to home and the crowd.", c6); const totalCards = chapters.reduce((s, ch) => s + ch.cards.length, 0); if (!totalCards) return ""; const barHtml = (b) => { if (!b) return ""; if (b.kind === "meter") return `<div class="th-ins-viz"><div class="th-ins-track"><i style="width:${b.pct}%"></i></div><span class="th-ins-vlbl">${esc(b.label)}</span></div>`; if (b.kind === "shift") return `<div class="th-ins-viz"><div class="th-ins-dual"><span><small>${esc(b.aLbl)}</small><b class="th-ins-track is-dim"><i style="width:${Math.max(4, b.a)}%"></i></b></span><span><small>${esc(b.bLbl)}</small><b class="th-ins-track"><i style="width:${Math.max(4, b.b)}%"></i></b></span></div></div>`; if (b.kind === "shift3") return `<div class="th-ins-viz"><div class="th-ins-dual"><span><small>${esc(b.aLbl)}</small><b class="th-ins-track is-dim"><i style="width:${Math.max(4, b.a)}%"></i></b></span><span><small>${esc(b.mLbl)}</small><b class="th-ins-track"><i style="width:${Math.max(4, b.m)}%;opacity:.62"></i></b></span><span><small>${esc(b.bLbl)}</small><b class="th-ins-track"><i style="width:${Math.max(4, b.b)}%"></i></b></span></div></div>`; if (b.kind === "split") return `<div class="th-ins-viz"><div class="th-ins-split"><i style="width:${b.a}%"></i></div><div class="th-ins-slbl"><span>${esc(b.aLbl)}</span><span>${esc(b.bLbl)}</span></div></div>`; return ""; }; const chHtml = chapters.map((ch) => `<div class="th-ins-ch"><div class="th-ins-chh"><div><span class="th-ins-chk">${esc(ch.kicker)}</span><h3>${esc(ch.title)}</h3></div><span class="th-ins-chs">${esc(ch.sub)}</span></div><div class="th-ins-grid">${ch.cards.map((c) => { const inner = `<span class="th-ins-k">${esc(c.kicker)}</span><strong class="th-ins-big">${esc(c.big)}</strong><span class="th-ins-txt">${esc(c.text)}</span>${barHtml(c.bar)}`; return c.drill ? `<button class="th-ins-card${c.tone ? ` ${c.tone}` : ""}" type="button" ${dl(c.drill)}>${inner}</button>` : `<div class="th-ins-card${c.tone ? ` ${c.tone}` : ""}">${inner}</div>`; }).join("")}</div></div>`).join(""); return `<section class="th-st-sec th-ins-sec"><div class="th-st-sh"><div><span class="th-st-kicker">Deep Insights</span><h2>Your theatre cinema DNA</h2></div><span class="th-st-meta">${plural(totalCards, "signal")} · ${plural(chapters.length, "chapter")} · updates live as you fill details</span></div>${chHtml}</section>`; } function theatreStatsHtml(items, lib) {
  const films = items.map((i) => i.f);
  const ratedItems = items.filter((i) => i.f && i.f.rating);
  const avgAll = ratedItems.length ? avg(ratedItems.map((i) => i.f.rating)) : null;
  const likedItems = items.filter((i) => i.f && i.f.liked);
  const fiveItems = ratedItems.filter((i) => i.f.rating === 5);
  const imaxItems = items.filter((i) => i.imax);
  const doubleItems = items.filter((i) => i.doubleBill);
  const reItems = items.filter((i) => i.rerelease);
  const rewatchItems = items.filter((i) => i.rewatch);
  const soloItems = items.filter((i) => i.people.includes("Solo"));
  const byYr = new Map();
  for (const it of items) {
    if (!it.year || it.year < 2012) continue;
    let g = byYr.get(it.year);
    if (!g) { g = { year: it.year, items: [], films: [], ratings: [] }; byYr.set(it.year, g); }
    g.items.push(it); g.films.push(it.f);
    if (it.f && it.f.rating) g.ratings.push(it.f.rating);
  }
  const yrList = [...byYr.values()].sort((a, b) => a.year - b.year);
  for (const y of yrList) { y.count = y.items.length; y.avg = y.ratings.length ? avg(y.ratings) : null; }
  const busiest = yrList.slice().sort((a, b) => b.count - a.count || b.year - a.year)[0] || null;
  let ratedYrs = yrList.filter((y) => y.ratings.length >= 3);
  if (!ratedYrs.length) ratedYrs = yrList.filter((y) => y.ratings.length >= 2);
  if (!ratedYrs.length) ratedYrs = yrList.filter((y) => y.ratings.length >= 1);
  const bestYear = ratedYrs.slice().sort((a, b) => b.avg - a.avg || b.ratings.length - a.ratings.length || b.year - a.year)[0] || null;
  const castBySex = (want) => {
    const map = new Map();
    for (const f of films) {
      const m = metaOf(f);
      if (!m || !Array.isArray(m.c)) continue;
      const names = roleNames(m, "c"), keys = roleKeys(m, "c"), sex = roleGender(m, "c");
      for (let i = 0; i < names.length; i++) {
        const k = keys[i];
        if (sex.get(k) !== want) continue;
        let p = map.get(k);
        if (!p) { p = { key: k, name: names[i], films: [], ratings: [] }; map.set(k, p); }
        p.films.push(f);
        if (f.rating) p.ratings.push(f.rating);
      }
    }
    return [...map.values()].map((p) => ({ ...p, count: p.films.length, avg: avg(p.ratings) }))
      .sort((a, b) => b.count - a.count || (b.avg || 0) - (a.avg || 0) || byName(a.name, b.name));
  };
  const actors = castBySex(2), actresses = castBySex(1);
  const directors = rankPeople(films, metaOf, "d", 2).most;
  const composers = rankPeople(films, metaOf, "m", 2).most;
  const writers = rankPeople(films, metaOf, "w", 2).most;
  const dop = rankPeople(films, metaOf, "p", 2).most;
  const genres = rankCategory(films, metaOf, "g").most;
  const langs = rankCategory(films, metaOf, "l").most;
  const countries = rankCategory(films, metaOf, "k").most;
  const vMap = new Map(), pMap = new Map();
  let totalMins = 0, timedCount = 0, longest = null, shortest = null, oldest = null;
  let spendTotal = 0, spendCount = 0;
  const spendFilms = [];
  for (const it of items) {
    const f = it.f, m = metaOf(f);
    for (const vn of (it.venues && it.venues.length ? it.venues : (it.venue ? [it.venue] : []))) {
      let v = vMap.get(vn);
      if (!v) { v = { name: vn, films: [], ratings: [] }; vMap.set(vn, v); }
      v.films.push(f); if (f.rating) v.ratings.push(f.rating);
    }
    for (const person of it.people) {
      let p = pMap.get(person);
      if (!p) { p = { name: person, films: [], ratings: [] }; pMap.set(person, p); }
      p.films.push(f); if (f.rating) p.ratings.push(f.rating);
    }
    if (m && m.r) {
      totalMins += m.r; timedCount++;
      if (!longest || m.r > longest.r) longest = { it, r: m.r };
      if (!shortest || m.r < shortest.r) shortest = { it, r: m.r };
    }
    if (it.releaseYear && (!oldest || it.releaseYear < oldest.releaseYear)) oldest = it;
    const amt = theatrePaidAmt(it.price, it.note);
    if (amt > 0) { spendTotal += amt; spendCount++; spendFilms.push(f); }
  }
  const venues = [...vMap.values()].map((v) => ({ ...v, count: v.films.length, avg: avg(v.ratings) })).sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
  const companions = [...pMap.values()].map((p) => ({ ...p, count: p.films.length, avg: avg(p.ratings) })).sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
  const kpi = (label, big, sub, drill) => drill
    ? `<button class="th-st-kpi" type="button" ${dl(drill)}><span class="th-st-klbl">${esc(label)}</span><strong class="th-st-kbig">${esc(big)}</strong><span class="th-st-ksub">${esc(sub)}</span></button>`
    : `<div class="th-st-kpi"><span class="th-st-klbl">${esc(label)}</span><strong class="th-st-kbig">${esc(big)}</strong><span class="th-st-ksub">${esc(sub)}</span></div>`;
  const kpis = [
    busiest ? kpi("Busiest year", String(busiest.year), `${plural(busiest.count, "screening")}${busiest.avg ? ` · ★ ${busiest.avg.toFixed(2)}` : ""}`, D.films(`Theatre films in ${busiest.year}`, plural(busiest.count, "screening"), busiest.films, { sort: "given" })) : "",
    bestYear ? kpi("Highest rated year", String(bestYear.year), `★ ${bestYear.avg.toFixed(2)} avg · ${plural(bestYear.ratings.length, "rated")}`, D.films(`Highest rated theatre year: ${bestYear.year}`, `★ ${bestYear.avg.toFixed(2)} across ${plural(bestYear.ratings.length, "rated film")}`, bestYear.films, { sort: "given" })) : "",
    timedCount ? kpi("Time in the dark", `${fmtN(Math.round(totalMins / 60))} hrs`, `${(totalMins / 1440).toFixed(1)} days · ${Math.round(totalMins / timedCount)}m avg`) : "",
    avgAll ? kpi("Average rating", `★ ${avgAll.toFixed(2)}`, `${fmtN(ratedItems.length)} rated · ${fmtN(likedItems.length)} liked`, D.films("Rated theatre films", `★ ${avgAll.toFixed(2)} average · ${plural(ratedItems.length, "film")}`, ratedItems.map((i) => i.f), { sort: "rating" })) : "",
  ].filter(Boolean).join("");
  const maxYr = Math.max(1, ...yrList.map((y) => y.count));
  const yrChart = yrList.length ? `<section class="th-st-sec"><div class="th-st-sh"><div><span class="th-st-kicker">Timeline</span><h2>Screenings by watch year</h2></div><span class="th-st-meta">${yrList[0].year}–${yrList[yrList.length - 1].year} · click any bar</span></div><div class="th-st-barwrap"><div class="th-st-bars">${yrList.map((y) => {
    const isBusy = busiest && y.year === busiest.year, isBest = bestYear && y.year === bestYear.year;
    const h = Math.max(8, Math.round((y.count / maxYr) * 100));
    const sub = `${plural(y.count, "screening")}${y.avg ? ` · ★ ${y.avg.toFixed(2)} avg` : ""}`;
    return `<button class="th-st-bcol${isBusy ? " is-busy" : ""}${isBest ? " is-best" : ""}" type="button" title="${y.year}: ${esc(sub)}" ${dl(D.films(`Theatre films in ${y.year}`, sub, y.films, { sort: "given" }))}><span class="th-st-bcnt">${y.count}</span><span class="th-st-btrack"><i style="height:${h}%"></i></span><span class="th-st-byr">${y.year}</span><span class="th-st-bavg">${y.avg ? `★ ${y.avg.toFixed(1)}` : "—"}</span></button>`;
  }).join("")}</div></div></section>` : "";
  const portraitShelf = (kicker, title, list, limit, subPrefix) => {
    const top = list.slice(0, limit);
    if (!top.length) return "";
    return `<section class="th-st-sec"><div class="th-st-sh"><div><span class="th-st-kicker">${esc(kicker)}</span><h2>${esc(title)}</h2></div><span class="th-st-meta">${fmtN(list.length)} in your archive</span></div><div class="th-st-people${limit >= 10 ? " is-10" : ""}">${top.map((p, idx) => {
      const dSub = `${plural(p.count, "theatre film")}${p.avg ? ` · ★ ${p.avg.toFixed(2)} avg` : ""}`;
      return `<button class="th-st-person" type="button" ${dl(D.films(`${p.name} (${subPrefix})`, dSub, p.films, { sort: "given" }))}><span class="th-st-pframe">${thPersonFace(p, "th-st-face")}<span class="th-st-prk">${idx + 1}</span></span><span class="th-st-pname">${esc(p.name)}</span><span class="th-st-pmeta"><b>${p.count}</b> ${p.count === 1 ? "film" : "films"}${p.avg ? ` · ★ ${p.avg.toFixed(1)}` : ""}</span></button>`;
    }).join("")}</div></section>`;
  };
  const miniPeopleCard = (title, list, limit, subPrefix) => {
    const top = list.slice(0, limit);
    if (!top.length) return "";
    return `<section class="th-st-card"><div class="th-st-h"><h3>${esc(title)}</h3><span>${fmtN(list.length)} total</span></div><div class="th-st-mlist">${top.map((p) => {
      const dSub = `${plural(p.count, "theatre film")}${p.avg ? ` · ★ ${p.avg.toFixed(2)} avg` : ""}`;
      return `<button class="th-st-mrow" type="button" ${dl(D.films(`${p.name} (${subPrefix})`, dSub, p.films, { sort: "given" }))}>${thPersonFace(p, "th-st-av")}<span class="th-st-mname">${esc(p.name)}</span><span class="th-st-rnum"><b>${p.count}</b>${p.avg ? `<small>★ ${p.avg.toFixed(1)}</small>` : ""}</span></button>`;
    }).join("")}</div></section>`;
  };
  const rankCard = (title, list, limit, subPrefix, footHtml, mode) => {
    const top = list.slice(0, limit);
    if (!top.length) return "";
    const maxC = Math.max(1, top[0].count);
    return `<section class="th-st-card"><div class="th-st-h"><h3>${esc(title)}</h3><span>${fmtN(list.length)} total</span></div><div class="th-st-list">${top.map((p, idx) => {
      const pct = Math.max(8, Math.round((p.count / maxC) * 100));
      const dSub = `${plural(p.count, "theatre film")}${p.avg ? ` · ★ ${p.avg.toFixed(2)} avg` : ""}`;
      const drillTitle = p.name === "Solo" ? "Solo theatre watches" : `${p.name}${subPrefix ? ` (${subPrefix})` : ""}`;
      const btnAttr = mode === "buddy" && p.name !== "Solo" ? `data-thbuddy="${esc(p.name)}"` : (mode === "venue" ? `data-thvenue="${esc(p.name)}"` : dl(D.films(drillTitle, dSub, p.films, { sort: "given" }))); return `<button class="th-st-row${p.name === "Solo" ? " is-solo" : ""}" type="button" ${btnAttr}><span class="th-st-rk">${idx + 1}</span><span class="th-st-rmain"><span class="th-st-rname">${esc(p.name === "Solo" ? "Solo (watched alone)" : p.name)}</span><span class="th-st-rbar"><i style="width:${pct}%"></i></span></span><span class="th-st-rnum"><b>${p.count}</b>${p.avg ? `<small>★ ${p.avg.toFixed(1)}</small>` : ""}</span></button>`;
    }).join("")}</div>${footHtml || ""}</section>`;
  };
  const spendFoot = spendCount ? `<button class="th-st-foot" type="button" ${dl(D.films("Priced cinema bookings", `₹${fmtN(Math.round(spendTotal))} across ${plural(spendCount, "booking")}`, spendFilms, { sort: "given" }))}><span>Tracked ticket spend (${plural(spendCount, "booking")})</span><b>₹${fmtN(Math.round(spendTotal))} · ₹${fmtN(Math.round(spendTotal / spendCount))} avg</b></button>` : "";
  const soloFoot = soloItems.length ? `<button class="th-st-foot" type="button" ${dl(D.films("Solo theatre watches", plural(soloItems.length, "solo screening"), soloItems.map((i) => i.f), { sort: "given" }))}><span>Solo screenings logged</span><b>${soloItems.length} of ${items.length} (${Math.round((soloItems.length / Math.max(1, items.length)) * 100)}%)</b></button>` : "";
  const rBuckets = [0.5, 1, 1.5, 2, 2.5, 3, 3.5, 4, 4.5, 5].map((r) => {
    const fs = ratedItems.filter((i) => i.f.rating === r).map((i) => i.f);
    return { r, count: fs.length, films: fs };
  });
  const maxR = Math.max(1, ...rBuckets.map((b) => b.count));
  const ratingHist = ratedItems.length ? `<div class="th-st-hist">${rBuckets.map((b) => {
    const h = b.count ? Math.max(10, Math.round((b.count / maxR) * 100)) : 2;
    const lbl = Number.isInteger(b.r) ? String(b.r) : b.r.toFixed(1);
    return b.count
      ? `<button class="th-st-hcol" type="button" title="★ ${lbl}: ${plural(b.count, "film")}" ${dl(D.films(`★ ${lbl} theatre films`, plural(b.count, "film"), b.films, { sort: "given" }))}><span class="th-st-hbar"><i style="height:${h}%"></i></span><small>${lbl}</small></button>`
      : `<div class="th-st-hcol is-zero"><span class="th-st-hbar"><i style="height:2%"></i></span><small>${lbl}</small></div>`;
  }).join("")}</div>` : "";
  const dubbedItems = items.filter((i) => i.hindiDub);
  const milestones = [
    fiveItems.length ? ["5-star watches", `${fiveItems.length}`, D.films("5-star theatre films", plural(fiveItems.length, "film"), fiveItems.map((i) => i.f), { sort: "given" })] : null,
    rewatchItems.length ? ["Watched more than once", `${rewatchItems.length}`, D.films("Theatre rewatches", plural(rewatchItems.length, "film"), rewatchItems.map((i) => i.f), { sort: "given" })] : null,
    imaxItems.length ? ["IMAX screenings", `${imaxItems.length}`, D.films("IMAX screenings", plural(imaxItems.length, "screening"), imaxItems.map((i) => i.f), { sort: "given" })] : null,
    doubleItems.length ? ["Double bills", `${doubleItems.length}`, D.films("Double-bill screenings", plural(doubleItems.length, "screening"), doubleItems.map((i) => i.f), { sort: "given" })] : null,
    reItems.length ? ["Re-releases", `${reItems.length}`, D.films("Re-releases in theatres", plural(reItems.length, "screening"), reItems.map((i) => i.f), { sort: "given" })] : null,
    dubbedItems.length ? ["Watched in Hindi dubbed", `${dubbedItems.length}`, D.films("Watched in Hindi dubbed", plural(dubbedItems.length, "film"), dubbedItems.map((i) => i.f), { sort: "given" })] : null,
    longest ? ["Longest film", `${longest.it.title} (${theatreFmtMin(longest.r)})`, D.film(longest.it.f)] : null,
    shortest ? ["Shortest film", `${shortest.it.title} (${theatreFmtMin(shortest.r)})`, D.film(shortest.it.f)] : null,
    oldest ? ["Oldest release", `${oldest.title} (${oldest.releaseYear})`, D.film(oldest.f)] : null,
  ].filter(Boolean);
  const showGroups = TH_SHOWTIMES.map((st) => { const fs = items.filter((i) => (i.showtimes || []).includes(st)).map((i) => i.f); return { name: st, count: fs.length, films: fs }; }).filter((g) => g.count > 0);
  const showPills = showGroups.length ? `<div class="th-st-subh">Showtimes</div><div class="th-st-pills">${showGroups.map((st) => `<button class="th-st-pill is-soft" type="button" ${dl(D.films(`${st.name} theatre shows`, plural(st.count, "screening"), st.films, { sort: "given" }))}>${esc(st.name)} <b>${st.count}</b></button>`).join("")}</div>` : "";
  const tasteLeft = `<section class="th-st-card"><div class="th-st-h"><h3>Rating spread &amp; genres</h3><span>${fmtN(ratedItems.length)} rated</span></div>${ratingHist}<div class="th-st-subh">Top genres</div><div class="th-st-pills">${genres.slice(0, 8).map((g) => `<button class="th-st-pill" type="button" ${dl(D.films(`${g.name} theatre films`, plural(g.count, "film"), g.films, { sort: "given" }))}>${esc(g.name)} <b>${g.count}</b></button>`).join("")}</div><div class="th-st-subh">Languages</div><div class="th-st-pills">${langs.slice(0, 6).map((l) => `<button class="th-st-pill is-soft" type="button" ${dl(D.films(`${l.name} theatre films`, plural(l.count, "film"), l.films, { sort: "given" }))}>${esc(l.name)} <b>${l.count}</b></button>`).join("")}</div>${showPills}</section>`;
  const tasteRight = `<section class="th-st-card"><div class="th-st-h"><h3>Theatre highlights</h3><span>Milestones</span></div><div class="th-st-ext">${milestones.map(([k, v, dr]) => `<button class="th-st-erow" type="button" ${dl(dr)}><span>${esc(k)}</span><b>${esc(v)}</b></button>`).join("")}</div></section>`;
  const craftRow = [miniPeopleCard("Composers", composers, 5, "theatres"), miniPeopleCard("Writers", writers, 5, "theatres"), miniPeopleCard("Cinematographers", dop, 5, "theatres")].filter(Boolean).join("");
  const habitsRow = [rankCard("Most visited cinemas", venues, 7, "", spendFoot, "venue"), rankCard("Who you watch with", companions, 7, "watched with", soloFoot, "buddy")].filter(Boolean).join("");
  const insightsSec = theatreInsightsHtml(items, lib, { avgAll, ratedItems, yrList, genres, langs, venues, companions, actors, actresses, directors, imaxItems, soloItems, showGroups, rewatchItems, reItems, doubleItems, dubbedItems }); const wrapOpts = [["all", "All-time archive"], ...yrList.slice().reverse().filter((y) => y.count >= 2).map((y) => [String(y.year), `${y.year} (${y.count})`])]; const wrappedBar = `<div class="th-wrap-bar"><div><span class="th-st-kicker">Shareable card</span><b>Theatre Wrapped</b></div><div class="th-wrap-ctl"><select class="th-sel" data-thwrap-yr aria-label="Wrapped year">${wrapOpts.map(([k, l]) => `<option value="${esc(k)}"${THEATRE.wrappedYr === k ? " selected" : ""}>${esc(l)}</option>`).join("")}</select><button class="th-btn-save" type="button" data-thwrap-go>View card</button></div></div>`; const spotSec = theatreSpotlightHtml(items), citySec = theatreCityChaptersHtml(items), spendSec = theatreSpendTrackerHtml(items), heatSec = theatreHeatmapHtml(items), monthSec = theatreMonthlyRhythmHtml(items), missSec = theatreMissedRegretHtml(items, lib); return `<div class="th-st">${kpis ? `<div class="th-st-kpis">${kpis}</div>` : ""}${wrappedBar}${insightsSec}${yrChart}${heatSec}${monthSec}${portraitShelf("On screen", "Most featured actors", actors, 10, "theatres")}${portraitShelf("On screen", "Most featured actresses", actresses, 10, "theatres")}${portraitShelf("Behind the lens", "Most featured directors", directors, 6, "theatres")}${craftRow ? `<section class="th-st-sec"><div class="th-st-sh"><div><span class="th-st-kicker">Craft</span><h2>Behind the camera</h2></div></div><div class="th-st-grid3">${craftRow}</div></section>` : ""}${habitsRow ? `<section class="th-st-sec"><div class="th-st-sh"><div><span class="th-st-kicker">Cinema habits</span><h2>Venues &amp; company</h2></div></div><div class="th-st-grid2">${habitsRow}</div></section>` : ""}${citySec}${spendSec}${spotSec}${missSec}<section class="th-st-sec"><div class="th-st-sh"><div><span class="th-st-kicker">Taste &amp; milestones</span><h2>Ratings, genres &amp; highlights</h2></div></div><div class="th-st-grid2">${tasteLeft}${tasteRight}</div></section></div>`;
}
const TH_CITY_COORDS = {
  "delhi": [28.61, 77.21], "new delhi": [28.61, 77.21], "gurgaon": [28.46, 77.03], "gurugram": [28.46, 77.03],
  "noida": [28.54, 77.39], "greater noida": [28.47, 77.50], "faridabad": [28.41, 77.32], "ghaziabad": [28.67, 77.45],
  "mumbai": [19.08, 72.88], "navi mumbai": [19.03, 73.03], "thane": [19.22, 72.98], "pune": [18.52, 73.86],
  "bangalore": [12.97, 77.59], "bengaluru": [12.97, 77.59], "hyderabad": [17.39, 78.49], "secunderabad": [17.44, 78.50],
  "chennai": [13.08, 80.27], "kolkata": [22.57, 88.36], "ahmedabad": [23.02, 72.57], "jaipur": [26.91, 75.79],
  "chandigarh": [30.73, 76.78], "mohali": [30.70, 76.72], "panchkula": [30.69, 76.86], "lucknow": [26.85, 80.95],
  "indore": [22.72, 75.86], "bhopal": [23.26, 77.41], "patna": [25.59, 85.14], "ranchi": [23.34, 85.31],
  "bhubaneswar": [20.30, 85.82], "guwahati": [26.14, 91.74], "kochi": [9.93, 76.27], "cochin": [9.93, 76.27],
  "thiruvananthapuram": [8.52, 76.94], "trivandrum": [8.52, 76.94], "coimbatore": [11.02, 76.96],
  "surat": [21.17, 72.83], "vadodara": [22.31, 73.18], "nagpur": [21.15, 79.09], "nashik": [20.00, 73.79],
  "dehradun": [30.32, 78.03], "shimla": [31.10, 77.17], "amritsar": [31.63, 74.87], "ludhiana": [30.90, 75.86],
  "jalandhar": [31.33, 75.58], "agra": [27.18, 78.01], "varanasi": [25.32, 82.97], "kanpur": [26.45, 80.33],
  "prayagraj": [25.44, 81.85], "allahabad": [25.44, 81.85], "udaipur": [24.59, 73.71], "jodhpur": [26.24, 73.02],
  "goa": [15.49, 73.83], "panaji": [15.49, 73.83], "mysore": [12.30, 76.64], "mysuru": [12.30, 76.64],
  "mangalore": [12.91, 74.86], "visakhapatnam": [17.69, 83.22], "vijayawada": [16.51, 80.65], "raipur": [21.25, 81.63],
  "jammu": [32.73, 74.86], "srinagar": [34.08, 74.80], "gwalior": [26.22, 78.18], "jabalpur": [23.18, 79.99],
  "jamshedpur": [22.80, 86.20], "dhanbad": [23.80, 86.43], "siliguri": [26.73, 88.40], "madurai": [9.93, 78.12],
  "kota": [25.21, 75.86], "ajmer": [26.45, 74.64], "rohtak": [28.90, 76.61], "hisar": [29.15, 75.72],
  "ambala": [30.38, 76.78], "karnal": [29.69, 76.99], "panipat": [29.39, 76.96], "sonipat": [28.99, 77.02],
  "meerut": [28.98, 77.71], "bareilly": [28.37, 79.43], "moradabad": [28.84, 78.77], "aligarh": [27.90, 78.08],
  "gorakhpur": [26.76, 83.37], "mathura": [27.49, 77.67], "haridwar": [29.95, 78.16], "rishikesh": [30.09, 78.27],
  "gangtok": [27.34, 88.61], "shillong": [25.58, 91.89], "imphal": [24.82, 93.94], "aurangabad": [19.88, 75.34],
  "kolhapur": [16.71, 74.24], "rajkot": [22.30, 70.80], "gandhinagar": [23.22, 72.64], "bhavnagar": [21.76, 72.15],
  "pondicherry": [11.94, 79.81], "puducherry": [11.94, 79.81], "kozhikode": [11.26, 75.78], "thrissur": [10.53, 76.21]
};
function thParseExactMD(it) {
  if (!it || it.dateApprox) return null;
  const s = it.dDate || it.dateLabel || "";
  const MON = { jan: 0, feb: 1, mar: 2, apr: 3, may: 4, jun: 5, jul: 6, aug: 7, sep: 8, oct: 9, nov: 10, dec: 11 };
  let m = s.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (m) return { y: +m[1], mo: +m[2] - 1, d: +m[3] };
  m = s.match(/(\d{1,2})\s+([A-Za-z]{3,9})\s+(\d{4})/);
  if (m) { const mo = MON[m[2].slice(0, 3).toLowerCase()]; if (mo != null) return { y: +m[3], mo, d: +m[1] }; }
  return null;
}
function theatreOnThisDayHtml(items) {
  const now = new Date(), tMo = now.getMonth(), tD = now.getDate(), tY = now.getFullYear();
  const hits = [];
  for (const it of (items || [])) {
    const dt = thParseExactMD(it);
    if (dt && dt.mo === tMo && dt.d === tD && dt.y < tY) hits.push({ it, ago: tY - dt.y });
  }
  if (!hits.length) return "";
  hits.sort((a, b) => a.ago - b.ago);
  const rows = hits.map(({ it, ago }) => `<button class="th-otd-item" type="button" data-thjump="${esc(it.editKey)}"><span class="th-otd-yr">${ago} ${ago === 1 ? "yr" : "yrs"} ago</span><b>${esc(it.title)}</b><small>${esc([it.venue ? it.venue.split(",")[0] : "", it.f && it.f.rating ? `★ ${it.f.rating}` : ""].filter(Boolean).join(" · "))}</small></button>`).join("");
  return `<div class="th-otd"><span class="th-otd-k">On this day</span><div class="th-otd-list">${rows}</div></div>`;
}
function theatreSpinHtml(items) {
  if (!items || !items.length) return "";
  let it = items.find((x) => x.editKey === THEATRE.spinKey);
  if (!it) { it = items[Math.floor(Math.random() * items.length)]; THEATRE.spinKey = it.editKey; }
  const venueStr = (it.venues && it.venues.length ? it.venues.join(" / ") : it.venue) || "Cinema hall not logged";
  const pplStr = it.people && it.people.length ? it.people.join(", ") : "";
  const badges = [it.f && it.f.rating ? `★ ${it.f.rating}` : "", it.imax ? "IMAX" : "", it.doubleBill ? "Double bill" : "", it.rewatch ? `${it.watchCount || 2}× Rewatch` : ""].filter(Boolean);
  return `<section class="th-st-sec"><div class="th-st-sh"><div><span class="th-st-kicker">Memory Flashback</span><h2>Spin the reel</h2></div><button class="th-btn-save" type="button" data-thspin>Spin again</button></div><div class="th-spin-stub"><div class="th-spin-p">${theatrePosterImg(it.f, it.title, it.releaseYear)}</div><div class="th-spin-body"><div class="th-spin-top"><span class="th-spin-no">ADMIT ONE · #${String(it.pos).padStart(3, "0")}</span>${badges.length ? `<div class="th-spin-badges">${badges.map((b) => `<span>${esc(b)}</span>`).join("")}</div>` : ""}</div><h3>${esc(it.title)}${it.releaseYear ? ` <small>(${it.releaseYear})</small>` : ""}</h3><div class="th-spin-meta"><div><span>Cinema</span><b>${esc(venueStr)}</b></div><div><span>When</span><b>${esc([it.dateLabel || (it.year ? String(it.year) : "—"), it.showtime || ""].filter(Boolean).join(" · "))}</b></div>${pplStr ? `<div><span>With</span><b>${esc(pplStr)}</b></div>` : ""}${it.price ? `<div><span>Ticket</span><b>${esc(it.price)}</b></div>` : ""}</div>${it.note ? `<p class="th-spin-note">${esc(it.note)}</p>` : ""}<div class="th-spin-acts"><button class="th-btn-ghost th-sm" type="button" data-thjump="${esc(it.editKey)}">Open full entry</button><button class="th-btn-ghost th-sm" type="button" data-thstub="${esc(it.editKey)}">View ticket stub</button></div></div></div></section>`;
}
function theatreIndiaMapHtml(items) {
  const cMap = new Map();
  for (const it of (items || [])) {
    const cs = (it.cities && it.cities.length) ? it.cities : (it.city ? [it.city] : []);
    for (const c of cs) {
      if (!c) continue;
      if (!cMap.has(c)) cMap.set(c, { name: c, items: [], venues: new Map(), years: new Set() });
      const g = cMap.get(c);
      g.items.push(it);
      if (it.year && it.year >= 2012) g.years.add(it.year);
      for (const vn of (it.venues || [])) if (!extractCity(vn) || extractCity(vn) === c) g.venues.set(vn, (g.venues.get(vn) || 0) + 1);
    }
  }
  const list = [...cMap.values()].sort((a, b) => b.items.length - a.items.length);
  if (!list.length) return "";
  if (!THEATRE.mapCity || !cMap.has(THEATRE.mapCity)) THEATRE.mapCity = list[0].name;
  const proj = (lat, lon) => [Math.round(((lon - 68) / (97.5 - 68)) * 312 + 24), Math.round(((37 - lat) / (37 - 7)) * 374 + 18)];
  const maxN = Math.max(1, list[0].items.length);
  const pinned = [], unpinned = [];
  for (const g of list) {
    const ll = TH_CITY_COORDS[g.name.toLowerCase().trim()];
    if (ll) { const [x, y] = proj(ll[0], ll[1]); pinned.push({ ...g, x, y }); }
    else unpinned.push(g);
  }
  const indiaPath = "M122,20 L138,18 L156,28 L168,46 L160,64 L166,78 L184,92 L206,108 L234,118 L260,122 L276,112 L292,118 L314,104 L334,116 L326,136 L308,148 L302,172 L290,186 L278,166 L268,176 L256,172 L248,196 L224,218 L196,246 L174,274 L160,308 L152,346 L132,384 L120,388 L108,358 L98,320 L86,284 L76,248 L72,214 L52,202 L38,184 L54,174 L42,162 L58,144 L76,120 L92,98 L102,72 L106,46 Z";
  const pinsSvg = pinned.slice().reverse().map((g) => {
    const r = Math.max(5.5, Math.min(18, 5 + Math.sqrt(g.items.length / maxN) * 13));
    const on = g.name === THEATRE.mapCity;
    return `<g class="th-mpin${on ? " is-on" : ""}" data-thmap-city="${esc(g.name)}" role="button" tabindex="0" aria-label="${esc(g.name)}: ${g.items.length} screenings"><circle class="th-mpin-halo" cx="${g.x}" cy="${g.y}" r="${(r + (on ? 9 : 4)).toFixed(1)}"/><circle class="th-mpin-dot" cx="${g.x}" cy="${g.y}" r="${r.toFixed(1)}"/><text class="th-mpin-lbl" x="${g.x}" y="${(g.y - r - 5).toFixed(1)}" text-anchor="middle">${esc(g.name)}</text></g>`;
  }).join("");
  const sel = cMap.get(THEATRE.mapCity) || list[0];
  const rated = sel.items.filter((i) => i.f && i.f.rating);
  const aR = rated.length ? avg(rated.map((i) => i.f.rating)) : null;
  const yrs = [...sel.years].sort((a, b) => a - b);
  const span = yrs.length >= 2 && yrs[0] !== yrs[yrs.length - 1] ? `${yrs[0]}–${yrs[yrs.length - 1]}` : (yrs[0] ? String(yrs[0]) : "");
  const vPills = [...sel.venues.entries()].sort((a, b) => b[1] - a[1]).slice(0, 8).map(([vn, n]) => `<button class="th-mp-v" type="button" data-thvenue="${esc(vn)}">${esc(vn.split(",")[0])} <b>${n}</b></button>`).join("");
  const posters = sel.items.slice(0, 18).map((it) => `<button class="th-bfilm" type="button" data-thjump="${esc(it.editKey)}" title="${esc(it.title)}"><span class="th-bposter">${theatrePosterImg(it.f, it.title, it.releaseYear)}${it.f && it.f.rating ? `<i class="th-bstar">${stars(it.f.rating)}</i>` : ""}</span><span class="th-bfttl">${esc(it.title)}</span></button>`).join("");
  const cityChips = list.map((g) => `<button class="th-btn-ghost th-sm${g.name === sel.name ? " is-on" : ""}" type="button" data-thmap-city="${esc(g.name)}">${esc(g.name)} (${g.items.length})</button>`).join("");
  return `<section class="th-st-sec"><div class="th-st-sh"><div><span class="th-st-kicker">Atlas</span><h2>Interactive cinema map</h2></div><span class="th-st-meta">${plural(list.length, "city")} · tap any glowing pin</span></div><div class="th-map-grid"><div class="th-st-card th-map-stage"><svg class="th-map-svg" viewBox="0 0 360 410" role="img" aria-label="Cinema map of India"><defs><radialGradient id="thMapGlow" cx="50%" cy="50%" r="50%"><stop offset="0%" stop-color="#e8c170" stop-opacity="0.55"/><stop offset="100%" stop-color="#e8c170" stop-opacity="0"/></radialGradient></defs><path class="th-map-land" d="${indiaPath}"/>${pinsSvg}</svg><div class="th-map-chips">${cityChips}</div></div><div class="th-st-card th-map-panel"><div class="th-st-h"><div><h3>${esc(sel.name)}</h3><small class="th-map-sub">${plural(sel.items.length, "screening")}${aR ? ` · ★ ${aR.toFixed(2)}` : ""}${span ? ` · ${span}` : ""}</small></div><button class="th-btn-ghost th-sm" type="button" ${dl(D.films(`${sel.name} cinema trips`, plural(sel.items.length, "screening"), sel.items.map((i) => i.f), { sort: "given" }))}>All ${sel.items.length}</button></div>${vPills ? `<div class="th-map-venues">${vPills}</div>` : ""}<div class="th-map-wall">${posters}</div></div></div></section>`;
}
function theatreBracketStart(items, size) {
  const pool = (items || []).filter((i) => i.f && i.f.rating >= 4).slice().sort((a, b) => b.f.rating - a.f.rating || b.pos - a.pos);
  const src = pool.length >= 4 ? pool : (items || []).slice();
  const n = size === 16 && src.length >= 16 ? 16 : (src.length >= 8 ? 8 : (src.length >= 4 ? 4 : 0));
  if (!n) { THEATRE.bracket = null; return; }
  const top = src.slice(0, Math.min(src.length, n * 2));
  for (let i = top.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [top[i], top[j]] = [top[j], top[i]]; }
  THEATRE.bracket = { size: n, round: 1, match: 0, cur: top.slice(0, n).map((x) => x.editKey), next: [], history: [], champ: null };
}
function theatreBracketPick(side) {
  const br = THEATRE.bracket;
  if (!br || br.champ) return;
  const a = br.cur[br.match * 2], b = br.cur[br.match * 2 + 1];
  const win = side === 0 ? a : b, lose = side === 0 ? b : a;
  if (!win) return;
  br.next.push(win);
  br.history.push({ round: br.round, win, lose });
  br.match++;
  if (br.match * 2 >= br.cur.length) {
    if (br.next.length === 1) { br.champ = br.next[0]; }
    else { br.cur = br.next; br.next = []; br.round++; br.match = 0; }
  }
}
function theatreBracketHtml(items) {
  if (!items || items.length < 4) return "";
  const byK = new Map(items.map((i) => [i.editKey, i]));
  if (!THEATRE.bracket) theatreBracketStart(items, THEATRE.brSize);
  const br = THEATRE.bracket;
  if (!br) return "";
  const szTabs = [8, 16].filter((n) => items.length >= n).map((n) => `<button class="th-btn-ghost th-sm${THEATRE.brSize === n ? " is-on" : ""}" type="button" data-thbr-size="${n}">Top ${n}</button>`).join("");
  const head = `<div class="th-st-sh"><div><span class="th-st-kicker">Knockout Tournament</span><h2>Best theatre night bracket</h2></div><div class="th-br-ctl">${szTabs}<button class="th-btn-ghost th-sm" type="button" data-thbr-new>Shuffle new</button></div></div>`;
  if (br.champ && byK.has(br.champ)) {
    const ch = byK.get(br.champ);
    const beat = br.history.filter((h) => h.win === br.champ).map((h) => byK.get(h.lose)).filter(Boolean);
    return `<section class="th-st-sec">${head}<div class="th-st-card th-br-champ"><div class="th-br-cp">${theatrePosterImg(ch.f, ch.title, ch.releaseYear)}</div><div class="th-br-cb"><span class="th-br-crown">All-Time #1 Theatre Night</span><h3>${esc(ch.title)}${ch.releaseYear ? ` <small>(${ch.releaseYear})</small>` : ""}</h3><p class="th-br-cmeta">${esc([ch.f && ch.f.rating ? `★ ${ch.f.rating}` : "", ch.venue ? ch.venue.split(",")[0] : "", ch.dateLabel || ""].filter(Boolean).join(" · "))}</p>${beat.length ? `<div class="th-br-path"><span>Defeated on the way:</span> ${beat.map((x) => `<b>${esc(x.title)}</b>`).join(" → ")}</div>` : ""}<div class="th-spin-acts"><button class="th-btn-save" type="button" data-thbr-new>Play again</button><button class="th-btn-ghost th-sm" type="button" data-thjump="${esc(ch.editKey)}">Open entry</button></div></div></div></section>`;
  }
  const a = byK.get(br.cur[br.match * 2]), b = byK.get(br.cur[br.match * 2 + 1]);
  if (!a || !b) { theatreBracketStart(items, THEATRE.brSize); return ""; }
  const left = br.cur.length;
  const rName = left === 2 ? "Grand Final" : left === 4 ? "Semifinals" : left === 8 ? "Quarterfinals" : `Round of ${left}`;
  const mCard = (it, side) => `<button class="th-br-card" type="button" data-thbr-pick="${side}"><span class="th-br-img">${theatrePosterImg(it.f, it.title, it.releaseYear)}</span><span class="th-br-info"><b>${esc(it.title)}</b><small>${esc([it.releaseYear ? String(it.releaseYear) : "", it.f && it.f.rating ? `★ ${it.f.rating}` : ""].filter(Boolean).join(" · "))}</small><small class="th-br-ven">${esc([it.venue ? it.venue.split(",")[0] : "", it.dateLabel || ""].filter(Boolean).join(" · "))}</small></span><span class="th-br-cta">Pick winner</span></button>`;
  return `<section class="th-st-sec">${head}<div class="th-st-card th-br-arena"><div class="th-br-prog"><b>${rName}</b><span>Match ${br.match + 1} of ${left / 2} · tap the night that wins</span></div><div class="th-br-vs">${mCard(a, 0)}<span class="th-br-or">VS</span>${mCard(b, 1)}</div></div></section>`;
}
function theatreCollageHtml(items) {
  if (!items || items.length < 4) return "";
  const yMap = new Map();
  for (const it of items) if (it.year && it.year >= 2012) yMap.set(it.year, (yMap.get(it.year) || 0) + 1);
  const yrOpts = [...yMap.entries()].filter(([, n]) => n >= 4).sort((a, b) => b[0] - a[0]).map(([y, n]) => [String(y), `${y} (${n})`]);
  const scopes = [["all", `All-time (${items.length})`], ["top", "Top rated (4.5★+)"], ...yrOpts];
  const ratios = [["phone", "Phone wallpaper (9:16)"], ["desktop", "Desktop wallpaper (16:9)"], ["square", "Square mosaic (1:1)"]];
  return `<section class="th-st-sec"><div class="th-st-sh"><div><span class="th-st-kicker">Wall Art</span><h2>Poster collage &amp; wallpaper maker</h2></div><span class="th-st-meta">Borderless high-res mosaic · previews in browser</span></div><div class="th-st-card th-col-bar"><div class="th-col-ctls"><select class="th-sel" data-thcol-scope aria-label="Collage scope">${scopes.map(([k, l]) => `<option value="${esc(k)}"${THEATRE.colScope === k ? " selected" : ""}>${esc(l)}</option>`).join("")}</select><select class="th-sel" data-thcol-ratio aria-label="Collage format">${ratios.map(([k, l]) => `<option value="${esc(k)}"${THEATRE.colRatio === k ? " selected" : ""}>${esc(l)}</option>`).join("")}</select><label class="th-col-chk"><input type="checkbox" data-thcol-foot${THEATRE.colFooter ? " checked" : ""}> Title strip</label></div><button class="th-btn-save" type="button" data-thcol-go>Create collage</button></div></section>`;
}
async function theatreMakeCollage(items, scope, ratio, showFooter, btnEl) {
  let pool = (items || []).slice();
  let lbl = "ALL-TIME";
  if (scope === "top") { pool = pool.filter((i) => i.f && i.f.rating >= 4.5); lbl = "TOP RATED"; }
  else if (scope && scope !== "all") { pool = pool.filter((i) => String(i.year || "") === String(scope)); lbl = String(scope); }
  if (!pool.length) return;
  const dims = ratio === "desktop" ? [1920, 1080, 10, 4] : ratio === "square" ? [1440, 1440, 7, 5] : [1080, 1920, 5, 6];
  const [W, H, cols, rows] = dims;
  const need = cols * rows;
  const withP = pool.map((it) => { const m = metaOf(it.f), bk = (!m || !m.poster) ? matchTheatreBooking(it.title, it.releaseYear) : null; return { it, p: (m && m.poster) || (bk && bk.poster) || "" }; });
  const chosen = [];
  const src = withP.filter((x) => x.p).length >= Math.min(8, need) ? withP.filter((x) => x.p) : withP;
  for (let i = 0; i < need; i++) chosen.push(src[i % src.length]);
  const prevTxt = btnEl ? btnEl.textContent : "";
  if (btnEl) { btnEl.disabled = true; btnEl.textContent = "Building mosaic…"; }
  try {
    const loadImg = (url) => new Promise((res) => {
      if (!url) { res(null); return; }
      const img = new Image();
      img.crossOrigin = "anonymous";
      const tm = setTimeout(() => res(null), 5000);
      img.onload = () => { clearTimeout(tm); res(img); };
      img.onerror = () => { clearTimeout(tm); res(null); };
      img.src = url;
    });
    const base = typeof imgBase === "function" ? imgBase("w342") : "";
    const imgs = [];
    for (let i = 0; i < chosen.length; i += 8) {
      const part = await Promise.all(chosen.slice(i, i + 8).map((x) => loadImg(x.p ? base + x.p : "")));
      imgs.push(...part);
    }
    const cv = document.createElement("canvas");
    cv.width = W; cv.height = H;
    const g = cv.getContext("2d");
    if (!g) return;
    g.fillStyle = "#0b0a0f"; g.fillRect(0, 0, W, H);
    const cw = W / cols, ch = H / rows;
    for (let i = 0; i < need; i++) {
      const r = Math.floor(i / cols), c = i % cols, x = Math.round(c * cw), y = Math.round(r * ch);
      const w = Math.ceil(cw) + 1, h = Math.ceil(ch) + 1;
      const im = imgs[i];
      if (im && im.naturalWidth) {
        const sc = Math.max(w / im.naturalWidth, h / im.naturalHeight);
        const dw = im.naturalWidth * sc, dh = im.naturalHeight * sc;
        g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip();
        g.drawImage(im, x + (w - dw) / 2, y + (h - dh) / 2, dw, dh);
        g.restore();
      } else {
        g.fillStyle = "#181520"; g.fillRect(x, y, w, h);
        g.strokeStyle = "rgba(232,193,112,0.22)"; g.strokeRect(x + 6, y + 6, w - 12, h - 12);
        g.fillStyle = "#f7f4ec"; g.font = "600 18px Georgia, serif";
        g.fillText(String(chosen[i].it.title || "").slice(0, 18), x + 14, y + h / 2);
      }
    }
    const vig = g.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.25, W / 2, H / 2, Math.max(W, H) * 0.72);
    vig.addColorStop(0, "rgba(0,0,0,0)"); vig.addColorStop(1, "rgba(8,7,12,0.42)");
    g.fillStyle = vig; g.fillRect(0, 0, W, H);
    if (showFooter) {
      const fh = Math.round(H * 0.085);
      const fg = g.createLinearGradient(0, H - fh * 1.6, 0, H);
      fg.addColorStop(0, "rgba(8,7,12,0)"); fg.addColorStop(1, "rgba(8,7,12,0.92)");
      g.fillStyle = fg; g.fillRect(0, H - fh * 1.6, W, fh * 1.6);
      g.fillStyle = "#e8c170"; g.font = `700 ${Math.round(Math.min(W, H) * 0.022)}px system-ui, sans-serif`;
      g.textAlign = "center";
      g.fillText(`CREDITS ROLL  ·  THEATRE ARCHIVE  ·  ${lbl} (${pool.length} FILMS)`, W / 2, H - Math.round(fh * 0.42));
      g.textAlign = "start";
    }
    theatreDownloadPng(cv, `theatre-collage-${lbl.toLowerCase().replace(/\s+/g, "-")}-${ratio}.png`);
  } finally {
    if (btnEl) { btnEl.disabled = false; btnEl.textContent = prevTxt || "Create collage"; }
  }
}
function theatreWebHtml(items) {
  if (!items || items.length < 3) return "";
  const mode = THEATRE.webMode || "all";
  const hubs = new Map();
  const addHub = (id, name, kind, it) => {
    if (!name) return;
    let h = hubs.get(id);
    if (!h) { h = { id, name, kind, items: [] }; hubs.set(id, h); }
    if (!h.items.some((x) => x.editKey === it.editKey)) h.items.push(it);
  };
  for (const it of items) {
    const m = metaOf(it.f);
    if (mode === "all" || mode === "directors") for (const d of roleNames(m, "d")) addHub(`d:${d}`, d, "Director", it);
    if (mode === "all" || mode === "actors") for (const c of roleNames(m, "c").slice(0, 6)) addHub(`a:${c}`, c, "Actor", it);
    if (mode === "all" || mode === "buddies") for (const p of (it.people || [])) if (p && p !== "Solo") addHub(`b:${p}`, p, "Buddy", it);
  }
  const topHubs = [...hubs.values()].filter((h) => h.items.length >= 2).sort((a, b) => b.items.length - a.items.length || a.name.localeCompare(b.name)).slice(0, 16);
  if (!topHubs.length) return "";
  const byFilm = new Map(items.map((i) => [`f:${i.editKey}`, i]));
  let focus = THEATRE.webFocus;
  if (!focus || (!hubs.has(focus) && !byFilm.has(focus))) focus = topHubs[0].id;
  const isFilmFocus = byFilm.has(focus);
  let centerTitle = "", centerSub = "", spokes = [];
  if (isFilmFocus) {
    const it = byFilm.get(focus);
    centerTitle = it.title;
    centerSub = [it.releaseYear ? String(it.releaseYear) : "", it.f && it.f.rating ? `★ ${it.f.rating}` : ""].filter(Boolean).join(" · ");
    const m = metaOf(it.f);
    for (const d of roleNames(m, "d")) if (hubs.has(`d:${d}`)) spokes.push({ id: `d:${d}`, label: d, sub: "Director", kind: "hub", count: hubs.get(`d:${d}`).items.length });
    for (const c of roleNames(m, "c").slice(0, 5)) if (hubs.has(`a:${c}`)) spokes.push({ id: `a:${c}`, label: c, sub: "Actor", kind: "hub", count: hubs.get(`a:${c}`).items.length });
    for (const p of (it.people || [])) if (p !== "Solo" && hubs.has(`b:${p}`)) spokes.push({ id: `b:${p}`, label: p, sub: "Buddy", kind: "hub", count: hubs.get(`b:${p}`).items.length });
  } else {
    const h = hubs.get(focus);
    centerTitle = h.name;
    centerSub = `${h.kind} · ${plural(h.items.length, "theatre film")}`;
    spokes = h.items.slice(0, 14).map((it) => ({ id: `f:${it.editKey}`, editKey: it.editKey, label: it.title, sub: it.f && it.f.rating ? `★ ${it.f.rating}` : (it.year ? String(it.year) : ""), kind: "film", it }));
  }
  const cx = 240, cy = 180, rad = spokes.length > 10 ? 128 : 114;
  const linesSvg = [], nodesSvg = [];
  spokes.forEach((sp, i) => {
    const ang = (i / Math.max(1, spokes.length)) * Math.PI * 2 - Math.PI / 2;
    const x = Math.round(cx + Math.cos(ang) * rad), y = Math.round(cy + Math.sin(ang) * rad);
    const short = sp.label.length > 16 ? sp.label.slice(0, 15) + "…" : sp.label;
    linesSvg.push(`<line class="th-wline" x1="${cx}" y1="${cy}" x2="${x}" y2="${y}"/>`);
    nodesSvg.push(`<g class="th-wnode${sp.kind === "hub" ? " is-hub" : ""}" data-thweb-focus="${esc(sp.id)}" role="button" tabindex="0"><circle cx="${x}" cy="${y}" r="${sp.kind === "hub" ? 13 : 10}"/><text class="th-wlbl" x="${x}" y="${y + (y < cy ? -16 : 22)}" text-anchor="middle">${esc(short)}</text></g>`);
  });
  const modes = [["all", "All"], ["directors", "Directors"], ["actors", "Actors"], ["buddies", "Buddies"]].map(([k, l]) => `<button class="th-btn-ghost th-sm${mode === k ? " is-on" : ""}" type="button" data-thweb-mode="${k}">${l}</button>`).join("");
  const chips = topHubs.map((h) => `<button class="th-btn-ghost th-sm${focus === h.id ? " is-on" : ""}" type="button" data-thweb-focus="${esc(h.id)}">${esc(h.name)} (${h.items.length})</button>`).join("");
  const sideList = isFilmFocus
    ? `<div class="th-web-slist">${spokes.map((sp) => `<button class="th-rwrow" type="button" data-thweb-focus="${esc(sp.id)}"><span class="th-bav th-wav">${esc(thInitials(sp.label))}</span><span class="th-rwinfo"><b>${esc(sp.label)}</b><small>${esc(sp.sub)} · ${plural(sp.count, "film")}</small></span><span class="th-rwr">Explore →</span></button>`).join("")}</div>`
    : `<div class="th-web-slist">${spokes.slice(0, 8).map((sp) => `<button class="th-rwrow" type="button" data-thjump="${esc(sp.editKey)}"><span class="th-dbimg">${theatrePosterImg(sp.it.f, sp.it.title, sp.it.releaseYear)}</span><span class="th-rwinfo"><b>${esc(sp.label)}</b><small>${esc([sp.it.venue ? sp.it.venue.split(",")[0] : "", sp.it.dateLabel || ""].filter(Boolean).join(" · "))}</small></span><span class="th-rwr">${esc(sp.sub || "Open")}</span></button>`).join("")}</div>`;
  return `<section class="th-st-sec"><div class="th-st-sh"><div><span class="th-st-kicker">Constellation</span><h2>Connection web</h2></div><div class="th-mr-tabs">${modes}</div></div><div class="th-web-grid"><div class="th-st-card th-web-stage"><svg class="th-web-svg" viewBox="0 0 480 360" role="img" aria-label="Theatre connection web">${linesSvg.join("")}${nodesSvg.join("")}<g class="th-wcenter"><circle cx="${cx}" cy="${cy}" r="24"/><text class="th-wclbl" x="${cx}" y="${cy + 38}" text-anchor="middle">${esc(centerTitle.length > 24 ? centerTitle.slice(0, 23) + "…" : centerTitle)}</text></g></svg><div class="th-map-chips">${chips}</div></div><div class="th-st-card th-web-panel"><div class="th-st-h"><div><h3>${esc(centerTitle)}</h3><small class="th-map-sub">${esc(centerSub)}</small></div>${isFilmFocus ? `<button class="th-btn-ghost th-sm" type="button" data-thjump="${esc(byFilm.get(focus).editKey)}">Open film</button>` : ""}</div><p class="th-web-hint">Tap any node in the web to jump through shared directors, actors, and cinema buddies.</p>${sideList}</div></div></section>`;
}
function theatreExploreHtml(items, lib) {
  return `<div class="th-st">${theatreOnThisDayHtml(items)}${theatreSpinHtml(items)}${theatreIndiaMapHtml(items)}${theatreBracketHtml(items)}${theatreCollageHtml(items)}${theatreWebHtml(items)}</div>`;
}
function theatreArchiveHtml(lib, isMobile) {
  const L = theatreList(lib);
  if (!L) return `<div class="empty">Import a Letterboxd list named "Films Watched in Theatres" to build your personal cinema archive.</div>`;
  const editable = typeof canLog === "function" && canLog();
  const items = parseTheatreItems(L, lib);
  theatreFetchMissingTmdb(items);
  theatreFetchIndianReleases(items);
  if (THEATRE.tab === "stats") theatreFetchMissedIndiaTheatrical(items, lib);
  const edits = theatreEdits();
  const descText = edits.desc ? edits.desc.text : (L.desc || "");
  const years = items.map((i) => i.year).filter(Boolean).sort((a, b) => a - b);
  const span = years.length >= 2 ? `${years[0]}–${years[years.length - 1]}` : years.length ? String(years[0]) : "";
  const vCounts = new Map(), pCounts = new Map();
  let doubles = 0, withPrice = 0;
  for (const it of items) {
    for (const vn of (it.venues || [])) vCounts.set(vn, (vCounts.get(vn) || 0) + 1);
    for (const p of it.people) pCounts.set(p, (pCounts.get(p) || 0) + 1);
    if (it.doubleBill) doubles++;
    if (it.hasPrice) withPrice++;
  }
  const venues = [...vCounts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  const people = [...pCounts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  const ledgerParts = [
    `<b>${fmtN(items.length)}</b> screenings`,
    span ? `<b>${esc(span)}</b>` : "",
    vCounts.size ? `<b>${fmtN(vCounts.size)}</b> cinemas` : "",


  ].filter(Boolean);
  const tabs = `<div class="th-tabs" role="tablist" aria-label="Theatre archive view">${[["archive", "Archive"], ["stats", "Stats"], ["explore", "Explore"]].map(([k, l]) => `<button class="th-tab${THEATRE.tab === k ? " is-on" : ""}" type="button" role="tab" aria-selected="${THEATRE.tab === k}" data-thtab="${k}">${l}</button>`).join("")}</div>`;
  const ledger = `<div class="th-ledger"><div class="th-ledger-left">${tabs}<div class="th-ledger-items">${ledgerParts.map((p) => `<span>${p}</span>`).join('<i aria-hidden="true">·</i>')}</div></div><div class="th-ledger-acts">${THEATRE.tab === "archive" ? `<button class="th-btn-ghost${THEATRE.groupByYear ? " is-on" : ""}" type="button" data-thyear-toggle title="Group posters by watch year">By year</button>` : ""}${editable ? `<button class="th-btn-save" type="button" data-thadd>+ Add</button>` : ""}</div></div>`;
  const tags = [["all", "All screenings"], ["missing", "Missing details"], ["imax", "IMAX"], ["double", "Double bills"], ["price", "With ticket price"], ["rewatch", "Theatre rewatches"], ["rerelease", "Re-releases"], ["dubbed", "Hindi dubbed"], ["notes", "With notes"]];
  const yMap = new Map(), sMap = new Map(); for (const it of items) { if (it.year && it.year >= 2012) yMap.set(it.year, (yMap.get(it.year) || 0) + 1); for (const st of (it.showtimes || [])) sMap.set(st, (sMap.get(st) || 0) + 1); } const yearOpts = [...yMap.entries()].sort((a, b) => b[0] - a[0]).map(([y, n]) => [String(y), `${y} (${n})`]);
  const showOpts = TH_SHOWTIMES.filter((st) => sMap.has(st)).map((st) => [st, `${st} (${sMap.get(st)})`]);
  const sorts = [["recent", "Latest first"], ["oldest", "Earliest first"], ["year-desc", "Watch year (newest)"], ["year-asc", "Watch year (oldest)"], ["rating", "Highest rated"]];
  const sel = (attr, label, val, opts) => `<select class="th-sel" ${attr} aria-label="${esc(label)}">${opts.map(([k, l]) => `<option value="${esc(k)}"${val === k ? " selected" : ""}>${esc(l)}</option>`).join("")}</select>`;
  const activeFiltN = [THEATRE.year, THEATRE.venue, THEATRE.person, THEATRE.showtime, THEATRE.tag !== "all" ? THEATRE.tag : ""].filter(Boolean).length; const drawerOpen = THEATRE.filtersOpen || THEATRE.selectMode; const filterDrawer = drawerOpen ? `<div class="th-selects" style="flex-basis:100%;padding-top:8px;border-top:1px solid var(--line);">${yearOpts.length ? sel("data-thsel-year", "Filter by watch year", THEATRE.year, [["", "All years"], ...yearOpts]) : ""}${venues.length ? sel("data-thsel-venue", "Filter by cinema", THEATRE.venue, [["", "All cinemas"], ...venues.map(([v, n]) => [v, `${v} (${n})`])]) : ""}${people.length ? sel("data-thsel-person", "Filter by companion", THEATRE.person, [["", "Anyone"], ...people.map(([p, n]) => [p, p === "Solo" ? `Solo (${n})` : `With ${p} (${n})`])]) : ""}${showOpts.length ? sel("data-thsel-showtime", "Filter by showtime", THEATRE.showtime, [["", "All showtimes"], ...showOpts]) : ""}${sel("data-thsel-tag", "Filter by tag", THEATRE.tag, tags)}${editable ? `<button class="th-btn-ghost${THEATRE.showMissing ? " is-on" : ""}" type="button" data-thmissing-toggle title="Toggle missing-details icons on posters">Missing icons</button><button class="th-btn-ghost${THEATRE.selectMode ? " is-on" : ""}" type="button" data-thselect-toggle>${THEATRE.selectMode ? "Done selecting" : "Bulk select"}</button><button class="th-btn-ghost" type="button" data-thclean-open title="Find and merge duplicate cinema or companion names">Clean names</button><button class="th-btn-ghost" type="button" data-thdrive-open title="Auto-backup CSV to Google Drive every 90 days">Drive backup</button>` : ""}<button class="th-btn-ghost" type="button" data-thexport-csv title="Download full theatre archive as CSV">Export CSV</button>${activeFiltN ? `<button class="th-btn-ghost" type="button" data-thclear>Clear</button>` : ""}</div>` : ""; const toolbar = `<div class="th-toolbar"><input class="th-search" id="theatre-q" type="search" value="${esc(THEATRE.q)}" placeholder="Search films, cinemas, cities, or notes…" aria-label="Search theatre archive">${sel("data-thsel-sort", "Sort screenings", THEATRE.sort, sorts)}<button class="th-btn-ghost${drawerOpen || activeFiltN || THEATRE.showMissing ? " is-on" : ""}" type="button" data-thfilt-toggle aria-expanded="${drawerOpen ? "true" : "false"}">${activeFiltN ? `Filters (${activeFiltN})` : "Filters"}</button>${filterDrawer}</div>`;
  const desc = editable && THEATRE.editDesc ? `<form class="th-form th-footform" data-thdescform><div class="th-fhead"><b>Special &amp; film-society screenings</b></div><label class="th-field"><textarea name="text" rows="4" placeholder="Film society screenings, festivals, 35mm notes…">${esc(descText)}</textarea></label><div class="th-factions"><button class="th-btn-save" type="submit">Save</button><button class="th-btn-ghost" type="button" data-thdesccancel>Cancel</button>${edits.desc ? `<button class="th-btn-ghost" type="button" data-thdescreset>Reset to import</button>` : ""}</div></form>` : (descText || editable) ? `<div class="th-special"><div class="th-special-h"><span class="th-lbl">Special &amp; film-society screenings</span>${editable ? `<button class="th-btn-ghost th-sm" type="button" data-theditdesc>Edit</button>` : ""}</div>${descText ? `<p>${esc(descText)}</p>` : `<p class="muted">Add notes for film society screenings, festivals, or 35mm shows.</p>`}</div>` : "";
  if (THEATRE.tab === "stats") {
    const modal = theatreModalHtml(items, editable);
    return `<div class="th-wrap" data-thmobile="${isMobile ? "1" : "0"}">${ledger}${theatreStatsHtml(items, lib)}${modal}</div>`;
  }
  if (THEATRE.tab === "explore") {
    const modal = theatreModalHtml(items, editable);
    return `<div class="th-wrap" data-thmobile="${isMobile ? "1" : "0"}">${ledger}${theatreExploreHtml(items, lib)}${modal}</div>`;
  }
  theatreMaybeAutoBackup(items, editable); const filtered = theatreFilterItems(items);
  const bulkBar = editable && THEATRE.selectMode ? theatreBulkBarHtml(filtered, items) : "";
  return `<div class="th-wrap" data-thmobile="${isMobile ? "1" : "0"}">${ledger}${theatreOnThisDayHtml(items)}${toolbar}${bulkBar}<div id="theatre-list">${theatreCardsHtml(filtered, items.length, isMobile, items)}</div>${desc}</div>`;
}
function theatreRedraw() { const isM = typeof SITE_DEVICE !== "undefined" && SITE_DEVICE === "phone"; if (isM) { render(); return; } if (state.page === "drill" && state.drill && state.drill.kind === "theatres") renderDrillPage(); }
function theatreCurrentLib() {
  const wrap = document.querySelector(".th-wrap");
  const isM = wrap ? wrap.dataset.thmobile === "1" : (typeof SITE_DEVICE !== "undefined" && SITE_DEVICE === "phone");
  return isM ? state.lib : (state.mode === "mine" && MY_LIB ? MY_LIB : EXAMPLE_LIB);
}
function theatreSyncBulkUi() {
  const n = THEATRE.selected.size;
  const cnt = document.getElementById("th-bulk-cnt");
  if (cnt) cnt.innerHTML = `<b>${n}</b> selected`;
  const btn = document.getElementById("th-bulk-apply");
  if (btn) { btn.disabled = !n; btn.textContent = `Apply to ${n} ${n === 1 ? "film" : "films"}`; }
}
function theatreAppendVenueRow(listEl) {
  if (!listEl) return;
  const row = document.createElement("div");
  row.className = "th-evrow";
  row.innerHTML = `<input name="extraVenue" type="text" list="th-dl-venues" autocomplete="off" placeholder="Additional cinema…"><input name="extraCity" type="text" list="th-dl-cities" autocomplete="off" placeholder="City…"><select name="extraShowtime" aria-label="Additional showtime"><option value="">Showtime</option>${TH_SHOWTIMES.map((x) => `<option value="${x}">${x}</option>`).join("")}</select><button class="th-btn-ghost th-sm" type="button" data-thdel-venue aria-label="Remove visit">×</button>`;
  listEl.appendChild(row);
  const inp = row.querySelector("input"); if (inp) inp.focus();
}
document.addEventListener("change", (e) => {
  const s = e.target;
  if (!s) return;
  if (s.name === "rewatch" && s.closest && s.closest("form[data-thform]")) {
    const form = s.closest("form"), box = form.querySelector("[data-thextra-venues]"), listEl = box && box.querySelector("[data-thev-list]");
    if (box) {
      box.classList.toggle("is-hide", !s.checked);
      if (s.checked && listEl && !listEl.children.length) theatreAppendVenueRow(listEl);
    }
    if (s.checked && form.elements.watchCount && (+form.elements.watchCount.value || 1) < 2) form.elements.watchCount.value = "2";
    return;
  }
  if (s.hasAttribute("data-thcol-foot")) { THEATRE.colFooter = !!s.checked; return; }
  if (!s.matches || !s.matches(".th-sel")) return; if (s.hasAttribute("data-thwrap-yr")) { THEATRE.wrappedYr = s.value; return; } if (s.hasAttribute("data-thcol-scope")) { THEATRE.colScope = s.value; return; } if (s.hasAttribute("data-thcol-ratio")) { THEATRE.colRatio = s.value; return; }
  if (s.hasAttribute("data-thsel-year")) THEATRE.year = s.value;
  else if (s.hasAttribute("data-thsel-venue")) THEATRE.venue = s.value;
  else if (s.hasAttribute("data-thsel-person")) THEATRE.person = s.value;
  else if (s.hasAttribute("data-thsel-showtime")) THEATRE.showtime = s.value;
  else if (s.hasAttribute("data-thsel-tag")) THEATRE.tag = s.value;
  else if (s.hasAttribute("data-thsel-sort")) THEATRE.sort = s.value;
  theatreRedraw();
});
document.addEventListener("click", (e) => {
  if (e.target && e.target.hasAttribute && e.target.hasAttribute("data-thclosebg")) { THEATRE.open = null; THEATRE.edit = null; THEATRE.buddy = null; THEATRE.venueModal = null; THEATRE.cleanModal = false; THEATRE.driveModal = false; THEATRE.driveMsg = ""; theatreRedraw(); return; }
  const t = e.target.closest && e.target.closest("[data-thspin],[data-thmap-city],[data-thbr-pick],[data-thbr-new],[data-thbr-size],[data-thcol-go],[data-thweb-mode],[data-thweb-focus],[data-thtab],[data-thopen],[data-thclose],[data-thclear],[data-thpick-person],[data-thpick-diary],[data-thpick-venue],[data-thexport-csv],[data-thclean-open],[data-thclean-merge],[data-thclean-manual],[data-thdrive-open],[data-thdrive-clear],[data-thyear-toggle],[data-thbuddy], [data-thvenue],[data-thjump],[data-thstub],[data-thwrap-go],[data-thmmode],[data-thfilt-toggle],[data-thmissing-toggle],[data-thselect-toggle],[data-thselect-all],[data-thselect-clear],[data-thadd-venue],[data-thdel-venue],[data-thedit],[data-thadd],[data-thcancel],[data-threset],[data-thremove],[data-theditdesc],[data-thdesccancel],[data-thdescreset]");
  if (!t) return;
  if (t.dataset.thtab != null) { THEATRE.tab = t.dataset.thtab; THEATRE.open = null; THEATRE.edit = null; THEATRE.buddy = null; THEATRE.venueModal = null; THEATRE.cleanModal = false; THEATRE.driveModal = false; THEATRE.driveMsg = ""; THEATRE.selectMode = false; THEATRE.selected.clear(); THEATRE.bulkMsg = ""; theatreRedraw(); return; }
  if (t.hasAttribute("data-thadd-venue")) { const box = t.closest("[data-thextra-venues]"); theatreAppendVenueRow(box && box.querySelector("[data-thev-list]")); return; }
  if (t.hasAttribute("data-thdel-venue")) { const row = t.closest(".th-evrow"); if (row) row.remove(); return; } if (t.hasAttribute("data-thyear-toggle")) { THEATRE.groupByYear = !THEATRE.groupByYear; theatreRedraw(); return; } if (t.dataset.thbuddy != null) { THEATRE.buddy = t.dataset.thbuddy; THEATRE.venueModal = null; THEATRE.open = null; THEATRE.edit = null; theatreRedraw(); return; } if (t.dataset.thvenue != null) { THEATRE.venueModal = t.dataset.thvenue; THEATRE.buddy = null; THEATRE.open = null; THEATRE.edit = null; theatreRedraw(); return; } if (t.dataset.thjump != null) { THEATRE.buddy = null; THEATRE.venueModal = null; THEATRE.open = t.dataset.thjump; THEATRE.edit = null; theatreRedraw(); return; } if (t.dataset.thstub != null) { const lib = theatreCurrentLib(), L = theatreList(lib); const it = L && parseTheatreItems(L, lib).find((x) => x.editKey === t.dataset.thstub); if (it) theatreDownloadStub(it); return; } if (t.hasAttribute("data-thwrap-go")) { const lib = theatreCurrentLib(), L = theatreList(lib); if (L) theatreDownloadWrapped(parseTheatreItems(L, lib), THEATRE.wrappedYr); return; } if (t.dataset.thmmode != null) { THEATRE.monthMode = t.dataset.thmmode; theatreRedraw(); return; } if (t.hasAttribute("data-thspin")) { const lib = theatreCurrentLib(), L = theatreList(lib), arr = L ? parseTheatreItems(L, lib) : []; if (arr.length > 1) { let pick = arr[Math.floor(Math.random() * arr.length)]; if (pick.editKey === THEATRE.spinKey) pick = arr[(arr.indexOf(pick) + 1) % arr.length]; THEATRE.spinKey = pick.editKey; theatreRedraw(); } return; } if (t.dataset.thmapCity != null) { THEATRE.mapCity = t.dataset.thmapCity; theatreRedraw(); return; } if (t.dataset.thbrPick != null) { theatreBracketPick(+t.dataset.thbrPick); theatreRedraw(); return; } if (t.hasAttribute("data-thbr-new")) { const lib = theatreCurrentLib(), L = theatreList(lib); if (L) theatreBracketStart(parseTheatreItems(L, lib), THEATRE.brSize); theatreRedraw(); return; } if (t.dataset.thbrSize != null) { THEATRE.brSize = +t.dataset.thbrSize || 8; const lib = theatreCurrentLib(), L = theatreList(lib); if (L) theatreBracketStart(parseTheatreItems(L, lib), THEATRE.brSize); theatreRedraw(); return; } if (t.hasAttribute("data-thcol-go")) { const lib = theatreCurrentLib(), L = theatreList(lib); if (L) theatreMakeCollage(parseTheatreItems(L, lib), THEATRE.colScope, THEATRE.colRatio, THEATRE.colFooter, t); return; } if (t.dataset.thwebMode != null) { THEATRE.webMode = t.dataset.thwebMode; THEATRE.webFocus = ""; theatreRedraw(); return; } if (t.dataset.thwebFocus != null) { THEATRE.webFocus = t.dataset.thwebFocus; theatreRedraw(); return; }
  if (t.hasAttribute("data-thfilt-toggle")) { THEATRE.filtersOpen = !THEATRE.filtersOpen; theatreRedraw(); return; }
   if (t.hasAttribute("data-thmissing-toggle")) { THEATRE.showMissing = !THEATRE.showMissing; theatreRedraw(); return; }
  if (t.hasAttribute("data-thselect-toggle")) { THEATRE.selectMode = !THEATRE.selectMode; THEATRE.selected.clear(); THEATRE.bulkMsg = ""; THEATRE.open = null; THEATRE.edit = null; theatreRedraw(); return; }
  if (t.hasAttribute("data-thselect-all")) {
    const lib = theatreCurrentLib(), L = theatreList(lib);
    if (L) { for (const it of theatreFilterItems(parseTheatreItems(L, lib))) THEATRE.selected.add(it.editKey); }
    THEATRE.bulkMsg = "";
    document.querySelectorAll(".th-poster[data-thopen]").forEach((el) => {
      const on = THEATRE.selected.has(el.dataset.thopen);
      el.classList.toggle("is-sel", on); el.setAttribute("aria-pressed", on ? "true" : "false");
      const b = el.querySelector(".th-psel"); if (b) b.textContent = on ? "✓" : "";
    });
    theatreSyncBulkUi(); return;
  }
  if (t.hasAttribute("data-thselect-clear")) {
    THEATRE.selected.clear(); THEATRE.bulkMsg = "";
    document.querySelectorAll(".th-poster.is-sel").forEach((el) => {
      el.classList.remove("is-sel"); el.setAttribute("aria-pressed", "false");
      const b = el.querySelector(".th-psel"); if (b) b.textContent = "";
    });
    theatreSyncBulkUi(); return;
  }
  if (t.dataset.thopen != null) {
    if (THEATRE.selectMode && typeof canLog === "function" && canLog()) {
      const k = t.dataset.thopen;
      const on = !THEATRE.selected.has(k);
      if (on) THEATRE.selected.add(k); else THEATRE.selected.delete(k);
      THEATRE.bulkMsg = "";
      t.classList.toggle("is-sel", on); t.setAttribute("aria-pressed", on ? "true" : "false");
      const b = t.querySelector(".th-psel"); if (b) b.textContent = on ? "✓" : "";
      theatreSyncBulkUi(); return;
    }
    THEATRE.open = t.dataset.thopen; THEATRE.edit = null; theatreRedraw(); return;
  }
  if (t.hasAttribute("data-thclose")) { THEATRE.open = null; THEATRE.edit = null; THEATRE.buddy = null; THEATRE.venueModal = null; THEATRE.cleanModal = false; THEATRE.driveModal = false; THEATRE.driveMsg = ""; if (!t.hasAttribute("data-drill")) theatreRedraw(); return; }
  if (t.dataset.thpickPerson != null) { const form = t.closest("form"), inp = form && form.elements.people; if (inp) { const name = t.dataset.thpickPerson, list = splitPeopleList(inp.value), idx = list.indexOf(name); if (idx >= 0) { list.splice(idx, 1); t.classList.remove("is-on"); } else { list.push(name); t.classList.add("is-on"); } inp.value = list.join(", "); } return; }
  if (t.hasAttribute("data-thpick-diary")) { const form = t.closest("form"); if (form) { if (form.elements.title) form.elements.title.value = t.dataset.t || ""; if (form.elements.year && t.dataset.y) form.elements.year.value = t.dataset.y; if (form.elements.date && t.dataset.d) form.elements.date.value = t.dataset.d; form.querySelectorAll("[data-thpick-diary].is-on").forEach((b) => b.classList.remove("is-on")); t.classList.add("is-on"); } return; } if (t.dataset.thpickVenue != null) { const form = t.closest("form"); if (form) { if (form.elements.venue) form.elements.venue.value = t.dataset.thpickVenue; if (form.elements.city && t.dataset.c) form.elements.city.value = t.dataset.c; form.querySelectorAll("[data-thpick-venue].is-on").forEach((b) => b.classList.remove("is-on")); t.classList.add("is-on"); } return; } if (t.hasAttribute("data-thexport-csv")) { const lib = theatreCurrentLib(), L = theatreList(lib); if (L) theatreExportCsv(parseTheatreItems(L, lib)); return; } if (t.hasAttribute("data-thclean-open")) { THEATRE.cleanModal = true; THEATRE.open = null; THEATRE.edit = null; THEATRE.buddy = null; THEATRE.venueModal = null; theatreRedraw(); return; } if (t.hasAttribute("data-thdrive-open")) { THEATRE.driveModal = true; THEATRE.driveMsg = ""; THEATRE.cleanModal = false; THEATRE.open = null; THEATRE.edit = null; THEATRE.buddy = null; THEATRE.venueModal = null; theatreRedraw(); return; } if (t.hasAttribute("data-thdrive-clear")) { theatreSaveDriveCfg({ url: "", lastAt: 0 }); THEATRE.driveMsg = "Disconnected Google Drive backup."; theatreRedraw(); return; } if (t.dataset.thcleanMerge != null) { const lib = theatreCurrentLib(), L = theatreList(lib); if (L) theatreMergeName(parseTheatreItems(L, lib), t.dataset.thcleanMerge, t.dataset.from, t.dataset.to); return; } if (t.dataset.thcleanManual != null) { const kind = t.dataset.thcleanManual, modal = t.closest(".th-modal"), fSel = modal && modal.querySelector(`[data-thclean-from="${kind}"]`), tSel = modal && modal.querySelector(`[data-thclean-to="${kind}"]`); const fromV = fSel && fSel.value, toV = tSel && tSel.value; if (fromV && toV && fromV !== toV) { const lib = theatreCurrentLib(), L = theatreList(lib); if (L) theatreMergeName(parseTheatreItems(L, lib), kind, fromV, toV); } return; } if (t.hasAttribute("data-thclear")) { THEATRE.q = ""; THEATRE.year = ""; THEATRE.venue = ""; THEATRE.person = ""; THEATRE.showtime = ""; THEATRE.tag = "all"; theatreRedraw(); return; }
  if (t.hasAttribute("data-thadd")) { THEATRE.open = null; THEATRE.edit = "__new__"; THEATRE.editDesc = false; THEATRE.selectMode = false; THEATRE.selected.clear(); theatreRedraw(); return; }
  if (t.dataset.thedit != null) { THEATRE.open = t.dataset.thedit; THEATRE.edit = t.dataset.thedit; THEATRE.editDesc = false; theatreRedraw(); return; }
  if (t.hasAttribute("data-thcancel")) { THEATRE.edit = null; theatreRedraw(); return; }
  if (t.hasAttribute("data-theditdesc")) { THEATRE.editDesc = true; THEATRE.edit = null; THEATRE.open = null; theatreRedraw(); return; }
  if (t.hasAttribute("data-thdesccancel")) { THEATRE.editDesc = false; theatreRedraw(); return; }
  if (t.hasAttribute("data-thdescreset")) { THEATRE.editDesc = false; theatreDeleteRec("th_desc"); return; }
  if (t.dataset.threset != null) { THEATRE.edit = null; theatreDeleteRec(t.dataset.threset); return; }
  if (t.dataset.thremove != null) {
    if (!confirm("Remove this film from your theatre archive?")) return;
    THEATRE.open = null; THEATRE.edit = null;
    if (t.dataset.thadded === "1") theatreDeleteRec(t.dataset.thid);
    else theatreSaveRec({ id: t.dataset.thid || theatreId(t.dataset.thremove), kind: "theatre", user: theatreUser(), k: t.dataset.thremove, hidden: true, at: new Date().toISOString() });
  }
});
document.addEventListener("keydown", (e) => { if (e.key === "Escape" && (THEATRE.open || THEATRE.edit === "__new__" || THEATRE.buddy || THEATRE.venueModal || THEATRE.cleanModal || THEATRE.driveModal)) { THEATRE.open = null; THEATRE.edit = null; THEATRE.buddy = null; THEATRE.venueModal = null; THEATRE.cleanModal = false; THEATRE.driveModal = false; THEATRE.driveMsg = ""; theatreRedraw(); } });
function theatreGmailConflicts(bk, next) {
  if (!bk) return [];
  const diffs = [];
  if (bk.d && next.date !== bk.d) diffs.push(`Date (Gmail: ${bk.d})`);
  const bkV = bk.v ? (normVenue(bk.v) || bk.v) : "";
  if (bkV && !(next.venues || []).includes(bkV)) diffs.push(`Cinema (Gmail: ${bkV})`);
  const bkCity = bkV ? extractCity(bkV) : "";
  if (bkCity && (next.cities || []).length && !(next.cities || []).includes(bkCity)) diffs.push(`City (Gmail: ${bkCity})`);
  if (bk.s && !(next.showtimes || []).includes(bk.s)) diffs.push(`Showtime (Gmail: ${bk.s})`);
  if (bk.p && next.price !== bk.p) diffs.push(`Ticket price (Gmail: ${bk.p})`);
  if (bk.imax && !next.imax) diffs.push("IMAX tag (Gmail: IMAX)");
  if (bk.db && !next.doubleBill) diffs.push("Double bill tag (Gmail: Double bill)");
  return diffs;
}

document.addEventListener("submit", (e) => {
  const f = e.target;
  if (!f || (!f.hasAttribute("data-thform") && !f.hasAttribute("data-thdescform") && !f.hasAttribute("data-thbulkform") && !f.hasAttribute("data-thdriveform"))) return;
  e.preventDefault();
  if (f.hasAttribute("data-thdescform")) { THEATRE.editDesc = false; theatreSaveRec({ id: "th_desc", kind: "theatre-desc", user: theatreUser(), text: f.elements.text.value.trim(), at: new Date().toISOString() }); return; }
  if (f.hasAttribute("data-thdriveform")) { const u = (f.elements.url && f.elements.url.value || "").trim(); if (!u) return; const cfg = theatreDriveCfg(); cfg.url = u; theatreSaveDriveCfg(cfg); THEATRE.driveMsg = "Backing up to Drive…"; theatreRedraw(); const lib = theatreCurrentLib(), L = theatreList(lib); if (L) theatrePushDriveCsv(parseTheatreItems(L, lib), false); return; } if (f.hasAttribute("data-thbulkform")) {
    if (!THEATRE.selected.size) return;
    const lib = theatreCurrentLib(), L = theatreList(lib);
    if (!L) return;
    const all = parseTheatreItems(L, lib);
    const byK = new Map(all.map((it) => [it.editKey, it]));
    const bVenues = splitVenues(f.elements.venue.value);
    const vMode = f.elements.venueMode ? f.elements.venueMode.value : "replace";
    const bCity = f.elements.city.value.trim();
    const bShow = normShowtime(f.elements.showtime.value);
    const bDate = f.elements.date.value.trim();
    const bPeople = splitPeopleList(f.elements.people.value);
    const pMode = f.elements.peopleMode ? f.elements.peopleMode.value : "add";
    const bImax = !!f.elements.imax.checked, bDb = !!f.elements.doubleBill.checked, bRe = !!f.elements.rerelease.checked, bRw = !!f.elements.rewatch.checked, bDub = !!(f.elements.hindiDub && f.elements.hindiDub.checked);
    if (!bVenues.length && !bCity && !bShow && !bDate && !bPeople.length && !bImax && !bDb && !bRe && !bRw && !bDub) { THEATRE.bulkMsg = "Fill at least one field to apply."; theatreRedraw(); return; }
    const now = new Date().toISOString(), u = theatreUser(), recs = [];
    for (const k of THEATRE.selected) {
      const it = byK.get(k);
      if (!it) continue;
      let nextVs = (it.venues && it.venues.length ? it.venues : (it.venue ? [it.venue] : [])).slice();
      if (bVenues.length) {
        if (vMode === "add") { for (const vn of bVenues) if (!nextVs.includes(vn)) nextVs.push(vn); }
        else nextVs = bVenues.slice();
      }
      const nextVenueStr = nextVs.join(" ; ");
      const nextCity = bCity ? normCity(bCity) : (bVenues.length ? [...new Set([...nextVs.map(extractCity), ...(it.cities || [])].filter(Boolean))].join(" ; ") : (it.cities || []).join(" ; "));
      let nextPeople = it.people.slice();
      if (bPeople.length) {
        if (pMode === "replace") nextPeople = bPeople.slice();
        else { for (const p of bPeople) if (!nextPeople.includes(p)) nextPeople.push(p); }
      }
      const nextRw = bRw || nextVs.length > 1 ? true : it.rewatch;
      const nextWc = nextRw ? Math.max(2, nextVs.length, it.watchCount || 2) : 1;
      recs.push({ id: it.editId || theatreId(it.editKey), kind: "theatre", user: u, k: it.added ? (it.f.key || filmKey(it.title, it.releaseYear)) : it.editKey, added: !!it.added, hidden: false, title: it.title, year: it.releaseYear, date: bDate || it.dateLabel, venue: nextVenueStr, city: nextCity, people: nextPeople.join(", "), showtime: bShow || (it.showtimes || []).join(" ; "), price: it.price, doubleBill: bDb ? true : it.doubleBill, imax: bImax ? true : it.imax, rerelease: bRe ? true : it.rerelease, hindiDub: bDub && !it.origHindi ? true : it.hindiDub, rewatch: nextRw, watchCount: nextWc, note: it.note, at: now });
    }
    const gmWarns = [];
    for (const k of THEATRE.selected) {
      const it = byK.get(k);
      if (!it) continue;
      const bk = matchTheatreBooking(it.title, it.releaseYear);
      if (!bk) continue;
      const bkV = bk.v ? (normVenue(bk.v) || bk.v) : "";
      const bkCity = bkV ? extractCity(bkV) : "";
      const ch = [];
      if (bDate && bk.d && bDate !== bk.d) ch.push("Date");
      if (bVenues.length && vMode === "replace" && bkV && !bVenues.includes(bkV)) ch.push("Cinema");
      if (bCity && bkCity && normCity(bCity) !== bkCity) ch.push("City");
      if (bShow && bk.s && bShow !== bk.s) ch.push("Showtime");
      if (ch.length) gmWarns.push(`• ${it.title} (${ch.join(", ")})`);
    }
    if (gmWarns.length) {
      const shown = gmWarns.slice(0, 6).join("\n") + (gmWarns.length > 6 ? `\n…and ${gmWarns.length - 6} more` : "");
      if (!confirm(`You are overriding booking data retrieved from your Gmail for:\n${shown}\n\nProceed and override Gmail booking data?`)) return;
    }
    const count = recs.length;
    THEATRE.selected.clear();
    THEATRE.bulkMsg = `Updated ${count} ${count === 1 ? "film" : "films"}`;
    theatreSaveMany(recs);
    return;
  }
  const key = f.dataset.thform, isNew = key === "__new__", isAdded = f.dataset.thadded === "1";
  const title = f.elements.title.value.trim();
  if (!title) return;
  const year = parseInt(f.elements.year.value, 10) || null;
  const id = isNew ? `tha_${Date.now().toString(36)}` : (f.dataset.thid || theatreId(key));
  const allVs = splitVenues([f.elements.venue.value, ...[...f.querySelectorAll('input[name="extraVenue"]')].map((el) => el.value)].join(" ; "));
  const venueStr = allVs.join(" ; ");
  const allCs = splitCities([f.elements.city ? f.elements.city.value : "", ...[...f.querySelectorAll('input[name="extraCity"]')].map((el) => el.value), ...allVs.map(extractCity)].join(" ; "));
  const allSs = splitShowtimes([f.elements.showtime.value, ...[...f.querySelectorAll('select[name="extraShowtime"]')].map((el) => el.value)].join(" ; "));
  const visitN = Math.max(allVs.length, allCs.length, allSs.length);
  const isRw = !!f.elements.rewatch.checked || (parseInt(f.elements.watchCount.value, 10) > 1) || visitN > 1;
  const finalDate = f.elements.date.value.trim();
  const finalCity = allCs.join(" ; ");
  const finalShow = allSs.join(" ; ");
  const finalPrice = f.elements.price.value.trim();
  const finalDb = !!f.elements.doubleBill.checked;
  const finalImax = !!f.elements.imax.checked;
  const gmDiffs = theatreGmailConflicts(matchTheatreBooking(title, year), { date: finalDate, venues: allVs, cities: allCs, showtimes: allSs, price: finalPrice, imax: finalImax, doubleBill: finalDb });
  if (gmDiffs.length && !confirm(`"${title}" has booking details retrieved from your Gmail:\n• ${gmDiffs.join("\n• ")}\n\nOverride the Gmail booking data with your changes?`)) return;
  const nextK = e.submitter && e.submitter.dataset ? e.submitter.dataset.thnext : "";
  if (nextK) { THEATRE.edit = nextK; THEATRE.open = nextK; } else { THEATRE.edit = null; THEATRE.open = isNew ? id : key; }
  theatreSaveRec({ id, kind: "theatre", user: theatreUser(), k: isNew ? filmKey(title, year) : key, added: isNew || isAdded, hidden: false, title, year, date: finalDate, venue: venueStr, city: finalCity, people: f.elements.people.value.trim(), showtime: finalShow, price: finalPrice, doubleBill: finalDb, imax: finalImax, rerelease: !!f.elements.rerelease.checked, hindiDub: !!(f.elements.hindiDub && f.elements.hindiDub.checked), rewatch: isRw, watchCount: isRw ? Math.max(2, allVs.length, parseInt(f.elements.watchCount.value, 10) || 2) : 1, note: f.elements.note.value.trim(), at: new Date().toISOString() });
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
