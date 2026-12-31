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
const THEATRE = { tab: "archive", q: "", year: "", venue: "", person: "", showtime: "", tag: "all", sort: "recent", open: null, edit: null, editDesc: false, selectMode: false, selected: new Set(), bulkMsg: "", showMissing: true };
const THEATRE_BOOKINGS = [
  { t: "dunepartthree", name: "Dune: Part Three", y: 2026, d: "24 Dec 2026", v: "PVR Priya, Delhi", p: "₹530 (paid ₹128.65)", imax: 1, db: 1, s: "Evening" },
  { t: "king", name: "King", y: 2026, d: "24 Dec 2026", v: "Miraj Maximum, Gurgaon", p: "₹500 (paid ₹94.40)", db: 1, s: "Afternoon", tmdb: 1145110, poster: "/mCeqj456ZX9ylpdgOfUAdffF8xM.jpg" },
  { t: "ramayana", name: "Ramayana", y: 2026, d: "24 Nov 2026", v: "PVR MGF, Gurgaon", p: "₹396 for 4 (paid ₹485.68)", s: "Afternoon", tmdb: 656908, poster: "/vBQ7wks68OhJKlb3RnXSl2yXBXK.jpg" },
  { alias: 1, t: "ramayanariseofalegend", y: 2026, d: "24 Nov 2026", v: "PVR MGF, Gurgaon", p: "₹396 for 4 (paid ₹485.68)", s: "Afternoon", tmdb: 656908, poster: "/vBQ7wks68OhJKlb3RnXSl2yXBXK.jpg" },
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
  zero: 2018, themanwhofeelsnopain: 2019, mardkodardnahihota: 2019, tenet: 2020,
  anactionhero: 2022, avatarthewayofwater: 2022, inception: 2023, talktome: 2023,
  parinda: 2023, dunki: 2024, anatomyofafall: 2024, thezoneofinterest: 2024,
  lostladies: 2024, laapataaladies: 2024, tumbbad: 2024, nosferatu: 2025,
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
      if (bk.s && !showtime) showtime = bk.s;
    }
    let venues = splitVenues(venue);
    venue = venues[0] || "";
    let city = extractCity(venue);
     const wy = THEATRE_WATCH_YEAR[thNormTitle(f.name)];
     if (!rawDate && !(bk && bk.d)) {
       if (wy && (!dDate || +dDate.slice(0, 4) !== wy)) dateLabel = String(wy);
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
    const hasPrice = !!price || /rupees|ticket\s*price|₹/i.test(finalNote);
    const cities = [...new Set([...splitCities(city), ...venues.map(extractCity)].filter(Boolean))];
    const showtimes = splitShowtimes(showtime);
    out.push({ editKey: f.key, editId: ov ? ov.id : theatreId(f.key), edited: !!ov, added: false, f, title, releaseYear, pos: x.pos, note: finalNote, dDate, dateLabel, year, venue, venues, city: cities[0] || "", cities, people, showtime: showtimes[0] || "", showtimes, price, doubleBill, imax, rerelease, origHindi, hindiDub, rewatch, watchCount, hasPrice });
  }
  const filmsByTitle = new Map(((lib && lib.films) || []).map((f) => [titleKey(f.name, f.year), f]));
  let nextPos = L.items.length;
  for (const rec of edits.added.slice().sort((a, b) => String(a.at || "").localeCompare(String(b.at || "")))) {
    if (rec.hidden) continue;
    nextPos++;
    const matched = filmsByTitle.get(titleKey(rec.title, rec.year)) || { key: rec.k || filmKey(rec.title, rec.year), name: rec.title, year: rec.year, rating: null, liked: false, entries: [], reviews: 0, uri: "", listed: true };
    const dateLabel = rec.date || "";
    const year = extractWatchYear(dateLabel);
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
    out.push({ editKey: rec.id, editId: rec.id, edited: true, added: true, f: matched, title: rec.title, releaseYear: rec.year, pos: nextPos, note: rec.note || "", dDate: "", dateLabel, year, venue, venues, city, cities, people, showtime: addShowtimes[0] || "", showtimes: addShowtimes, price: rec.price || "", doubleBill: !!rec.doubleBill, imax: !!rec.imax, rerelease: !!rec.rerelease, origHindi: isHindiOriginal(matched), hindiDub: !isHindiOriginal(matched) && !!rec.hindiDub, rewatch: !!rec.rewatch || (+rec.watchCount > 1), watchCount: (!!rec.rewatch || (+rec.watchCount > 1)) ? Math.max(2, parseInt(rec.watchCount, 10) || 2) : 1, hasPrice });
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
    let doubleBill = !!bk.db, imax = !!bk.imax, rerelease = false, rewatch = false, watchCount = 1, finalNote = "";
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
  const curS = !isNew ? normShowtime(it.showtime) : "";
  const pChips = people.length ? `<div class="th-qp" aria-label="Quick add companions">${people.slice(0, 12).map((p) => `<button class="th-qchip${curP.has(p) ? " is-on" : ""}" type="button" data-thpick-person="${esc(p)}">${esc(p)}</button>`).join("")}</div>` : "";
  const showOpts = `<option value="">— Not set —</option>${TH_SHOWTIMES.map((st) => `<option value="${st}"${curS === st ? " selected" : ""}>${st}</option>`).join("")}`;
  const extraVs = !isNew && it.venues && it.venues.length > 1 ? it.venues.slice(1) : [];
  const extraCs = !isNew && it.cities && it.cities.length > 1 ? it.cities.slice(1) : [];
  const extraSs = !isNew && it.showtimes && it.showtimes.length > 1 ? it.showtimes.slice(1) : [];
  const extraN = Math.max(extraVs.length, extraCs.length, extraSs.length);
  const showExtra = (!isNew && it.rewatch) || extraN > 0;
  const mkExtraRow = (v, c, st) => `<div class="th-evrow"><input name="extraVenue" type="text" list="th-dl-venues" autocomplete="off" value="${esc(v || "")}" placeholder="Additional cinema…"><input name="extraCity" type="text" list="th-dl-cities" autocomplete="off" value="${esc(c || "")}" placeholder="City…"><select name="extraShowtime" aria-label="Additional showtime"><option value="">Showtime</option>${TH_SHOWTIMES.map((x) => `<option value="${x}"${st === x ? " selected" : ""}>${x}</option>`).join("")}</select><button class="th-btn-ghost th-sm" type="button" data-thdel-venue aria-label="Remove visit">×</button></div>`;
  const extraRows = (extraN ? Array.from({ length: extraN }, (_, i) => mkExtraRow(extraVs[i], extraCs[i], extraSs[i])) : (showExtra ? [mkExtraRow("", "", "")] : [])).join("");
  const extraBox = `<div class="th-extra-venues${showExtra ? "" : " is-hide"}" data-thextra-venues><div class="th-evhead"><span>Additional visits (rewatch: theatre, city, showtime)</span><button class="th-btn-ghost th-sm" type="button" data-thadd-venue>+ Add another visit</button></div><div class="th-evlist" data-thev-list>${extraRows}</div></div>`;
  return `<form class="th-form" data-thform="${isNew ? "__new__" : esc(it.editKey)}" data-thid="${isNew ? "" : esc(it.editId)}" data-thadded="${isNew || it.added ? "1" : "0"}"><div class="th-fhead"><b>${isNew ? "Add theatre screening" : `Edit #${String(it.pos).padStart(3, "0")}`}</b></div><div class="th-fgrid"><label class="th-field"><span>Film title</span><input name="title" type="text" required value="${esc(isNew ? "" : it.title)}" placeholder="e.g. Dune: Part Three"></label><label class="th-field"><span>Release year</span><input name="year" type="number" min="1880" max="2035" value="${isNew ? "" : (it.releaseYear || "")}" placeholder="2026"></label><label class="th-field"><span>Watch date / year</span><input name="date" type="text" list="th-dl-years" autocomplete="off" value="${esc(isNew ? "" : it.dateLabel)}" placeholder="e.g. 24 Dec 2026 or 2024"></label><label class="th-field"><span>Cinema / Venue</span><input name="venue" type="text" list="th-dl-venues" autocomplete="off" value="${esc(isNew ? "" : it.venue)}" placeholder="Select or type cinema…"></label><label class="th-field"><span>City</span><input name="city" type="text" list="th-dl-cities" autocomplete="off" value="${esc(isNew ? "" : it.city)}" placeholder="e.g. Delhi, Gurgaon, Patna"></label><label class="th-field"><span>Showtime</span><select name="showtime">${showOpts}</select></label><label class="th-field"><span>Companions (comma-separated)</span><input name="people" type="text" list="th-dl-people" autocomplete="off" value="${esc(isNew ? "" : it.people.join(", "))}" placeholder="e.g. Mayur, Akshay"></label><label class="th-field"><span>Ticket price</span><input name="price" type="text" list="th-dl-prices" autocomplete="off" value="${esc(isNew ? "" : it.price)}" placeholder="e.g. ₹260"></label></div>${pChips}<div class="th-checks"><label><input name="rewatch" type="checkbox"${!isNew && it.rewatch ? " checked" : ""}> Watched more than once</label><label class="th-wcnt"><span>Visits</span><input name="watchCount" type="number" min="1" max="20" value="${!isNew && it.rewatch ? (it.watchCount || 2) : 1}"></label><label><input name="doubleBill" type="checkbox"${!isNew && it.doubleBill ? " checked" : ""}> Double bill</label><label><input name="imax" type="checkbox"${!isNew && it.imax ? " checked" : ""}> IMAX</label><label><input name="rerelease" type="checkbox"${!isNew && it.rerelease ? " checked" : ""}> Re-release</label>${(isNew || !it.origHindi) ? `<label><input name="hindiDub" type="checkbox"${!isNew && it.hindiDub ? " checked" : ""}> Watched in Hindi dubbed</label>` : ""}</div>${extraBox}<label class="th-field"><span>Personal memory / Note</span><textarea name="note" rows="3" placeholder="Any memory, format, or note…">${esc(isNew ? "" : it.note)}</textarea></label><div class="th-factions"><button class="th-btn-save" type="submit">Save</button><button class="th-btn-ghost" type="button" data-thcancel>Cancel</button>${!isNew && it.edited && !it.added ? `<button class="th-btn-ghost" type="button" data-threset="${esc(it.editId)}">Reset to import</button>` : ""}${!isNew ? `<button class="th-btn-ghost th-danger" type="button" data-thremove="${esc(it.editKey)}" data-thid="${esc(it.editId)}" data-thadded="${it.added ? "1" : "0"}">Remove</button>` : ""}</div>${dlist("th-dl-venues", venues)}${dlist("th-dl-cities", cities)}${dlist("th-dl-years", years)}${dlist("th-dl-people", people)}${dlist("th-dl-prices", prices)}</form>`;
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
function theatrePosterImg(f, title, year) {
  const m = metaOf(f), bk = (!m || !m.poster) ? matchTheatreBooking(title, year) : null;
  const p = (typeof showImages === "undefined" || showImages) && ((m && m.poster) || (bk && bk.poster));
  if (p) return `<img src="${imgBase("w342")}${esc(p)}" alt="${esc(title)}" loading="lazy">`;
  return `<span class="th-pblank"><b>${esc(title)}</b>${year ? `<small>${year}</small>` : ""}</span>`;
}
function theatreModalHtml(items, editable) {
  if (editable && THEATRE.edit === "__new__") {
    return `<div class="th-modal-bg" data-thclosebg><div class="th-modal" role="dialog" aria-modal="true" aria-label="Add theatre screening"><button class="th-mclose" type="button" data-thclose aria-label="Close">×</button>${theatreEditFormHtml(null, items)}</div></div>`;
  }
  if (!THEATRE.open) return "";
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
    vList.length ? [vList.length > 1 ? "Cinemas" : "Cinema", vJoined] : null,
    (() => { const cs = it.cities && it.cities.length ? it.cities : (it.city ? [it.city] : []); const cJ = cs.join(" · "); return cs.length && (cs.length > 1 || !vJoined || !vJoined.toLowerCase().includes(cs[0].toLowerCase())) ? [cs.length > 1 ? "Cities" : "City", cJ] : null; })(),
    (() => { const ss = it.showtimes && it.showtimes.length ? it.showtimes : (it.showtime ? [it.showtime] : []); return ss.length ? [ss.length > 1 ? "Showtimes" : "Showtime", ss.join(" · ")] : null; })(),
    it.people.length ? ["With", it.people.join(", ")] : null,
    it.price ? ["Ticket price", it.price] : null,
  ].filter(Boolean);
  const badges = [
    it.imax ? `<span class="th-badge">IMAX</span>` : "",
    it.doubleBill ? `<span class="th-badge">Double bill</span>` : "",
    it.rewatch ? `<span class="th-badge">${it.watchCount > 2 ? `${it.watchCount}× in theatre` : "Theatre rewatch"}</span>` : "",
    it.rerelease ? `<span class="th-badge">Re-release</span>` : "",
    it.hindiDub ? `<span class="th-badge">Hindi dubbed</span>` : "",
  ].filter(Boolean).join("");
  return `<div class="th-modal-bg" data-thclosebg><div class="th-modal" role="dialog" aria-modal="true" aria-label="${esc(it.title)}"><button class="th-mclose" type="button" data-thclose aria-label="Close">×</button><div class="th-mgrid"><div class="th-mart">${theatrePosterImg(f, it.title, it.releaseYear)}</div><div class="th-mbody"><div class="th-mnum">Screening #${String(it.pos).padStart(3, "0")}</div><h3 class="th-mtitle">${esc(it.title)} ${it.releaseYear ? `<small>${it.releaseYear}</small>` : ""}</h3>${f.rating || f.liked ? `<div class="th-mrate">${f.rating ? `<span class="stars">${stars(f.rating)}</span>` : ""}${f.liked ? `<span class="heart">♥</span>` : ""}</div>` : ""}${badges ? `<div class="th-chips">${badges}</div>` : ""}${rows.length ? `<dl class="th-mdetails">${rows.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join("")}</dl>` : `<p class="th-mempty">No booking details added yet.</p>`}${it.note ? `<p class="th-mnote">${esc(it.note)}</p>` : ""}<div class="th-mactions"><button class="th-btn-save" type="button" data-thclose ${dl(D.film(f))}>Open film page</button>${editable ? `<button class="th-btn-ghost" type="button" data-thedit="${esc(it.editKey)}">Edit details</button>` : ""}</div></div></div></div></div>`;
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
  const cards = list.map((it) => {
    const f = it.f;
    const isSel = selMode && THEATRE.selected.has(it.editKey);
    const tag = it.imax ? "IMAX" : it.rewatch ? `${it.watchCount || 2}×` : it.doubleBill ? "DB" : it.hindiDub ? "DUB" : "";
    const vBase = it.venue ? it.venue.split(",")[0] : "";
    const meta = vBase ? (it.venues && it.venues.length > 1 ? `${vBase} +${it.venues.length - 1}` : vBase) : (it.city || it.dateLabel || (it.releaseYear ? String(it.releaseYear) : ""));
    const missHtml = editable && THEATRE.showMissing ? theatreMissingIconsHtml(it, !!(f.rating || f.liked)) : "";
    return `<button class="th-poster${selMode ? " is-pick" : ""}${isSel ? " is-sel" : ""}" type="button" data-thopen="${esc(it.editKey)}" aria-pressed="${isSel ? "true" : "false"}" aria-label="${esc(it.title)}${selMode ? " select" : " details"}"><span class="th-pframe">${theatrePosterImg(f, it.title, it.releaseYear)}${selMode ? `<span class="th-psel" aria-hidden="true">${isSel ? "✓" : ""}</span>` : ""}${tag ? `<span class="th-ptag">${tag}</span>` : ""}${missHtml}${f.rating || f.liked ? `<span class="th-prate">${f.rating ? stars(f.rating) : ""}${f.liked ? " ♥" : ""}</span>` : ""}</span><span class="th-pcap"><span class="th-ptitle">${esc(it.title)}</span>${meta ? `<span class="th-pmeta">${esc(meta)}</span>` : ""}</span></button>`;
  }).join("");
  const legend = editable && THEATRE.showMissing ? theatreMissingLegendHtml(list) : "";
  return count + legend + `<div class="th-wall">${cards}</div>` + modal;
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
function theatreInsightsHtml(items, lib, ctx) { const cards = []; const add = (kicker, big, text, drill, tone) => { if (kicker && big && text) cards.push({ kicker, big, text, drill: drill || null, tone: tone || "" }); }; const { avgAll, ratedItems, yrList, genres, venues, actors, actresses, directors, imaxItems, soloItems, showGroups } = ctx; const libRated = ((lib && lib.films) || []).filter((f) => f && f.rating); const libAvg = libRated.length >= 10 ? avg(libRated.map((f) => f.rating)) : null; if (avgAll != null && libAvg != null && ratedItems.length >= 8) { const diff = avgAll - libAvg; if (Math.abs(diff) >= 0.12) { add("Big-screen bias", diff > 0 ? `+${diff.toFixed(2)}★ higher in cinemas` : `${diff.toFixed(2)}★ tougher in cinemas`, `You average ${avgAll.toFixed(2)}★ across ${fmtN(ratedItems.length)} rated theatre watches, compared to ${libAvg.toFixed(2)}★ across your full diary.`, D.films("Rated theatre films", `★ ${avgAll.toFixed(2)} avg vs ★ ${libAvg.toFixed(2)} overall`, ratedItems.map((i) => i.f), { sort: "rating" }), diff > 0 ? "is-up" : "is-down"); } else { add("Big-screen bias", "Steady critic", `Your theatre average (${avgAll.toFixed(2)}★) stays right in line with your overall diary (${libAvg.toFixed(2)}★).`, D.films("Rated theatre films", `★ ${avgAll.toFixed(2)} average`, ratedItems.map((i) => i.f), { sort: "rating" }), "is-cool"); } } const usableYrs = yrList.filter((y) => y.count >= 3); if (usableYrs.length >= 4) { const span = usableYrs.length >= 6 ? 3 : 2; const early = usableYrs.slice(0, span), late = usableYrs.slice(-span); const yrLbl = (g) => g.length > 1 ? `${g[0].year}–${String(g[g.length - 1].year).slice(2)}` : String(g[0].year); const E0 = yrLbl(early), L0 = yrLbl(late); const eItems = early.flatMap((y) => y.items), lItems = late.flatMap((y) => y.items); const eRate = avg(early.flatMap((y) => y.ratings)), lRate = avg(late.flatMap((y) => y.ratings)); if (eRate != null && lRate != null && Math.abs(lRate - eRate) >= 0.22) { const up = lRate > eRate; add("Taste shift", up ? "Kinder in recent years" : "Tougher in recent years", `Your theatre average moved from ${eRate.toFixed(2)}★ in ${E0} to ${lRate.toFixed(2)}★ in ${L0}.`, D.groups("Theatre ratings, then and now", `${L0} against ${E0}`, [ D.films(L0, `★ ${lRate.toFixed(2)} avg`, lItems.filter((i) => i.f.rating).map((i) => i.f), { sort: "rating" }), D.films(E0, `★ ${eRate.toFixed(2)} avg`, eItems.filter((i) => i.f.rating).map((i) => i.f), { sort: "rating" }), ]), up ? "is-up" : "is-down"); } const gShare = (arr, gName) => { let n = 0, d = 0; for (const it of arr) { const m = metaOf(it.f); if (!m || !m.g || !m.g.length) continue; d++; if (m.g.includes(gName)) n++; } return d ? (n / d) * 100 : null; }; let bestMove = null; for (const g of genres.slice(0, 8)) { const s0 = gShare(eItems, g.name), s1 = gShare(lItems, g.name); if (s0 == null || s1 == null) continue; const d = s1 - s0; if (Math.abs(d) >= 8 && (!bestMove || Math.abs(d) > Math.abs(bestMove.d))) bestMove = { g: g.name, s0, s1, d }; } if (bestMove) { const up = bestMove.d > 0; add("Taste shift", up ? `More ${bestMove.g}` : `Less ${bestMove.g}`, `${bestMove.g} went from ${Math.round(bestMove.s0)}% of your cinema trips in ${E0} to ${Math.round(bestMove.s1)}% in ${L0}.`, D.groups(`${bestMove.g}, then and now`, `${L0} against ${E0}`, [ D.films(L0, `${Math.round(bestMove.s1)}% share`, lItems.filter((i) => { const m = metaOf(i.f); return m && (m.g || []).includes(bestMove.g); }).map((i) => i.f), { sort: "given" }), D.films(E0, `${Math.round(bestMove.s0)}% share`, eItems.filter((i) => { const m = metaOf(i.f); return m && (m.g || []).includes(bestMove.g); }).map((i) => i.f), { sort: "given" }), ]), up ? "is-up" : "is-down"); } const ePace = eItems.length / early.length, lPace = lItems.length / late.length; if (ePace > 0 && Math.abs(lPace - ePace) / ePace >= 0.30) { const up = lPace > ePace; add("Cinema pace", up ? "Going more often" : "Going less often", `You averaged ${lPace.toFixed(1)} theatre films a year in ${L0}, ${up ? "up" : "down"} from ${ePace.toFixed(1)} in ${E0}.`, D.groups("Theatre pace, then and now", `${L0} against ${E0}`, [ D.films(L0, plural(lItems.length, "screening"), lItems.map((i) => i.f), { sort: "given" }), D.films(E0, plural(eItems.length, "screening"), eItems.map((i) => i.f), { sort: "given" }), ]), up ? "is-up" : "is-down"); } } if (avgAll != null) { const gStats = genres.map((g) => { const rs = g.films.map((f) => f.rating).filter(Boolean); return { ...g, rated: rs.length, avg: rs.length ? avg(rs) : null, diff: rs.length ? avg(rs) - avgAll : null }; }).filter((g) => g.rated >= 4); const loved = gStats.slice().sort((a, b) => b.diff - a.diff)[0]; if (loved && loved.diff >= 0.15) { add("Genre sweet spot", loved.name, `You rate ${loved.name} theatre films ${loved.avg.toFixed(2)}★ (+${loved.diff.toFixed(2)}★ above your theatre average across ${loved.rated} rated watches).`, D.films(`${loved.name} in theatres`, `★ ${loved.avg.toFixed(2)} avg · ${plural(loved.count, "film")}`, loved.films, { sort: "rating" }), "is-up"); } const luke = gStats.slice(0, 6).filter((g) => g.diff <= -0.15).sort((a, b) => a.diff - b.diff)[0]; if (luke && (!loved || luke.name !== loved.name)) { add("Guilty pleasure", luke.name, `One of your most-seen theatre genres (${plural(luke.count, "film")}), yet you rate it ${Math.abs(luke.diff).toFixed(2)}★ below your theatre average (${luke.avg.toFixed(2)}★).`, D.films(`${luke.name} in theatres`, `★ ${luke.avg.toFixed(2)} avg · ${plural(luke.count, "film")}`, luke.films, { sort: "rating" }), "is-down"); } } const crowd = typeof CROWDS !== "undefined" && CROWDS.tmdb ? CROWDS.tmdb : null; if (crowd) { const vs = []; for (const it of ratedItems) { const m = metaOf(it.f); const cs = m ? crowd.score(m, it.f) : null; if (cs) vs.push({ it, f: it.f, gap: it.f.rating - cs / 2, cs: cs / 2 }); } if (vs.length >= 8) { const meanGap = avg(vs.map((x) => x.gap)); const topUp = vs.slice().sort((a, b) => b.gap - a.gap)[0]; const topDn = vs.slice().sort((a, b) => a.gap - b.gap)[0]; const biggest = topUp && topDn ? (Math.abs(topUp.gap) >= Math.abs(topDn.gap) ? topUp : topDn) : (topUp || topDn); if (Math.abs(meanGap) >= 0.15) { add("Against the crowd", meanGap > 0 ? `+${meanGap.toFixed(2)}★ kinder than TMDB` : `${meanGap.toFixed(2)}★ harsher than TMDB`, `Across ${fmtN(vs.length)} rated theatre watches, you score ${Math.abs(meanGap).toFixed(2)}★ ${meanGap > 0 ? "above" : "below"} TMDB viewers on average.`, typeof crowdDrill === "function" ? crowdDrill(vs.map((x) => x.f), "tmdb", "Theatre watches vs TMDB") : D.films("Theatre watches vs TMDB", plural(vs.length, "film"), vs.map((x) => x.f), { sort: "rating" }), meanGap > 0 ? "is-up" : "is-down"); } if (biggest && Math.abs(biggest.gap) >= 1.0) { const up = biggest.gap > 0; add(up ? "Hot take" : "Hype check", biggest.it.title, `You gave it ${biggest.f.rating}★ in theatres while TMDB sits at ${biggest.cs.toFixed(1)}★ (${up ? "+" : ""}${biggest.gap.toFixed(1)}★ gap).`, D.film(biggest.f), up ? "is-warm" : "is-down"); } } } const totalVenueVisits = venues.reduce((s, v) => s + v.count, 0); if (venues.length >= 2 && totalVenueVisits >= 10) { const topV = venues[0], pct = Math.round((topV.count / totalVenueVisits) * 100); if (pct >= 12) { add("Home cinema", topV.name.split(",")[0], `Your #1 screen accounts for ${pct}% of your logged cinema visits (${plural(topV.count, "visit")}${topV.avg ? `, averaging ${topV.avg.toFixed(2)}★` : ""}).`, D.films(topV.name, `${plural(topV.count, "visit")}${topV.avg ? ` · ★ ${topV.avg.toFixed(2)}` : ""}`, topV.films, { sort: "given" }), "is-warm"); } } const showTotal = showGroups.reduce((s, g) => s + g.count, 0); if (showGroups.length >= 2 && showTotal >= 8) { const topS = showGroups.slice().sort((a, b) => b.count - a.count)[0]; const ratedShows = showGroups.map((g) => { const rs = g.films.map((f) => f.rating).filter(Boolean); return { ...g, rated: rs.length, avg: rs.length ? avg(rs) : null }; }).filter((g) => g.rated >= 3).sort((a, b) => b.avg - a.avg); const bestS = ratedShows[0]; const extra = bestS && bestS.name !== topS.name && ratedShows.length >= 2 && (bestS.avg - ratedShows[ratedShows.length - 1].avg >= 0.25) ? ` Your highest-rated slot is ${bestS.name} (${bestS.avg.toFixed(2)}★).` : (bestS && bestS.name === topS.name ? ` It also averages ${bestS.avg.toFixed(2)}★.` : ""); add("Showtime habit", `${topS.name} regular`, `${Math.round((topS.count / showTotal) * 100)}% of your timed bookings (${plural(topS.count, "show")}) are ${topS.name.toLowerCase()} screenings.${extra}`, D.films(`${topS.name} theatre shows`, plural(topS.count, "screening"), topS.films, { sort: "given" }), "is-cool"); } const withOthers = items.filter((i) => i.people.some((p) => p !== "Solo")); if (soloItems.length >= 3 && withOthers.length >= 3) { const sAvg = avg(soloItems.map((i) => i.f.rating).filter(Boolean)); const cAvg = avg(withOthers.map((i) => i.f.rating).filter(Boolean)); const pct = Math.round((soloItems.length / (soloItems.length + withOthers.length)) * 100); const cmp = sAvg != null && cAvg != null ? ` Solo watches average ${sAvg.toFixed(2)}★ vs ${cAvg.toFixed(2)}★ with company.` : ""; add("Solo vs company", pct >= 40 ? "Happy going solo" : "Social cinemagoer", `${pct}% of your company-tagged screenings (${soloItems.length} of ${soloItems.length + withOthers.length}) were solo trips.${cmp}`, D.films("Solo theatre watches", plural(soloItems.length, "solo screening"), soloItems.map((i) => i.f), { sort: "given" }), "is-cool"); } if (imaxItems.length >= 3) { const imaxRated = imaxItems.filter((i) => i.f && i.f.rating); const regRated = ratedItems.filter((i) => !i.imax); const imaxPct = Math.round((imaxItems.length / Math.max(1, items.length)) * 100); if (imaxRated.length >= 3 && regRated.length >= 5) { const iAvg = avg(imaxRated.map((i) => i.f.rating)), rAvg = avg(regRated.map((i) => i.f.rating)); const diff = iAvg - rAvg; const big = diff >= 0.15 ? "IMAX pays off" : diff <= -0.15 ? "Regular screens win" : "IMAX regular"; const txt = Math.abs(diff) >= 0.15 ? `Your ${imaxItems.length} IMAX screenings (${imaxPct}%) average ${iAvg.toFixed(2)}★ (${diff > 0 ? "+" : ""}${diff.toFixed(2)}★ vs ${rAvg.toFixed(2)}★ on standard screens).` : `${imaxItems.length} IMAX screenings (${imaxPct}% of your list), averaging ${iAvg.toFixed(2)}★ — right in line with standard screens (${rAvg.toFixed(2)}★).`; add("Format effect", big, txt, D.films("IMAX screenings", `★ ${iAvg.toFixed(2)} avg · ${plural(imaxItems.length, "screening")}`, imaxItems.map((i) => i.f), { sort: "rating" }), diff >= 0.15 ? "is-up" : diff <= -0.15 ? "is-down" : "is-cool"); } else { add("Format effect", "IMAX regular", `${imaxItems.length} IMAX screenings (${imaxPct}% of your theatre archive).`, D.films("IMAX screenings", plural(imaxItems.length, "screening"), imaxItems.map((i) => i.f), { sort: "given" }), "is-cool"); } } const allStars = [ ...directors.map((p) => ({ ...p, role: "director" })), ...actors.map((p) => ({ ...p, role: "actor" })), ...actresses.map((p) => ({ ...p, role: "actress" })), ].filter((p) => p.ratings && p.ratings.length >= 3 && p.avg != null); const topStar = allStars.slice().sort((a, b) => b.avg - a.avg || b.ratings.length - a.ratings.length)[0]; if (topStar && (avgAll == null || topStar.avg >= avgAll + 0.25)) { add("Reliable draw", topStar.name, `Your highest-rated theatre regular: ${topStar.avg.toFixed(2)}★ across ${plural(topStar.ratings.length, "rated film")} in cinemas.`, D.films(`${topStar.name} (theatres)`, `★ ${topStar.avg.toFixed(2)} avg · ${plural(topStar.count, "film")}`, topStar.films, { sort: "rating" }), "is-warm"); } const yrByPerson = new Map(); for (const it of items) { if (!it.year || it.year < 2012) continue; const m = metaOf(it.f); if (!m) continue; const seenInFilm = new Set(); for (const field of ["d", "c"]) { const names = roleNames(m, field), keys = roleKeys(m, field); for (let i = 0; i < names.length; i++) { const k = keys[i]; if (!k || seenInFilm.has(k)) continue; seenInFilm.add(k); let p = yrByPerson.get(k); if (!p) { p = { name: names[i], years: new Set(), films: [] }; yrByPerson.set(k, p); } p.years.add(it.year); p.films.push(it.f); } } } const longestRun = [...yrByPerson.values()].filter((p) => p.years.size >= 4).sort((a, b) => b.years.size - a.years.size || b.films.length - a.films.length)[0]; if (longestRun) { const yrsSorted = [...longestRun.years].sort((a, b) => a - b); add("Across the years", longestRun.name, `You've caught ${longestRun.name} on the big screen in ${longestRun.years.size} different years (${yrsSorted[0]}–${yrsSorted[yrsSorted.length - 1]}, ${plural(longestRun.films.length, "film")}).`, D.films(`${longestRun.name} across the years`, `${longestRun.years.size} years · ${plural(longestRun.films.length, "film")}`, longestRun.films, { sort: "given" }), "is-warm"); } if (!cards.length) return ""; return `<section class="th-st-sec"><div class="th-st-sh"><div><span class="th-st-kicker">Insights</span><h2>What your theatre archive says</h2></div><span class="th-st-meta">${plural(cards.length, "pattern")} · click any card</span></div><div class="th-ins-grid">${cards.slice(0, 12).map((c) => { const inner = `<span class="th-ins-k">${esc(c.kicker)}</span><strong class="th-ins-big">${esc(c.big)}</strong><span class="th-ins-txt">${esc(c.text)}</span>`; return c.drill ? `<button class="th-ins-card${c.tone ? ` ${c.tone}` : ""}" type="button" ${dl(c.drill)}>${inner}</button>` : `<div class="th-ins-card${c.tone ? ` ${c.tone}` : ""}">${inner}</div>`; }).join("")}</div></section>`; } function theatreStatsHtml(items, lib) {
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
  const rankCard = (title, list, limit, subPrefix, footHtml) => {
    const top = list.slice(0, limit);
    if (!top.length) return "";
    const maxC = Math.max(1, top[0].count);
    return `<section class="th-st-card"><div class="th-st-h"><h3>${esc(title)}</h3><span>${fmtN(list.length)} total</span></div><div class="th-st-list">${top.map((p, idx) => {
      const pct = Math.max(8, Math.round((p.count / maxC) * 100));
      const dSub = `${plural(p.count, "theatre film")}${p.avg ? ` · ★ ${p.avg.toFixed(2)} avg` : ""}`;
      const drillTitle = p.name === "Solo" ? "Solo theatre watches" : `${p.name}${subPrefix ? ` (${subPrefix})` : ""}`;
      return `<button class="th-st-row${p.name === "Solo" ? " is-solo" : ""}" type="button" ${dl(D.films(drillTitle, dSub, p.films, { sort: "given" }))}><span class="th-st-rk">${idx + 1}</span><span class="th-st-rmain"><span class="th-st-rname">${esc(p.name === "Solo" ? "Solo (watched alone)" : p.name)}</span><span class="th-st-rbar"><i style="width:${pct}%"></i></span></span><span class="th-st-rnum"><b>${p.count}</b>${p.avg ? `<small>★ ${p.avg.toFixed(1)}</small>` : ""}</span></button>`;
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
  const habitsRow = [rankCard("Most visited cinemas", venues, 7, "", spendFoot), rankCard("Who you watch with", companions, 7, "watched with", soloFoot)].filter(Boolean).join("");
  const insightsSec = theatreInsightsHtml(items, lib, { avgAll, ratedItems, yrList, genres, venues, actors, actresses, directors, imaxItems, soloItems, showGroups }); return `<div class="th-st">${kpis ? `<div class="th-st-kpis">${kpis}</div>` : ""}${insightsSec}${yrChart}${portraitShelf("On screen", "Most featured actors", actors, 10, "theatres")}${portraitShelf("On screen", "Most featured actresses", actresses, 10, "theatres")}${portraitShelf("Behind the lens", "Most featured directors", directors, 6, "theatres")}${craftRow ? `<section class="th-st-sec"><div class="th-st-sh"><div><span class="th-st-kicker">Craft</span><h2>Behind the camera</h2></div></div><div class="th-st-grid3">${craftRow}</div></section>` : ""}${habitsRow ? `<section class="th-st-sec"><div class="th-st-sh"><div><span class="th-st-kicker">Cinema habits</span><h2>Venues &amp; company</h2></div></div><div class="th-st-grid2">${habitsRow}</div></section>` : ""}<section class="th-st-sec"><div class="th-st-sh"><div><span class="th-st-kicker">Taste &amp; milestones</span><h2>Ratings, genres &amp; highlights</h2></div></div><div class="th-st-grid2">${tasteLeft}${tasteRight}</div></section></div>`;
}
function theatreArchiveHtml(lib, isMobile) {
  const L = theatreList(lib);
  if (!L) return `<div class="empty">Import a Letterboxd list named "Films Watched in Theatres" to build your personal cinema archive.</div>`;
  const editable = typeof canLog === "function" && canLog();
  const items = parseTheatreItems(L, lib);
  theatreFetchMissingTmdb(items);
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
    doubles ? `<b>${fmtN(doubles)}</b> double-bill` : "",
    withPrice ? `<b>${fmtN(withPrice)}</b> priced` : "",
  ].filter(Boolean);
  const tabs = `<div class="th-tabs" role="tablist" aria-label="Theatre archive view">${[["archive", "Archive"], ["stats", "Stats"]].map(([k, l]) => `<button class="th-tab${THEATRE.tab === k ? " is-on" : ""}" type="button" role="tab" aria-selected="${THEATRE.tab === k}" data-thtab="${k}">${l}</button>`).join("")}</div>`;
  const ledger = `<div class="th-ledger"><div class="th-ledger-left">${tabs}<div class="th-ledger-items">${ledgerParts.map((p) => `<span>${p}</span>`).join('<i aria-hidden="true">·</i>')}</div></div>${editable ? `<div class="th-ledger-acts">${THEATRE.tab === "archive" ? `<button class="th-btn-ghost${THEATRE.showMissing ? " is-on" : ""}" type="button" data-thmissing-toggle title="Toggle temporary missing-data icons">Missing</button><button class="th-btn-ghost${THEATRE.selectMode ? " is-on" : ""}" type="button" data-thselect-toggle>${THEATRE.selectMode ? "Done" : "Select"}</button>` : ""}<button class="th-btn-save" type="button" data-thadd>+ Add</button></div>` : ""}</div>`;
  const tags = [["all", "All screenings"], ["missing", "Missing details"], ["imax", "IMAX"], ["double", "Double bills"], ["price", "With ticket price"], ["rewatch", "Theatre rewatches"], ["rerelease", "Re-releases"], ["dubbed", "Hindi dubbed"], ["notes", "With notes"]];
  const yMap = new Map(), sMap = new Map(); for (const it of items) { if (it.year && it.year >= 2012) yMap.set(it.year, (yMap.get(it.year) || 0) + 1); for (const st of (it.showtimes || [])) sMap.set(st, (sMap.get(st) || 0) + 1); } const yearOpts = [...yMap.entries()].sort((a, b) => b[0] - a[0]).map(([y, n]) => [String(y), `${y} (${n})`]);
  const showOpts = TH_SHOWTIMES.filter((st) => sMap.has(st)).map((st) => [st, `${st} (${sMap.get(st)})`]);
  const sorts = [["recent", "Latest first"], ["oldest", "Earliest first"], ["year-desc", "Watch year (newest)"], ["year-asc", "Watch year (oldest)"], ["rating", "Highest rated"]];
  const sel = (attr, label, val, opts) => `<select class="th-sel" ${attr} aria-label="${esc(label)}">${opts.map(([k, l]) => `<option value="${esc(k)}"${val === k ? " selected" : ""}>${esc(l)}</option>`).join("")}</select>`;
  const toolbar = `<div class="th-toolbar"><input class="th-search" id="theatre-q" type="search" value="${esc(THEATRE.q)}" placeholder="Search films, cinemas, cities, or notes…" aria-label="Search theatre archive"><div class="th-selects">${yearOpts.length ? sel("data-thsel-year", "Filter by watch year", THEATRE.year, [["", "All years"], ...yearOpts]) : ""}${venues.length ? sel("data-thsel-venue", "Filter by cinema", THEATRE.venue, [["", "All cinemas"], ...venues.map(([v, n]) => [v, `${v} (${n})`])]) : ""}${people.length ? sel("data-thsel-person", "Filter by companion", THEATRE.person, [["", "Anyone"], ...people.map(([p, n]) => [p, p === "Solo" ? `Solo (${n})` : `With ${p} (${n})`])]) : ""}${showOpts.length ? sel("data-thsel-showtime", "Filter by showtime", THEATRE.showtime, [["", "All showtimes"], ...showOpts]) : ""}${sel("data-thsel-tag", "Filter by tag", THEATRE.tag, tags)}${sel("data-thsel-sort", "Sort screenings", THEATRE.sort, sorts)}</div></div>`;
  const desc = editable && THEATRE.editDesc ? `<form class="th-form th-footform" data-thdescform><div class="th-fhead"><b>Special &amp; film-society screenings</b></div><label class="th-field"><textarea name="text" rows="4" placeholder="Film society screenings, festivals, 35mm notes…">${esc(descText)}</textarea></label><div class="th-factions"><button class="th-btn-save" type="submit">Save</button><button class="th-btn-ghost" type="button" data-thdesccancel>Cancel</button>${edits.desc ? `<button class="th-btn-ghost" type="button" data-thdescreset>Reset to import</button>` : ""}</div></form>` : (descText || editable) ? `<div class="th-special"><div class="th-special-h"><span class="th-lbl">Special &amp; film-society screenings</span>${editable ? `<button class="th-btn-ghost th-sm" type="button" data-theditdesc>Edit</button>` : ""}</div>${descText ? `<p>${esc(descText)}</p>` : `<p class="muted">Add notes for film society screenings, festivals, or 35mm shows.</p>`}</div>` : "";
  if (THEATRE.tab === "stats") {
    const modal = theatreModalHtml(items, editable);
    return `<div class="th-wrap" data-thmobile="${isMobile ? "1" : "0"}">${ledger}${theatreStatsHtml(items, lib)}${modal}</div>`;
  }
  const filtered = theatreFilterItems(items);
  const bulkBar = editable && THEATRE.selectMode ? theatreBulkBarHtml(filtered, items) : "";
  return `<div class="th-wrap" data-thmobile="${isMobile ? "1" : "0"}">${ledger}${toolbar}${bulkBar}<div id="theatre-list">${theatreCardsHtml(filtered, items.length, isMobile, items)}</div>${desc}</div>`;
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
  if (!s.matches || !s.matches(".th-sel")) return;
  if (s.hasAttribute("data-thsel-year")) THEATRE.year = s.value;
  else if (s.hasAttribute("data-thsel-venue")) THEATRE.venue = s.value;
  else if (s.hasAttribute("data-thsel-person")) THEATRE.person = s.value;
  else if (s.hasAttribute("data-thsel-showtime")) THEATRE.showtime = s.value;
  else if (s.hasAttribute("data-thsel-tag")) THEATRE.tag = s.value;
  else if (s.hasAttribute("data-thsel-sort")) THEATRE.sort = s.value;
  theatreRedraw();
});
document.addEventListener("click", (e) => {
  if (e.target && e.target.hasAttribute && e.target.hasAttribute("data-thclosebg")) { THEATRE.open = null; THEATRE.edit = null; theatreRedraw(); return; }
  const t = e.target.closest && e.target.closest("[data-thtab],[data-thopen],[data-thclose],[data-thclear],[data-thpick-person],[data-thmissing-toggle],[data-thselect-toggle],[data-thselect-all],[data-thselect-clear],[data-thadd-venue],[data-thdel-venue],[data-thedit],[data-thadd],[data-thcancel],[data-threset],[data-thremove],[data-theditdesc],[data-thdesccancel],[data-thdescreset]");
  if (!t) return;
  if (t.dataset.thtab != null) { THEATRE.tab = t.dataset.thtab; THEATRE.open = null; THEATRE.edit = null; THEATRE.selectMode = false; THEATRE.selected.clear(); THEATRE.bulkMsg = ""; theatreRedraw(); return; }
  if (t.hasAttribute("data-thadd-venue")) { const box = t.closest("[data-thextra-venues]"); theatreAppendVenueRow(box && box.querySelector("[data-thev-list]")); return; }
  if (t.hasAttribute("data-thdel-venue")) { const row = t.closest(".th-evrow"); if (row) row.remove(); return; }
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
  if (t.hasAttribute("data-thclose")) { THEATRE.open = null; THEATRE.edit = null; if (!t.hasAttribute("data-drill")) theatreRedraw(); return; }
  if (t.dataset.thpickPerson != null) { const form = t.closest("form"), inp = form && form.elements.people; if (inp) { const name = t.dataset.thpickPerson, list = splitPeopleList(inp.value), idx = list.indexOf(name); if (idx >= 0) { list.splice(idx, 1); t.classList.remove("is-on"); } else { list.push(name); t.classList.add("is-on"); } inp.value = list.join(", "); } return; }
  if (t.hasAttribute("data-thclear")) { THEATRE.q = ""; THEATRE.year = ""; THEATRE.venue = ""; THEATRE.person = ""; THEATRE.showtime = ""; THEATRE.tag = "all"; theatreRedraw(); return; }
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
document.addEventListener("keydown", (e) => { if (e.key === "Escape" && (THEATRE.open || THEATRE.edit === "__new__")) { THEATRE.open = null; THEATRE.edit = null; theatreRedraw(); } });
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
  if (!f || (!f.hasAttribute("data-thform") && !f.hasAttribute("data-thdescform") && !f.hasAttribute("data-thbulkform"))) return;
  e.preventDefault();
  if (f.hasAttribute("data-thdescform")) { THEATRE.editDesc = false; theatreSaveRec({ id: "th_desc", kind: "theatre-desc", user: theatreUser(), text: f.elements.text.value.trim(), at: new Date().toISOString() }); return; }
  if (f.hasAttribute("data-thbulkform")) {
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
  THEATRE.edit = null;
  THEATRE.open = isNew ? id : key;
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
