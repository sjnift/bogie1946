<script>
/* ---------- the daily Letterboxd feed ----------
   A GitHub workflow reads the member's public RSS feed each day into feed/<username>.json on this site.
   Entries the export doesn't have yet are added to the diary when the page opens; the export itself is
   left as it was, so a fresh import simply takes over. */
let FEED = null, FEED_ADDED = [];
// The repository a GitHub Pages copy is published from, for the link that adds a username to the feed.
// The site's own GitHub repository, from its address: sjnift.github.io/bogie1946/ is sjnift/bogie1946, and the
// short sjnift.github.io/ (a repository named sjnift.github.io) is sjnift/sjnift.github.io.
function repoOfPage(host, path) {
  const m = String(host).match(/^([\w-]+)\.github\.io$/i);
  if (!m) return null;
  const first = String(path).split("/")[1] || "";
  return `https://github.com/${m[1]}/${first && !first.includes(".") ? first : `${m[1].toLowerCase()}.github.io`}`;
}
const SITE_REPO = repoOfPage(location.hostname, location.pathname);
// The last feed is kept in this browser (FEED_KEY): the page's first drawing already has its entries, and the copy
// fetched after it redraws the page only when it differs (1 Nov 2026: every start drew the whole page twice, half a
// second on a computer).
const FEED_KEY = "cr-feed-v1";
const feedCached = () => { const f = ls.get(FEED_KEY, null); return f && typeof f.user === "string" && Array.isArray(f.items) ? f : null; };
// The member's feed from the site; true when it's new or changed since the copy in hand.
async function feedFresh(user) {
  const feed = await loadFeed(user);
  if (!feed) return false;
  if (FEED && JSON.stringify(FEED) === JSON.stringify(feed)) return false;
  FEED = feed; ls.set(FEED_KEY, feed);
  return true;
}
async function loadFeed(user) {
  if (IN_VIEWER || !user || !/^https?:$/.test(location.protocol)) return null;
  try {
    const r = await fetch(`feed/${encodeURIComponent(user.toLowerCase())}.json`, { cache: "no-cache" });
    const feed = r.ok ? await r.json() : null;
    return feed && Array.isArray(feed.items) ? feed : null;
  } catch { return null; }
}
// The export's rows plus the feed's entries it doesn't have: diary, watched, rating, like and review.
function withFeed(rows, feed) {
  if (!rows || !feed) return { rows, added: [] };
  const out = { ...rows, lists: [...(rows.lists || [])], diary: [...(rows.diary || [])], watched: [...(rows.watched || [])], ratings: [...(rows.ratings || [])], reviews: [...(rows.reviews || [])], likes: [...(rows.likes || [])] };
  const k = (r) => filmKey(r.Name, r.Year);
  // the export's spelling of each title, so a feed film is the same film however its title is written
  const spelled = new Map();
  for (const r of [...out.watched, ...out.diary, ...out.ratings]) if (!spelled.has(titleKey(r.Name, r.Year))) spelled.set(titleKey(r.Name, r.Year), r.Name);
  // An entry logged before the export's newest one is in the export already, perhaps with its date
  // changed since; adding it again would count that viewing twice.
  const exportedUpTo = out.diary.reduce((m, r) => (r.Date || "") > m ? r.Date : m, "");
  // what the export has, by the title key, so a differently written title still counts as the same film
  const t = (r) => titleKey(r.Name, r.Year);
  const inDiary = new Set(out.diary.map((r) => `${t(r)}|${r["Watched Date"] || r.Date}`));
  const watched = new Set(out.watched.map(t)), rated = new Set(out.ratings.map(t)), liked = new Set(out.likes.map(t));
  const reviewed = new Set(out.reviews.map((r) => `${t(r)}|${r["Watched Date"] || r.Date}`));
  const added = [];
  for (const x of [...feed.items].reverse().sort((a, b) => a.watched.localeCompare(b.watched))) {
    const title = spelled.get(titleKey(x.title, x.year)) || unescapeText(x.title);
    const base = { Name: title, Year: x.year ? String(x.year) : "" }, fk = k(base), tk = t(base);
    if (x.tmdb) KNOWN_IDS[fk] = x.tmdb;
    if (inDiary.has(`${tk}|${x.watched}`) || (x.logged && x.logged < exportedUpTo)) {
      // a review written since for a viewing the export already has: its words, once (5 Nov 2026: they waited for the
      // next export); the viewing itself isn't added again
      if (x.review && watched.has(tk) && !reviewed.has(`${tk}|${x.watched}`)) {
        out.reviews.push({ ...base, Date: x.logged || x.watched, "Watched Date": x.watched, Rating: x.rating ? String(x.rating) : "", Rewatch: x.rewatch ? "Yes" : "", Tags: "", Review: x.review, feed: true });
        reviewed.add(`${tk}|${x.watched}`);
      }
      continue;
    }
    inDiary.add(`${tk}|${x.watched}`);
    const entry = { ...base, Date: x.logged || x.watched, "Watched Date": x.watched, Rating: x.rating ? String(x.rating) : "", Rewatch: x.rewatch ? "Yes" : "", Tags: "" };
    out.diary.push(entry);
    if (!watched.has(tk)) { out.watched.push({ ...base, Date: x.logged || x.watched, "Letterboxd URI": "" }); watched.add(tk); }
    if (x.rating && !rated.has(tk)) { out.ratings.push({ ...base, Rating: String(x.rating) }); rated.add(tk); }
    // a film rated before and logged again with a rating: Letterboxd keeps one rating a film, the newest given (5 Nov
    // 2026: the export's older rating had stayed until the next export); the saved export itself isn't changed
    else if (x.rating) { const i = out.ratings.findIndex((r) => t(r) === tk); if (i >= 0) out.ratings[i] = { ...out.ratings[i], Rating: String(x.rating) }; }
    if (x.liked && !liked.has(tk)) { out.likes.push(base); liked.add(tk); }
    if (x.review && !reviewed.has(`${tk}|${x.watched}`)) { out.reviews.push({ ...entry, Review: x.review, feed: true }); reviewed.add(`${tk}|${x.watched}`); }
    added.push({ ...x, title });
  }
  if (Array.isArray(feed && feed.lists) && feed.lists.length) { const normUrl = (u) => String(u || "").toLowerCase().replace(/\/+$/, ""); const normName = (n) => String(n || "").toLowerCase().trim(); for (const L of feed.lists) { const lu = normUrl(L.url), ln = normName(L.name); const i = out.lists.findIndex((o) => (lu && normUrl(o.url) === lu) || (ln && normName(o.name) === ln)); if (i >= 0) { const old = out.lists[i]; out.lists[i] = { ...L, tags: old.tags || L.tags || "", date: L.date || old.date || "", desc: L.desc || old.desc || "" }; } else out.lists.push(L); } } return { rows: out, added };
}
// While the page stays open (a tab left open, or the installed app kept in the background), the feed is asked again
// when the page comes back into view after FEED_AGAIN, and every half hour while it's in view, so a film logged since
// shows without closing the app (5 Nov 2026; it was read only when the page started). Then its details are looked up.
const FEED_AGAIN = 10 * 60e3;
let FEED_ASKED = Date.now();
async function feedAgain() {
  if (typeof MY_LIB === "undefined" || !MY_LIB || document.visibilityState !== "visible" || Date.now() - FEED_ASKED < FEED_AGAIN) return;
  FEED_ASKED = Date.now();
  try { if (await refreshFeed() && !job.running) autoLookup(allFilmsLib()); } catch {}
}
addEventListener("visibilitychange", feedAgain);
setInterval(feedAgain, 30 * 60e3);
/* ---------- films logged on this site (asked 5 Nov 2026: "add an option to log films on the website itself") ----------
   Kept apart from the export (KEYS.logs, and the diary on the site's `logs` part, so every device has them), each
   { id, user, tmdb, title, year, poster, watched, logged, rating, liked, rewatch, review, at }, or once deleted
   { id, deleted: true, at }. They join the diary like the feed's entries, after them, unless the export or the feed
   already has that viewing: the same film (by TMDB id or title) watched within LOG_NEAR days (a week), logged on Letterboxd too,
   whose copy then counts. The saved export isn't changed, so a newer import keeps them; another account's export on
   this device doesn't take them. */
