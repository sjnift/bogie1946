<script>
/* ---------- the study: what the diary says about taste and habits, and why ----------
   Worked out from the diary alone, the same for both layouts: the stretches that stood apart from the rest (chapters),
   how taste has moved (drifts), what ratings follow and what's liked beyond a film's reputation, how one film led to
   another (threads), and the habits behind it all. Nothing the Stats page shows is repeated here.
   A finding is only said when it's big enough to matter and unlikely to be chance: a difference has to be STUDY_Z
   standard errors or more from what the rest of the diary would give (about 1 in 700 by chance). Every sentence opens
   the films or diary entries it rests on. Taste is read from first watches (each film once, on the day it was first
   seen), habits from every diary entry. */
const STUDY_Z = 3;
// what ratings follow: anything accounting for less than this share (%) of their ups and downs isn't worth saying
const FOLLOW_MIN = 3;
// below this share (%) even the best guide is a weak one, and it's said so: the owner's best was their films' genres at
// 3%, which had read "What tells most about how you'll rate a film is its genres" and led "In short" (Nov 2026)
const FOLLOW_CLEAR = 10;
const sq = (x) => x * x;
const medianOf = (a) => { if (!a.length) return null; const s = [...a].sort((x, y) => x - y), i = s.length >> 1; return s.length % 2 ? s[i] : (s[i - 1] + s[i]) / 2; };
const sdOf = (a) => { if (a.length < 2) return 0; const m = avg(a); return Math.sqrt(a.reduce((t, x) => t + sq(x - m), 0) / (a.length - 1)); };
// how far k of n is from what a share p0 would give, in standard errors
const zShare = (k, n, p0) => n && p0 > 0 && p0 < 1 ? (k - n * p0) / Math.sqrt(n * p0 * (1 - p0)) : 0;
// two averages, or two shares, apart in standard errors
const zMeans = (a, b) => { if (a.length < 4 || b.length < 4) return 0; const v = sq(sdOf(a)) / a.length + sq(sdOf(b)) / b.length; return v ? (avg(a) - avg(b)) / Math.sqrt(v) : 0; };
const zProps = (k1, n1, k2, n2) => { if (!n1 || !n2) return 0; const p = (k1 + k2) / (n1 + n2), v = p * (1 - p) * (1 / n1 + 1 / n2); return v ? (k1 / n1 - k2 / n2) / Math.sqrt(v) : 0; };
const pc = (x) => Math.round(x * 100);
const joinAnd = (a) => a.length < 2 ? a.join("") : `${a.slice(0, -1).join(", ")} and ${a[a.length - 1]}`;
const capFirst = (s) => s.charAt(0).toUpperCase() + s.slice(1);
// "February – June 2022", "November 2023 – March 2024", "May 2024"
const monthSpan = (a, b) => a.slice(0, 7) === b.slice(0, 7) ? monthName(a) : a.slice(0, 4) === b.slice(0, 4) ? `${MONTHS_LONG[+a.slice(5, 7) - 1]} – ${monthName(b)}` : `${monthName(a)} – ${monthName(b)}`;
// A straight line through points weighted by how many films each stands for: where it starts and ends, and how sure
// the slope is (its t: slope over its standard error).
function fitLine(pts) {
  pts = pts.filter((p) => p.w > 0 && p.y != null && isFinite(p.y));
  if (pts.length < 4) return null;
  let W = 0, mx = 0, my = 0;
  for (const p of pts) { W += p.w; mx += p.w * p.x; my += p.w * p.y; }
  mx /= W; my /= W;
  let sxx = 0, sxy = 0, syy = 0;
  for (const p of pts) { sxx += p.w * sq(p.x - mx); sxy += p.w * (p.x - mx) * (p.y - my); syy += p.w * sq(p.y - my); }
  if (!sxx) return null;
  const b = sxy / sxx, a = my - b * mx;
  let sse = 0;
  for (const p of pts) sse += p.w * sq(p.y - a - b * p.x);
  const se = Math.sqrt(sse / (pts.length - 2) / sxx);
  const x0 = Math.min(...pts.map((p) => p.x)), x1 = Math.max(...pts.map((p) => p.x));
  return { b, t: se ? b / se : (b ? Math.sign(b) * 99 : 0), r2: syy ? 1 - sse / syy : 0, from: a + b * x0, to: a + b * x1 };
}

/* ----- what each film is, as the study sees it ----- */
const PLACE = { "United States of America": "the US", "United Kingdom": "the UK", "Soviet Union": "the Soviet Union", Netherlands: "the Netherlands", Philippines: "the Philippines",
  "Czech Republic": "the Czech Republic", "Dominican Republic": "the Dominican Republic", "United Arab Emirates": "the UAE", "Russian Federation": "Russia" };
const placeName = (k) => PLACE[k] || k;
const GENRE_NOUN = { Documentary: "documentaries", Animation: "animated films", "TV Movie": "TV films", Western: "westerns" };
const genreNoun = (g) => GENRE_NOUN[g] || `${g.toLowerCase()} films`;
// The things a film can be, each with how to say it: "61% were crime films", "from the 1940s", "in Japanese", "by …".
const FACETS = {
  g: { vals: (x) => x.g, were: genreNoun, season: (v) => `${v} season`, meta: true },
  dec: { vals: (x) => x.dec ? [x.dec] : [], were: (v) => `from the ${v}s`, season: (v) => `${v}s season` },
  l: { vals: (x) => x.l ? [x.l] : [], were: (v) => `in ${v}`, season: (v) => `${v} season`, meta: true },
  k: { vals: (x) => x.k, were: (v) => `from ${placeName(v)}`, season: (v) => `${placeName(v).replace(/^the /, "")} season`, meta: true },
  d: { vals: (x) => x.d, were: (v) => `by ${v}`, season: (v) => `${v} season`, meta: true, person: true },
  c: { vals: (x) => x.c, were: (v) => `with ${v}`, season: (v) => `${v} season`, meta: true, person: true },
};
const rtBand = (r) => r < 90 ? "Under 90 minutes" : r < 120 ? "90 minutes to 2 hours" : r < 150 ? "2 to 2½ hours" : "2½ hours or more";
const popBand = (q) => q >= 0.8 ? "Most popular fifth" : q >= 0.4 ? "Middle" : q > 0.2 ? "Less known" : "Least known fifth";
const ageWord = (n) => `${Math.round(n)} year${Math.round(n) === 1 ? "" : "s"} old`;

// Every film once, as first seen in the diary, with what the study needs to know about it.
function studyBase(lib, metaOf, crowdKey) {
  const crowd = CROWDS[crowdKey] || CROWDS.tmdb;
  const E = lib.entries;
  // how many people have rated a film, from whichever source covers most of the diary
  const srcs = [["Letterboxd", (f) => LBX[f.key] && LBX[f.key].n], ["IMDb", (f, m) => m && m.iv], ["TMDB", (f, m) => m && m.vc]];
  const inDiary = [...new Set(E.map((e) => e.film))];
  const cover = srcs.map(([, get]) => inDiary.filter((f) => get(f, metaOf(f))).length);
  const [popSrc, popGet] = srcs[cover.indexOf(Math.max(...cover))];
  const xs = [], seen = new Set(), seenDir = new Set();
  for (const e of E) {
    const f = e.film, m = metaOf(f);
    if (!seen.has(f)) {
      seen.add(f);
      if (!e.rewatch) {
        const cs = crowd.score(m, f), votes = popGet(f, m);
        const x = { f, e, date: e.date, m: !!m, g: m ? [...new Set(m.g)] : [], k: m ? [...new Set(m.k)] : [], l: (m && m.l) || null,
          d: m ? [...new Set(roleNames(m, "d"))] : [], c: m ? [...new Set(castOf(m).slice(0, 6))] : [], w: m ? [...new Set(roleNames(m, "w"))] : [], p: m ? [...new Set(roleNames(m, "p"))] : [], mu: m ? [...new Set(roleNames(m, "m"))] : [],
          dec: f.year ? Math.floor(f.year / 10) * 10 : null, age: f.year ? Math.max(0, +e.date.slice(0, 4) - f.year) : null, rt: (m && m.r) || null,
          crowd: cs ? cs / 2 : null, votes: votes || null, rating: f.rating || null, rAt: e.rating || null };
        x.newDir = x.d.length > 0 && x.d.every((n) => !seenDir.has(personKey(n)));
        xs.push(x);
      }
    }
    if (m) for (const n of roleNames(m, "d")) seenDir.add(personKey(n));
  }
  // where each film stands in popularity within this diary, 0 (least rated) to 1 (most)
  const withVotes = xs.filter((x) => x.votes).sort((a, b) => a.votes - b.votes);
  withVotes.forEach((x, i) => { x.popQ = withVotes.length > 1 ? i / (withVotes.length - 1) : 0.5; });
  for (const x of xs) if (x.popQ === undefined) x.popQ = null;
  const byFilm = new Map(xs.map((x) => [x.f, x]));
  return { lib, crowd, crowdKey, popSrc, xs, byFilm, E, counts: facetCounts(xs) };
}
function facetCounts(xs) {
  const out = { n: { dec: xs.filter((x) => x.dec).length, meta: xs.filter((x) => x.m).length } };
  for (const [id, fc] of Object.entries(FACETS)) { const m = new Map(); for (const x of xs) for (const v of fc.vals(x)) bump(m, v); out[id] = m; }
  return out;
}

/* ----- what sets a group of films apart from the rest of the diary ----- */
// `strict` is for chapters: people need four films and an eighth of the stretch before they count. `o` lowers the bar
// for a leaning ({ z, ratio }); `B.counts` can be another set's (a year's, for its seasons).
function standouts(F, B, strict, o = {}) {
  const out = [], C = B.counts, zBar = o.z ?? STUDY_Z, ratio = o.ratio ?? 1.6;
  const nOf = (fid, list) => fid === "dec" ? list.filter((x) => x.dec).length : list.filter((x) => x.m).length;
  for (const [fid, fc] of Object.entries(FACETS)) {
    const n = nOf(fid, F), N = fid === "dec" ? C.n.dec : C.n.meta;
    if (n < 6 || N - n < 6) continue;
    const here = new Map();
    for (const x of F) for (const v of fc.vals(x)) bump(here, v);
    for (const [v, k] of here) {
      const p0 = ((C[fid].get(v) || 0) - k) / (N - n), share = k / n;
      const minK = fc.person ? (strict ? 4 : 3) : Math.max(4, Math.ceil(n * 0.08));
      const minGap = fc.person ? (strict ? 0.12 : 0.05) : 0.08;
      if (k < minK || share - p0 < minGap || share < ratio * p0) continue;
      const z = zShare(k, n, Math.max(p0, 0.5 / N));
      if (z < zBar) continue;
      out.push({ fid, v, k, n, share, p0, z, xs: F.filter((x) => fc.vals(x).includes(v)) });
    }
  }
  return out.sort((a, b) => b.z - a.z);
}
// What a group of films had much less of than usual: only common things (a tenth or more of the rest), never people.
function shortfalls(F, B, zBar = STUDY_Z) {
  const out = [], C = B.counts;
  for (const [fid, fc] of Object.entries(FACETS)) {
    if (fc.person) continue;
    const list = fid === "dec" ? F.filter((x) => x.dec) : F.filter((x) => x.m), n = list.length, N = fid === "dec" ? C.n.dec : C.n.meta;
    if (n < 20 || N - n < 20) continue;
    const here = new Map();
    for (const x of list) for (const v of fc.vals(x)) bump(here, v);
    for (const [v, all] of C[fid]) {
      const k = here.get(v) || 0, p0 = (all - k) / (N - n), share = k / n;
      if (p0 < 0.1 || p0 - share < 0.06 || share > 0.65 * p0) continue;
      const z = zShare(k, n, p0);
      if (z > -zBar) continue;
      out.push({ fid, v, k, n, share, p0, z, xs: list.filter((x) => fc.vals(x).includes(v)) });
    }
  }
  return out.sort((a, b) => a.z - b.z);
}
// "crime films", "films from the 1950s", "films by Fritz Lang"
const kindOf = (fid, v) => fid === "g" ? genreNoun(v) : `films ${FACETS[fid].were(v)}`;
// "61% were crime films, against 18% the rest of the time"
// (people as a count: "4 of 22 were by Fritz Lang, and hardly any the rest of the time")
const vsShare = (p0) => p0 < 0.005 ? "hardly any" : `${pc(p0)}%`;
const standoutText = (s, rest = "the rest of the time") => FACETS[s.fid].person
  ? `${s.k} of ${s.n} were ${FACETS[s.fid].were(s.v)}, ${s.p0 < 0.005 ? `and hardly any ${rest}` : `against ${pc(s.p0)}% ${rest}`}`
  : `${pc(s.share)}% were ${FACETS[s.fid].were(s.v)}, against ${vsShare(s.p0)} ${rest}`;
// The other things that set a stretch apart, leaving out ones that are the same films again (Japan and Japanese).
function alsoText(st) {
  const main = st[0], picked = [];
  for (const s of st.slice(1)) {
    if (picked.length === 2) break;
    if (s.fid === main.fid && !FACETS[s.fid].person) continue;
    const same = (a, b) => a.xs.filter((x) => b.xs.includes(x)).length >= 0.8 * Math.min(a.xs.length, b.xs.length);
    if ([main, ...picked].some((p) => same(p, s))) continue;
    picked.push(s);
  }
  return picked.map((s) => FACETS[s.fid].person ? `${s.k} ${FACETS[s.fid].were(s.v)}` : `${pc(s.share)}% ${FACETS[s.fid].were(s.v)}`);
}
const xsFilms = (xs) => xs.map((x) => x.f);
const bestFirst = (xs) => [...xs].sort((a, b) => (b.rating || 0) - (a.rating || 0) || (b.crowd || 0) - (a.crowd || 0));

/* ----- stretches of time ----- */
const PERIOD_UNITS = {
  month: { key: (d) => d.slice(0, 7), label: (a) => monthName(a), axis: (a) => MONTHS[+a.slice(5, 7) - 1][0], minor: () => false },
  quarter: { key: (d) => `${d.slice(0, 4)}-${Math.floor((+d.slice(5, 7) - 1) / 3)}`, label: (a, b) => monthSpan(a, b), axis: (a) => +a.slice(5, 7) === 1 ? `’${a.slice(2, 4)}` : "", minor: (a) => +a.slice(5, 7) !== 1 },
  half: { key: (d) => `${d.slice(0, 4)}-${+d.slice(5, 7) > 6 ? 1 : 0}`, label: (a, b) => monthSpan(a, b), axis: (a) => +a.slice(5, 7) === 1 ? `’${a.slice(2, 4)}` : "", minor: (a) => +a.slice(5, 7) !== 1 },
  year: { key: (d) => d.slice(0, 4), label: (a) => a.slice(0, 4), axis: (a) => `’${a.slice(2, 4)}`, minor: () => false },
};
// Small enough to see change, big enough to hold a few dozen films each.
function pickUnit(xs) {
  if (xs.length < 2) return "year";
  const months = (+xs[xs.length - 1].date.slice(0, 4) - +xs[0].date.slice(0, 4)) * 12 + (+xs[xs.length - 1].date.slice(5, 7) - +xs[0].date.slice(5, 7)) + 1;
  if (months >= 15 && xs.length / (months / 3) >= 24) return "quarter";
  if (months >= 24 && xs.length / (months / 6) >= 20) return "half";
  return "year";
}
// Every period from the first film to the last, empty ones included, with the films first seen in each and the
// diary entries made in each. `within` keeps to one year.
function studyPeriods(B, unit, within) {
  const U = PERIOD_UNITS[unit], xs = within ? B.xs.filter((x) => x.date.startsWith(within)) : B.xs;
  const E = within ? B.E.filter((e) => e.date.startsWith(within)) : B.E;
  if (!E.length) return [];
  const first = within ? `${within}-01-01` : E[0].date, last = within ? `${within}-12-31` : E[E.length - 1].date;
  const out = [], byKey = new Map();
  for (let y = +first.slice(0, 4), mo = +first.slice(5, 7); y * 12 + mo <= +last.slice(0, 4) * 12 + +last.slice(5, 7); mo === 12 ? (y++, mo = 1) : mo++) {
    const from = `${y}-${String(mo).padStart(2, "0")}-01`, k = U.key(from);
    let p = byKey.get(k);
    if (!p) { p = { key: k, from, F: [], E: [] }; byKey.set(k, p); out.push(p); }
    p.to = isoOfDay(dayIndex(mo === 12 ? `${y + 1}-01-01` : `${y}-${String(mo + 1).padStart(2, "0")}-01`) - 1);
  }
  for (const p of out) { p.label = U.label(p.from, p.to); p.axis = U.axis(p.from); p.minor = U.minor(p.from); }
  for (const x of xs) { const p = byKey.get(U.key(x.date)); if (p) p.F.push(x); }
  for (const e of E) { const p = byKey.get(U.key(e.date)); if (p) p.E.push(e); }
  out.forEach((p, i) => { p.i = i; });
  return out;
}

/* ----- chapters: stretches that stood apart ----- */
function chapters(B, periods, minFilms = 8, bar = STUDY_Z + 0.5, most = 8, minRun = 10) {
  const marks = periods.map((p) => p.F.length >= minFilms ? standouts(p.F, B, true) : []);
  // neighbouring periods that stand out for the same thing make one chapter
  const runs = [];
  let cur = null;
  periods.forEach((p, i) => {
    const keys = marks[i].slice(0, 2).map((s) => `${s.fid}|${s.v}`);
    if (cur && keys.some((k) => cur.keys.has(k))) { cur.periods.push(p); keys.forEach((k) => cur.keys.add(k)); return; }
    if (cur) runs.push(cur);
    cur = keys.length ? { periods: [p], keys: new Set(keys) } : null;
  });
  if (cur) runs.push(cur);
  return runs.map((r) => {
    const F = r.periods.flatMap((p) => p.F), from = r.periods[0].from, to = r.periods[r.periods.length - 1].to;
    const st = standouts(F, B, true);
    if (F.length < minRun || !st.length || st[0].z < bar) return null;
    const top = st[0], span = monthSpan(from, to), also = alsoText(st);
    const matching = top.xs, rest = F.filter((x) => !matching.includes(x));
    const months = (+to.slice(0, 4) - +from.slice(0, 4)) * 12 + +to.slice(5, 7) - +from.slice(5, 7) + 1;
    const title = FACETS[top.fid].season(top.v).replace(/ season$/, months > 6 ? " phase" : " season");
    return { title, span, from, until: to, n: F.length, top, st,
      text: `${span}: ${standoutText(top)}.${also.length ? ` Also ${joinAnd(also)}.` : ""}`,
      posters: xsFilms(bestFirst(matching).slice(0, 6)),
      to: D.groups(title, `${span} · ${plural(F.length, "film")} seen for the first time`, [
        D.films(capFirst(FACETS[top.fid].were(top.v)), filmsSub(xsFilms(matching), `${pc(top.share)}% of the stretch`), xsFilms(matching)),
        rest.length && D.films("Everything else you saw then", filmsSub(xsFilms(rest)), xsFilms(rest))]) };
  }).filter(Boolean).sort((a, b) => b.top.z - a.top.z).slice(0, most).sort((a, b) => a.from.localeCompare(b.from));
}

