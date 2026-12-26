// Reads a Letterboxd member's public RSS feed (their latest diary entries) and adds them to
// docs/feed/<username>.json, which the site merges into that member's imported diary.
// The feed only shows about 50 recent entries, so each run keeps what earlier runs collected.
// Usage: node scripts/feed.mjs [<username> ...]   (with no names, the ones in feed-users.txt)
import { mkdir, readFile, writeFile } from "node:fs/promises";

const KEEP = 1000; // entries kept per member, newest first
const tag = (xml, name) => {
  const m = xml.match(new RegExp(`<${name}(?:\\s[^>]*)?>([\\s\\S]*?)</${name}>`));
  return m ? m[1].trim().replace(/^<!\[CDATA\[([\s\S]*)\]\]>$/, "$1").trim() : "";
};
// Letterboxd writes some characters as codes: &amp;, and &#039; for an apostrophe.
const decode = (s) => s.replace(/&(?:#(\d+)|#x([\da-f]+)|(amp|lt|gt|quot|apos|nbsp));/gi, (m, dec, hex, name) =>
  dec ? String.fromCodePoint(+dec) : hex ? String.fromCodePoint(parseInt(hex, 16)) : { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " " }[name.toLowerCase()]);

const HTML_HEADERS = {
  "User-Agent": "Mozilla/5.0 (compatible; CreditsRollFeed/1.0; +https://github.com/sjnift/bogie1946)",
  Accept: "text/html,application/xhtml+xml",
};
const stripTags = (s) => decode((s || "").replace(/<[^>]+>/g, " ")).replace(/\s+/g, " ").trim();

// The description holds the poster, then the review, or just "Watched on <date>." when there is none.
function reviewOf(html) {
  const paras = (html.match(/<p>[\s\S]*?<\/p>/g) || [])
    .filter((p) => !/^<p>\s*<img\b/.test(p) && !/^<p>\s*Watched on [^<]*\.\s*<\/p>$/.test(p) && !/^<p>\s*<em>This review may contain spoilers\.<\/em>\s*<\/p>$/.test(p));
  return paras.join("");
}

function parse(xml) {
  const items = [];
  for (const [, it] of xml.matchAll(/<item>([\s\S]*?)<\/item>/g)) {
    const guid = tag(it, "guid");
    if (!/letterboxd-(watch|review)-/.test(guid)) continue; // lists and other posts
    const watched = tag(it, "letterboxd:watchedDate");
    const title = decode(tag(it, "letterboxd:filmTitle"));
    if (!watched || !title) continue;
    const pub = new Date(tag(it, "pubDate"));
    items.push({
      guid, title, year: Number(tag(it, "letterboxd:filmYear")) || null, watched,
      logged: isNaN(pub) ? null : pub.toISOString().slice(0, 10),
      rating: Number(tag(it, "letterboxd:memberRating")) || null,
      rewatch: /^yes$/i.test(tag(it, "letterboxd:rewatch")),
      liked: /^yes$/i.test(tag(it, "letterboxd:memberLike")),
      tmdb: Number(tag(it, "tmdb:movieId")) || null,
      review: reviewOf(tag(it, "description")),
      link: tag(it, "link"),
    });
  }
  return items;
}

async function fetchLists(user) {
  const escUser = user.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const listRe = new RegExp(`href="(\\/${escUser}\\/list\\/[^"/?#]+\\/)"`, "gi");
  const paths = [];
  const seenPaths = new Set();
  for (let p = 1; p <= 20; p++) {
    const url = p === 1
      ? `https://letterboxd.com/${encodeURIComponent(user)}/lists/`
      : `https://letterboxd.com/${encodeURIComponent(user)}/lists/page/${p}/`;
    const res = await fetch(url, { headers: HTML_HEADERS });
    if (!res.ok) throw new Error(`${user}: Letterboxd lists page ${p} answered ${res.status} ${res.statusText}`);
    const html = await res.text();
    for (const [, path] of html.matchAll(listRe)) {
      const key = path.toLowerCase();
      if (!seenPaths.has(key)) { seenPaths.add(key); paths.push(path); }
    }
    const hasNext = /class="[^"]*\bnext\b[^"]*"/i.test(html) || html.includes(`/lists/page/${p + 1}/`);
    if (!hasNext) break;
  }

  const lists = [];
  for (const path of paths) {
    let name = "", desc = "", date = "";
    const films = [];
    const seenLinks = new Set();
    for (let page = 1; page <= 20; page++) {
      const url = page === 1
        ? `https://letterboxd.com${path}`
        : `https://letterboxd.com${path}page/${page}/`;
      const res = await fetch(url, { headers: HTML_HEADERS });
      if (!res.ok) {
        if (page === 1) throw new Error(`${user}: list ${path} answered ${res.status} ${res.statusText}`);
        break;
      }
      const html = await res.text();
      if (page === 1) {
        const h1 = html.match(/<h1\b[^>]*>([\s\S]*?)<\/h1>/i);
        const og = html.match(/<meta\s+property="og:title"\s+content="([^"]*)"/i);
        name = h1 ? stripTags(h1[1]) : (og ? decode(og[1]) : "");
        name = name.replace(/\s*(?:—\s*a list of films.*|•\s*Letterboxd)\s*$/i, "").trim();
        const descM = html.match(/<div\s+class="body-text\b[^"]*"[^>]*>([\s\S]*?)<\/div>/i);
        desc = descM ? stripTags(descM[1]) : "";
        const timeM = html.match(/<time[^>]*datetime="(\d{4}-\d{2}-\d{2})/i);
        date = timeM ? timeM[1] : "";
      }
      for (const [tagStr] of html.matchAll(/<[^>]*data-item-name="[^"]*"[^>]*>/gi)) {
        const nM = tagStr.match(/data-item-name="([^"]*)"/i);
        const lM = tagStr.match(/data-item-link="([^"]*)"/i);
        if (!nM || !lM) continue;
        const link = lM[1];
        if (seenLinks.has(link)) continue;
        seenLinks.add(link);
        const rawName = decode(nM[1]).trim();
        const ym = rawName.match(/^(.*)\s+\((\d{4})\)$/);
        const filmName = ym ? ym[1].trim() : rawName;
        const year = ym ? ym[2] : "";
        films.push([String(films.length + 1), filmName, year, `https://letterboxd.com${link}`, ""]);
      }
      const hasNext = /class="[^"]*\bnext\b[^"]*"/i.test(html) || html.includes(`/page/${page + 1}/`);
      if (!hasNext) break;
    }
    lists.push({ name: name || path, date, url: `https://letterboxd.com${path}`, desc, tags: "", films });
  }
  return lists;
}