const LOG_NEAR = 7; // a week either way (the owner's call, 6 Nov 2026; it was a day)
let LOGS_ADDED = [], LOGS_DROPPED = [], RATES_APPLIED = new Map();
const logReviewHtml = (s) => String(s || "").trim().split(/\n{2,}/).filter(Boolean).map((p) => `<p>${esc(p).replace(/\n/g, "<br>")}</p>`).join("");
function withLogs(rows, logs) {
  const user = String((((rows && rows.profile) || [])[0] || {}).Username || "").toLowerCase();
  const live = (logs || []).filter((x) => x && !x.deleted && !x.kind && x.watched && x.title && (!x.user || !user || x.user.toLowerCase() === user));
  if (!rows || !live.length) return { rows, added: [], dropped: [] };
  const out = { ...rows, diary: [...(rows.diary || [])], watched: [...(rows.watched || [])], ratings: [...(rows.ratings || [])], reviews: [...(rows.reviews || [])], likes: [...(rows.likes || [])] };
  const t = (r) => titleKey(r.Name, r.Year), when = (r) => r["Watched Date"] || r.Date || "";
  // the film as the diary already names it: by its TMDB id (looked up, or the feed's), else by its title
  const byId = new Map(), byTitle = new Map();
  for (const r of [...out.watched, ...out.diary, ...out.ratings]) {
    if (!byTitle.has(t(r))) byTitle.set(t(r), r);
    const k = filmKey(r.Name, r.Year), m = META[k], id = Number((m && !m.miss && m.id) || KNOWN_IDS[k]);
    if (id && !byId.has(id)) byId.set(id, r);
  }
  // the viewings the export and the feed have, by film; the latest of each film; what's watched, liked, reviewed
  const seen = new Map(), latest = new Map();
  for (const r of out.diary) {
    const d = when(r), k = t(r);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(d)) continue;
    if (!seen.has(k)) seen.set(k, []);
    seen.get(k).push(dayIndex(d));
    if (d > (latest.get(k) || "")) latest.set(k, d);
  }
  const watched = new Set(out.watched.map(t)), liked = new Set(out.likes.map(t)), reviewed = new Set(out.reviews.map((r) => `${t(r)}|${when(r)}`));
  const added = [], dropped = [];
  for (const x of [...live].sort((a, b) => a.watched.localeCompare(b.watched) || String(a.at || "").localeCompare(String(b.at || "")))) {
    const known = (x.tmdb && byId.get(Number(x.tmdb))) || byTitle.get(titleKey(x.title, x.year));
    const base = known ? { Name: known.Name, Year: known.Year } : { Name: x.title, Year: x.year ? String(x.year) : "" };
    const tk = t(base), fk = filmKey(base.Name, base.Year), day = dayIndex(x.watched);
    if (x.tmdb && !KNOWN_IDS[fk]) KNOWN_IDS[fk] = Number(x.tmdb);
    if ((seen.get(tk) || []).some((d) => Math.abs(d - day) <= LOG_NEAR)) { dropped.push(x.id); continue; } // Letterboxd's copy counts
    const entry = { ...base, Date: x.logged || x.watched, "Watched Date": x.watched, Rating: x.rating ? String(x.rating) : "", Rewatch: x.rewatch ? "Yes" : "", Tags: "", Local: x.id };
    out.diary.push(entry);
    if (!watched.has(tk)) { out.watched.push({ ...base, Date: x.logged || x.watched, "Letterboxd URI": "" }); watched.add(tk); }
    // a rating given here is the film's rating when this is its latest viewing (one rating a film, as on Letterboxd)
    if (x.rating && x.watched >= (latest.get(tk) || "")) {
      const i = out.ratings.findIndex((r) => t(r) === tk);
      if (i >= 0) out.ratings[i] = { ...out.ratings[i], Rating: String(x.rating) }; else out.ratings.push({ ...base, Rating: String(x.rating) });
      latest.set(tk, x.watched);
    }
    if (x.liked && !liked.has(tk)) { out.likes.push(base); liked.add(tk); }
    if (x.review && String(x.review).trim() && !reviewed.has(`${tk}|${x.watched}`)) { out.reviews.push({ ...entry, Review: logReviewHtml(x.review), feed: true }); reviewed.add(`${tk}|${x.watched}`); }
    added.push(x);
  }
  return { rows: out, added, dropped };
}
/* A film's rating changed on this site (asked 7 Nov 2026: a rating changed on Letterboxd for a film watched in March
   didn't reach the site, as the feed carries only the latest ~50 entries and Letterboxd turns away automated readers
   of its other pages; so the owner sets it here too). Kept with the logs (KEYS.logs, the diary on the site's `logs`
   part, backups), one record a film, `{ id: "rt…", kind: "rate", user, k: titleKey, title, year, rating (null: no
   rating), day, at }`, merged by id like a log (the newer change wins; Undo leaves `{ id, deleted }`). Applied after the
   feed and the logs: the film's rating, and its latest viewing's where that carried the film's rating, as on
   Letterboxd. Letterboxd's word wins again when it's newer: an export made after the change, or a viewing logged after
   its day (through the feed or here). Nothing is added or counted: only a film already in the diary changes. */