/* ----- drifts: how taste has moved ----- */
// Each one a share of films, or a typical value, worked out period by period and fitted with a straight line.
function driftDefs(B) {
  const top = [...B.counts.g].sort((a, b) => b[1] - a[1]).slice(0, 10).map(([g]) => g);
  const langs = [...B.counts.l].filter(([l, n]) => l !== "English" && n >= Math.max(8, B.counts.n.meta * 0.03)).sort((a, b) => b[1] - a[1]).slice(0, 4).map(([l]) => l);
  const C = B.crowd, fmtC = (v) => crowdScore(B.crowdKey in CROWDS ? B.crowdKey : "tmdb", v);
  const share = (id, big, name, test, needs = (x) => x.m) => ({ id, kind: "share", big, name, test, needs, min: 0.08,
    text: (a, b, y0, y1) => `${capFirst(name)} ${b > a ? "have grown" : "have shrunk"} from about ${pc(a)}% of the films you saw for the first time in ${y0} to ${pc(b)}% in ${y1}.` });
  return [
    ...top.map((g) => share(`g:${g}`, capFirst(genreNoun(g)), genreNoun(g), (x) => x.g.includes(g))),
    { ...share("nonEng", "World cinema", "films not in English", (x) => x.l !== "English", (x) => !!x.l), big2: "More English" },
    ...langs.map((l) => share(`l:${l}`, `Films in ${l}`, `films in ${l}`, (x) => x.l === l, (x) => !!x.l)),
    { ...share("fresh", "New releases", "new releases (films from that year or the one before)", (x) => x.age <= 1, (x) => x.age != null), big2: "Fewer new releases" },
    { id: "newDir", kind: "share", big: "Exploring", big2: "Old favourites", name: "directors new to you", test: (x) => x.newDir, needs: (x) => x.d.length, min: 0.08,
      text: (a, b, y0, y1) => b > a ? `You're exploring more: ${pc(b)}% of the films you saw for the first time in ${y1} were by directors you'd never seen before, against ${pc(a)}% in ${y0}.`
        : `You're going back to directors you know: ${pc(b)}% of your new films in ${y1} were by someone you'd never seen before, against ${pc(a)}% in ${y0}.` },
    { id: "age", kind: "median", yt: "Years old when seen", big: "Older films", big2: "Newer films", name: "age when you saw it", val: (x) => x.age, min: 5, fmt: (v) => ageWord(v), sort: "old", note: (x) => `${ageWord(x.age)} when you saw it`,
      text: (a, b, y0, y1) => `You've moved toward ${b > a ? "older" : "newer"} films: the typical film you saw in ${y0} was about ${ageWord(a)} at the time; in ${y1}, about ${ageWord(b)}.` },
    { id: "rt", kind: "mean", yt: "Minutes", big: "Longer films", big2: "Shorter films", name: "length", val: (x) => x.rt, min: 8, fmt: (v) => `${Math.round(v)} min`, sort: "runtime", note: (x) => `${x.rt} min`,
      text: (a, b, y0, y1) => `Your films have got ${b > a ? "longer" : "shorter"}: ${Math.round(a)} minutes on average in ${y0}, ${Math.round(b)} in ${y1}.` },
    { id: "votes", kind: "logmedian", yt: `${B.popSrc} ratings`, big: "Better-known films", big2: "Off the beaten path", name: `${B.popSrc} ratings`, val: (x) => x.votes, min: Math.log(1.8), fmt: (v) => fmtN(Math.round(v)), note: (x) => `${fmtN(x.votes)} ${B.popSrc} ratings`,
      text: (a, b, y0, y1) => `You've moved ${b < a ? "off the beaten path" : "toward better-known films"}: the typical film you watched in ${y1} had about ${fmtN(roundish(b))} ${B.popSrc} ratings, against ${fmtN(roundish(a))} in ${y0}.` },
    { id: "crowd", kind: "mean", yt: `${C.label}'s score`, yf: fmtC, big: "Better-regarded films", big2: "Less acclaimed films", name: `${C.label}'s score`, val: (x) => x.crowd, min: 0.15, fmt: fmtC, note: (x) => `${C.short} ${fmtC(x.crowd)}`,
      text: (a, b, y0, y1) => `You're picking ${b > a ? "better-regarded" : "less acclaimed"} films: ${C.label} give what you watched in ${y1} ${fmtC(b)} on average, against ${fmtC(a)} in ${y0}.` },
    { id: "range", kind: "range", yt: "Countries in 20 films", big: "A wider world", big2: "A narrower world", name: "range of countries", min: 1.5, fmt: (v) => v.toFixed(1),
      text: (a, b, y0, y1) => `Your range has ${b > a ? "widened" : "narrowed"}: any 20 films you watched in ${y0} came from about ${Math.round(a)} countries; in ${y1}, from about ${Math.round(b)}.` },
  ];
}
// "2019–21" for the years a run of periods covers
const periodYears = (ps) => { const a = ps[0].from.slice(0, 4), b = ps[ps.length - 1].to.slice(0, 4); return a === b ? a : `${a}–${b.slice(2)}`; };
const roundish = (v) => v >= 10000 ? Math.round(v / 1000) * 1000 : v >= 1000 ? Math.round(v / 100) * 100 : Math.round(v);
// How many countries 20 films picked at random from a period would cover, going by each film's first country.
function countryRange(F, R = 20) {
  const ks = F.map((x) => x.k[0]).filter(Boolean), n = ks.length;
  if (n < R) return null;
  const m = new Map(); for (const k of ks) bump(m, k);
  let e = 0;
  for (const ni of m.values()) { let miss = 1; for (let j = 0; j < R; j++) { if (n - ni - j <= 0) { miss = 0; break; } miss *= (n - ni - j) / (n - j); } e += 1 - miss; }
  return e;
}
function periodValue(def, F) {
  const xs = F.filter((x) => def.kind === "share" ? def.needs(x) : def.kind === "range" ? x.k.length : def.val(x) != null && def.val(x) > 0 || (def.id === "age" && x.age === 0));
  if (def.kind === "share") return { y: xs.length ? xs.filter(def.test).length / xs.length : null, w: xs.length, xs };
  if (def.kind === "range") return { y: countryRange(xs), w: xs.length >= 20 ? xs.length : 0, xs };
  const vals = xs.map(def.val);
  if (def.kind === "mean") return { y: vals.length ? avg(vals) : null, w: vals.length, xs };
  if (def.kind === "median") return { y: medianOf(vals), w: vals.length, xs };
  return { y: vals.length ? Math.log(medianOf(vals)) : null, w: vals.length, xs }; // logmedian
}
function drifts(B, periods) {
  const P = periods.filter((p) => p.F.length >= 6);
  if (P.length < 4) return { list: [], steady: [], enough: false };
  const third = Math.max(1, Math.floor(P.length / 3)), early = P.slice(0, third), late = P.slice(-third);
  const y0 = periodYears(early), y1 = periodYears(late);
  // the value over a run of periods, each weighted by its films
  const wavg = (qs) => { const v = qs.filter((q) => q.w > 0 && q.y != null), W = v.reduce((t, q) => t + q.w, 0); return W ? v.reduce((t, q) => t + q.w * q.y, 0) / W : null; };
  const list = [], steady = [];
  for (const def of driftDefs(B)) {
    const pts = P.map((p) => ({ p, ...periodValue(def, p.F), x: p.i })), byP = new Map(pts.map((q) => [q.p, q]));
    if (pts.filter((q) => q.w > 0 && q.y != null).length < 4) continue;
    const fit = fitLine(pts);
    if (!fit) continue;
    // the line says whether it's a real move; what's said is what was actually watched, early on and lately
    const ya = wavg(pts.slice(0, third)), yb = wavg(pts.slice(-third));
    if (ya == null || yb == null) continue;
    const un = (v) => def.kind === "logmedian" ? Math.exp(v) : v;
    const a = un(ya), b = un(yb), moved = def.kind === "logmedian" ? Math.abs(yb - ya) : Math.abs(b - a);
    const films = (ps) => ps.flatMap((p) => byP.get(p).xs.filter((x) => def.kind !== "share" || def.test(x)));
    const listOf = (title, xs) => D.films(title, filmsSub(xsFilms(xs)), xsFilms(xs), def.note ? { sort: def.sort || "rating", note: (f) => def.note(B.byFilm.get(f)) } : {});
    const to = D.groups(capFirst(def.name), `${y1} against ${y0}`, [listOf(y1, films(late)), listOf(y0, films(early))]);
    const series = pts.map((q) => {
      const v = q.y == null ? null : def.kind === "share" ? pc(q.y) : def.kind === "logmedian" ? Math.exp(q.y) : q.y;
      const shown = v == null ? "too few films" : def.kind === "share" ? `${v}%` : def.fmt(v);
      const xs = def.kind === "share" ? q.xs.filter(def.test) : q.xs;
      return { v, label: q.p.axis, minor: q.p.minor, tip: `${q.p.label}: ${shown}`, to: xs.length ? listOf(`${capFirst(def.name)} · ${q.p.label}`, xs) : null };
    });
    if (Math.abs(fit.t) >= STUDY_Z && moved >= def.min && Math.sign(fit.b) === Math.sign(b - a)) {
      list.push({ id: def.id, big: b > a ? def.big : (def.big2 || `Fewer ${def.name}`), text: def.text(a, b, y0, y1), t: fit.t, r2: fit.r2, up: b > a, to, series, kind: def.kind, yt: def.yt, yf: def.yf });
    } else if (def.id.startsWith("g:") && Math.abs(fit.t) < 1.5) {
      const all = films(P), share = all.length / P.reduce((s, p) => s + p.F.filter((x) => x.m).length, 0);
      if (share >= 0.15) steady.push({ share, text: `${capFirst(def.name)} have held steady at about ${pc(share)}% of what you see for the first time, year after year.`, to });
    }
  }
  // the clearest moves first; a language's own line only if "not in English" doesn't already say it
  list.sort((p, q) => Math.abs(q.t) - Math.abs(p.t));
  const out = list.filter((d) => !(d.id.startsWith("l:") && list.some((o) => o.id === "nonEng" && o.up === d.up && Math.abs(o.t) >= Math.abs(d.t))));
  return { list: out.slice(0, 8), steady: steady.sort((p, q) => q.share - p.share).slice(0, 2), enough: true, from: P[0].from, unit: P };
}

/* ----- ratings: what they follow, what you like beyond reputation, and whether you've grown tougher ----- */
function ratingStudy(B, periods) {
  const rated = B.xs.filter((x) => x.rating);
  const out = { n: rated.length, follow: [], beyond: { up: [], down: [], vsCrowd: false }, judge: [], steady: [], divide: [] };
  if (rated.length < 20) return out;
  const mu = avg(rated.map((x) => x.rating)), SST = rated.reduce((s, x) => s + sq(x.rating - mu), 0);
  if (!SST) return out;
  const C = B.crowd, fmtC = (v) => crowdScore(B.crowdKey in CROWDS ? B.crowdKey : "tmdb", v);

  // How much of the ups and downs in your ratings each thing accounts for: each film's rating guessed from the
  // other films that share it (directors, decade…), never from itself, against guessing your average every time.
  const groupFit = (valsOf, k = 3) => {
    const sum = new Map(), cnt = new Map(), members = new Map();
    for (const x of rated) for (const v of valsOf(x)) { sum.set(v, (sum.get(v) || 0) + x.rating); bump(cnt, v); if (!members.has(v)) members.set(v, []); members.get(v).push(x); }
    let sse = 0;
    for (const x of rated) {
      let p = 0, m = 0;
      for (const v of valsOf(x)) { const n = cnt.get(v) - 1; if (n > 0) { p += (sum.get(v) - x.rating + k * mu) / (n + k); m++; } }
      sse += sq(x.rating - (m ? p / m : mu));
    }
    const values = [...cnt].filter(([, n]) => n >= 2).map(([v, n]) => ({ v, n, avg: sum.get(v) / n, sh: (sum.get(v) + k * mu) / (n + k), xs: members.get(v) })).sort((a, b) => b.sh - a.sh);
    return { r2: 1 - sse / SST, values };
  };
  const withCrowd = rated.filter((x) => x.crowd != null);
  let line = null;
  if (withCrowd.length >= 20) {
    const mx = avg(withCrowd.map((x) => x.crowd)), my = avg(withCrowd.map((x) => x.rating));
    let sxx = 0, sxy = 0;
    for (const x of withCrowd) { sxx += sq(x.crowd - mx); sxy += (x.crowd - mx) * (x.rating - my); }
    if (sxx) { const b = sxy / sxx; line = { a: my - b * mx, b }; }
  }
  const factors = [];
  if (line) {
    let sse = 0;
    for (const x of rated) sse += sq(x.rating - (x.crowd != null ? line.a + line.b * x.crowd : mu));
    factors.push({ id: "crowd", label: `${C.short} score`, short: `the ${C.short} score`, r2: 1 - sse / SST, to: crowdDrill(xsFilms(withCrowd), B.crowdKey, `You against ${C.label}`) });
  }
  const valuesDrill = (title, values) => D.names(title, `${plural(values.length, "kind")} · your average, steadied toward your overall one where there are few films`,
    values.map((x) => { const fs = xsFilms(x.xs); return { name: String(x.v), value: x.sh.toFixed(2), note: `${plural(x.n, "rated film")} · ${x.avg.toFixed(2)} as rated`, films: fs, to: D.films(String(x.v), filmsSub(fs), fs) }; }));
  const defs = [
    ["d", "Who directed it", "who directed it", (x) => x.d],
    ["c", "Who's in it", "who's in it", (x) => x.c],
    ["w", "Who wrote it", "who wrote it", (x) => x.w],
    ["g", "Its genres", "its genres", (x) => x.g],
    ["dec", "Its decade", "its decade", (x) => x.dec ? [`${x.dec}s`] : []],
    ["k", "Where it's from", "where it's from", (x) => x.k.map(placeName)],
    ["l", "Its language", "its language", (x) => x.l ? [x.l] : []],
    ["rt", "Its length", "its length", (x) => x.rt ? [rtBand(x.rt)] : []],
    ["pop", "How well known it is", "how well known it is", (x) => x.popQ != null ? [popBand(x.popQ)] : []],
  ];
  for (const [id, label, short, vals] of defs) {
    const fit = groupFit(vals);
    factors.push({ id, label, short, r2: fit.r2, to: valuesDrill(`${label}, by your rating`, fit.values.slice(0, 100)) });
  }
  // when you saw it: the ratings you gave in the fortnight either side
  {
    const sorted = [...rated].sort((a, b) => a.date.localeCompare(b.date)), days = sorted.map((x) => dayIndex(x.date));
    let sse = 0, lo = 0, hi = 0, sum = 0;
    for (let i = 0; i < sorted.length; i++) {
      while (hi < sorted.length && days[hi] <= days[i] + 14) sum += sorted[hi++].rating;
      while (days[lo] < days[i] - 14) sum -= sorted[lo++].rating;
      const n = hi - lo - 1;
      sse += sq(sorted[i].rating - (sum - sorted[i].rating + 3 * mu) / (n + 3));
    }
    factors.push({ id: "when", label: "When you saw it", short: "when you saw it (the ratings you gave around then)", r2: 1 - sse / SST,
      to: D.films("Rated films, by when you saw them", filmsSub(xsFilms(sorted)), xsFilms(sorted), { sort: "watched" }) });
  }
  out.follow = factors.map((f) => ({ ...f, pct: Math.max(0, Math.round(f.r2 * 100)) })).sort((a, b) => b.r2 - a.r2);
  const dir = out.follow.find((f) => f.id === "d");
  const fl = out.follow.filter((f) => f.pct >= FOLLOW_MIN && !(f.id === "w" && dir && Math.abs(f.pct - dir.pct) <= 5));
  if (fl.length) {
    const low = out.follow.find((f) => f.id === "g");
    out.followClear = fl[0].pct >= FOLLOW_CLEAR;
    out.followText = (out.followClear ? `What tells most about how you'll rate a film is ${fl[0].short}: it accounts for ${fl[0].pct}% of the ups and downs in your ratings`
      : `No one thing tells you much about how you'll rate a film: the best guide, ${fl[0].short}, accounts for only ${fl[0].pct}% of the ups and downs in your ratings`) +
      (fl[1] ? `, then ${fl[1].short} (${fl[1].pct}%)${fl[2] ? ` and ${fl[2].short} (${fl[2].pct}%)` : ""}` : "") + "." +
      (low && fl.indexOf(low) > 2 ? ` Its genres account for only ${low.pct}%.` : "");
  }

  // What you like more, or less, than a film's reputation says you should: your rating against the one the crowd's
  // score would predict for you, averaged over the films that share something.
  const base = line ? withCrowd : rated;
  const resid = new Map(base.map((x) => [x, x.rating - (line ? line.a + line.b * x.crowd : mu)]));
  const spread = sdOf([...resid.values()]);
  out.beyond.vsCrowd = !!line;
  const groups = [];
  for (const [fid, fc] of Object.entries(FACETS)) {
    if (fid === "c") continue;
    const m = new Map();
    for (const x of base) for (const v of fc.vals(x)) { if (!m.has(v)) m.set(v, []); m.get(v).push(x); }
    for (const [v, xs] of m) groups.push({ name: fid === "d" ? `Films by ${v}` : fid === "g" ? capFirst(genreNoun(v)) : fid === "dec" ? `Films from the ${v}s` : fid === "l" ? `Films in ${v}` : `Films from ${placeName(v)}`, xs, min: fid === "d" ? 4 : 6, person: fid === "d" });
  }
  const bands = [
    ["Films under 90 minutes", (x) => x.rt && x.rt < 90], ["Films of 2½ hours or more", (x) => x.rt >= 150],
    ["Films seen within a year of release", (x) => x.age != null && x.age <= 1], ["Films 50 or more years old when you saw them", (x) => x.age >= 50],
    [`The most popular films (top fifth by ${B.popSrc} ratings)`, (x) => x.popQ >= 0.8], [`Little-known films (bottom fifth by ${B.popSrc} ratings)`, (x) => x.popQ != null && x.popQ <= 0.2],
    ["Popular new releases", (x) => x.popQ >= 0.8 && x.age != null && x.age <= 2], ["Films by directors new to you", (x) => x.newDir],
  ];
  for (const [name, test] of bands) groups.push({ name, xs: base.filter(test), min: 6 });
  const found = groups.filter((g) => g.xs.length >= g.min && g.xs.length <= base.length * 0.7).map((g) => {
    const rs = g.xs.map((x) => resid.get(x)), mean = avg(rs), z = spread ? mean / (spread / Math.sqrt(rs.length)) : 0;
    return { ...g, mean, sh: rs.reduce((s, r) => s + r, 0) / (rs.length + 5), z };
  }).filter((g) => Math.abs(g.sh) >= 0.2 && Math.abs(g.z) >= 2.5);
  const beyondItem = (g) => {
    const xs = [...g.xs].sort((a, b) => resid.get(b) - resid.get(a)), up = g.mean > 0;
    const text = line ? `${g.name}: you rate them ${Math.abs(g.mean).toFixed(1)}★ ${up ? "higher" : "lower"} than their reputation would predict for you (${plural(xs.length, "film")}).`
      : `${g.name}: you rate them ${Math.abs(g.mean).toFixed(1)}★ ${up ? "above" : "below"} your average (${plural(xs.length, "film")}).`;
    return { name: g.name, big: g.name, text, up, mean: g.mean, to: D.films(g.name, `${plural(xs.length, "film")} · ${signed(g.mean)}★ against ${line ? "what their reputation predicts" : "your average"}`, xsFilms(xs),
      { sort: "given", note: (f) => { const x = B.byFilm.get(f); return line ? `You ${stars(x.rating)} · ${C.short} ${fmtC(x.crowd)} · ${signed(resid.get(x))}★` : `You ${stars(x.rating)}`; } }) };
  };
  // one line per thing: a director who is the whole of a country's films isn't said twice
  const pickBeyond = (list) => {
    const out2 = [];
    for (const g of list) {
      if (g.person && out2.some((o) => o.person)) continue;
      if (out2.some((o) => g.xs.filter((x) => o.xs.includes(x)).length >= 0.7 * g.xs.length)) continue;
      out2.push(g); if (out2.length === 4) break;
    }
    return out2.map(beyondItem);
  };
  out.beyond.up = pickBeyond(found.filter((g) => g.mean > 0).sort((a, b) => b.z - a.z));
  out.beyond.down = pickBeyond(found.filter((g) => g.mean < 0).sort((a, b) => a.z - b.z));

  // Tougher or choosier: your ratings at the time against the crowd's view of the same films, period by period.
  const P = periods.filter((p) => p.F.filter((x) => x.rAt).length >= 6);
  if (P.length >= 4) {
    const pt = (p, f) => { const xs = p.F.filter((x) => x.rAt && f(x) != null); return { x: p.i, w: xs.length, y: xs.length ? avg(xs.map(f)) : null }; };
    const you = fitLine(P.map((p) => pt(p, (x) => x.rAt))), cr = fitLine(P.map((p) => pt(p, (x) => x.crowd != null ? x.crowd : null)));
    const gap = fitLine(P.map((p) => pt(p, (x) => x.crowd != null ? x.rAt - x.crowd : null)));
    const sdFit = fitLine(P.map((p) => { const rs = p.F.filter((x) => x.rAt).map((x) => x.rAt); return { x: p.i, w: rs.length, y: rs.length >= 6 ? sdOf(rs) : null }; }));
    const third = Math.max(1, Math.floor(P.length / 3)), early = P.slice(0, third), late = P.slice(-third);
    const y0 = periodYears(early), y1 = periodYears(late);
    const rows = (ps) => ps.flatMap((p) => p.F.filter((x) => x.rAt));
    const yrs = periodYears;
    const mean = (ps, f) => { const v = rows(ps).map(f).filter((x) => x != null); return v.length ? avg(v) : null; };
    const yA = mean(early, (x) => x.rAt), yB = mean(late, (x) => x.rAt), cA = mean(early, (x) => x.crowd), cB = mean(late, (x) => x.crowd);
    const listOf = (ps) => { const xs = rows(ps).sort((a, b) => b.rAt - a.rAt); return D.films(yrs(ps), `${plural(xs.length, "film")} · ${avg(xs.map((x) => x.rAt)).toFixed(2)} as rated then`, xsFilms(xs),
      { sort: "given", ratingOf: (f) => B.byFilm.get(f).rAt, note: (f) => { const x = B.byFilm.get(f); return x.crowd != null ? `${C.short} ${fmtC(x.crowd)}` : "No crowd score"; } }); };
    const to = D.groups("Your ratings then and now", `${y1} against ${y0}`, [listOf(late), listOf(early)]);
    // (a slightly lower bar than elsewhere: a period's ratings swing with what was watched, which blurs a slow change)
    const sig = (f, a, b, min) => f && a != null && b != null && Math.abs(f.t) >= 2.5 && Math.abs(b - a) >= min && Math.sign(f.b) === Math.sign(b - a);
    const yMoved = sig(you, yA, yB, 0.15), cMoved = sig(cr, cA, cB, 0.1);
    const r = (v) => `${v.toFixed(1)}★`;
    const gA = mean(early, (x) => x.crowd != null ? x.rAt - x.crowd : null), gB = mean(late, (x) => x.crowd != null ? x.rAt - x.crowd : null);
    const gMoved = gA != null && gB != null && sig(gap, gA, gB, 0.12);
    const apart = (g, who = "") => Math.abs(g) < 0.05 ? `level with ${who || "them"}` : `${Math.abs(g).toFixed(1)}★ ${g > 0 ? "above" : "below"}${who ? ` ${who}` : ""}`;
    if (yMoved) {
      const down = yB < yA;
      const films = cMoved && Math.sign(cB - cA) === Math.sign(yB - yA) && !gMoved;
      out.judge.push({ big: films ? (down ? "Less acclaimed picks" : "Choosier") : (down ? "Tougher" : "Kinder"), to,
        text: films ? `Your average rating went from about ${r(yA)} in ${y0} to ${r(yB)} in ${y1}, and the standing of what you choose moved the same way (${C.label}: ${fmtC(cA)} to ${fmtC(cB)}). It's the films that changed, not how hard you judge.`
          : `Your average rating went from about ${r(yA)} in ${y0} to ${r(yB)} in ${y1}${gA != null ? `, more than the films explain: you rated them ${apart(gA, C.label)} in ${y0}, and ${apart(gB)} in ${y1}. You've grown ${down ? "tougher" : "kinder"}` : `: you've grown ${down ? "tougher" : "kinder"}`}.` });
    } else if (gMoved) {
      const tougher = gB < gA;
      out.judge.push({ big: tougher ? "Tougher" : "Kinder", to,
        text: `Next to ${C.label}, you've grown ${tougher ? "tougher" : "kinder"}: you rated films ${apart(gA, "them")} on average in ${y0}, and ${apart(gB)} in ${y1}.` });
    } else if (you && Math.abs(you.t) < 2 && Math.abs(yB - yA) < 0.1) {
      out.judge.push({ big: "Steady", to, text: `Your ratings have held steady since ${y0}, at about ${r(avg(rows(P).map((x) => x.rAt)))} on average${cr && !cMoved ? ", and so has the standing of the films you choose" : ""}.` });
    } else if (yA != null && yB != null) {
      out.judge.push({ big: "No clear change", to, text: `Your ratings haven't clearly moved: about ${r(yA)} on average in ${y0}, and ${r(yB)} in ${y1}, a difference that's within the usual ups and downs.` });
    }
    if (sdFit && Math.abs(sdFit.t) >= STUDY_Z && Math.abs(sdFit.to - sdFit.from) >= 0.15)
      out.judge.push({ big: sdFit.to > sdFit.from ? "Wider range" : "Narrower range", to,
        text: sdFit.to > sdFit.from ? "You use more of the scale than you used to: your ratings spread wider now, with more very high and very low marks." : "Your ratings have narrowed: you give fewer very high and very low marks than you used to." });
  }

  // Directors who never let you down, and the ones who divide you
  const byDir = new Map();
  for (const x of rated) for (const d of x.d) { if (!byDir.has(d)) byDir.set(d, []); byDir.get(d).push(x); }
  const dirs = [...byDir].filter(([, xs]) => xs.length >= 4).map(([name, xs]) => { const rs = xs.map((x) => x.rating); return { name, xs, mean: avg(rs), min: Math.min(...rs), max: Math.max(...rs), sd: sdOf(rs) }; });
  const dTo = (d) => D.films(d.name, filmsSub(xsFilms(d.xs)), xsFilms(d.xs), { person: { key: personKey(d.name), name: d.name, films: xsFilms(d.xs) } });
  out.steady = dirs.filter((d) => d.min >= 3.5 && d.mean >= mu + 0.3).sort((a, b) => b.min - a.min || b.mean - a.mean || b.xs.length - a.xs.length).slice(0, 3)
    .map((d) => ({ name: d.name, text: `${d.name} has never let you down: ${plural(d.xs.length, "film")}, none below ${stars(d.min)}.`, to: dTo(d) }));
  out.divide = dirs.filter((d) => d.max - d.min >= 2.5).sort((a, b) => b.sd - a.sd).slice(0, 3)
    .map((d) => ({ name: d.name, text: `${d.name} divides you: ${plural(d.xs.length, "film")}, from ${stars(d.min)} to ${stars(d.max)}.`, to: dTo(d) }));
  return out;
}