async function update(user) {
  const res = await fetch(`https://letterboxd.com/${encodeURIComponent(user)}/rss/`, {
    headers: { "User-Agent": "Mozilla/5.0 (compatible; CreditsRollFeed/1.0; +https://github.com/sjnift/bogie1946)", Accept: "application/rss+xml, application/xml" },
  });
  if (res.status === 404) throw new Error(`${user}: Letterboxd has no public profile with this username. Check the spelling in feed-users.txt.`);
  if (!res.ok) throw new Error(`${user}: Letterboxd answered ${res.status} ${res.statusText} (${res.headers.get("server") || "?"}, ${res.headers.get("cf-mitigated") || "no challenge"})`);
  const fresh = parse(await res.text());
  const file = `docs/feed/${user.toLowerCase()}.json`;
  let old = { items: [] };
  try { old = JSON.parse(await readFile(file, "utf8")); } catch {}
  // a viewing keeps its number when a review is added to it (watch-123 becomes review-123), so it stays one entry
  const viewing = (x) => x.guid.replace(/^letterboxd-(watch|review)-/, "viewing-");
  const byGuid = new Map(old.items.map((x) => [viewing(x), x]));
  let added = 0;
  for (const x of fresh) { if (!byGuid.has(viewing(x))) added++; byGuid.set(viewing(x), x); } // an edited entry replaces the old copy
  const items = [...byGuid.values()].sort((a, b) => (b.watched + (b.logged || "")).localeCompare(a.watched + (a.logged || ""))).slice(0, KEEP);
  let lists = Array.isArray(old.lists) ? old.lists : [];
  try {
    lists = await fetchLists(user);
    console.log(`${user}: ${lists.length} public list(s) fetched`);
  } catch (e) {
    console.warn(`${user}: failed to fetch lists, keeping ${lists.length} existing: ${String(e.message || e)}`);
  }
  await mkdir("docs/feed", { recursive: true });
  // the file only changes when the entries do, so a quiet day makes no commit
  const out = JSON.stringify({ user, items, ...(lists.length ? { lists } : {}) }, null, 1) + "\n";
  let before = "";
  try { before = await readFile(file, "utf8"); } catch {}
  if (out !== before) await writeFile(file, out);
  console.log(`${user}: ${fresh.length} entries in the feed, ${added} new, ${items.length} kept`);
}

let users = process.argv.slice(2);
if (!users.length) {
  try { users = (await readFile("feed-users.txt", "utf8")).split("\n").map((l) => l.replace(/#.*/, "").trim()).filter(Boolean); } catch {}
}
if (!users.length) { console.log("No Letterboxd usernames in feed-users.txt yet."); process.exit(0); }
let failed = 0;
for (const u of users) {
  try { await update(u); } catch (e) {
    failed++;
    // in GitHub Actions an error line becomes an annotation, readable on the run's page
    console.error(`${process.env.GITHUB_ACTIONS ? "::error::" : ""}${String(e.message || e)}`);
  }
}
process.exit(failed ? 1 : 0);