const rateId = (k) => `rt${hash32(k).toString(36)}`;
function withRates(rows, logs) {
  const user = String((((rows && rows.profile) || [])[0] || {}).Username || "").toLowerCase();
  const live = (logs || []).filter((x) => x && x.kind === "rate" && !x.deleted && x.k && (!x.user || !user || x.user.toLowerCase() === user));
  const applied = new Map();
  if (!rows || !live.length) return { rows, applied };
  const out = { ...rows, diary: [...(rows.diary || [])], ratings: [...(rows.ratings || [])] };
  const t = (r) => titleKey(r.Name, r.Year), num = (v) => Number(v) || 0;
  const since = String(rows.exportedAt || "");
  for (const x of live) {
    if (since && String(x.at) <= since) continue; // an export made since has Letterboxd's word on it
    const day = x.day || String(x.at).slice(0, 10);
    const views = out.diary.map((r, i) => [r, i]).filter(([r]) => t(r) === x.k);
    const ri = out.ratings.findIndex((r) => t(r) === x.k);
    if (!views.length && ri < 0 && !(rows.watched || []).some((r) => t(r) === x.k)) continue; // not a film of this diary
    if (views.some(([r]) => (r.Date || "") > day)) continue; // a viewing logged since gave the film its rating then
    const was = ri >= 0 ? num(out.ratings[ri].Rating) : 0, base = ri >= 0 ? out.ratings[ri] : views.length ? views[0][0] : { Name: x.title, Year: x.year ? String(x.year) : "" };
    if (x.rating) { const row = { Name: base.Name, Year: base.Year, Rating: String(x.rating) }; if (ri >= 0) out.ratings[ri] = { ...out.ratings[ri], Rating: String(x.rating) }; else out.ratings.push(row); }
    else if (ri >= 0) out.ratings.splice(ri, 1);
    // the latest viewing carried the film's rating: it takes the new one too
    const last = views.sort(([a], [b]) => ((a["Watched Date"] || a.Date || "") + (a.Date || "")).localeCompare((b["Watched Date"] || b.Date || "") + (b.Date || ""))).pop();
    if (last && num(last[0].Rating) === was) out.diary[last[1]] = { ...last[0], Rating: x.rating ? String(x.rating) : "" };
    applied.set(x.k, { x, was });
  }
  return { rows: out, applied };
}
// Logs from elsewhere (the site, a backup) as they may be kept: nothing but these fields, of these kinds.
function safeLogs(list) {
  const day = (s) => /^\d{4}-\d{2}-\d{2}$/.test(s || "") ? s : "", str = (s, n) => typeof s === "string" ? s.slice(0, n) : "";
  return (Array.isArray(list) ? list : []).filter((x) => x && typeof x.id === "string" && /^[\w-]{4,40}$/.test(x.id)).slice(0, 20000).map((x) => x.deleted
    ? { id: x.id, deleted: true, at: str(x.at, 30) }
    : x.kind === "rate" ? { id: x.id, kind: "rate", user: str(x.user, 60), k: str(x.k, 400), title: str(x.title, 300).trim(), year: Number(x.year) > 1800 ? Math.floor(Number(x.year)) : null,
      rating: [0.5, 1, 1.5, 2, 2.5, 3, 3.5, 4, 4.5, 5].includes(Number(x.rating)) ? Number(x.rating) : null, day: day(x.day), at: str(x.at, 30) }
    : x.kind === "theatre" ? { id: x.id, kind: "theatre", user: str(x.user, 60), k: str(x.k, 400), added: !!x.added, hidden: !!x.hidden, title: str(x.title, 300).trim(), year: Number(x.year) > 1800 ? Math.floor(Number(x.year)) : null, date: str(x.date, 60).trim(), venue: str(x.venue, 120).trim(), people: str(x.people, 300).trim(), showtime: str(x.showtime, 60).trim(), price: str(x.price, 60).trim(), doubleBill: !!x.doubleBill, imax: !!x.imax, rerelease: !!x.rerelease, note: str(x.note, 2000).trim(), at: str(x.at, 30) } : x.kind === "theatre-desc" ? { id: x.id, kind: "theatre-desc", user: str(x.user, 60), text: str(x.text, 4000), at: str(x.at, 30) }
     : { id: x.id, user: str(x.user, 60), tmdb: Number(x.tmdb) > 0 ? Math.floor(Number(x.tmdb)) : null, title: str(x.title, 300).trim(), year: Number(x.year) > 1800 ? Math.floor(Number(x.year)) : null,
      poster: /^\/[\w.-]{1,80}$/.test(x.poster || "") ? x.poster : "", watched: day(x.watched), logged: day(x.logged),
      rating: [0.5, 1, 1.5, 2, 2.5, 3, 3.5, 4, 4.5, 5].includes(Number(x.rating)) ? Number(x.rating) : null, liked: !!x.liked, rewatch: !!x.rewatch, review: str(x.review, 20000), at: str(x.at, 30) })
    .filter((x) => x.deleted || (x.kind === "rate" ? x.k && x.at: x.kind === "theatre" ? (x.k || x.title) && x.at : x.kind === "theatre-desc" ? x.at  : x.title && x.watched));
}
// Two devices' logs: each log once, the newer edit (or deletion) of it kept, in the order of their ids, so two devices
// with the same logs hold the same list (else each would think the other's differs and send it again).
const mergeLogs = (a, b) => { const by = new Map((a || []).map((x) => [x.id, x])); for (const x of b || []) { const had = by.get(x.id); if (!had || String(x.at || "") > String(had.at || "")) by.set(x.id, x); }
  return [...by.values()].sort((x, y) => (x.id < y.id ? -1 : x.id > y.id ? 1 : 0)); };