/* ----- threads: how one film led to another ----- */
// `within`: only runs and chains that began in that year.
function threadStudy(B, within, most = 6) {
  const xs = B.xs, days = xs.map((x) => dayIndex(x.date)), began = (x) => !within || x.date.startsWith(within);
  const watched = (x) => `Watched ${fmtDate(x.date)}`;
  // gateways: the film that started a run of four or more by one person within 120 days
  const people = new Map();
  const add = (name, role, x) => { const k = `${role}|${personKey(name)}`; if (!people.has(k)) people.set(k, { name, role, xs: [] }); people.get(k).xs.push(x); };
  for (const x of xs) { for (const n of x.d) add(n, "d", x); for (const n of x.c.slice(0, 3)) add(n, "c", x); }
  const runs = [];
  for (const p of people.values()) {
    if (p.xs.length < 4) continue;
    const ds = p.xs.map((x) => dayIndex(x.date));
    let best = null;
    for (let i = 0, j = 0; i < ds.length; i++) { while (j + 1 < ds.length && ds[j + 1] - ds[i] <= 120) j++; if (began(p.xs[i]) && (!best || j - i > best.j - best.i)) best = { i, j }; }
    if (!best || best.j - best.i + 1 < 4) continue;
    runs.push({ ...p, run: p.xs.slice(best.i, best.j + 1), before: best.i, days: ds[best.j] - ds[best.i] });
  }
  runs.sort((a, b) => b.run.length - a.run.length || (a.role === "d" ? -1 : 1) - (b.role === "d" ? -1 : 1) || a.days - b.days);
  const gateways = [];
  for (const r of runs) {
    if (gateways.some((g) => r.run.filter((x) => g.run.includes(x)).length >= 0.6 * r.run.length)) continue;
    const opener = r.run[0], more = r.run.length - 1, weeks = Math.max(1, Math.round(r.days / 7));
    const when = weeks <= 2 ? `${plural(r.days + 1, "day")}` : weeks < 9 ? `${weeks} weeks` : `${Math.round(r.days / 30)} months`;
    const text = r.before === 0 ? `${opener.f.name} (${fmtDate(opener.date)}) opened the door to ${r.name}: ${more} more of their films followed within ${when}.`
      : `In ${monthName(opener.date)} you went back to ${r.name} (you'd seen ${r.before === 1 ? "one of their films" : `${r.before} of their films`} before) and watched ${r.run.length} in ${when}, starting with ${opener.f.name}.`;
    gateways.push({ name: r.name, text, run: r.run, films: xsFilms(r.run), date: opener.date,
      to: D.films(r.name, `${r.run.length} films in ${when}${r.before ? ` · ${plural(r.before, "film")} seen before` : ""}`, xsFilms(r.run), { sort: "given", note: (f) => watched(B.byFilm.get(f)), person: { key: personKey(r.name), name: r.name, films: xsFilms(r.run) } }) });
    if (gateways.length === most) break;
  }
  // chains: one film leading to the next within ten days through someone in both, five films or more
  const ppl = xs.map((x) => { const m = new Map(); for (const n of [...x.d, ...x.c, ...x.w]) m.set(personKey(n), n); return m; });
  const len = xs.map(() => 1), prev = xs.map(() => -1), via = xs.map(() => "");
  for (let i = 0; i < xs.length; i++) {
    for (let j = i - 1; j >= 0 && days[i] - days[j] <= 10; j--) {
      if (len[j] + 1 <= len[i]) continue;
      for (const [k, name] of ppl[i]) if (ppl[j].has(k)) { len[i] = len[j] + 1; prev[i] = j; via[i] = name; break; }
    }
  }
  const used = new Set(), chains = [];
  for (const end of xs.map((_, i) => i).sort((a, b) => len[b] - len[a])) {
    if (len[end] < 5 || chains.length === Math.ceil(most / 2)) break;
    const path = [];
    for (let i = end; i >= 0; i = prev[i]) path.unshift(i);
    if (path.some((i) => used.has(i)) || !began(xs[path[0]])) continue;
    const vias = [...new Set(path.slice(1).map((i) => via[i]))];
    if (vias.length < 2) continue;
    path.forEach((i) => used.add(i));
    const a = xs[path[0]], z = xs[path[path.length - 1]];
    const viaOf = new Map(path.map((i, n) => [xs[i].f, n ? `via ${via[i]}` : "Where it started"]));
    chains.push({ films: path.map((i) => xs[i].f), date: a.date,
      text: `${dateSpan(a.date, z.date)}: one film led to the next ${path.length - 1} times in a row, through ${joinAnd(vias.slice(0, 3))}${vias.length > 3 ? " and others" : ""}, from ${a.f.name} to ${z.f.name}.`,
      to: D.films("One film to the next", `${dateSpan(a.date, z.date)} · ${plural(path.length, "film")}`, path.map((i) => xs[i].f), { sort: "given", note: (f) => `${viaOf.get(f)} · ${fmtDate(B.byFilm.get(f).date)}` }) });
  }
  return { gateways, chains };
}