// Builds your library from the saved export and whatever the feed and this site's logs add.
function myLibrary() {
  const saved = store.get(KEYS.rows, null);
  if (!saved) return null;
  const user = ((saved.profile || [])[0] || {}).Username || "";
  const fit = FEED && user && FEED.user.toLowerCase() === user.toLowerCase();
  const { rows, added } = withFeed(saved, fit ? FEED : null);
  FEED_ADDED = added;
  const L = withLogs(rows, store.get(KEYS.logs, []));
  LOGS_ADDED = L.added; LOGS_DROPPED = L.dropped;
  const R = withRates(L.rows, store.get(KEYS.logs, []));
  RATES_APPLIED = R.applied;
  return buildLibrary(R.rows);
}
// The feed's line in the Cast & crew box, or how to switch it on.
function feedBlock(lib, phone) {
  if (IN_VIEWER || !lib || state.mode !== "mine") return "";
  const title = phone ? `<p class="title" style="margin-top:6px">Daily diary updates</p>` : `<h3 class="sub-h">Daily diary updates</h3>`;
  const user = lib.profile.username;
  if (FEED && user && FEED.user.toLowerCase() === user.toLowerCase()) {
    const newest = FEED.items[0];
    const es = lib.entries.filter((e) => FEED_ADDED.some((x) => filmKey(x.title, x.year) === e.film.key && x.watched === e.date));
    return title + `<p class="status">Your Letterboxd feed is read once a day.${newest ? ` Newest entry: ${esc(newest.title)}, ${fmtDate(newest.watched)}.` : ""}
      ${es.length ? `${dlink(D.entries("From your Letterboxd feed", `${entriesSub(es)} logged since your export`, es), plural(es.length, "diary entry", "diary entries"))} came from it since your export.` : "Your export already has everything in it."}</p>`;
  }
  // switching it on means changing this site's repository: only for the device of the site's owner (it has their GitHub key)
  if (!user || !SITE_REPO || !SITEPUB || !siteSameUser()) return "";
  return title + `<p class="status">New diary entries can show up here each day without a fresh export. Add <b>${esc(user)}</b> on a line of its own to
    <a href="${SITE_REPO}/edit/main/feed-users.txt" target="_blank" rel="noopener">feed-users.txt</a> in your GitHub repository and commit it.
    Your diary must be public on Letterboxd; the entries are then also public on this site.</p>`;
}

// Settings: where this device gets posters and photos (TMDB, or the relay where TMDB can't be reached; see 05-core).
function picturesBlock(phone) {
  if (IN_VIEWER) return "";
  const title = phone ? `<p class="title" style="margin-top:6px">Posters and photos</p>` : `<h3 class="sub-h">Posters and photos</h3>`;
  return title + `<p class="status" data-img-status>${imgStatusHtml()}</p>`;
}