/* ----- habits, and what they say ----- */
function streakAndMultiDay(entries) { const out = []; if (!entries || !entries.length) return out; const byDay = new Map(); for (const e of entries) { if (!e || !e.date) continue; let list = byDay.get(e.date); if (!list) { list = []; byDay.set(e.date, list); } list.push(e); } const dates = [...byDay.keys()].sort(); if (dates.length >= 3) { let bestLen = 1, bestEnd = dates[0], curLen = 1, prevIdx = dayIndex(dates[0]); for (let i = 1; i < dates.length; i++) { const idx = dayIndex(dates[i]); curLen = idx === prevIdx + 1 ? curLen + 1 : 1; if (curLen > bestLen || (curLen === bestLen && dates[i] > bestEnd)) { bestLen = curLen; bestEnd = dates[i]; } prevIdx = idx; } if (bestLen >= 3) { const end = bestEnd, start = isoOfDay(dayIndex(end) - bestLen + 1), streakSet = new Set(); for (let d = dayIndex(start); d <= dayIndex(end); d++) streakSet.add(isoOfDay(d)); const streakEntries = entries.filter((e) => streakSet.has(e.date)), filmCount = streakEntries.length; out.push({ big: "Longest streak", z: 2.2, text: `${bestLen} days in a row (${dateSpan(start, end)}): ${plural(filmCount, "film")} watched across the stretch.`, to: D.entries("Longest streak", entriesSub(streakEntries), streakEntries, { order: "asc" }) }); } } const multis = []; for (const [iso, list] of byDay) { if (list.length >= 2) { const rated = list.filter((e) => e.rating != null && e.rating > 0), avgR = rated.length >= 2 ? avg(rated.map((e) => e.rating)) : null; multis.push({ iso, list, count: list.length, ratedCount: rated.length, avgR }); } } if (multis.length >= 1) { const withTwoRated = multis.filter((m) => m.ratedCount >= 2), pool = withTwoRated.length ? withTwoRated : multis; pool.sort((a, b) => (withTwoRated.length && b.avgR !== a.avgR ? b.avgR - a.avgR : 0) || b.count - a.count || b.iso.localeCompare(a.iso)); const best = pool[0], titles = best.list.slice(0, 3).map((e) => (e.film && e.film.name) || e.name || e.title).filter(Boolean), titleStr = titles.length ? `: ${titles.join(", ")}${best.list.length > 3 ? ` and ${best.list.length - 3} more` : ""}` : "", avgStr = best.avgR != null ? `, averaging ${best.avgR.toFixed(2)}★` : ""; const multiSet = new Set(multis.map((m) => m.iso)), allMultiEntries = entries.filter((e) => e && multiSet.has(e.date)).sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0)), allMultiTo = D.entries("Multi-film days", `${plural(multis.length, "day")} with 2+ films`, allMultiEntries, { order: "desc" }), bestDayTo = D.entries(`Double features · ${fmtDate(best.iso)}`, entriesSub(best.list), best.list, { order: "asc" }); out.push({ big: "Double features", z: 2.1, text: `${plural(multis.length, "multi-film day")}. Best day: ${fmtDate(best.iso)} (${plural(best.count, "film")}${avgStr})${titleStr}.`, to: bestDayTo, parts: [{ text: plural(multis.length, "multi-film day"), to: allMultiTo }, { text: ". Best day: " }, { text: `${fmtDate(best.iso)} (${plural(best.count, "film")}${avgStr})`, to: bestDayTo }, { text: titleStr ? `${titleStr}.` : "." }] }); } return out; } function calendarCoverage(entries) { if (!entries || !entries.length) return null; const byMD = new Map(); for (const e of entries) { const md = e && e.date ? String(e.date).slice(5, 10) : ""; if (!/^\d{2}-\d{2}$/.test(md)) continue; let list = byMD.get(md); if (!list) { list = []; byMD.set(md, list); } list.push(e); } if (byMD.size < 10) return null; const mdays = [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31]; const mshort = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]; const mdLabel = (md) => `${mshort[+md.slice(0, 2) - 1]} ${+md.slice(3, 5)}`; const missing = []; for (let m = 1; m <= 12; m++) { const mm = String(m).padStart(2, "0"); for (let d = 1; d <= mdays[m - 1]; d++) { const md = `${mm}-${String(d).padStart(2, "0")}`; if (!byMD.has(md)) missing.push({ md, label: `${mshort[m - 1]} ${d}` }); } } const covered = byMD.size, pct = Math.round((covered / 366) * 100), leap = byMD.get("02-29") || null; const now = new Date(), todayMD = `${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`; const nextUp = missing.length ? (missing.find((x) => x.md >= todayMD) || missing[0]) : null; let bestMD = null, bestList = null; for (const [md, list] of byMD) { if (!bestList || list.length > bestList.length || (list.length === bestList.length && md > bestMD)) { bestMD = md; bestList = list; } } const leapTo = leap ? D.entries("Leap day · Feb 29", entriesSub(leap), leap.slice().sort((a, b) => (a.date < b.date ? 1 : -1)), { order: "desc" }) : null; const bestTo = bestList && bestList.length >= 2 ? D.entries(`Every ${mdLabel(bestMD)}`, entriesSub(bestList), bestList.slice().sort((a, b) => (a.date < b.date ? 1 : -1)), { order: "desc" }) : null; const parts = [{ text: `${covered} of 366 calendar days logged (${pct}%` }]; if (leap) { parts.push({ text: ", including " }, { text: "Feb 29", to: leapTo }, { text: "). " }); } else { parts.push({ text: "). " }); } if (!missing.length) parts.push({ text: "Every day of the year is covered." }); else if (missing.length <= 24) parts.push({ text: `${plural(missing.length, "day")} still unlogged: ${missing.map((x) => x.label).join(", ")}. Next up: ${nextUp.label}.` }); else parts.push({ text: `${plural(missing.length, "day")} still unlogged. Next up: ${nextUp.label}.` }); if (bestTo) parts.push({ text: " Most-logged date: " }, { text: `${mdLabel(bestMD)} (${plural(bestList.length, "film")})`, to: bestTo }, { text: "." }); const text = parts.map((p) => p.text).join(""); return { big: "Calendar coverage", z: 2.0, text, to: bestTo || leapTo || null, parts }; } function triviaStudy(B) { const out = [], E = B.E || [], F = (B.lib && B.lib.films) || xsFilms(B.xs || []); if (E.length < 10) return out; const byDay = new Map(); for (const e of E) { if (!e || !e.date) continue; let list = byDay.get(e.date); if (!list) { list = []; byDay.set(e.date, list); } list.push(e); } /* 1. Double-feature odds */ const multiDays = [...byDay.entries()].filter(([, l]) => l.length >= 2); const multiEntries = multiDays.flatMap(([, l]) => l).sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0)); if (multiEntries.length >= 4) { const p = multiEntries.length / E.length, p2 = p * p, p3 = 3 * p2 - 2 * p2 * p; const pct = (v) => `${(v * 100).toFixed(1)}%`, oneIn = (v) => v > 0 ? `1 in ${Math.max(1, Math.round(1 / v))}` : ""; const to = D.entries("Multi-film days", `${plural(multiDays.length, "day")} with 2+ films`, multiEntries, { order: "desc" }); const parts = [{ text: `${fmtN(multiEntries.length)} of ${fmtN(E.length)} watches (${pct(p)})`, to }, { text: ` fell on a multi-film day. That gives any 3-film trilogy a ${pct(p3)} chance (${oneIn(p3)}) of hitting 2+ multi-film days, and any 2 specific films a ${pct(p2)} chance (${oneIn(p2)}).` }]; out.push({ big: "Double-feature odds", text: parts.map((x) => x.text).join(""), to, parts }); } /* 2. Biggest time jump */ let bestGap = null; for (const [iso, list] of multiDays) { const dated = list.filter((e) => e.film && e.film.year); if (dated.length < 2) continue; dated.sort((a, b) => a.film.year - b.film.year); const lo = dated[0], hi = dated[dated.length - 1], gap = hi.film.year - lo.film.year; if (gap >= 20 && (!bestGap || gap > bestGap.gap || (gap === bestGap.gap && iso > bestGap.iso))) bestGap = { iso, list, lo, hi, gap }; } if (bestGap) { const to = D.entries(`Time jump · ${fmtDate(bestGap.iso)}`, entriesSub(bestGap.list), bestGap.list, { order: "asc" }); const parts = [{ text: `${bestGap.gap} years apart on ` }, { text: fmtDate(bestGap.iso), to }, { text: `: ${bestGap.lo.film.name} (${bestGap.lo.film.year}) paired with ${bestGap.hi.film.name} (${bestGap.hi.film.year}).` }]; out.push({ big: "Biggest time jump", text: parts.map((x) => x.text).join(""), to, parts }); } /* 3. Marathon day */ let bestRun = null; for (const [iso, list] of multiDays) { const mins = list.reduce((s, e) => s + ((metaOf(e.film) || {}).r || 0), 0); if (mins >= 240 && (!bestRun || mins > bestRun.mins || (mins === bestRun.mins && iso > bestRun.iso))) bestRun = { iso, list, mins }; } if (bestRun) { const h = Math.floor(bestRun.mins / 60), m = bestRun.mins % 60; const dur = m ? `${h}h ${m}m` : `${h}h`; const to = D.entries(`Marathon day · ${fmtDate(bestRun.iso)}`, entriesSub(bestRun.list), bestRun.list, { order: "asc" }); const titles = bestRun.list.slice(0, 3).map((e) => e.film.name).join(", ") + (bestRun.list.length > 3 ? ` + ${bestRun.list.length - 3} more` : ""); const parts = [{ text: `${dur} in one day on ` }, { text: `${fmtDate(bestRun.iso)} (${plural(bestRun.list.length, "film")})`, to }, { text: `: ${titles}.` }]; out.push({ big: "Marathon day", text: parts.map((x) => x.text).join(""), to, parts }); } /* 4. A–Z title coverage */ const byLet = new Map(); for (const f of F) { const ch = String(f.name || "").replace(/^(the|a|an)\s+/i, "").trim().slice(0, 1).toUpperCase(); if (!/^[A-Z]$/.test(ch)) continue; let list = byLet.get(ch); if (!list) { list = []; byLet.set(ch, list); } list.push(f); } if (byLet.size >= 10) { const missing = []; for (let c = 65; c <= 90; c++) { const l = String.fromCharCode(c); if (!byLet.has(l)) missing.push(l); } let rarest = null; for (const [l, list] of byLet) { if (!rarest || list.length < rarest.list.length || (list.length === rarest.list.length && l < rarest.l)) rarest = { l, list }; } const rareTo = rarest ? D.films(`Titles starting with ${rarest.l}`, plural(rarest.list.length, "film"), rarest.list) : null; const parts = [{ text: `${byLet.size} of 26 letters covered${missing.length ? ` — still missing: ${missing.join(", ")}` : " (every letter A–Z)"}.` }]; if (rarest) parts.push({ text: " Rarest letter: " }, { text: `${rarest.l} (${plural(rarest.list.length, "film")})`, to: rareTo }, { text: "." }); out.push({ big: "A–Z title coverage", text: parts.map((x) => x.text).join(""), to: rareTo, parts }); } /* 5. Oldest wait & same-year releases */ let oldest = null; const sameYear = []; for (const e of E) { if (!e.date || !e.film || !e.film.year) continue; const wy = +e.date.slice(0, 4), gap = wy - e.film.year; if (gap === 0) sameYear.push(e); if (gap >= 30 && (!oldest || gap > oldest.gap || (gap === oldest.gap && e.film.year < oldest.e.film.year))) oldest = { e, gap }; } if (oldest) { const oldTo = D.film(oldest.e.film, { entry: oldest.e }); const sameTo = sameYear.length ? D.entries("Watched in release year", entriesSub(sameYear), sameYear.slice().sort((a, b) => (a.date < b.date ? 1 : -1)), { order: "desc" }) : null; const parts = [{ text: `${oldest.gap} years after release: ` }, { text: `${oldest.e.film.name} (${oldest.e.film.year})`, to: oldTo }, { text: ` watched on ${fmtDate(oldest.e.date)}.` }]; if (sameTo) parts.push({ text: " On the flip side, " }, { text: plural(sameYear.length, "film"), to: sameTo }, { text: " watched in their release year." }); out.push({ big: "Longest wait", text: parts.map((x) => x.text).join(""), to: oldTo, parts }); } /* 6. Holiday & year-end watches */ const mdOf = (md) => E.filter((e) => e.date && e.date.slice(5, 10) === md).sort((a, b) => (a.date < b.date ? 1 : -1)); const hols = [["Christmas (Dec 25)", mdOf("12-25")], ["New Year's Eve (Dec 31)", mdOf("12-31")], ["New Year's Day (Jan 1)", mdOf("01-01")]].filter(([, l]) => l.length > 0); if (hols.length) { const parts = []; hols.forEach(([label, list], i) => { if (i) parts.push({ text: " · " }); parts.push({ text: `${label}: ${plural(list.length, "film")}`, to: D.entries(label, entriesSub(list), list, { order: "desc" }) }); }); parts.push({ text: "." }); out.push({ big: "Holiday watches", text: parts.map((x) => x.text).join(""), to: parts[0].to, parts }); } /* 7. Longest dry spell */ const dates = [...byDay.keys()].sort(); if (dates.length >= 10) { let bestDry = null; for (let i = 1; i < dates.length; i++) { const gap = dayIndex(dates[i]) - dayIndex(dates[i - 1]) - 1; if (gap >= 7 && (!bestDry || gap > bestDry.gap)) bestDry = { gap, from: dates[i - 1], toDate: dates[i], broke: byDay.get(dates[i]) }; } if (bestDry) { const first = bestDry.broke[0], to = D.film(first.film, { entry: first }); const parts = [{ text: `${bestDry.gap} days without a log (${fmtDate(bestDry.from)} → ${fmtDate(bestDry.toDate)}), broken by ` }, { text: `${first.film.name}${first.film.year ? ` (${first.film.year})` : ""}`, to }, { text: "." }]; out.push({ big: "Longest dry spell", text: parts.map((x) => x.text).join(""), to, parts }); } } return out; } function habitStudy(B) {
  const out = [], E = B.E, xs = B.xs, fmtC = (v) => crowdScore(B.crowdKey in CROWDS ? B.crowdKey : "tmdb", v);
  if (E.length < 20) return out;
  const isWe = (d) => weekdayOf(d) >= 5;
  const ents = (title, es, o) => D.entries(title, entriesSub(es), es, o);
  const fl = (title, list, o) => D.films(title, filmsSub(xsFilms(list)), xsFilms(list), o);

  // weekends against weekdays: what changes in what you pick
  {
    const we = xs.filter((x) => isWe(x.date)), wd = xs.filter((x) => !isWe(x.date));
    const tests = [
      { big: "Longer at weekends", val: (x) => x.rt, min: 8, say: (a, b) => `At weekends you go for longer films: ${Math.round(a)} minutes on average, against ${Math.round(b)} on weekdays.`, sort: "runtime", note: (x) => `${x.rt} min` },
      { big: "Older at weekends", val: (x) => x.age, min: 5, say: (a, b) => `At weekends you reach further back: the films are ${ageWord(a)} on average when you see them, against ${ageWord(b)} on weekdays.`, sort: "old", note: (x) => ageWord(x.age) },
      { big: "Kinder at weekends", val: (x) => x.rAt, min: 0.15, say: (a, b) => `You rate weekend films ${Math.abs(a - b).toFixed(1)}★ ${a > b ? "higher" : "lower"} than weekday ones (${a.toFixed(2)} against ${b.toFixed(2)}).`, note: (x) => `You ${stars(x.rAt)}` },
    ];
    for (const t of tests) {
      const a = we.filter((x) => t.val(x) != null), b = wd.filter((x) => t.val(x) != null);
      const va = a.map(t.val), vb = b.map(t.val), z = zMeans(va, vb), d = avg(va) - avg(vb);
      if (Math.abs(z) < STUDY_Z || Math.abs(d) < t.min) continue;
      const big = d < 0 ? t.big.replace("Longer", "Shorter").replace("Older", "Newer").replace("Kinder", "Tougher") : t.big;
      out.push({ big, z: Math.abs(z), text: t.say(avg(va), avg(vb)), to: D.groups(big, "Weekends against weekdays",
        [fl("Weekends", a, { sort: t.sort || "rating", note: (f) => t.note(B.byFilm.get(f)) }), fl("Weekdays", b, { sort: t.sort || "rating", note: (f) => t.note(B.byFilm.get(f)) })]) });
    }
  }
  // seasons: a genre that belongs to one month, year after year
  {
    const withM = xs.filter((x) => x.m), years = (list) => [...new Set(list.map((x) => x.date.slice(0, 4)))].sort();
    const all = new Map(); for (const x of withM) for (const g of x.g) bump(all, g);
    const cands = [];
    for (let mo = 0; mo < 12; mo++) {
      const inM = withM.filter((x) => +x.date.slice(5, 7) - 1 === mo), restN = withM.length - inM.length;
      if (inM.length < 10 || restN < 10) continue;
      const gs = new Map(); for (const x of inM) for (const g of x.g) bump(gs, g);
      for (const [g, k] of gs) {
        const p0 = (all.get(g) - k) / restN, share = k / inM.length, z = zShare(k, inM.length, Math.max(p0, 0.5 / restN));
        if (k < 6 || z < STUDY_Z + 0.5 || share < 1.8 * p0 || share - p0 < 0.1) continue;
        const hits = inM.filter((x) => x.g.includes(g)), ys = years(inM), hy = ys.filter((y) => { const l = inM.filter((x) => x.date.startsWith(y)); return l.length && l.filter((x) => x.g.includes(g)).length / l.length > p0 * 1.5; });
        if (hy.length < 2 || hy.length < ys.length / 2) continue;
        cands.push({ mo, g, z, share, p0, hits, hy, ys });
      }
    }
    for (const c of cands.sort((a, b) => b.z - a.z).filter((c, i, a) => a.findIndex((o) => o.mo === c.mo) === i).slice(0, 2)) {
      const M = MONTHS_LONG[c.mo];
      out.push({ big: `${M} is for ${genreNoun(c.g)}`, z: c.z, season: { g: c.g, mo: c.mo }, text: `${M} is ${c.g.toLowerCase()} month: ${pc(c.share)}% of the films you see for the first time in ${M} are ${genreNoun(c.g)}, against ${pc(c.p0)}% the rest of the year (${c.hy.length === c.ys.length ? `every year since ${c.ys[0]}` : joinAnd(c.hy)}).`,
        to: D.groups(`${capFirst(genreNoun(c.g))} in ${M}`, joinAnd(c.hy), c.hy.slice().reverse().map((y) => { const l = c.hits.filter((x) => x.date.startsWith(y)); return l.length && fl(`${M} ${y}`, l); })) });
    }
  }
  // the month you rewatch most
  {
    const rw = E.filter((e) => e.rewatch);
    if (rw.length >= 10) {
      let best = null;
      for (let mo = 0; mo < 12; mo++) {
        const inM = E.filter((e) => +e.date.slice(5, 7) - 1 === mo), k = inM.filter((e) => e.rewatch).length, n = inM.length;
        const z = zProps(k, n, rw.length - k, E.length - n);
        if (n >= 15 && z >= STUDY_Z && k / n - (rw.length - k) / (E.length - n) >= 0.06 && (!best || z > best.z)) best = { mo, k, n, z, inM };
      }
      if (best) { const M = MONTHS_LONG[best.mo], rest = (rw.length - best.k) / (E.length - best.n);
        out.push({ big: `${M} is for rewatching`, z: best.z, text: `${M} is when you go back to old favourites: ${pc(best.k / best.n)}% of ${M}'s diary is rewatches, against ${pc(rest)}% the rest of the year.`,
          to: ents(`Rewatches in ${M}`, best.inM.filter((e) => e.rewatch)) }); }
    }
  }
  // coming back after a break of two weeks or more
  {
    const dates = [...new Set(E.map((e) => e.date))];
    const backs = [];
    for (let i = 1; i < dates.length; i++) { const gap = dayIndex(dates[i]) - dayIndex(dates[i - 1]); if (gap >= 15) backs.push({ date: dates[i], gap: gap - 1 }); }
    const firstBack = new Set(backs.map((b) => b.date));
    const after = E.filter((e) => firstBack.has(e.date)), others = E.filter((e) => !firstBack.has(e.date));
    const k1 = after.filter((e) => e.rewatch).length, k2 = others.filter((e) => e.rewatch).length;
    const z = zProps(k1, after.length, k2, others.length);
    if (backs.length >= 4 && z >= 2.5 && k1 / after.length - k2 / others.length >= 0.1) {
      const gapOf = new Map(backs.map((b) => [b.date, b.gap]));
      out.push({ big: "Comfort after a break", z, text: `After a break of two weeks or more (${plural(backs.length, "time")}), you come back with a rewatch ${pc(k1 / after.length)}% of the time, against ${pc(k2 / others.length)}% otherwise.`,
        to: ents("Back after a break", after, { order: "asc", note: (e) => `After ${plural(gapOf.get(e.date), "day")} off` }) });
    }
  }
  // busy months against quiet ones: what changes when you watch a lot
  {
    const months = new Map();
    for (const x of xs) { const k = x.date.slice(0, 7); if (!months.has(k)) months.set(k, []); months.get(k).push(x); }
    const ms = [...months.values()].filter((l) => l.length >= 3).sort((a, b) => b.length - a.length);
    if (ms.length >= 16) {
      const q = Math.floor(ms.length / 4), busy = ms.slice(0, q).flat(), quiet = ms.slice(-q).flat();
      const tests = [
        { val: (x) => x.rt, min: 8, word: (d) => d < 0 ? "shorter" : "longer", say: (a, b) => `${Math.round(a)} minutes on average in your busiest months, ${Math.round(b)} in your quietest`, sort: "runtime", note: (x) => `${x.rt} min` },
        { val: (x) => x.age, min: 5, word: (d) => d < 0 ? "newer" : "older", say: (a, b) => `${ageWord(a)} on average when you saw them in your busiest months, ${ageWord(b)} in your quietest`, sort: "old", note: (x) => ageWord(x.age) },
        { val: (x) => x.crowd, min: 0.15, word: (d) => d < 0 ? "less acclaimed" : "better regarded", say: (a, b) => `${B.crowd.label} give them ${fmtC(a)} on average in your busiest months, ${fmtC(b)} in your quietest`, note: (x) => `${B.crowd.short} ${fmtC(x.crowd)}` },
      ];
      let best = null;
      for (const t of tests) {
        const va = busy.filter((x) => t.val(x) != null).map(t.val), vb = quiet.filter((x) => t.val(x) != null).map(t.val), z = zMeans(va, vb), d = avg(va) - avg(vb);
        if (Math.abs(z) >= STUDY_Z && Math.abs(d) >= t.min && (!best || Math.abs(z) > best.z)) best = { t, z: Math.abs(z), d, a: avg(va), b: avg(vb) };
      }
      if (best) out.push({ big: `Busy means ${best.t.word(best.d)}`, z: best.z, text: `The more you watch, the ${best.t.word(best.d)} the films: ${best.t.say(best.a, best.b)}.`,
        to: D.groups(`Busy months, ${best.t.word(best.d)} films`, `Your busiest ${plural(q, "month")} against your quietest`,
          [fl("Busiest months", busy, { sort: best.t.sort || "rating", note: (f) => best.t.note(B.byFilm.get(f)) }), fl("Quietest months", quiet, { sort: best.t.sort || "rating", note: (f) => best.t.note(B.byFilm.get(f)) })]) });
    }
  }
  // marathon days: do you rate differently when you watch three or more in a day?
  {
    const perDay = new Map(); for (const e of E) bump(perDay, e.date);
    const rated = xs.filter((x) => x.rAt), many = rated.filter((x) => perDay.get(x.date) >= 3), one = rated.filter((x) => perDay.get(x.date) === 1);
    const z = zMeans(many.map((x) => x.rAt), one.map((x) => x.rAt)), d = avg(many.map((x) => x.rAt)) - avg(one.map((x) => x.rAt));
    if (many.length >= 10 && Math.abs(z) >= 2.5 && Math.abs(d) >= 0.2)
      out.push({ big: d < 0 ? "Marathons rate lower" : "Marathons rate higher", z: Math.abs(z), text: `On days you watch three or more, you rate the films ${Math.abs(d).toFixed(1)}★ ${d < 0 ? "lower" : "higher"} than on days you watch just one (${avg(many.map((x) => x.rAt)).toFixed(2)} against ${avg(one.map((x) => x.rAt)).toFixed(2)}).`,
        to: D.groups("Marathon days against single-film days", "Ratings given at the time", [fl("Days with three or more", many, { ratingOf: (f) => B.byFilm.get(f).rAt }), fl("Days with one", one, { ratingOf: (f) => B.byFilm.get(f).rAt })]) });
  }
  // logging and rating: how the way you keep the diary has changed
  {
    const third = Math.floor(E.length / 3);
    if (third >= 30) {
      const early = E.slice(0, third), late = E.slice(-third), yrs = (es) => { const a = es[0].date.slice(0, 4), b = es[es.length - 1].date.slice(0, 4); return a === b ? a : `${a}–${b.slice(2)}`; };
      const share = (es, f) => { const l = es.filter((e) => f(e) != null); return { k: l.filter(f).length, n: l.length, l }; };
      const same = (e) => e.logged ? e.logged === e.date : null, rated = (e) => !!e.rating;
      for (const [f, big, say] of [[same, "Logging", (a, b) => `You log ${b > a ? "faster" : "later"} than you used to: ${pc(b)}% of films on the day you watched them in ${yrs(late)}, against ${pc(a)}% in ${yrs(early)}.`],
        [rated, "Rating", (a, b) => `You rate ${b > a ? "more" : "fewer"} of the films you log: ${pc(b)}% in ${yrs(late)}, against ${pc(a)}% in ${yrs(early)}.`]]) {
        const A = share(early, f), Z = share(late, f), z = zProps(Z.k, Z.n, A.k, A.n);
        if (A.n >= 30 && Z.n >= 30 && Math.abs(z) >= STUDY_Z && Math.abs(Z.k / Z.n - A.k / A.n) >= 0.1)
          out.push({ big, z: Math.abs(z), text: say(A.k / A.n, Z.k / Z.n), to: D.groups(big, `${yrs(late)} against ${yrs(early)}`, [ents(yrs(late), Z.l), ents(yrs(early), A.l)]) });
      }
    }
  }
  // rewatches: do your ratings hold up on a second look?
  {
    const pairs = [];
    for (const f of new Set(E.filter((e) => e.rewatch && e.rating).map((e) => e.film))) {
      const es = f.entries.filter((e) => e.rating).sort((a, b) => a.date.localeCompare(b.date) || a.order - b.order);
      for (let i = 1; i < es.length; i++) if (es[i].rewatch) pairs.push({ e: es[i], was: es[i - 1].rating, now: es[i].rating });
    }
    if (pairs.length >= 8) {
      const up = pairs.filter((p) => p.now > p.was), down = pairs.filter((p) => p.now < p.was), same = pairs.length - up.length - down.length;
      const to = D.groups("Ratings on a second look", plural(pairs.length, "rewatch", "rewatches"), [
        up.length && D.entries("Rated higher", entriesSub(up.map((p) => p.e)), up.map((p) => p.e), { note: (e) => { const p = pairs.find((q) => q.e === e); return `${stars(p.was)} before, ${stars(p.now)} now`; } }),
        down.length && D.entries("Rated lower", entriesSub(down.map((p) => p.e)), down.map((p) => p.e), { note: (e) => { const p = pairs.find((q) => q.e === e); return `${stars(p.was)} before, ${stars(p.now)} now`; } })]);
      out.push({ big: "Second looks", z: 2, to: up.length + down.length ? to : D.entries("Rewatches you rated", entriesSub(pairs.map((p) => p.e)), pairs.map((p) => p.e)), text: same === pairs.length ? `When you rewatch a film you'd rated, you give it the same rating every time (${plural(pairs.length, "rewatch", "rewatches")}).` : `When you rewatch a film you'd rated, your rating holds ${pc(same / pairs.length)}% of the time` +
        (up.length + down.length ? `; when it moves, it goes ${up.length >= down.length ? `up ${up.length} times for every ${Math.max(1, down.length)} down` : `down ${down.length} times for every ${Math.max(1, up.length)} up`}.` : ".") });
    }
  }
  out.push(...streakAndMultiDay(E)); const cov = calendarCoverage(E); if (cov) out.push(cov); return out.sort((a, b) => b.z - a.z);
}

/* ----- against the crowd (shown with the stats, for all time or a year) ----- */
// Films you rated against a crowd's score: how far apart, how closely you follow them, where you part ways most.
function crowdOf(crowdKey, films, ratingOf = (f) => f.rating) {
  const key = crowdKey in CROWDS ? crowdKey : "tmdb", C = CROWDS[key], rated = films.filter((f) => ratingOf(f));
  const pairs = rated.map((f) => { const s = C.score(metaOf(f), f); return s ? { f, you: ratingOf(f), crowd: s / 2, diff: ratingOf(f) - s / 2 } : null; }).filter(Boolean);
  const out = { key, label: C.label, short: C.short, n: pairs.length, available: {}, to: crowdDrill(rated, key, `You against ${C.label}`, ratingOf), higher: [], lower: [], gems: [] };
  for (const k of Object.keys(CROWDS)) out.available[k] = rated.filter((f) => CROWDS[k].score(metaOf(f), f)).length;
  if (pairs.length >= 3) {
    out.r = pairs.length >= 5 ? pearson(pairs.map((p) => p.you), pairs.map((p) => p.crowd)) : null;
    out.meanDiff = avg(pairs.map((p) => p.diff));
    // every film above or below the crowd at all, not just the ones far enough apart for the rows
    const apart = (side) => { const ps = pairs.filter((p) => side * p.diff > 0).sort((a, b) => side * (b.diff - a.diff) || b.you - a.you);
      return { n: ps.length, to: ps.length ? D.films(`${side > 0 ? "Above" : "Below"} ${C.label}`, `${plural(ps.length, "film")} you rated ${side > 0 ? "higher" : "lower"} than their average`,
        ps.map((p) => p.f), { sort: "given", note: (f) => { const p = ps.find((x) => x.f === f); return `${C.short} ${crowdScore(key, p.crowd)} · ${signed(p.diff)}★`; } }) : null }; };
    out.above = apart(1); out.below = apart(-1);
    out.higherAll = pairs.filter((p) => p.diff >= crowdAbove()).sort((a, b) => b.diff - a.diff || b.you - a.you);
    out.lowerAll = pairs.filter((p) => p.diff <= -CROWD_BELOW).sort((a, b) => a.diff - b.diff || a.you - b.you);
    out.higher = out.higherAll.slice(0, 12); out.lower = out.lowerAll.slice(0, 12);
  }
  const popularity = (f) => { const x = LBX[f.key], m = metaOf(f); return x && x.n ? { n: x.n, src: "Letterboxd" } : m && m.iv ? { n: m.iv, src: "IMDb" } : m && m.vc ? { n: m.vc, src: "TMDB" } : null; };
  out.gemsAll = rated.filter((f) => ratingOf(f) >= 4.5).map((f) => ({ f, pop: popularity(f) }))
    .filter((x) => x.pop && x.pop.n < { Letterboxd: 5000, IMDb: 25000, TMDB: 1000 }[x.pop.src]).sort((a, b) => ratingOf(b.f) - ratingOf(a.f) || a.pop.n - b.pop.n);
  out.gems = out.gemsAll.slice(0, 12);
  return out;
}

// Against the crowd, both layouts: how many films are above and below the crowd at all, and how far apart the rows' are.
function apartLine(C) {
  if (!C.above) return "";
  const n = (x, word) => x.n ? dlink(x.to, `${fmtN(x.n)} ${word}`) : `none ${word}`;
  return `<p class="status">You rated ${n(C.above, "above")} their average and ${n(C.below, "below")}${C.n - C.above.n - C.below.n ? `, ${fmtN(C.n - C.above.n - C.below.n)} the same` : ""}. The rows show the films ${crowdAbove() === CROWD_BELOW ? `${starPart(CROWD_BELOW)} or more apart` : `you rated ${starPart(crowdAbove())} or more above it, and ${starPart(CROWD_BELOW)} or more below`}.</p>`;
}
/* ----- pieces both layouts draw ----- */
// A drift's periods as columns. Shares start from zero; typical values (age, length…) from a little under the
// lowest, so a change shows, and the label at the baseline says where they start (6 Nov 2026: every chart's axes
// named, `yt` the y axis's, `yf` how its ticks read).
function driftCols(d) {
  const vs = d.series.filter((c) => c.v != null).map((c) => c.v), lo = Math.min(...vs), hi = Math.max(...vs);
  const floor = d.kind === "share" || !vs.length ? 0 : Math.max(0, lo - (hi - lo) * 0.35 - 1e-6);
  return { opts: { base: floor, unit: d.kind === "share" ? "%" : "", y: d.kind === "share" ? "% of the films" : d.yt || "", yFmt: d.yf || null, x: "When you watched" },
    cols: d.series.map((c) => ({ a: c.v == null ? 0 : Math.max(floor + 1e-4, c.v), b: 0, label: c.label, minor: c.minor, tip: c.tip, to: c.to })) };
}
// Where each chapter falls between the diary's first and last day, as shares of the whole.
// The pace of each month against your usual, as columns, for both layouts.
// `few`: only the months furthest from your usual pace carry their number (a phone has no room for twelve).
function paceChart(M, H, few) {
  const far = new Set([...M.profile].sort((a, b) => Math.abs(b.a - 100) - Math.abs(a.a - 100)).slice(0, few || 12));
  return colChart(M.profile, "Your pace each month, against your usual", "", H,
    { values: (c) => far.has(c) ? `${c.a >= 100 ? "+" : "−"}${Math.abs(c.a - 100)}%` : "", base: Math.max(0, Math.min(...M.profile.map((c) => c.a)) - 15),
      unit: "%", y: "Pace, % of your usual", x: "Month" });
}
function chapterStrip(chs, from, to) {
  const a = dayIndex(from), span = Math.max(1, dayIndex(to) - a + 1);
  const years = [];
  for (let y = +from.slice(0, 4) + 1; y <= +to.slice(0, 4); y++) years.push({ y, at: (dayIndex(`${y}-01-01`) - a) / span });
  return { years, items: chs.map((c) => ({ c, left: Math.max(0, (dayIndex(c.from) - a) / span), width: Math.max(0.006, (dayIndex(c.until) - dayIndex(c.from) + 1) / span) })) };
}