/* ---------- backups: the same diary on another device ---------- */
function backupData(withKeys) {
  const b = { app: "credits-roll", v: 1, at: new Date().toISOString(), rows: store.get(KEYS.rows, null), meta: META, photos: PHOTOS, lbx: LBX, facts: FACTS, friends: store.get(KEYS.friends, []), logs: store.get(KEYS.logs, []), lmeta: LMETA() };
  if (withKeys) b.keys = { tmdb: store.get(KEYS.tmdb, ""), omdb: store.get(KEYS.omdb, ""), apify: store.get(KEYS.apify, "") };
  return b;
}
function downloadBackup(withKeys) {
  const blob = new Blob([JSON.stringify(backupData(withKeys))], { type: "application/json" });
  const a = Object.assign(document.createElement("a"), { href: URL.createObjectURL(blob), download: `credits-roll-backup-${new Date().toISOString().slice(0, 10)}.json` });
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
const isBackupFile = (files) => files.length === 1 && /\.json$/i.test(files[0].name);
// Restores a backup made on another device: its export replaces this one; details and averages are added.
async function restoreBackup(file) {
  let b;
  try { b = JSON.parse(await file.text()); } catch { throw new Error("That file isn't a Credits Roll backup."); }
  if (!b || b.app !== "credits-roll" || !b.rows) throw new Error("That file isn't a Credits Roll backup.");
  store.set(KEYS.rows, b.rows);
  META = { ...META, ...safeMetaMap(b.meta) }; PHOTOS = { ...PHOTOS, ...safePhotos(b.photos) }; LBX = { ...LBX, ...safeLbx(b.lbx) }; FACTS = { ...FACTS, ...safeFacts(b.facts) };
  saveMeta(); store.set(KEYS.lbx, LBX); store.set(KEYS.facts, FACTS);
  if (Array.isArray(b.friends) && b.friends.length) { store.set(KEYS.friends, safeFriends(b.friends)); loadFriends(); }
  if (Array.isArray(b.logs) && b.logs.length) store.set(KEYS.logs, mergeLogs(store.get(KEYS.logs, []), safeLogs(b.logs))); // films logged on the site
  if (b.lmeta && typeof b.lmeta === "object") { LIST_META = mergeMeta(LMETA(), safeMetaMap(b.lmeta)); store.set(KEYS.lmeta, LIST_META); } // films only on your lists
  for (const k of ["tmdb", "omdb", "apify"]) if (typeof (b.keys || {})[k] === "string" && b.keys[k]) store.set(KEYS[k], b.keys[k]); // only the keys, nothing else
  await store.flush();
  return `Restored the backup from ${fmtDate(String(b.at || "").slice(0, 10))}${b.keys ? ", keys included" : ""}.`;
}

/* ---------- search ---------- */
let SEARCH_INDEX = null;
function searchIndex(lib) {
  if (SEARCH_INDEX && SEARCH_INDEX.lib === lib && SEARCH_INDEX.n === Object.keys(META).length) return SEARCH_INDEX;
  const people = new Map(), cats = new Map();
  const ROLE = { d: "Director", c: "Actor", v: "Voice actor", w: "Writer", p: "Cinematographer", m: "Composer" };
  for (const f of lib.films) {
    const m = metaOf(f);
    if (!m) continue;
    for (const role of ["d", "c", "v", "w", "p", "m"]) for (const name of roleNames(m, role)) {
      const k = personKey(name);
      let p = people.get(k);
      if (!p) { p = { key: k, name, films: new Set(), roles: new Map(), k }; people.set(k, p); }
      p.films.add(f); p.roles.set(role, (p.roles.get(role) || 0) + 1);
    }
    for (const [field, vals] of [["g", m.g], ["k", m.k], ["l", m.l ? [m.l] : []]]) for (const v of new Set(vals)) {
      let c = cats.get(v);
      if (!c) { c = { name: v, field, films: [], k: personKey(v) }; cats.set(v, c); }
      c.films.push(f);
    }
  }
  SEARCH_INDEX = { lib, n: Object.keys(META).length, films: lib.films.map((f) => ({ f, k: personKey(f.name) })),
    people: [...people.values()].map((p) => ({ ...p, films: [...p.films], role: [...p.roles].sort((a, b) => b[1] - a[1])[0][0], roleName: ROLE })), cats: [...cats.values()] };
  return SEARCH_INDEX;
}
function searchResultsHtml(d) {
  const lib = state.lib, q = personKey(d.q || "");
  if (!q) return `<p class="dr-s search-hint">Type a film's title, or the name of a director, actor, writer, genre, country or language.</p>`;
  const score = (k) => k === q ? 4 : k.startsWith(q) ? 3 : (" " + k).includes(" " + q) ? 2 : k.includes(q) ? 1 : 0;
  const I = searchIndex(lib);
  const films = I.films.map((x) => ({ f: x.f, s: score(x.k) })).filter((x) => x.s).sort((a, b) => b.s - a.s || b.f.entries.length - a.f.entries.length || (b.f.rating || 0) - (a.f.rating || 0)).slice(0, 12).map((x) => x.f);
  const people = I.people.map((p) => ({ p, s: score(p.k) })).filter((x) => x.s).sort((a, b) => b.s - a.s || b.p.films.length - a.p.films.length).slice(0, 8).map((x) => x.p);
  const cats = I.cats.map((c) => ({ c, s: score(c.k) })).filter((x) => x.s).sort((a, b) => b.s - a.s || b.c.films.length - a.c.films.length).slice(0, 5).map((x) => x.c);
  if (!films.length && !people.length && !cats.length) return `<div class="empty">Nothing in your diary matches “${esc(d.q)}”.</div>`;
  const group = (title, html) => html ? `<section class="drill-group"><h4><span>${title}</span></h4>${html}</section>` : "";
  return group("Films", films.map((f) => filmRowHtml(f, {})).join("")) +
    group("People", people.map((p) => { const ratings = p.films.filter((f) => f.rating).map((f) => f.rating);
      const person = { key: p.key, name: p.name, films: p.films, ratings, count: p.films.length, avg: avg(ratings) };
      return nameRowHtml({ ...person, note: `${p.roleName[p.role]} · ${personSub(person)}`, to: { ...DR.person(person), role: p.role } }, {}); }).join("")) +
    group("Genres and places", cats.map((c) => nameRowHtml({ name: c.name, films: c.films, note: `${{ g: "Genre", k: "Country", l: "Language" }[c.field]} · ${filmsSub(c.films)}` }, {})).join(""));
}
const searchBodyHtml = (d) => `<div class="search-box"><label class="sr-only" for="search-q">Search your diary</label>
  <input id="search-q" type="search" autocomplete="off" spellcheck="false" placeholder="Films, people, genres…" value="${esc(d.q || "")}"><button class="search-clear" id="search-clear" type="button" aria-label="Clear search"${d.q ? "" : " hidden"}>×</button></div>
  <div id="search-results">${searchResultsHtml(d)}</div>`;

/* ---------- on this day ---------- */
// Films watched on today's date in earlier years, or within three days of it when there are none.
function onThisDay(lib, now = new Date()) {
  const y = now.getFullYear(), iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  const today = iso(now), md = today.slice(5);
  const past = lib.entries.filter((e) => +e.date.slice(0, 4) < y);
  let es = past.filter((e) => e.date.slice(5) === md), week = false;
  if (!es.length) {
    week = true;
    es = past.filter((e) => { const same = `${y}${e.date.slice(4)}`; return /^\d{4}-\d{2}-\d{2}$/.test(same) && Math.abs(dayIndex(same) - dayIndex(today)) <= 3; });
  }
  es = es.sort((a, b) => b.date.localeCompare(a.date));
  const when = `${now.getDate()} ${MONTHS_LONG[now.getMonth()]}`;
  return { entries: es, week, title: week ? "This week in past years" : `On ${when}`,
    sub: week ? `Films you watched within three days of ${when} in earlier years` : `Films you watched on ${when} in earlier years`,
    to: es.length ? D.entries(week ? "This week in past years" : `On ${when}`, entriesSub(es), es) : null };
}

/* ---------- watch next: your watchlist, ranked by how much you'd likely enjoy each film ----------
   Starts from your average rating, then moves it by how you rate the film's director, its leads and its
   genres (small samples count for less), and by its crowd score as far as your ratings follow the crowd. */
function watchNext(lib) {
  const rated = lib.films.filter((f) => f.rating);
  if (!lib.watchlistFilms.length || rated.length < 5) return null;
  const base = avg(rated.map((f) => f.rating));
  const dirs = new Map(), cast = new Map(), genres = new Map();
  const add = (map, k, name, r) => { let x = map.get(k); if (!x) map.set(k, x = { name, n: 0, sum: 0 }); x.n++; x.sum += r; };
  for (const f of rated) {
    const m = metaOf(f); if (!m) continue;
    new Set(roleNames(m, "d")).forEach((n) => add(dirs, personKey(n), n, f.rating)); new Set(castOf(m).slice(0, 6)).forEach((n) => add(cast, personKey(n), n, f.rating)); new Set(m.g).forEach((g) => add(genres, g, g, f.rating));
  }
  const lean = (x, k) => x ? (x.sum - x.n * base) / (x.n + k) : 0; // pulled towards your average when there are few films
  const crowdOf = (f, m) => { const lb = LBX[f.key]; return lb && lb.r ? lb.r : m && m.ir && (m.iv || 0) >= 100 ? m.ir / 2 : m && m.va && (m.vc || 0) >= 25 ? m.va / 2 : null; };
  const pairs = rated.map((f) => ({ you: f.rating, c: crowdOf(f, metaOf(f)) })).filter((x) => x.c);
  const follow = pairs.length >= 10 ? Math.max(0, pearson(pairs.map((x) => x.you), pairs.map((x) => x.c)) || 0) : 0.3;
  const crowdMean = pairs.length ? avg(pairs.map((x) => x.c)) : null;
  const picks = lib.watchlistFilms.map((w) => {
    const m = metaOf(w), parts = [];
    if (m) {
      const ds = roleNames(m, "d").map((n) => ({ n, x: dirs.get(personKey(n)) })).filter((d) => d.x);
      if (ds.length) { const v = avg(ds.map((d) => lean(d.x, 2))); parts.push({ v, why: `You rate ${ds[0].n}'s films ${(ds[0].x.sum / ds[0].x.n).toFixed(1)}★ on average (${plural(ds[0].x.n, "film")})` }); }
      const cs = castOf(m).slice(0, 4).map((n) => ({ n, x: cast.get(personKey(n)) })).filter((c) => c.x && c.x.n >= 2);
      if (cs.length) { const best = cs.sort((a, b) => b.x.n - a.x.n)[0]; parts.push({ v: avg(cs.map((c) => lean(c.x, 3))) * 0.6, why: `${best.n} is in ${plural(best.x.n, "film")} you've rated, ${(best.x.sum / best.x.n).toFixed(1)}★ on average` }); }
      const gs = m.g.map((g) => genres.get(g)).filter(Boolean);
      if (gs.length) { const v = avg(gs.map((g) => lean(g, 5))) * 0.8, top = [...gs].sort((a, b) => Math.abs(lean(b, 5)) - Math.abs(lean(a, 5)))[0];
        parts.push({ v, why: `You rate ${top.name} ${(top.sum / top.n).toFixed(1)}★ on average` }); }
      const c = crowdOf(w, m);
      if (c && crowdMean) parts.push({ v: (c - crowdMean) * follow * 0.8, why: `${LBX[w.key] && LBX[w.key].r ? "Letterboxd members" : m.ir ? "IMDb users" : "TMDB users"} give it ${(c).toFixed(1)}★ out of 5` });
    }
    const pred = Math.max(0.5, Math.min(5, base + parts.reduce((s, p) => s + p.v, 0)));
    const why = parts.filter((p) => Math.abs(p.v) >= 0.05).sort((a, b) => Math.abs(b.v) - Math.abs(a.v)).slice(0, 2).map((p) => p.why);
    return { f: w, m, pred, why, known: !!m, runtime: m && m.r };
  }).sort((a, b) => b.known - a.known || b.pred - a.pred);
  return { base, picks, missing: picks.filter((p) => !p.known).length };
}
const WN_LENGTHS = [["any", "Any length"], ["100", "Under 1¾ hours"], ["130", "Under 2¼ hours"], ["long", "Long ones"]];
const wnFits = (p, len) => len === "any" || (p.runtime ? (len === "long" ? p.runtime >= 140 : p.runtime <= +len) : false);
const wnDrill = (list, title) => { const by = new Map(list.map((p) => [p.f, p]));
  return D.films(title, `${plural(list.length, "film")} from your watchlist, the likeliest favourites first`, list.map((p) => p.f), { sort: "given", ratingOf: (f) => Math.round(by.get(f).pred * 2) / 2,
    note: (f) => { const p = by.get(f); return p.known ? `About ${p.pred.toFixed(1)}★ for you${p.runtime ? ` · ${p.runtime} min` : ""}${p.why[0] ? ` · ${p.why[0]}` : ""}` : "No details yet"; } }); };

/* ---------- filmographies: how much of a director's or actor's work you've seen ---------- */
// The role a person mostly has in your diary: directing, acting, writing, camera or music.
function roleIn(lib, name) {
  const k = personKey(name), n = { d: 0, c: 0, v: 0, w: 0, p: 0, m: 0 };
  for (const f of lib.films) { const m = metaOf(f); if (!m) continue; for (const r of Object.keys(n)) if (roleNames(m, r).some((x) => personKey(x) === k)) n[r]++; }
  return Object.keys(n).sort((a, b) => n[b] - n[a] || (a === "d" ? -1 : 0))[0];
}
const filmoBusy = new Set();
async function filmography(name, role) {
  const ck = `${personKey(name)}|${role}`, cache = store.get(KEYS.filmo, {}), c = cache[ck];
  if (c && Date.now() - c.at < 30 * 864e5) return c;
  const key = tmdbKey(), known = personIdOf(name);
  const s = known ? null : await tmdbGet("/search/person", { query: name, include_adult: "false" }, key);
  const dept = { d: "Directing", c: "Acting", v: "Acting", w: "Writing", p: "Camera", m: "Sound" }[role];
  const person = known ? { id: known } : ((s && s.results) || []).filter((p) => personKey(p.name) === personKey(name))
    .sort((a, b) => (b.known_for_department === dept) - (a.known_for_department === dept) || (b.popularity || 0) - (a.popularity || 0))[0];
  let out = { at: Date.now(), none: true };
  if (person) {
    const cr = await tmdbGet(`/person/${person.id}/movie_credits`, {}, key);
    const jobs = { d: ["Director"], w: ["Screenplay", "Writer", "Story"], p: ["Director of Photography"], m: ["Original Music Composer", "Music"] }[role];
    const today = new Date().toISOString().slice(0, 10);
    const list = role === "c" || role === "v" ? ((cr && cr.cast) || []).filter((x) => !roleSkip(x.character) && !BACKGROUND_VOICES.test(x.character || "") && VOICE.test(x.character || "") === (role === "v") && !SELF_ROLE.test(x.character || ""))
      : ((cr && cr.crew) || []).filter((x) => jobs.includes(x.job));
    const seen = new Set(), credits = [];
    for (const x of list.sort((a, b) => (b.release_date || "").localeCompare(a.release_date || ""))) {
      if (seen.has(x.id) || x.video || !x.release_date || x.release_date > today || (x.vote_count || 0) < (role === "c" ? 10 : 3)) continue;
      seen.add(x.id); credits.push({ id: x.id, title: x.title, year: +x.release_date.slice(0, 4) });
    }
    out = { at: Date.now(), id: person.id, credits };
  }
  cache[ck] = out; store.set(KEYS.filmo, cache);
  return out;
}
const filmoPlaceholder = (d) => {
  if (IN_VIEWER || state.mode !== "mine" || !tmdbKey() || !d.person || !d.person.name || (d.lib && d.lib !== MY_LIB)) return "";
  return `<div class="filmo" data-filmo="${esc(d.person.name)}" data-role="${d.role || roleIn(MY_LIB, d.person.name)}"><p class="dr-s">Checking TMDB for the full filmography…</p></div>`;
};
// Fills in any filmography placeholders on screen, once TMDB answers.
function fillFilmo(root) {
  for (const el of (root || document).querySelectorAll(".filmo[data-filmo]:not([data-busy])")) {
    el.dataset.busy = "1";
    const name = el.dataset.filmo, role = el.dataset.role;
    filmography(name, role).then((c) => {
      if (!el.isConnected) return;
      if (c.none || !c.credits || !c.credits.length) { el.innerHTML = `<p class="dr-s">TMDB has no filmography to compare with.</p>`; return; }
      const lib = MY_LIB, ids = new Map(), byTitle = new Map();
      for (const f of lib.films) { const m = META[f.key]; if (m && m.id) ids.set(m.id, f); byTitle.set(`${personKey(f.name)}|${f.year}`, f); }
      const seen = (x) => ids.get(x.id) || byTitle.get(`${personKey(x.title)}|${x.year}`) || byTitle.get(`${personKey(x.title)}|${x.year - 1}`) || byTitle.get(`${personKey(x.title)}|${x.year + 1}`);
      const have = c.credits.filter(seen), left = c.credits.filter((x) => !seen(x));
      const wl = new Set(lib.watchlistFilms.map((w) => `${personKey(w.name)}|${w.year}`));
      const roleWord = { d: "directed", c: "acted in", v: "voiced", w: "written", p: "shot", m: "scored" }[role];
      const pct = Math.round(have.length / c.credits.length * 100);
      el.innerHTML = `<div class="filmo-head"><span><b>Seen ${fmtN(have.length)} of ${fmtN(c.credits.length)}</b> films ${esc(name)} has ${roleWord}</span><span class="num">${pct}%</span></div>
        <div class="filmo-bar" aria-hidden="true"><i style="width:${pct}%"></i></div>
        ${left.length ? `<details class="filmo-left"><summary>${plural(left.length, "film")} you haven't seen</summary>${left.map((x) => `<div class="drill-row plain"><span class="dr-main"><span class="dr-t">${esc(x.title)} <span class="dr-y">${x.year}</span></span>${wl.has(`${personKey(x.title)}|${x.year}`) ? `<span class="dr-s">On your watchlist</span>` : ""}</span>
          <a class="dr-r" href="https://www.themoviedb.org/movie/${Number(x.id) || ""}" target="_blank" rel="noopener">TMDB ↗</a></div>`).join("")}</details>` : `<p class="dr-s">You've seen every one.</p>`}`;
    }).catch(() => { if (el.isConnected) el.innerHTML = `<p class="dr-s">Couldn't reach TMDB for the filmography.</p>`; });
  }
}
/* ---------- the film data check: release year, countries and language on Letterboxd, TMDB and IMDb ----------
   Letterboxd's export gives each film's title and year; Letterboxd takes countries and languages from TMDB,
   so for those the check sets TMDB against IMDb (from OMDb). What's worth a look comes first: a TMDB film dated
   years away from Letterboxd's (maybe the wrong film), countries or a language with nothing in common, and films
   with no match. Differences that aren't errors are listed apart: a release a year or two apart, IMDb's year
   (OMDb gives the year of the US release), IMDb listing more co-producing countries or another language first. */
const LANG_SAME = { "norwegian bokmal": "norwegian", "norwegian bokmål": "norwegian", filipino: "tagalog", farsi: "persian", chinese: "mandarin", none: "no language" };
const langKey = (l) => { const t = String(l || "").trim().toLowerCase().replace(/-/g, " "); return LANG_SAME[t] || t; };
const CHECK_GROUPS = [
  ["look", "Worth a look"], ["nomatch", "No TMDB match"], ["fixed", "Corrected by hand"],
  ["yearSmall", "Release year a year or two apart"], ["imdbYear", "IMDb's year is the US release"],
  ["countryPart", "IMDb lists more or fewer countries"], ["langPart", "IMDb lists another language first"],
];
const CHECK_SMALL = new Set(["yearSmall", "imdbYear", "countryPart", "langPart"]);
function dataCheck(lib) {
  const out = { films: 0, noImdb: 0, notOnImdb: 0 };
  for (const [k] of CHECK_GROUPS) out[k] = [];
  const row = (f, note, sort = 0) => ({ name: `${f.name}${f.year ? ` (${f.year})` : ""}`, note, value: "", sort, to: D.film(f) });
  const list = (a) => a.length ? a.map((x) => x === "None" ? "none (silent)" : x).join(", ") : "none listed";
  for (const f of lib.films) {
    const m = META[f.key];
    if (!m || m.miss || m.src !== "tmdb") { out.nomatch.push(row(f, "TMDB has no film by this title and year. Fix it from its card: Wrong film?")); continue; }
    out.films++;
    if (m.inf) out.notOnImdb++; else if (!m.ik) out.noImdb++;
    if (m.why) out.fixed.push(row(f, `Corrected: ${m.why}`));
    // a match by hand, from the feed or checked by hand is the right film whatever its year
    const sure = m.pin || fromKnownId(f, m);
    const wrong = m.y && f.year && Math.abs(m.y - f.year) > 2 && !sure;
    if (wrong) out.look.push(row(f, `Letterboxd ${f.year} · TMDB ${m.y}: maybe matched to the wrong film`, 100 + Math.abs(m.y - f.year)));
    else if (m.y && f.year && m.y !== f.year) out.yearSmall.push(row(f, `Letterboxd ${f.year} · TMDB ${m.y}${sure ? " (checked: the right film)" : ""}`, Math.abs(m.y - f.year)));
    if (!wrong && m.iy && f.year && m.iy !== f.year) out.imdbYear.push(row(f, `Letterboxd ${f.year} · IMDb ${m.iy}`, Math.abs(m.iy - f.year)));
    if (m.ik && m.ik.length && m.k.length) {
      const a = new Set(m.k.map((c) => c.toLowerCase())), b = new Set(m.ik.map((c) => c.toLowerCase()));
      const shared = [...a].filter((c) => b.has(c)).length;
      if (!shared) out.look.push(row(f, `Countries: TMDB ${list(m.k)} · IMDb ${list(m.ik)}`, 50));
      else if (shared !== a.size || shared !== b.size) out.countryPart.push(row(f, `TMDB ${list(m.k)} · IMDb ${list(m.ik)}`));
    }
    if (m.il && m.il.length && m.l) {
      const t = langKey(m.l), i = m.il.map(langKey);
      if (!i.includes(t)) out.look.push(row(f, `Language: TMDB ${m.l} · IMDb ${list(m.il)}`, 50));
      else if (i[0] !== t) out.langPart.push(row(f, `TMDB ${m.l} · IMDb ${list(m.il)}`));
    }
  }
  for (const [k] of CHECK_GROUPS) out[k].sort((a, b) => b.sort - a.sort || a.name.localeCompare(b.name));
  out.groups = CHECK_GROUPS.map(([k, title]) => ({ k, title, small: CHECK_SMALL.has(k), items: out[k] }));
  out.total = out.look.length + out.nomatch.length;
  out.small = out.groups.filter((g) => g.small).reduce((n, g) => n + g.items.length, 0);
  return out;
}
const checkPending = (C) => [C.noImdb ? `IMDb details are still to come for ${plural(C.noImdb, "film")} (OMDb's free key allows 1,000 a day; they fill in by themselves)` : "",
  C.notOnImdb ? `${plural(C.notOnImdb, "film")} ${C.notOnImdb === 1 ? "isn't" : "aren't"} on IMDb by the id TMDB gives` : ""].filter(Boolean);
function dataCheckDrill(C) {
  return D.groups("Film data check", `${plural(C.total, "film")} worth a look, ${plural(C.small, "small difference")}`,
    C.groups.filter((g) => g.items.length).map((g) => D.names(g.small ? `${g.title} (not an error)` : g.title, plural(g.items.length, "film"), g.items)), { empty: "Every film agrees." });
}
// The list as plain text, for pasting into a message: what's worth a look in full, small differences counted.
function dataCheckText(lib) {
  const C = dataCheck(lib);
  const parts = [`Film data check: ${plural(C.total, "film")} worth a look in ${plural(C.films + C.nomatch.length, "film")} (Letterboxd, TMDB, IMDb)`, ...checkPending(C).map((x) => `(${x}.)`)];
  for (const g of C.groups) if (g.items.length && !g.small) parts.push("", `${g.title} (${g.items.length})`, ...g.items.map((x) => `- ${x.name}: ${x.note}`));
  const small = C.groups.filter((g) => g.small && g.items.length);
  if (small.length) parts.push("", "Small differences, not errors:", ...small.map((g) => `- ${g.title}: ${plural(g.items.length, "film")}`));
  return parts.join("\n");
}
function dataCheckBlock(lib, phone) {
  if (IN_VIEWER || !lib || state.mode !== "mine") return "";
  const title = phone ? `<p class="title" style="margin-top:6px">Check film data</p>` : `<h3 class="sub-h">Check film data</h3>`;
  const C = dataCheck(lib);
  if (!C.films) return title + `<p class="status">Compares each film's release year, countries and language on Letterboxd, TMDB and IMDb, once your films have TMDB details.</p>`;
  const why = `Compares each film's release year, countries and language on Letterboxd, TMDB and IMDb. Letterboxd takes countries and languages from TMDB, so those are TMDB against IMDb${omdbKey() ? "" : "; add an OMDb key above to bring IMDb in"}.`;
  const drillTo = dataCheckDrill(C);
  const found = (C.total ? `${dlink(drillTo, plural(C.total, "film"))} worth a look` : `Nothing that looks wrong`) + ` in ${plural(C.films + C.nomatch.length, "film")}` +
    (C.fixed.length ? `, ${plural(C.fixed.length, "film")} corrected by hand` : "") + (C.small ? `, and ${dlink(drillTo, plural(C.small, "small difference"))} that ${C.small === 1 ? "isn't an error" : "aren't errors"}` : "") + ".";
  const pending = checkPending(C);
  const btns = C.total || C.small ? (phone ? `<button class="btn green block" type="button" ${dl(drillTo)}>Show the list</button><button class="btn block" type="button" data-copycheck>Copy the list</button>`
    : `<div class="lookup-row"><button class="btn primary" type="button" ${dl(drillTo)}>Show the list</button><button class="btn" type="button" data-copycheck>Copy the list</button></div>`) : "";
  return title + `<p class="status">${why}</p><p class="status">${found}${pending.length ? ` ${esc(pending.join("; "))}.` : ""}</p>` + btns;
}
// Copies the list, and says so on the button.
async function copyDataCheck(btn) {
  const text = dataCheckText(MY_LIB);
  try { await navigator.clipboard.writeText(text); btn.textContent = "Copied. Paste it into a message"; }
  catch {
    const area = Object.assign(document.createElement("textarea"), { value: text, readOnly: true, className: "key copy-area" });
    area.style.cssText = "width:100%;min-height:200px;margin-top:8px";
    btn.after(area); area.focus(); area.select();
    btn.textContent = "Select all and copy";
  }
}

/* ---------- iPhone and iPad: keep the diary by adding the site to the Home Screen ----------
   Safari clears what a website saved when it isn't opened for about a week; an app on the Home Screen keeps it. */
const IOS_TIP = "cr-ios-tip";
const iosTipDue = () => !IN_VIEWER && !!MY_LIB && !ls.get(IOS_TIP, false) && /^https?:$/.test(location.protocol)
  && (/iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1))
  && !(navigator.standalone || matchMedia("(display-mode: standalone)").matches);
const IOS_TIP_TEXT = "Keep your diary on this device: tap Share, then Add to Home Screen. Safari clears a website's saved data when it isn't opened for about a week; the Home Screen app keeps it.";
document.addEventListener("click", (e) => { if (e.target.closest("[data-iostip]")) { ls.set(IOS_TIP, true); render(); } });
</script>