/* ----- through the year: how your watching runs month by month, and how that has changed over the years ----- */
// Asked Oct 2026. Every month of the diary counts by the days it was in it (the first and last only in part), so a
// partial month isn't taken for a quiet one. A month is said to be busier or quieter only when it's three standard
// errors from your usual pace (allowing for how unevenly films come, binges and all) and was so in most of your years.
function monthStudy(B, habits) {
  const E = B.E, out = { profile: null, pace: [], shifts: [], leans: [], ratings: [], enough: false };
  if (E.length < 60) return out;
  const first = E[0].date, last = E[E.length - 1].date, d0 = dayIndex(first), d1 = dayIndex(last);
  const ents = (title, es, extra) => D.entries(title, entriesSub(es, extra), es, { order: "asc" });
  const fl = (title, xs, o) => D.films(title, filmsSub(xsFilms(xs)), xsFilms(xs), o);
  // each month of each year: the days it was in the diary and the entries made in it
  const cells = [], byKey = new Map();
  for (let y = +first.slice(0, 4), mo = +first.slice(5, 7) - 1; y * 12 + mo <= +last.slice(0, 4) * 12 + +last.slice(5, 7) - 1; mo === 11 ? (y++, mo = 0) : mo++) {
    const a = dayIndex(`${y}-${String(mo + 1).padStart(2, "0")}-01`), len = new Date(Date.UTC(y, mo + 1, 0)).getUTCDate();
    const days = Math.min(d1, a + len - 1) - Math.max(d0, a) + 1, c = { y: String(y), i: mo, days, full: days === len, E: [] };
    cells.push(c); byKey.set(`${y}-${mo}`, c);
  }
  for (const e of E) byKey.get(`${+e.date.slice(0, 4)}-${+e.date.slice(5, 7) - 1}`).E.push(e);
  const N = E.length, Dall = cells.reduce((t, c) => t + c.days, 0), r = N / Dall;
  const cal = MONTHS_LONG.map((name, i) => { const cs = cells.filter((c) => c.i === i), n = cs.reduce((t, c) => t + c.E.length, 0), days = cs.reduce((t, c) => t + c.days, 0);
    return { i, name, cs, n, days, rate: days ? n / days : 0, E: cs.flatMap((c) => c.E) }; });
  // how unevenly films come from month to month, beyond what each calendar month explains
  let chi = 0, k = 0;
  for (const c of cells) { const m = cal[c.i]; if (c.days >= 7 && m.rate > 0) { const ex = m.rate * c.days; chi += sq(c.E.length - ex) / ex; k++; } }
  const phi = Math.max(1, k > 13 ? chi / (k - 12) : 1);
  const years = [...new Set(cells.map((c) => c.y))], yRate = new Map(years.map((y) => { const cs = cells.filter((c) => c.y === y); return [y, cs.reduce((t, c) => t + c.E.length, 0) / Math.max(1, cs.reduce((t, c) => t + c.days, 0))]; }));
  for (const m of cal) {
    const ex = r * m.days;
    m.index = m.days ? m.rate / r : null;
    m.z = ex ? (m.n - ex) / Math.sqrt(ex * phi) : 0;
    const full = m.cs.filter((c) => c.full && yRate.get(c.y) > 0);
    m.yrs = full.length; m.above = full.filter((c) => c.E.length / c.days > yRate.get(c.y)).length;
  }
  out.enough = cal.filter((m) => m.days >= 28).length >= 12;
  if (!out.enough) return out;
  const pct = (x) => `${Math.round(Math.abs(x - 1) * 100)}%`;
  out.profile = cal.map((m) => ({ a: Math.round(m.index * 100), b: 0, label: MONTHS[m.i][0], tip: `${m.name}: ${m.index >= 1 ? "+" : "−"}${pct(m.index)} against your usual pace`, to: m.E.length ? ents(`${m.name}, every year`, m.E, plural(m.cs.length, "year")) : null }));
  // busier and quieter months, year after year
  const steadyMonths = (m) => m.yrs >= 3 && (m.z > 0 ? m.above : m.yrs - m.above) >= Math.ceil(m.yrs * 2 / 3);
  const hi = cal.filter((m) => m.z >= STUDY_Z && m.index >= 1.15 && steadyMonths(m)).sort((a, b) => b.z - a.z);
  const lo = cal.filter((m) => m.z <= -STUDY_Z && m.index <= 0.85 && steadyMonths(m)).sort((a, b) => a.z - b.z);
  for (const m of hi.slice(0, 2)) out.pace.push({ big: `${m.name}`, up: true, to: ents(`${m.name}, every year`, m.E, plural(m.cs.length, "year")),
    text: `${m.name} is ${m === hi[0] ? "your strongest month" : "another strong month"}: you watch ${pct(m.index)} more than your usual pace then, and it ran above your pace in ${m.above} of ${m.yrs} years.` });
  for (const m of lo.slice(0, 2)) out.pace.push({ big: `${m.name}`, up: false, to: ents(`${m.name}, every year`, m.E, plural(m.cs.length, "year")),
    text: `${m.name} is ${m === lo[0] ? "your quietest month" : "another quiet month"}: you watch ${pct(m.index)} less than your usual pace then, and it ran below your pace in ${m.yrs - m.above} of ${m.yrs} years.` });
  if (!out.pace.length) out.pace.push({ big: "No fixed season", to: ents("Your diary", E), text: "No month is reliably busier or quieter than the rest: your busy months move around from one year to the next." });
  // the year's shape over the years: a quarter, or a month, taking a growing or shrinking share of each full year
  const fullYears = years.filter((y) => cells.filter((c) => c.y === y && c.full).length === 12);
  if (fullYears.length >= 4) {
    const Q = [["January – March", [0, 1, 2]], ["April – June", [3, 4, 5]], ["July – September", [6, 7, 8]], ["October – December", [9, 10, 11]], ...MONTHS_LONG.map((n, i) => [n, [i]])];
    const tot = new Map(fullYears.map((y) => [y, cells.filter((c) => c.y === y).reduce((t, c) => t + c.E.length, 0)]));
    for (const [name, ms] of Q) {
      if (out.shifts.some((x) => x.ms.some((i) => ms.includes(i)))) continue;
      const pts = fullYears.map((y, x) => { const n = cells.filter((c) => c.y === y && ms.includes(c.i)).reduce((t, c) => t + c.E.length, 0); return { x, y: tot.get(y) ? n / tot.get(y) : null, w: 1, n, yr: y }; });
      const fit = fitLine(pts);
      if (!fit || Math.abs(fit.t) < STUDY_Z) continue;
      const a = pts[0], z = pts[pts.length - 1];
      if (Math.abs(z.y - a.y) < (ms.length > 1 ? 0.08 : 0.04) || Math.sign(fit.b) !== Math.sign(z.y - a.y)) continue;
      const up = z.y > a.y, es = (yr) => cells.filter((c) => c.y === yr && ms.includes(c.i)).flatMap((c) => c.E);
      out.shifts.push({ ms, big: `${up ? "More" : "Less"} in ${name}`, up, to: D.groups(name, `${z.yr} against ${a.yr}`, [ents(`${name} ${z.yr}`, es(z.yr)), ents(`${name} ${a.yr}`, es(a.yr))]),
        text: `${name} takes a ${up ? "growing" : "shrinking"} share of your year: ${pc(a.y)}% of ${a.yr}'s diary, ${pc(z.y)}% of ${z.yr}'s.` });
      if (out.shifts.length === 3) break;
    }
  }
  // what a month leans toward, year after year (not one binge, and not a seasonal habit said already)
  for (const m of cal) {
    const F = B.xs.filter((x) => +x.date.slice(5, 7) - 1 === m.i);
    for (const st of standouts(F, B)) {
      const ys = new Map(); for (const x of st.xs) bump(ys, x.date.slice(0, 4));
      if (ys.size < 2 || Math.max(...ys.values()) > 0.7 * st.xs.length) continue;
      if (habits.some((h) => h.season && st.fid === "g" && h.season.g === st.v && h.season.mo === m.i)) continue;
      const kind = kindOf(st.fid, st.v);
      out.leans.push({ i: m.i, z: st.z, big: `${m.name}: ${kind}`, posters: xsFilms(bestFirst(st.xs).slice(0, 6)), to: fl(`${capFirst(kind)} in ${m.name}`, st.xs),
        text: FACETS[st.fid].person ? `In ${m.name} you come back to ${kind}: ${st.k} of the ${st.n} films you've seen for the first time in ${m.name}, over ${plural(ys.size, "year")}, ${st.p0 < 0.005 ? "and hardly any the rest of the year" : `against ${pc(st.p0)}% the rest of the year`}.`
          : `In ${m.name} you lean to ${kind}: ${pc(st.share)}% of what you see for the first time in ${m.name}, against ${vsShare(st.p0)} the rest of the year, over ${plural(ys.size, "year")}.` });
      break;
    }
  }
  out.leans = out.leans.sort((a, b) => b.z - a.z).slice(0, 4).sort((a, b) => a.i - b.i);
  // a month you rate differently, and whether it's you or the films you pick then
  for (const m of cal) {
    const a = B.xs.filter((x) => x.rAt && +x.date.slice(5, 7) - 1 === m.i), b = B.xs.filter((x) => x.rAt && +x.date.slice(5, 7) - 1 !== m.i);
    if (a.length < 15) continue;
    const va = a.map((x) => x.rAt), vb = b.map((x) => x.rAt), z = zMeans(va, vb), dlt = avg(va) - avg(vb);
    if (Math.abs(z) < STUDY_Z || Math.abs(dlt) < 0.2) continue;
    const ca = a.filter((x) => x.crowd != null), cb = b.filter((x) => x.crowd != null);
    const films = ca.length >= 10 && cb.length >= 20 && Math.abs(avg(ca.map((x) => x.crowd)) - avg(cb.map((x) => x.crowd))) >= Math.abs(dlt) / 2 && Math.sign(avg(ca.map((x) => x.crowd)) - avg(cb.map((x) => x.crowd))) === Math.sign(dlt);
    out.ratings.push({ z, big: `${dlt > 0 ? "Higher" : "Lower"} in ${m.name}`, to: D.groups(`Ratings in ${m.name}`, "Against the rest of the year", [fl(m.name, a, { sort: "given", ratingOf: (f) => B.byFilm.get(f).rAt }), fl("The rest of the year", b, { sort: "given", ratingOf: (f) => B.byFilm.get(f).rAt })]),
      text: `You rate what you watch in ${m.name} ${dlt > 0 ? "higher" : "lower"}: ${avg(va).toFixed(2)} on average, against ${avg(vb).toFixed(2)} the rest of the year.${films ? ` The crowd rates those films ${dlt > 0 ? "higher" : "lower"} too: it's what you pick then.` : ""}` });
  }
  out.ratings = out.ratings.sort((p, q) => Math.abs(q.z) - Math.abs(p.z)).slice(0, 2);
  return out;
}

/* ----- the whole study ----- */
// A chapter that's only a seasonal habit (horror every October) is said once, as the habit.
const notSeasonal = (list, habits) => list.filter((c) => !habits.some((h) => h.season && c.top.fid === "g" && c.top.v === h.season.g &&
  dayIndex(c.until) - dayIndex(c.from) < 100 && [c.from, c.until].some((d) => +d.slice(5, 7) - 1 === h.season.mo)));
function peopleStudy(B, threads) { const gatewayKeys = new Set((threads?.gateways || []).map((g) => personKey(g.name || "")).filter(Boolean)); const xs = B.xs; const years = [...new Set(xs.map((x) => x.date.slice(0, 4)))].sort(); if (!years.length) return { phases: [], pairs: [], rising: [], fading: [], constants: [], shifts: [], byYear: [] }; const map = new Map(); const add = (role, name, x) => { const k = `${role}|${personKey(name)}`; if (!map.has(k)) map.set(k, { role, name, xs: [], years: new Set() }); const p = map.get(k); p.xs.push(x); p.years.add(x.date.slice(0, 4)); }; for (const x of xs) { for (const n of x.d) add("d", n, x); for (const n of x.c) add("c", n, x); } const all = [...map.values()]; const avgOf = (list) => { const rs = list.map((x) => x.rAt || x.rating).filter(Boolean); return rs.length ? avg(rs) : null; }; const toOf = (p, list, o) => { const fs = xsFilms(list); return D.films(p.name, filmsSub(fs), fs, { ...(o || {}), person: { key: personKey(p.name), name: p.name, films: fs } }); }; const midIdx = Math.ceil(years.length / 2); const earlierY = new Set(years.slice(0, midIdx)); const splitYear = years[midIdx] || years[years.length - 1]; const lastYear = years[years.length - 1]; const phasesRaw = [], risingRaw = [], fadingRaw = [], constantsRaw = [], shiftsRaw = []; for (const p of all) { const total = p.xs.length; const yrs = [...p.years].sort(); const firstY = yrs[0], lastY = yrs[yrs.length - 1]; const sorted = [...p.xs].sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0)); if (total >= 3) { let best = null; for (let i = 0; i < sorted.length; i++) { const di = dayIndex(sorted[i].date); let j = i; while (j + 1 < sorted.length && dayIndex(sorted[j + 1].date) - di <= 120) j++; const cnt = j - i + 1; if (cnt < 3) continue; const spanDays = dayIndex(sorted[j].date) - di; const pref = cnt >= 4 || cnt / total >= 0.5 ? 1 : 0; if (!best || pref > best.pref || (pref === best.pref && (cnt > best.count || (cnt === best.count && spanDays < best.days)))) best = { pref, count: cnt, days: spanDays, win: sorted.slice(i, j + 1) }; } if (best && !gatewayKeys.has(personKey(p.name))) { const first = best.win[0].date, last = best.win[best.win.length - 1].date; const span = dateSpan(first, last); const fs = xsFilms(best.win); const a = avgOf(best.win); phasesRaw.push({ name: p.name, role: p.role, count: best.count, days: best.days, span, avg: a, films: fs, text: `${best.count} ${p.role === "d" ? "directed" : "starring"} films in ${best.days + 1} ${best.days === 0 ? "day" : "days"}${a != null ? `, averaging ${a.toFixed(2)}★` : ""}.`, to: D.films(`${p.name} · ${span}`, filmsSub(fs), fs, { order: "asc", person: { key: personKey(p.name), name: p.name, films: fs } }) }); } } if (years.length >= 2 && total >= 4) { const earlier = p.xs.filter((x) => earlierY.has(x.date.slice(0, 4))).length; const later = total - earlier; if ((earlier > 0 && later >= 2 * earlier) || (earlier === 0 && later >= 3)) { const a = avgOf(p.xs); risingRaw.push({ name: p.name, score: later - earlier + later / total, f: { big: p.name, text: `${later} of your ${total} ${p.name} films came in ${splitYear}–${lastYear}, up from ${earlier} before${a != null ? ` (${a.toFixed(2)}★ avg)` : ""}.`, to: toOf(p, p.xs) } }); } } if (years.length >= 2 && total >= 3 && lastY < lastYear) { const a = avgOf(p.xs); fadingRaw.push({ name: p.name, score: total * 10 + (Number(lastYear) - Number(lastY)), f: { big: p.name, text: `${total} films between ${firstY} and ${lastY}, and none since${a != null ? ` (${a.toFixed(2)}★ avg)` : ""}.`, to: toOf(p, p.xs) } }); } if (yrs.length >= 3) { const a = avgOf(p.xs); constantsRaw.push({ name: p.name, score: yrs.length * 100 + total, f: { big: p.name, text: `${yrs.length} different years of your diary (${total} films total${a != null ? `, ${a.toFixed(2)}★ avg` : ""}).`, to: toOf(p, p.xs) } }); } const rated = sorted.filter((x) => x.rAt || x.rating); if (rated.length >= 4) { const h = Math.floor(rated.length / 2); const aList = rated.slice(0, h), bList = rated.slice(h); const a = avg(aList.map((x) => x.rAt || x.rating)); const b = avg(bList.map((x) => x.rAt || x.rating)); const diff = b - a; if (Math.abs(diff) >= 0.4) { shiftsRaw.push({ name: p.name, score: Math.abs(diff), f: { big: `${diff > 0 ? "Warmer" : "Cooler"} on ${p.name}`, text: `${a.toFixed(2)}★ across your first ${aList.length} rated watches → ${b.toFixed(2)}★ across your last ${bList.length}.`, to: toOf(p, rated, { order: "asc" }) } }); } } } const dedupe = (arr, max, keyFn) => { const seen = new Set(), out = []; for (const item of arr) { if (out.length >= max) break; const pk = personKey(item.name); if (seen.has(pk)) continue; seen.add(pk); out.push(keyFn ? keyFn(item) : item); } return out; }; const byScore = (a, b) => b.score - a.score; const phases = dedupe(phasesRaw.sort((a, b) => b.count - a.count || a.days - b.days), 6, ({ days, ...rest }) => rest); const rising = dedupe(risingRaw.sort(byScore), 4, (x) => x.f); const fading = dedupe(fadingRaw.sort(byScore), 4, (x) => x.f); const constants = dedupe(constantsRaw.sort(byScore), 4, (x) => x.f); const shifts = dedupe(shiftsRaw.sort(byScore), 4, (x) => x.f); const byYear = []; for (const year of [...years].reverse()) { const inY = xs.filter((x) => x.date.slice(0, 4) === year); const topRole = (role) => { const m = new Map(); for (const x of inY) for (const n of x[role]) { const k = personKey(n); if (!m.has(k)) m.set(k, { name: n, xs: [] }); m.get(k).xs.push(x); } const best = [...m.values()].sort((a, b) => b.xs.length - a.xs.length || (avgOf(b.xs) || 0) - (avgOf(a.xs) || 0))[0]; if (!best || best.xs.length < 2) return null; const fs = xsFilms(best.xs); const a = avgOf(best.xs); return { name: best.name, count: best.xs.length, avg: a, to: D.films(best.name, filmsSub(fs), fs, { person: { key: personKey(best.name), name: best.name, films: fs } }) }; }; const dir = topRole("d"), actor = topRole("c"); if (dir || actor) byYear.push({ year, dir, actor }); } const pairMap = new Map(); const addPair = (kind, a, b, x, minNeed) => { const ka = personKey(a), kb = personKey(b); if (!ka || !kb || ka === kb) return; const k = `${kind}|${ka}|${kb}`; if (!pairMap.has(k)) pairMap.set(k, { a, b, kind, minNeed, xs: [] }); pairMap.get(k).xs.push(x); }; for (const x of xs) { for (const d of x.d) { for (const c of x.c) addPair("cast", d, c, x, 3); for (const p of (x.p || [])) addPair("cinematographer", d, p, x, 2); for (const mu of (x.mu || [])) addPair("composer", d, mu, x, 2); } } const pairsRaw = []; for (const pr of pairMap.values()) { if (pr.xs.length < pr.minNeed) continue; const fs = xsFilms(pr.xs); const a = avgOf(pr.xs); const roleLabel = pr.kind === "cast" ? "actor" : pr.kind; pairsRaw.push({ a: pr.a, b: pr.b, kind: pr.kind, count: pr.xs.length, avg: a, films: fs, text: `${pr.xs.length} films together (${roleLabel})${a != null ? `, averaging ${a.toFixed(2)}★` : ""}.`, to: D.films(`${pr.a} & ${pr.b}`, filmsSub(fs), fs, { order: "asc" }) }); } pairsRaw.sort((x, y) => y.count - x.count || (y.avg || 0) - (x.avg || 0)); const seenPairs = new Set(), pairs = []; for (const pr of pairsRaw) { if (pairs.length >= 6) break; const pk = [personKey(pr.a), personKey(pr.b)].sort().join("|"); if (seenPairs.has(pk)) continue; seenPairs.add(pk); pairs.push(pr); } return { phases, pairs, rising, fading, constants, shifts, byYear }; } function yearPeopleStudy(B, Y) { const before = B.xs.filter((x) => x.date.slice(0, 4) < Y); const inY = B.xs.filter((x) => x.date.slice(0, 4) === Y); const collect = (list) => { const m = new Map(); const add = (role, name, x) => { const k = `${role}|${personKey(name)}`; if (!m.has(k)) m.set(k, { role, name, xs: [] }); m.get(k).xs.push(x); }; for (const x of list) { for (const n of x.d) add("d", n, x); for (const n of x.c) add("c", n, x); } return m; }; const bMap = collect(before), yMap = collect(inY); const avgOf = (list) => { const rs = list.map((x) => x.rAt || x.rating).filter(Boolean); return rs.length ? avg(rs) : null; }; const toOf = (p, list) => { const fs = xsFilms(list); return D.films(p.name, filmsSub(fs), fs, { person: { key: personKey(p.name), name: p.name, films: fs } }); }; const discRaw = [], retRaw = []; for (const [k, p] of yMap) { if (p.xs.length < 2) continue; const prev = bMap.get(k); const aY = avgOf(p.xs); const fs = xsFilms(p.xs); if (!prev) { discRaw.push({ name: p.name, count: p.xs.length, avg: aY || 0, f: { big: p.name, role: p.role, count: p.xs.length, avg: aY, films: fs, text: `Your first ${p.xs.length} ${p.name} films${aY != null ? `, averaging ${aY.toFixed(2)}★` : ""}.`, to: toOf(p, p.xs) } }); } else { const aB = avgOf(prev.xs); const bothRated = aY != null && aB != null; retRaw.push({ name: p.name, count: p.xs.length, avg: aY || 0, f: { big: p.name, text: `${p.xs.length} films in ${Y} (${prev.xs.length} before)${bothRated ? ` — ${aY.toFixed(2)}★ in ${Y} vs ${aB.toFixed(2)}★ before` : ""}.`, to: toOf(p, p.xs) } }); } } const byCA = (a, b) => b.count - a.count || b.avg - a.avg; const dedupe = (arr, max) => { const seen = new Set(), out = []; for (const x of arr) { if (out.length >= max) break; const pk = personKey(x.name); if (seen.has(pk)) continue; seen.add(pk); out.push(x.f); } return out; }; return { discoveries: dedupe(discRaw.sort(byCA), 5), returning: dedupe(retRaw.sort(byCA), 5) }; } function blindSpotsStudy(B, ratings) { const beyondUp = new Set((ratings?.beyond?.up || []).map((b) => String(b.name || b.big || "").toLowerCase()).filter(Boolean)); const xs = B.xs, ratedAll = xs.filter((x) => (x.rAt || x.rating)); const mean = ratedAll.length ? avg(ratedAll.map((x) => x.rAt || x.rating)) : null; const highHitters = [], gaps = [], watchlist = []; if (mean != null && ratedAll.length >= 10) { const groups = new Map(); const addG = (kind, label, x) => { if (label == null || label === "") return; const k = `${kind}|${label}`; if (!groups.has(k)) groups.set(k, { kind, label: String(label), xs: [] }); groups.get(k).xs.push(x); }; for (const x of ratedAll) { if (x.dec != null) addG("decade", `${x.dec}s`, x); for (const c of x.k) addG("country", c, x); for (const g of x.g) addG("genre", g, x); } const raw = []; for (const gr of groups.values()) { if (beyondUp.has(gr.label.toLowerCase())) continue; if (gr.xs.length < 3 || gr.xs.length > 12) continue; const a = avg(gr.xs.map((x) => x.rAt || x.rating)); const lift = a - mean; if (lift < 0.35) continue; const fs = xsFilms(gr.xs); raw.push({ lift, f: { big: gr.label, text: `${gr.xs.length} rated ${gr.kind} films averaging ${a.toFixed(2)}★ (+${lift.toFixed(2)}★ vs. your ${mean.toFixed(2)}★ mean).`, to: D.films(gr.label, filmsSub(fs), fs, { order: "desc" }) } }); } raw.sort((a, b) => b.lift - a.lift); for (const r of raw.slice(0, 6)) highHitters.push(r.f); } const decs = xs.map((x) => x.dec).filter((d) => d != null); if (decs.length) { const minD = Math.min(...decs), maxD = Math.max(...decs); if (maxD - minD >= 30) { const byDec = new Map(); for (const x of xs) if (x.dec != null) { if (!byDec.has(x.dec)) byDec.set(x.dec, []); byDec.get(x.dec).push(x); } for (let d = minD; d <= maxD; d += 10) { const list = byDec.get(d) || []; if (list.length <= 2) { const fs = xsFilms(list); gaps.push({ big: `${d}s`, text: list.length === 0 ? `No films logged from the ${d}s between your ${minD}s and ${maxD}s watches.` : `Only ${list.length} film${list.length === 1 ? "" : "s"} logged from the ${d}s.`, to: fs.length ? D.films(`${d}s`, filmsSub(fs), fs, { order: "asc" }) : null }); } } } } if (gaps.length < 4 && xs.length >= 20) { const cMap = new Map(); for (const x of xs) for (const c of x.k) { if (!cMap.has(c)) cMap.set(c, []); cMap.get(c).push(x); } const gMap = new Map(); for (const x of xs) for (const g of x.g) { if (!gMap.has(g)) gMap.set(g, []); gMap.get(g).push(x); } const corners = [...cMap.entries()].map(([k, list]) => ({ label: k, list })).concat([...gMap.entries()].map(([k, list]) => ({ label: k, list }))).filter((c) => c.list.length >= 1 && c.list.length <= 2 && c.list.length / xs.length <= 0.02).sort((a, b) => a.list.length - b.list.length); for (const c of corners) { if (gaps.length >= 4) break; const fs = xsFilms(c.list); gaps.push({ big: c.label, text: `Only ${c.list.length} film${c.list.length === 1 ? "" : "s"} logged (${((c.list.length / xs.length) * 100).toFixed(1)}% of diary).`, to: D.films(c.label, filmsSub(fs), fs, { order: "asc" }) }); } } const wl = (B.lib && B.lib.watchlistFilms) || []; if (wl.length > 0) { const withDate = wl.filter((w) => /^\d{4}-\d{2}-\d{2}$/.test(w.added || "")); if (withDate.length > 0) { const todayIdx = dayIndex(new Date().toISOString().slice(0, 10)); const ages = withDate.map((w) => ({ w, days: Math.max(0, todayIdx - dayIndex(w.added)) })).sort((a, b) => b.days - a.days); const med = medianOf(ages.map((a) => a.days)); const oldest = ages[0]; const fmtWait = (d) => d >= 365 ? `${(d / 365).toFixed(1)} years` : `${Math.round(d)} days`; watchlist.push({ big: `${wl.length} unwatched`, text: `${wl.length} film${wl.length === 1 ? "" : "s"} waiting on your watchlist.`, to: D.films("Watchlist", `${wl.length} unwatched`, wl, { order: "asc" }) }); if (med != null) watchlist.push({ big: `${fmtWait(med)} median wait`, text: `Half of your dated watchlist (${withDate.length} films) has waited at least ${fmtWait(med)}.`, to: D.films("Watchlist", `${withDate.length} dated`, withDate, { order: "asc" }) }); if (oldest) watchlist.push({ big: oldest.w.name, text: `Oldest waiting film${oldest.w.year ? ` (${oldest.w.year})` : ""}: added ${oldest.w.added} (${fmtWait(oldest.days)} ago).`, to: D.films(oldest.w.name, "Oldest on watchlist", [oldest.w], { order: "asc" }) }); } else { watchlist.push({ big: `${wl.length} unwatched`, text: `${wl.length} film${wl.length === 1 ? "" : "s"} waiting on your watchlist. Importing a fresh Letterboxd export unlocks wait-time tracking.`, to: D.films("Watchlist", `${wl.length} unwatched`, wl, { order: "asc" }) }); const wd = new Map(); for (const w of wl) if (w.year) { const dec = Math.floor(w.year / 10) * 10; if (!wd.has(dec)) wd.set(dec, []); wd.get(dec).push(w); } const wdList = [...wd.entries()].sort((a, b) => a[0] - b[0]); if (wdList.length) { const [oldDec, oldFilms] = wdList[0]; const [topDec, topFilms] = [...wd.entries()].sort((a, b) => b[1].length - a[1].length)[0]; watchlist.push({ big: `${oldDec}s`, text: `Oldest decade waiting on your watchlist (${oldFilms.length} film${oldFilms.length === 1 ? "" : "s"}).`, to: D.films(`Watchlist · ${oldDec}s`, `${oldFilms.length} unwatched`, oldFilms, { order: "asc" }) }); if (topDec !== oldDec && watchlist.length < 3) watchlist.push({ big: `${topDec}s`, text: `Most-represented decade on your watchlist (${topFilms.length} film${topFilms.length === 1 ? "" : "s"}).`, to: D.films(`Watchlist · ${topDec}s`, `${topFilms.length} unwatched`, topFilms, { order: "asc" }) }); } } } return { highHitters, gaps: gaps.slice(0, 4), watchlist: watchlist.slice(0, 3) }; } function contrarianDrift(B, ratings) { const beyondAll = new Set(((ratings?.beyond?.up || []).concat(ratings?.beyond?.down || [])).map((b) => String(b.name || b.big || "").toLowerCase()).filter(Boolean)); const out = [], xs = B.xs.filter((x) => x.rAt != null && x.crowd != null); if (!xs.length) return out; const years = [...new Set(xs.map((x) => x.date.slice(0, 4)))].sort(); if (xs.length >= 20 && years.length >= 2) { const mid = Math.ceil(years.length / 2); const earlyY = new Set(years.slice(0, mid)); const early = xs.filter((x) => earlyY.has(x.date.slice(0, 4))); const late = xs.filter((x) => !earlyY.has(x.date.slice(0, 4))); if (early.length >= 5 && late.length >= 5) { const eAbs = avg(early.map((x) => Math.abs(x.rAt - x.crowd))), lAbs = avg(late.map((x) => Math.abs(x.rAt - x.crowd))); const eSgn = avg(early.map((x) => x.rAt - x.crowd)), lSgn = avg(late.map((x) => x.rAt - x.crowd)); const dAbs = lAbs - eAbs; const splitY = years[mid], lastY = years[years.length - 1]; const fs = xsFilms(late); out.push({ big: Math.abs(dAbs) < 0.05 ? "Steady disagreement" : (dAbs > 0 ? "More contrarian" : "Closer to the crowd"), text: `Average gap vs. ${B.crowd.label} went from ${eAbs.toFixed(2)}★ (signed ${eSgn >= 0 ? "+" : ""}${eSgn.toFixed(2)}★) in ${years[0]}–${years[mid - 1]} to ${lAbs.toFixed(2)}★ (signed ${lSgn >= 0 ? "+" : ""}${lSgn.toFixed(2)}★) in ${splitY}–${lastY}.`, to: D.films(`${splitY}–${lastY} vs. crowd`, filmsSub(fs), fs, { order: "asc" }) }); } } const bestGroup = (pick, labelFn) => { const m = new Map(); for (const x of xs) for (const v of pick(x)) { if (!m.has(v)) m.set(v, []); m.get(v).push(x); } let best = null; for (const [v, list] of m.entries()) { if (beyondAll.has(String(labelFn(v)).toLowerCase())) continue; if (list.length < 5) continue; const gap = avg(list.map((x) => x.rAt - x.crowd)); if (!best || Math.abs(gap) > Math.abs(best.gap)) best = { label: labelFn(v), list, gap }; } if (!best) return null; const fs = xsFilms(best.list); return { big: `${best.label} (${best.gap >= 0 ? "+" : ""}${best.gap.toFixed(2)}★)`, text: `Across ${best.list.length} rated films, you averaged ${best.gap >= 0 ? "+" : ""}${best.gap.toFixed(2)}★ ${best.gap >= 0 ? "above" : "below"} ${B.crowd.label}.`, to: D.films(`${best.label} vs. crowd`, filmsSub(fs), fs, { order: "asc" }) }; }; const decG = bestGroup((x) => x.dec != null ? [x.dec] : [], (d) => `${d}s`); if (decG) out.push(decG); const genG = bestGroup((x) => x.g, (g) => g); if (genG) out.push(genG); return out.slice(0, 5); } function runtimeStudy(B, drift, habits, ratings) { const beyondRt = ((ratings?.beyond?.up || []).concat(ratings?.beyond?.down || [])).some((b) => { const s = `${b.name || ""} ${b.big || ""} ${b.text || ""}`.toLowerCase(); return s.includes("90 minutes") || s.includes("2½ hours"); }); const driftRt = ((drift?.list || drift?.moved) || []).some((d) => d && d.id === "rt"); const habitsWeRt = (habits || []).some((h) => `${h?.big || ""} ${h?.text || ""}`.toLowerCase().includes("at weekends")); const out = [], xs = B.xs.filter((x) => x.rt != null && x.rt > 0); if (!xs.length) return out; const bands = [{ name: "Short (<90 min)", list: xs.filter((x) => x.rt < 90 && (x.rAt || x.rating)) }, { name: "Standard (90–149 min)", list: xs.filter((x) => x.rt >= 90 && x.rt < 150 && (x.rAt || x.rating)) }, { name: "Epic (150+ min)", list: xs.filter((x) => x.rt >= 150 && (x.rAt || x.rating)) }].filter((b) => b.list.length >= 5); if (!beyondRt && bands.length >= 2) { const scored = bands.map((b) => ({ ...b, a: avg(b.list.map((x) => x.rAt || x.rating)) })).sort((x, y) => y.a - x.a); const top = scored[0], low = scored[scored.length - 1], fs = xsFilms(top.list), parts = []; scored.forEach((b, i) => { if (i > 0) parts.push({ text: " · " }); const bfs = xsFilms(b.list); parts.push({ text: `${b.name} ${b.a.toFixed(2)}★ (${b.list.length})`, to: D.films(b.name, filmsSub(bfs), bfs, { order: "desc" }) }); }); parts.push({ text: "." }); out.push({ big: `${top.name}: ${top.a.toFixed(2)}★`, text: `${scored.map((b) => `${b.name} ${b.a.toFixed(2)}★ (${b.list.length})`).join(" · ")}.`, to: D.films(top.name, filmsSub(fs), fs, { order: "desc" }), parts }); if (top.a - low.a >= 0.15 && out.length < 4) { const lfs = xsFilms(low.list); out.push({ big: `${(top.a - low.a).toFixed(2)}★ spread`, text: `You rate ${top.name} films ${(top.a - low.a).toFixed(2)}★ higher than ${low.name} (${low.a.toFixed(2)}★ across ${low.list.length}).`, to: D.films(low.name, filmsSub(lfs), lfs, { order: "asc" }) }); } } const years = [...new Set(xs.map((x) => x.date.slice(0, 4)))].sort(); if (!driftRt && years.length >= 2) { const mid = Math.ceil(years.length / 2), earlyY = new Set(years.slice(0, mid)); const early = xs.filter((x) => earlyY.has(x.date.slice(0, 4))); const late = xs.filter((x) => !earlyY.has(x.date.slice(0, 4))); if (early.length >= 5 && late.length >= 5) { const eAvg = avg(early.map((x) => x.rt)), lAvg = avg(late.map((x) => x.rt)), diff = lAvg - eAvg; const fs = xsFilms(late), splitY = years[mid], lastY = years[years.length - 1]; if (Math.abs(diff) >= 5) { out.push({ big: diff > 0 ? "Longer over time" : "Shorter over time", text: `Your recent watches average ${Math.round(lAvg)} min, ${diff > 0 ? "up" : "down"} from ${Math.round(eAvg)} min in your earlier years.`, to: D.films(`${splitY}–${lastY} runtimes`, filmsSub(fs), fs, { order: "asc" }) }); } else { out.push({ big: "Steady film length", text: `Your average film length has stayed steady: ${Math.round(lAvg)} min recently vs ${Math.round(eAvg)} min in your earlier years.`, to: D.films(`${splitY}–${lastY} runtimes`, filmsSub(fs), fs, { order: "asc" }) }); } } } const we = xs.filter((x) => weekdayOf(x.date) >= 5), wd = xs.filter((x) => weekdayOf(x.date) < 5); if (!habitsWeRt && we.length >= 5 && wd.length >= 5) { const weAvg = avg(we.map((x) => x.rt)), wdAvg = avg(wd.map((x) => x.rt)), diff = weAvg - wdAvg; const fs = xsFilms(diff > 0 ? we : wd); if (Math.abs(diff) >= 5) { out.push({ big: diff > 0 ? "Longer on weekends" : "Shorter on weekends", text: `Weekend films average ${Math.round(weAvg)} min vs ${Math.round(wdAvg)} min on weekdays.`, to: D.films(diff > 0 ? "Weekend watches" : "Weekday watches", filmsSub(fs), fs, { order: "asc" }) }); } else { out.push({ big: "Similar on weekends", text: `Weekend watches average ${Math.round(weAvg)} min, close to ${Math.round(wdAvg)} min on weekdays.`, to: D.films(diff > 0 ? "Weekend watches" : "Weekday watches", filmsSub(fs), fs, { order: "asc" }) }); } } return out.slice(0, 4); } function computeStudy(lib, metaOf, crowdKey) {
  const B = studyBase(lib, metaOf, crowdKey);
  const unit = pickUnit(B.xs), periods = studyPeriods(B, unit);
  const S = { B, unit, periods, n: { films: B.xs.length, entries: B.E.length, from: B.E.length ? B.E[0].date : null, to: B.E.length ? B.E[B.E.length - 1].date : null } };
  S.chapters = chapters(B, periods);
  S.drift = drifts(B, periods);
  S.ratings = ratingStudy(B, periods);
  S.threads = threadStudy(B);
  S.habits = habitStudy(B);
  S.chapters = notSeasonal(S.chapters, S.habits);
  S.months = monthStudy(B, S.habits); S.people = peopleStudy(B, S.threads); S.blindSpots = blindSpotsStudy(B, S.ratings); S.contrarian = contrarianDrift(B, S.ratings); S.runtime = runtimeStudy(B, S.drift, S.habits, S.ratings); S.topMarks = topMarksStudy(B); S.consistency = consistencyStudy(B); S.spread = spreadStudy(B); S.worldJourney = worldJourneyStudy(B, S.drift, S.ratings); S.seasonalTaste = seasonalTasteStudy(B); S.career = careerStudy(B); S.trivia = triviaStudy(B); S.portrait = buildPortrait(S);
  // the short version: the strongest finding of each kind
  const o = [], R = S.ratings, T = S.threads;
  if (S.chapters.length) { const c = S.chapters[S.chapters.length - 1]; o.push({ k: S.chapters.length > 1 ? `Latest of ${S.chapters.length} chapters` : "A chapter", big: c.title, text: c.text, to: c.to }); }
  if (S.drift.list.length) { const d = S.drift.list[0]; o.push({ k: "Biggest shift", big: d.big, text: d.text, to: d.to }); }
  { const p = S.months.pace.find((x) => x.big !== "No fixed season") || S.months.shifts[0] || S.months.leans[0]; if (p) o.push({ k: "Through the year", big: p.big, text: p.text, to: p.to }); }
  if (R.follow.length && R.follow[0].pct >= FOLLOW_CLEAR) o.push({ k: "Your ratings follow", big: capFirst(R.follow[0].short.replace(/ \(.*\)$/, "")), text: R.followText, to: R.follow[0].to });
  if (R.beyond.up.length) { const b = R.beyond.up[0]; o.push({ k: R.beyond.vsCrowd ? "You like more than the crowd" : "You like most", big: b.big, text: b.text, to: b.to }); }
  if (R.judge.length && !["Steady", "No clear change"].includes(R.judge[0].big)) o.push({ k: "Tougher or choosier?", big: R.judge[0].big, text: R.judge[0].text, to: R.judge[0].to });
  if (T.gateways.length) { const g = T.gateways[0]; o.push({ k: "A door that opened", big: g.name, text: g.text, to: g.to }); }
  if (S.habits.length) { const h = S.habits[0]; o.push({ k: "A habit", big: h.big, text: h.text, to: h.to }); }
  S.overview = o;
  return S;
}

function topMarksStudy(B) { const xs = B.xs || []; if (xs.length < 10) return []; let isTop = (x) => (x.rating != null && x.rating >= 3.5) || !!(x.f && x.f.liked); let label = "3.5★+ or liked"; let topAll = xs.filter(isTop); if (!topAll.length) return []; const base = topAll.length / xs.length; const cands = []; const scan = (kind, pick, fmt) => { const m = new Map(); for (const x of xs) { for (const v of pick(x)) { if (!m.has(v)) m.set(v, []); m.get(v).push(x); } } for (const [k, list] of m) { if (list.length < 5) continue; const top = list.filter(isTop); if (top.length < 2) continue; const rate = top.length / list.length; if (rate >= base * 1.5 && rate >= base + 0.1) cands.push({ kind, name: fmt(k), list, top, rate }); } }; scan("genre", (x) => x.g || [], (k) => k); scan("decade", (x) => (x.dec != null ? [x.dec] : []), (k) => `${k}s`); scan("director", (x) => x.d || [], (k) => k); cands.sort((a, b) => b.rate - a.rate || b.top.length - a.top.length || b.list.length - a.list.length); return cands.slice(0, 4).map((c) => { const fs = xsFilms(c.top); return { big: `${c.name} (${pc(c.rate)}%)`, text: `${c.top.length} of ${c.list.length} ${c.kind === "decade" ? c.name : c.name + " films"} earned ${label} — well above your ${pc(base)}% overall rate.`, to: D.films(`${c.name} — top marks`, filmsSub(fs), fs) }; }); } function consistencyStudy(B) { const rated = (B.xs || []).filter((x) => x.rating != null); if (rated.length < 10) return []; const overallMean = avg(rated.map((x) => x.rating)); const groups = []; const scan = (kind, pick, fmt) => { const m = new Map(); for (const x of rated) { for (const v of pick(x)) { if (!m.has(v)) m.set(v, []); m.get(v).push(x); } } for (const [k, list] of m) { if (list.length < 8) continue; const rs = list.map((x) => x.rating); groups.push({ kind, name: fmt(k), list, mean: avg(rs), sd: sdOf(rs), min: Math.min(...rs), max: Math.max(...rs) }); } }; scan("genre", (x) => x.g || [], (k) => k); scan("decade", (x) => (x.dec != null ? [x.dec] : []), (k) => `${k}s`); scan("country", (x) => x.k || [], (k) => k); if (!groups.length) return []; const safe = [...groups].filter((g) => g.mean >= overallMean).sort((a, b) => a.sd - b.sd || b.mean - a.mean).slice(0, 2); const used = new Set(safe.map((g) => `${g.kind}:${g.name}`)); const wild = [...groups].filter((g) => !used.has(`${g.kind}:${g.name}`)).sort((a, b) => b.sd - a.sd || b.list.length - a.list.length).slice(0, 2); const out = []; for (const g of safe) { const fs = xsFilms(g.list); out.push({ big: `Safe bet: ${g.name}`, text: `Averages ${g.mean.toFixed(2)}★ across ${g.list.length} rated films with a narrow ${g.sd.toFixed(2)}★ spread.`, to: D.films(`Safe bet: ${g.name}`, filmsSub(fs), fs) }); } for (const g of wild) { const fs = xsFilms(g.list); out.push({ big: `Wild card: ${g.name}`, text: `Swings from ${g.min}★ to ${g.max}★ across ${g.list.length} rated films (${g.sd.toFixed(2)}★ spread, ${g.mean.toFixed(2)}★ avg).`, to: D.films(`Wild card: ${g.name}`, filmsSub(fs), fs) }); } return out; } function spreadStudy(B) { const out = []; const ratedEntries = (B.xs || []).filter((x) => x.rAt != null); if (ratedEntries.length >= 20) { const years = [...new Set(ratedEntries.map((x) => x.date.slice(0, 4)))].sort(); if (years.length >= 2) { const mid = Math.floor(years.length / 2); const earlyY = new Set(years.slice(0, mid)); const earlier = ratedEntries.filter((x) => earlyY.has(x.date.slice(0, 4))); const later = ratedEntries.filter((x) => !earlyY.has(x.date.slice(0, 4))); if (earlier.length >= 5 && later.length >= 5) { const sd1 = sdOf(earlier.map((x) => x.rAt)), sd2 = sdOf(later.map((x) => x.rAt)); const diff = sd2 - sd1; const big = diff >= 0.12 ? "Wider spread" : diff <= -0.12 ? "Tighter spread" : "Steady spread"; const desc = diff >= 0.12 ? "Your ratings have grown bolder" : diff <= -0.12 ? "Your ratings now cluster closer to the middle" : "Your rating spread has stayed steady"; const fs = xsFilms(later); out.push({ big, text: `${desc}: ${sd2.toFixed(2)}★ spread in ${years[mid]}–${years[years.length - 1]} vs. ${sd1.toFixed(2)}★ in ${years[0]}–${years[mid - 1]}.`, to: D.films(big, filmsSub(fs), fs) }); } } } const rated = (B.xs || []).filter((x) => x.rating != null); if (rated.length >= 10) { const fives = rated.filter((x) => x.rating === 5); const topList = fives.length ? fives : rated.filter((x) => x.rating >= 4.5); const topLabel = fives.length ? "5★" : "4.5★+"; if (topList.length) { const oneIn = Math.max(1, Math.round(rated.length / topList.length)); const fs = xsFilms(topList); out.push({ big: `${topLabel} selectivity`, text: `Only 1 in ${oneIn} rated films earns ${topLabel} (${topList.length} of ${rated.length}, ${pc(topList.length / rated.length)}%).`, to: D.films(`${topLabel} films`, filmsSub(fs), fs) }); } const lows = rated.filter((x) => x.rating <= 1.5); if (lows.length) { const fs = xsFilms(lows); out.push({ big: "Rare lows", text: `${plural(lows.length, "film")} (${pc(lows.length / rated.length)}% of rated films) dropped to 1.5★ or lower.`, to: D.films("1.5★ or lower", filmsSub(fs), fs) }); } } return out.slice(0, 3); } function worldJourneyStudy(B, drift, ratings) { const out = []; const xs = B.xs || []; const byY = new Map(); for (const x of xs) { if ((!x.k || !x.k.length) && !x.l) continue; const y = x.date.slice(0, 4); if (!byY.has(y)) byY.set(y, []); byY.get(y).push(x); } const years = [...byY.keys()].sort(); if (years.length >= 2) { let best = null; for (const y of years) { const list = byY.get(y); const cs = new Set(), ls = new Set(); for (const x of list) { for (const k of x.k || []) cs.add(k); if (x.l) ls.add(x.l); } const score = cs.size * 1000 + ls.size; if (!best || score > best.score) best = { y, list, cCount: cs.size, lCount: ls.size, score }; } if (best && (best.cCount >= 2 || best.lCount >= 2)) { const fs = xsFilms(best.list); out.push({ big: `Widest reach (${best.y})`, text: `In ${best.y}, you watched films from ${best.cCount} countries in ${best.lCount} languages.`, to: D.films(`World cinema, ${best.y}`, filmsSub(fs), fs) }); } } const hasNonEnDrift = (drift?.list || []).some((d) => /non-english|not in english|foreign|english/i.test(`${d.big || ""} ${d.text || ""}`)); if (!hasNonEnDrift && years.length >= 2) { const withLang = xs.filter((x) => !!x.l); const lYears = [...new Set(withLang.map((x) => x.date.slice(0, 4)))].sort(); if (lYears.length >= 2 && withLang.length >= 10) { const mid = Math.floor(lYears.length / 2); const earlyY = new Set(lYears.slice(0, mid)); const a = withLang.filter((x) => earlyY.has(x.date.slice(0, 4))); const b = withLang.filter((x) => !earlyY.has(x.date.slice(0, 4))); if (a.length >= 5 && b.length >= 5) { const nonEn = (l) => l.filter((x) => x.l !== "English"); const pa = nonEn(a).length / a.length, pb = nonEn(b).length / b.length; const fs = xsFilms(nonEn(b)); const dir = pb - pa >= 0.05 ? "More international" : pa - pb >= 0.05 ? "More English-language" : "Steady international mix"; out.push({ big: dir, text: `Non-English films made up ${pc(pb)}% in ${lYears[mid]}–${lYears[lYears.length - 1]}, vs. ${pc(pa)}% in ${lYears[0]}–${lYears[mid - 1]}.`, to: D.films(dir, filmsSub(fs), fs) }); } } } const beyondTxt = [...(ratings?.beyond?.up || []), ...(ratings?.beyond?.down || [])].map((b) => `${b.big || ""} ${b.text || ""}`).join(" "); const hasEnBeyond = /english|not in english/i.test(beyondTxt); if (!hasEnBeyond) { const enR = xs.filter((x) => x.l === "English" && x.rating != null); const nonEnR = xs.filter((x) => x.l && x.l !== "English" && x.rating != null); if (enR.length >= 5 && nonEnR.length >= 5) { const am = avg(nonEnR.map((x) => x.rating)), em = avg(enR.map((x) => x.rating)); const diff = am - em; const big = diff >= 0.15 ? "Non-English edge" : diff <= -0.15 ? "English edge" : "Even across languages"; const fs = xsFilms(nonEnR); out.push({ big, text: `You rate non-English films ${am.toFixed(2)}★ on average (${nonEnR.length} films) vs. ${em.toFixed(2)}★ for English (${enR.length}).`, to: D.films("Non-English rated films", filmsSub(fs), fs) }); } } return out.slice(0, 3); } /* ----- one year, against the rest of the diary ----- */
// `S` is the whole diary's study when it's worked out already.
function computeYearStudy(lib, metaOf, crowdKey, Y, S = computeStudy(lib, metaOf, crowdKey)) {
  const B = S.B;
  const xsY = B.xs.filter((x) => x.date.startsWith(Y)), xsO = B.xs.filter((x) => !x.date.startsWith(Y));
  const EY = B.E.filter((e) => e.date.startsWith(Y)), EO = B.E.filter((e) => !e.date.startsWith(Y));
  const R = { Y, B, n: { films: xsY.length, entries: EY.length }, first: B.E.length && B.E[0].date.startsWith(Y) };
  const fl = (title, list, o) => D.films(title, filmsSub(xsFilms(list)), xsFilms(list), o);
  const other = "in your other years", fmtC = (v) => crowdScore(B.crowdKey in CROWDS ? B.crowdKey : "tmdb", v);
  // what set the year apart: what it was made of, clearly, then what it leaned toward and had less of, then how its
  // films differed. A lean is two standard errors from your other years rather than three, and said as a lean.
  const picked = [], same = (a, b) => a.fid === b.fid && a.v === b.v || a.xs.filter((x) => b.xs.includes(x)).length >= 0.8 * Math.min(a.xs.length, b.xs.length);
  const take = (list, tier, most) => { for (const s of list) { if (picked.length >= most) break; if (!picked.some((o) => same(o, s))) picked.push({ ...s, tier }); } };
  take(standouts(xsY, B), "clear", 4);
  take(standouts(xsY, B, false, { z: 2, ratio: 1.25 }), "lean", 4);
  take(shortfalls(xsY, B, 2.5), "fewer", 5);
  R.differ = picked.map((s) => {
    const kind = kindOf(s.fid, s.v);
    if (s.tier === "fewer") {
      const rest = xsO.filter((x) => FACETS[s.fid].vals(x).includes(s.v));
      return { big: `Fewer ${kind}`, text: `Fewer ${kind} than usual: ${pc(s.share)}% of what you saw for the first time in ${Y}, against ${pc(s.p0)}% ${other}.`, posters: [],
        to: D.groups(`Fewer ${kind}`, `${Y} against ${other}`, [s.xs.length && fl(`${capFirst(kind)}, ${Y}`, s.xs), fl(`${capFirst(kind)}, other years`, rest)].filter(Boolean)) };
    }
    return { big: capFirst(FACETS[s.fid].were(s.v)), posters: xsFilms(bestFirst(s.xs).slice(0, 6)), to: fl(`${capFirst(FACETS[s.fid].were(s.v))}, ${Y}`, s.xs),
      text: s.tier === "clear" ? (FACETS[s.fid].person ? `${s.k} of the films you saw for the first time in ${Y} were ${FACETS[s.fid].were(s.v)} (${pc(s.share)}%), against ${vsShare(s.p0)} ${other}.`
          : `${pc(s.share)}% of the films you saw for the first time in ${Y} were ${FACETS[s.fid].were(s.v)}, against ${vsShare(s.p0)} ${other}.`)
        : `A lean toward ${kind}: ${FACETS[s.fid].person ? `${plural(s.k, "film")}, ` : ""}${pc(s.share)}% of what you saw for the first time in ${Y}, against ${vsShare(s.p0)} ${other}.` };
  });
  if (EO.length >= 20 && xsY.length >= 10) {
    const tests = [
      { big: "Older films", big2: "Newer films", val: (x) => x.age, min: 5, say: (a, b) => `${Y}'s films were ${a > b ? "older" : "newer"} than usual: ${ageWord(a)} on average when you saw them, against ${ageWord(b)} ${other}.`, sort: "old", note: (x) => ageWord(x.age) },
      { big: "Longer films", big2: "Shorter films", val: (x) => x.rt, min: 8, say: (a, b) => `You watched ${a > b ? "longer" : "shorter"} films in ${Y}: ${Math.round(a)} minutes on average, against ${Math.round(b)} ${other}.`, sort: "runtime", note: (x) => `${x.rt} min` },
      { big: "Better-regarded films", big2: "Less acclaimed films", val: (x) => x.crowd, min: 0.15, say: (a, b) => `You chose ${a > b ? "better-regarded" : "less acclaimed"} films in ${Y}: ${B.crowd.label} give them ${fmtC(a)} on average, against ${fmtC(b)} ${other}.`, note: (x) => `${B.crowd.short} ${fmtC(x.crowd)}` },
    ];
    for (const t of tests) {
      const a = xsY.filter((x) => t.val(x) != null), b = xsO.filter((x) => t.val(x) != null);
      const va = a.map(t.val), vb = b.map(t.val), z = zMeans(va, vb), d = avg(va) - avg(vb);
      if (Math.abs(z) >= 2.5 && Math.abs(d) >= t.min) R.differ.push({ big: d > 0 ? t.big : t.big2, text: t.say(avg(va), avg(vb)), posters: [], to: D.groups(d > 0 ? t.big : t.big2, `${Y} against ${other}`, [fl(Y, a, { sort: t.sort || "rating", note: (f) => t.note(B.byFilm.get(f)) }), fl("Other years", b, { sort: t.sort || "rating", note: (f) => t.note(B.byFilm.get(f)) })]) });
    }
    const props = [
      [["More world cinema", "More in English"], "Not in English", (x) => x.l ? x.l !== "English" : null, (a, b) => `${pc(a)}% of ${Y}'s new films weren't in English, against ${pc(b)}% ${other}.`],
      [["More new releases", "Fewer new releases"], "New releases", (x) => x.age != null ? x.age <= 1 : null, (a, b) => `${pc(a)}% of what you saw in ${Y} was a new release, against ${pc(b)}% ${other}.`],
      [["Exploring", "Old favourites"], "New directors", (x) => x.d.length ? x.newDir : null, (a, b) => `${pc(a)}% of ${Y}'s new films were by directors you'd never seen before, against ${pc(b)}% ${other}.`],
    ];
    for (const [bigs, big, f, say] of props) {
      const a = xsY.filter((x) => f(x) != null), b = xsO.filter((x) => f(x) != null), ka = a.filter(f).length, kb = b.filter(f).length;
      const z = zProps(ka, a.length, kb, b.length);
      if (a.length >= 10 && Math.abs(z) >= 2.5 && Math.abs(ka / a.length - kb / b.length) >= 0.08)
        R.differ.push({ big: bigs[z > 0 ? 0 : 1], text: say(ka / a.length, kb / b.length), posters: [], to: fl(`${big}, ${Y}`, a.filter(f)) });
    }
  }
  // nothing set it apart: say how it kept to form, with the numbers
  if (!R.differ.length) {
    const parts = [];
    for (const fid of ["g", "dec", "k"]) {
      const has = (x) => fid === "dec" ? !!x.dec : x.m, inY = xsY.filter(has), inO = xsO.filter(has);
      if (inY.length < 20 || inO.length < 20) continue;
      const m = new Map(); for (const x of inY) for (const v of FACETS[fid].vals(x)) bump(m, v);
      const [v] = [...m].sort((a, b) => b[1] - a[1])[0] || [];
      if (v == null) continue;
      const a = inY.filter((x) => FACETS[fid].vals(x).includes(v)), b = inO.filter((x) => FACETS[fid].vals(x).includes(v));
      parts.push({ kind: kindOf(fid, v), a, sa: a.length / inY.length, sb: b.length / inO.length });
    }
    if (parts.length) R.differ.push({ big: "True to form", posters: [],
      text: `${Y} kept to your usual mix: ${joinAnd(parts.map((p, i) => i ? `${p.kind} ${pc(p.sa)}% (${pc(p.sb)}%)` : `${p.kind} were ${pc(p.sa)}% of its new films (${pc(p.sb)}% ${other})`))}.`,
      to: D.groups("True to form", `${Y} against ${other}`, parts.map((p) => fl(`${capFirst(p.kind)}, ${Y}`, p.a))) });
  }
  // the year's own chapters, month by month: a stretch needs three standard errors here, and can be a single month
  R.chapters = notSeasonal(chapters(B, studyPeriods(B, "month", Y), 5, STUDY_Z, 4, 8), S.habits);
  // season by season: what each quarter leaned toward against the rest of the year (where a chapter doesn't say it)
  R.seasons = [];
  if (xsY.length >= 40) {
    const YB = { counts: facetCounts(xsY) };
    for (const p of studyPeriods(B, "quarter", Y)) {
      if (p.F.length < 12 || xsY.length - p.F.length < 12) continue;
      const st = standouts(p.F, YB, false, { z: 1.5, ratio: 1.3 }), s = st.find((x) => !FACETS[x.fid].person) || st[0];
      if (!s || R.chapters.some((c) => c.top.fid === s.fid && c.top.v === s.v && c.from <= p.to && c.until >= p.from)) continue;
      const kind = kindOf(s.fid, s.v);
      R.seasons.push({ span: p.label, text: FACETS[s.fid].person ? `${p.label} leaned toward ${kind}: ${s.k} of the ${p.F.length} films you saw for the first time then, ${s.p0 < 0.005 ? "and hardly any the rest of the year" : `against ${pc(s.p0)}% the rest of the year`}.`
        : `${p.label} leaned toward ${kind}: ${pc(s.share)}% of what you saw for the first time then, against ${vsShare(s.p0)} the rest of the year.`,
        to: D.groups(`${p.label}: ${kind}`, `${pc(s.share)}% of the stretch`, [fl(capFirst(kind), s.xs), fl("Everything else you saw then", p.F.filter((x) => !s.xs.includes(x)))]) });
    }
  }
  // ratings: the year against your usual, with the crowd's view of the same films
  {
    const ry = xsY.filter((x) => x.rAt), ro = xsO.filter((x) => x.rAt), out = [];
    if (ry.length >= 10 && ro.length >= 20) {
      const a = avg(ry.map((x) => x.rAt)), b = avg(ro.map((x) => x.rAt)), z = zMeans(ry.map((x) => x.rAt), ro.map((x) => x.rAt));
      const cy = ry.filter((x) => x.crowd != null), co = ro.filter((x) => x.crowd != null);
      const gapY = cy.length >= 8 ? avg(cy.map((x) => x.rAt - x.crowd)) : null, gapO = co.length >= 8 ? avg(co.map((x) => x.rAt - x.crowd)) : null;
      const zg = gapY != null && gapO != null ? zMeans(cy.map((x) => x.rAt - x.crowd), co.map((x) => x.rAt - x.crowd)) : 0;
      const to = D.groups(`Ratings in ${Y}`, `Against ${other}`, [fl(Y, ry, { ratingOf: (f) => B.byFilm.get(f).rAt }), fl("Other years", ro, { ratingOf: (f) => B.byFilm.get(f).rAt })]);
      const moved = Math.abs(z) >= 2.5 && Math.abs(a - b) >= 0.15, harder = Math.abs(zg) >= 2.5 && Math.abs(gapY - gapO) >= 0.15;
      if (moved || harder) {
        const dir = a > b ? "higher" : "lower";
        out.push({ big: harder ? (gapY < gapO ? "Tougher" : "Kinder") : (a > b ? "Better films" : "Weaker films"), to,
          text: `You rated ${Y}'s films ${Math.abs(a - b).toFixed(1)}★ ${dir} than usual (${a.toFixed(2)} against ${b.toFixed(2)}).` + (gapY == null ? ""
            : harder ? ` Next to ${B.crowd.label}, you were ${gapY < gapO ? "tougher" : "kinder"} than usual too: it was you, not just the films.`
            : ` But ${B.crowd.label} rate them ${dir} too: it was the films, not you.`) });
      } else out.push({ big: "As usual", to, text: `You rated ${Y}'s films much as you always do: ${a.toFixed(2)} on average, against ${b.toFixed(2)} ${other}.` });
    }
    R.ratings = out;
  }
  // threads that began in the year (its own, not just the whole diary's strongest)
  R.threads = threadStudy(B, Y, 4);
  // habits: the year against your usual
  {
    const out = [], ents = (title, es, o) => D.entries(title, entriesSub(es), es, o);
    if (EY.length >= 15 && EO.length >= 30) {
      const pairs = [
        ["Weekends", (e) => weekdayOf(e.date) >= 5, (a, b) => `${pc(a)}% of ${Y}'s diary fell on a weekend, against ${pc(b)}% ${other}.`],
        ["Rewatches", (e) => e.rewatch, (a, b) => `${pc(a)}% of ${Y}'s diary was rewatches, against ${pc(b)}% ${other}.`],
        ["Same-day logging", (e) => e.logged ? e.logged === e.date : null, (a, b) => `You logged ${pc(a)}% of ${Y}'s films the day you watched them, against ${pc(b)}% ${other}.`],
      ];
      for (const [big, f, say] of pairs) {
        const a = EY.filter((e) => f(e) != null), b = EO.filter((e) => f(e) != null), ka = a.filter(f).length, kb = b.filter(f).length, z = zProps(ka, a.length, kb, b.length);
        if (a.length >= 15 && Math.abs(z) >= 2.5 && Math.abs(ka / a.length - kb / b.length) >= 0.08) out.push({ big, text: say(ka / a.length, kb / b.length), to: ents(`${big}, ${Y}`, a.filter(f)) });
      }
      // a day of the week that took a bigger or smaller share than usual (when the weekend line doesn't already say it)
      {
        let best = null;
        for (let wd = 0; wd < 7; wd++) {
          const ka = EY.filter((e) => weekdayOf(e.date) === wd).length, kb = EO.filter((e) => weekdayOf(e.date) === wd).length;
          const z = zProps(ka, EY.length, kb, EO.length), d = ka / EY.length - kb / EO.length;
          if (Math.abs(z) >= 2.5 && Math.abs(d) >= 0.05 && (!best || Math.abs(z) > Math.abs(best.z))) best = { wd, ka, kb, z, d };
        }
        if (best && !(best.wd >= 5 && out.some((o) => o.big === "Weekends"))) {
          const name = `${WEEKDAYS_LONG[best.wd]}s`, es = EY.filter((e) => weekdayOf(e.date) === best.wd);
          out.push({ big: `${best.d > 0 ? "More" : "Fewer"} ${name}`, text: `${name} took ${pc(best.ka / EY.length)}% of ${Y}'s diary, against ${pc(best.kb / EO.length)}% ${other}.`, to: ents(`${name}, ${Y}`, es, { order: "asc" }) });
        }
      }
      const perDay = new Map(); for (const e of B.E) bump(perDay, e.date);
      const mdY = [...perDay].filter(([d, n]) => d.startsWith(Y) && n >= 3), daysY = [...perDay.keys()].filter((d) => d.startsWith(Y)).length;
      const mdO = [...perDay].filter(([d, n]) => !d.startsWith(Y) && n >= 3), daysO = perDay.size - daysY;
      const zm = zProps(mdY.length, daysY, mdO.length, daysO);
      if (mdY.length >= 3 && Math.abs(zm) >= 2.5) { const es = EY.filter((e) => perDay.get(e.date) >= 3);
        out.push({ big: "Marathon days", text: `${plural(mdY.length, "day")} in ${Y} had three or more films: ${pc(mdY.length / daysY)}% of the days you watched anything, against ${pc(mdO.length / Math.max(1, daysO))}% ${other}.`, to: ents(`Marathon days, ${Y}`, es, { order: "asc" }) }); }
    }
    // the pace: the first half of the year (or of the part of it in the diary) against the second
    if (EY.length >= 30) {
      const lo = Math.max(dayIndex(`${Y}-01-01`), dayIndex(B.E[0].date)), hi = Math.min(dayIndex(`${Y}-12-31`), dayIndex(B.E[B.E.length - 1].date));
      if (hi - lo >= 120) {
        const mid = Math.floor((lo + hi) / 2), a = EY.filter((e) => dayIndex(e.date) <= mid), b = EY.filter((e) => dayIndex(e.date) > mid);
        const da = mid - lo + 1, db = hi - mid, ra = a.length / da, rb = b.length / db;
        const z = (rb - ra) / Math.sqrt(Math.max(1, a.length) / (da * da) + Math.max(1, b.length) / (db * db));
        if (Math.abs(z) >= 2.5 && Math.max(ra, rb) >= 1.4 * Math.min(ra, rb)) {
          const wk = (r) => (r * 7).toFixed(1), from = monthName(isoOfDay(mid + 1)), up = rb > ra;
          out.push({ big: up ? "Picked up" : "Slowed down", text: `You ${up ? "picked up" : "slowed down"} through ${Y}: about ${wk(rb)} films a week from ${from}, against ${wk(ra)} before.`,
            to: D.groups(up ? "Picked up" : "Slowed down", `${Y}, before and after ${from}`, [ents(`From ${from}`, b, { order: "asc" }), ents("Before", a, { order: "asc" })]) });
        }
      }
    }
    // the longest gap in the year
    const dates = [...new Set(EY.map((e) => e.date))];
    let gap = null;
    for (let i = 1; i < dates.length; i++) { const g = dayIndex(dates[i]) - dayIndex(dates[i - 1]) - 1; if (g >= 10 && (!gap || g > gap.g)) gap = { g, a: dates[i - 1], b: dates[i] }; }
    if (gap) { const es = EY.filter((e) => e.date === gap.a || e.date === gap.b);
      out.push({ big: "Longest break", text: `Your longest break in ${Y} ran ${plural(gap.g, "day")}, from ${fmtDate(isoOfDay(dayIndex(gap.a) + 1))} to ${fmtDate(isoOfDay(dayIndex(gap.b) - 1))}.`, to: ents("Either side of the break", es, { order: "asc" }) }); }
    out.push(...streakAndMultiDay(EY)); // nothing changed: say so, with the numbers
    if (!out.length && EY.length >= 15 && EO.length >= 30) {
      const share = (es, f) => es.filter(f).length / es.length, we = (e) => weekdayOf(e.date) >= 5, re = (e) => e.rewatch;
      out.push({ big: "Your usual rhythm", text: `${Y} kept your usual rhythm: ${pc(share(EY, we))}% of its diary at weekends (${pc(share(EO, we))}% ${other}) and ${pc(share(EY, re))}% rewatches (${pc(share(EO, re))}%).`,
        to: D.groups("Your usual rhythm", `${Y} against ${other}`, [ents(`Weekends, ${Y}`, EY.filter(we), { order: "asc" }), ...(EY.some(re) ? [ents(`Rewatches, ${Y}`, EY.filter(re), { order: "asc" })] : [])]) });
    }
    R.habits = out;
  }
  // discovery: places and languages that first turned up in the year
  {
    const firstYear = (pick) => { const m = new Map(); for (const x of B.xs) for (const v of pick(x)) if (!m.has(v)) m.set(v, x.date.slice(0, 4)); return m; };
    const newIn = (m) => [...m].filter(([, y]) => y === Y).map(([v]) => v);
    R.newCountries = R.first ? [] : newIn(firstYear((x) => x.k));
    R.newLangs = R.first ? [] : newIn(firstYear((x) => x.l ? [x.l] : []));
  }
  // the short version
  const o = [];
  if (R.differ.length && R.differ[0].big !== "True to form") o.push({ k: "What set it apart", big: R.differ[0].big, text: R.differ[0].text, to: R.differ[0].to });
  if (R.chapters.length) { const c = R.chapters[0]; o.push({ k: R.chapters.length > 1 ? `${R.chapters.length} chapters` : "A chapter", big: c.title, text: c.text, to: c.to }); }
  else if (R.seasons.length) { const z = R.seasons[0]; o.push({ k: "Season by season", big: z.span, text: z.text, to: z.to }); }
  if (R.ratings.length && R.ratings[0].big !== "As usual") o.push({ k: "Your ratings", big: R.ratings[0].big, text: R.ratings[0].text, to: R.ratings[0].to });
  if (R.threads.gateways.length) { const g = R.threads.gateways[0]; o.push({ k: "A door that opened", big: g.name, text: g.text, to: g.to }); }
  if (R.habits.length && R.habits[0].big !== "Your usual rhythm") { const h = R.habits[0]; o.push({ k: "Habits", big: h.big, text: h.text, to: h.to }); }
  R.people = yearPeopleStudy(B, Y); R.overview = o; const BY = { ...B, xs: B.xs.filter((x) => x.date.startsWith(Y)) }; { const asArr = (v) => Array.isArray(v) ? v : v ? [v] : []; const pMap = new Map(); for (const x of BY.xs) { const ds = asArr(x.d); for (const a of ds) { for (const [kind, list] of [["Director & actor", asArr(x.c)], ["Director & cinematographer", asArr(x.p)], ["Director & composer", asArr(x.mu)]]) { for (const b of list) { if (!a || !b || personKey(a) === personKey(b)) continue; const k = `${personKey(a)}|${personKey(b)}`; const k2 = `${personKey(b)}|${personKey(a)}`; const key = pMap.has(k2) ? k2 : k; if (!pMap.has(key)) pMap.set(key, { a, b, kind, xs: [] }); const rec = pMap.get(key); if (!rec.xs.includes(x)) rec.xs.push(x); } } } } R.pairs = [...pMap.values()].filter((p) => p.xs.length >= 2).map((p) => { const rs = p.xs.map((x) => x.rAt || x.rating).filter((v) => v != null); const aVal = rs.length ? avg(rs) : null; const films = xsFilms(p.xs); return { a: p.a, b: p.b, kind: p.kind, count: p.xs.length, avg: aVal, films, text: `${p.a} and ${p.b} (${p.kind.toLowerCase()}) shared ${p.xs.length} films in ${Y}${aVal != null ? ` at ${aVal.toFixed(2)}★` : ""}.`, to: D.films(`${p.a} & ${p.b} in ${Y}`, filmsSub(films), films, { order: "asc" }) }; }).sort((x, y) => y.count - x.count || (y.avg ?? -1) - (x.avg ?? -1)).slice(0, 4); } { const ratedY = BY.xs.filter((x) => x.rating); R.topMarks = []; if (ratedY.length >= 15) { let isTop = (x) => (x.rating != null && x.rating >= 3.5) || !!(x.f && x.f.liked); let topLabel = "3.5★+ or liked"; let topN = BY.xs.filter(isTop).length; let baseRate = topN / BY.xs.length; if (baseRate > 0.6 || topN < 3) { isTop = (x) => x.rating != null && x.rating >= 3.5; topLabel = "3.5★+"; topN = BY.xs.filter(isTop).length; baseRate = topN / BY.xs.length; } if (baseRate > 0 && baseRate < 0.7 && topN >= 3) { const buckets = []; const addB = (kind, name, fn) => { const list = BY.xs.filter(fn); if (list.length < 3) return; const k = list.filter(isTop).length; if (k < 2) return; const rate = k / list.length; const lift = rate / baseRate; if (lift >= 1.5 && rate - baseRate >= 0.1) buckets.push({ kind, name, list, k, rate, lift }); }; const gs = new Set(), decs = new Set(), dirs = new Set(); for (const x of BY.xs) { for (const g of x.g || []) gs.add(g); if (x.dec) decs.add(x.dec); for (const d of x.d || []) dirs.add(d); } for (const g of gs) addB("genre", g, (x) => (x.g || []).includes(g)); for (const dc of decs) addB("decade", `${dc}s`, (x) => x.dec === dc); for (const dr of dirs) addB("director", dr, (x) => (x.d || []).includes(dr)); buckets.sort((a, b) => b.lift - a.lift || b.k - a.k); R.topMarks = buckets.slice(0, 3).map((b) => { const fs = xsFilms(b.list); return { big: capFirst(b.name), text: `${b.k} of ${b.list.length} ${b.name} films (${pc(b.rate)}%) hit ${topLabel} in ${Y}, ${b.lift.toFixed(1)}× your ${Y} average (${pc(baseRate)}%).`, to: D.films(`${b.name} in ${Y}`, filmsSub(fs), fs, { order: "desc" }) }; }); } } R.consistency = []; if (ratedY.length >= 20) { const gMap = new Map(); const pushG = (name, x) => { if (!name) return; if (!gMap.has(name)) gMap.set(name, []); gMap.get(name).push(x); }; for (const x of ratedY) { for (const g of x.g || []) pushG(g, x); if (x.dec) pushG(`${x.dec}s`, x); for (const k of x.k || []) pushG(k, x); } const stats = []; for (const [name, list] of gMap) { if (list.length < 5) continue; const rs = list.map((x) => x.rating); stats.push({ name, list, n: list.length, mean: avg(rs), sd: sdOf(rs) }); } const safe = [...stats].sort((a, b) => a.sd - b.sd || b.mean - a.mean).slice(0, 2); const wild = [...stats].sort((a, b) => b.sd - a.sd || b.n - a.n).slice(0, 2); const safeNames = new Set(safe.map((s) => s.name)); for (const s of safe) { const fs = xsFilms(s.list); R.consistency.push({ big: `Safest bet: ${s.name}`, text: `${s.name} was your steadiest pick in ${Y} (${s.n} rated, avg ${s.mean.toFixed(2)}★, spread ±${s.sd.toFixed(2)}).`, to: D.films(`${s.name} in ${Y}`, filmsSub(fs), fs, { order: "desc" }) }); } for (const w of wild) { if (safeNames.has(w.name)) continue; const fs = xsFilms(w.list); R.consistency.push({ big: `Wildest card: ${w.name}`, text: `${w.name} swung the widest in ${Y} (${w.n} rated, avg ${w.mean.toFixed(2)}★, spread ±${w.sd.toFixed(2)}).`, to: D.films(`${w.name} in ${Y}`, filmsSub(fs), fs, { order: "desc" }) }); } } } R.runtime = runtimeStudy(BY, null, R.habits, null); R.seasonalTaste = seasonalTasteStudy(BY); { const pParts = []; const disc0 = R.people && R.people.discoveries && R.people.discoveries[0]; if (disc0 && disc0.name) pParts.push(`In ${Y}, you discovered ${disc0.name} (${disc0.count} films${disc0.avg ? `, ${disc0.avg.toFixed(2)}★` : ""}).`); if (R.pairs && R.pairs[0]) { const pr = R.pairs[0]; pParts.push(`${pr.a} and ${pr.b} stood out with ${pr.count} collaborations${pr.avg != null ? ` at ${pr.avg.toFixed(2)}★` : ""}.`); } const cSafe = R.consistency.find((c) => /^Safest bet/i.test(c.big || "")); const cWild = R.consistency.find((c) => /^Wildest card/i.test(c.big || "")); if (cSafe && cWild) pParts.push(`Your ${cSafe.big.replace(/^Safest bet:\s*/i, "")} watches stayed steady, while ${cWild.big.replace(/^Wildest card:\s*/i, "")} swung the widest.`); else if (cSafe) pParts.push(`${cSafe.big.replace(/^Safest bet:\s*/i, "")} was your steadiest pick.`); else if (cWild) pParts.push(`${cWild.big.replace(/^Wildest card:\s*/i, "")} swung the widest in your ratings.`); if (R.seasonalTaste && R.seasonalTaste[0] && R.seasonalTaste[0].text) pParts.push(`${R.seasonalTaste[0].text.replace(/\.$/, "")}.`); R.portrait = pParts.length < 2 ? "" : pParts.slice(0, 3).join(" "); }
  return R;
} function seasonalTasteStudy(B) { const xs = B.xs || []; const defs = [{ name: "Winter", ms: new Set(["12", "01", "02"]) }, { name: "Spring", ms: new Set(["03", "04", "05"]) }, { name: "Summer", ms: new Set(["06", "07", "08"]) }, { name: "Autumn", ms: new Set(["09", "10", "11"]) }]; const buckets = defs.map((s) => ({ name: s.name, xs: xs.filter((x) => x.date && s.ms.has(x.date.slice(5, 7))) })).filter((b) => b.xs.length >= 10); if (buckets.length < 2) return []; const out = []; const ratedBuckets = buckets.map((b) => { const rs = b.xs.map((x) => x.rAt || x.rating).filter((v) => v != null); return { ...b, rs, avg: rs.length >= 8 ? avg(rs) : null }; }).filter((b) => b.avg != null); if (ratedBuckets.length >= 2) { ratedBuckets.sort((a, b) => b.avg - a.avg); const best = ratedBuckets[0], worst = ratedBuckets[ratedBuckets.length - 1]; if (best.avg - worst.avg >= 0.15) { const fs = xsFilms(best.xs); out.push({ big: "Highest in " + best.name, text: `You rate films highest in ${best.name} (${best.avg.toFixed(2)}★) and lowest in ${worst.name} (${worst.avg.toFixed(2)}★).`, to: D.films(`${best.name} watches`, filmsSub(fs), fs, { order: "desc" }) }); } } const yearBuckets = buckets.map((b) => { const ys = b.xs.map((x) => x.f && Number(x.f.year)).filter((y) => Number.isFinite(y) && y > 1800); return { ...b, avgYear: ys.length >= 5 ? avg(ys) : null }; }).filter((b) => b.avgYear != null); if (yearBuckets.length >= 2) { yearBuckets.sort((a, b) => a.avgYear - b.avgYear); const oldest = yearBuckets[0], newest = yearBuckets[yearBuckets.length - 1]; if (newest.avgYear - oldest.avgYear >= 5) { const fs = xsFilms(oldest.xs); out.push({ big: oldest.name + " classics", text: `Your ${oldest.name} watches skew oldest (average release year ${Math.round(oldest.avgYear)}, vs ${Math.round(newest.avgYear)} in ${newest.name}).`, to: D.films(`${oldest.name} classics`, filmsSub(fs), fs, { order: "asc" }) }); } } const totalG = new Map(); for (const x of xs) for (const g of (x.g || [])) bump(totalG, g); let bestG = null; for (const b of buckets) { const gMap = new Map(); for (const x of b.xs) for (const g of (x.g || [])) { if (!gMap.has(g)) gMap.set(g, []); gMap.get(g).push(x); } const restN = xs.length - b.xs.length; if (restN <= 0) continue; for (const [genre, list] of gMap) { const count = list.length, total = totalG.get(genre) || 0; if (count < 4 || total <= count) continue; const sShare = count / b.xs.length, rShare = (total - count) / restN; if (rShare <= 0) continue; const ratio = sShare / rShare; if (ratio >= 1.6 && (!bestG || ratio > bestG.ratio || (ratio === bestG.ratio && count > bestG.count))) { bestG = { genre, season: b.name, count, total, ratio, list }; } } } if (bestG) { const fs = xsFilms(bestG.list); out.push({ big: bestG.genre + " in " + bestG.season, text: `${bestG.count} of your ${bestG.total} ${bestG.genre} films were watched in ${bestG.season}.`, to: D.films(`${bestG.genre} in ${bestG.season}`, filmsSub(fs), fs, { order: "asc" }) }); } return out.slice(0, 3); } function careerStudy(B) { const xs = B.xs || []; const dMap = new Map(); for (const x of xs) for (const n of (x.d || [])) { const k = personKey(n); if (!k) continue; if (!dMap.has(k)) dMap.set(k, { name: n, xs: [] }); dMap.get(k).xs.push(x); } const out = []; const earlyAll = [], lateAll = [], qualXs = []; let nDirs = 0, sharpest = null; for (const d of dMap.values()) { const rated = d.xs.filter((x) => (x.rAt || x.rating) != null && x.f && Number(x.f.year) > 1800).sort((a, b) => Number(a.f.year) - Number(b.f.year) || (a.date < b.date ? -1 : 1)); if (rated.length < 4) continue; const minY = Number(rated[0].f.year), maxY = Number(rated[rated.length - 1].f.year); if (maxY - minY < 10) continue; const h = Math.floor(rated.length / 2); const eList = rated.slice(0, h), lList = rated.slice(h); const eRs = eList.map((x) => x.rAt || x.rating), lRs = lList.map((x) => x.rAt || x.rating); const eA = avg(eRs), lA = avg(lRs), gap = lA - eA; nDirs++; earlyAll.push(...eRs); lateAll.push(...lRs); qualXs.push(...rated); if (Math.abs(gap) >= 0.6 && (!sharpest || Math.abs(gap) > Math.abs(sharpest.gap))) sharpest = { name: d.name, gap, eA, lA, eN: eList.length, lN: lList.length, rated }; } if (nDirs >= 3) { const eAvg = avg(earlyAll), lAvg = avg(lateAll), diff = lAvg - eAvg; const fs = xsFilms(qualXs); out.push({ big: Math.abs(diff) < 0.08 ? "Timeless careers" : (diff > 0 ? "Late-career bloom" : "Early peaks"), text: `Across ${nDirs} directors you've followed over a decade+, their earlier films average ${eAvg.toFixed(2)}★ vs ${lAvg.toFixed(2)}★ for their later work.`, to: D.films("Decade+ directors", filmsSub(fs), fs, { order: "asc" }) }); } if (sharpest) { const fs = xsFilms(sharpest.rated); const up = sharpest.gap > 0; out.push({ big: `${sharpest.name}: ${up ? "later" : "earlier"} peak`, text: `${sharpest.name}'s earlier ${sharpest.eN} films average ${sharpest.eA.toFixed(2)}★ vs ${sharpest.lA.toFixed(2)}★ across their later ${sharpest.lN}.`, to: D.films(sharpest.name, filmsSub(fs), fs, { order: "asc", person: { key: personKey(sharpest.name), name: sharpest.name, films: fs } }) }); } let backward = 0, forward = 0; const bwXs = [], fwXs = []; for (const d of dMap.values()) { const withY = d.xs.filter((x) => x.f && Number(x.f.year) > 1800); if (withY.length < 3) continue; const byRel = [...withY].sort((a, b) => Number(a.f.year) - Number(b.f.year)); const minY = Number(byRel[0].f.year), maxY = Number(byRel[byRel.length - 1].f.year); if (maxY - minY < 8) continue; const byWatch = [...withY].sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0)); const firstWatchY = Number(byWatch[0].f.year); const midRelY = medianOf(byRel.map((x) => Number(x.f.year))); if (firstWatchY >= midRelY) { backward++; bwXs.push(byWatch[0]); } else { forward++; fwXs.push(byWatch[0]); } } const totDir = backward + forward; if (totDir >= 3) { const isBack = backward >= forward; const fs = xsFilms(isBack ? bwXs : fwXs); out.push({ big: isBack ? "Working backward" : "From the start", text: isBack ? `For ${backward} of ${totDir} multi-decade directors, your first watch came from the later half of their filmography you've seen.` : `For ${forward} of ${totDir} multi-decade directors, you started in the earlier half of their filmography you've seen.`, to: D.films(isBack ? "First watches (later career)" : "First watches (earlier career)", filmsSub(fs), fs, { order: "asc" }) }); } return out.slice(0, 3); } function buildPortrait(S) { const parts = []; const pair = S.people && S.people.pairs && S.people.pairs[0]; if (pair && pair.a && pair.b) parts.push(`You keep returning to ${pair.a} and ${pair.b}, catching ${pair.count} of their collaborations${pair.avg != null ? ` at ${pair.avg.toFixed(2)}★` : ""}.`); const safe = (S.consistency || []).find((c) => /^Safest? bet/i.test(c.big || "")); const wild = (S.consistency || []).find((c) => /^Wild(est)? card/i.test(c.big || "")); if (safe && wild) parts.push(`Your ${safe.big.replace(/^Safest? bet:\s*/i, "")} watches are your steadier picks, while ${wild.big.replace(/^Wild(est)? card:\s*/i, "")} swings the widest.`); else if (safe) parts.push(`${safe.big.replace(/^Safest? bet:\s*/i, "")} is your most reliable pick.`); else if (wild) parts.push(`${wild.big.replace(/^Wild(est)? card:\s*/i, "")} swings the widest in your ratings.`); const wj = S.worldJourney && S.worldJourney[0]; if (wj && wj.text) parts.push(wj.text.replace(/\.$/, "") + "."); const sel = (S.spread || []).find((x) => /Only 1 in/i.test(x.text || "")); if (sel && sel.text) parts.push(sel.text.replace(/\.$/, "") + "."); return parts.slice(0, 3).join(" "); }
</script>
