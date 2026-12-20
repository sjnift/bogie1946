# Credits Roll

Stats from a Letterboxd data export: most watched actors and directors, genres, countries, languages, ratings, diary activity, milestones, and top films. Film details and posters come from TMDB with your own API key.

Includes:

- **Diary & Log a film** — browse your watch history and log new entries directly.
- **Insights, Compare & For You** — deeper breakdowns, side-by-side comparisons, and tailored recommendations.
- **Reviews & Lists** — explore your reviews and curated film lists.
- **World Map & Studios** — see where your films come from and which studios appear most.
- **Quiz** — test your knowledge of your own viewing history.
- **`?example` preview mode** — try the site with sample data before importing your export.
- **Password-protected owner diary** — optional private access for the owner's diary.

Live at https://sjnift.github.io/bogie1946/.

- `docs/` is the site GitHub Pages serves. `index.html` opens `mobile.html` on phones and `desktop.html` elsewhere. Both share one import and one saved TMDB key per browser. Nothing you import leaves your browser except film titles sent to TMDB.
- `src/` holds the parts; `./build.sh` assembles `docs/` plus the Claude versions.

Not affiliated with Letterboxd. This product uses the TMDB API but is not endorsed or certified by TMDB.

## Checks

`npm ci && npx playwright install chromium && ./build.sh && npm test` runs the checks in `tests/` against the built site. They run on every push via `.github/workflows/site.yml` (with cached Playwright browsers), which automatically rebuilds and publishes `docs/` on `main` after checks pass.

## Daily diary updates

`.github/workflows/feed.yml` reads the public Letterboxd RSS feed of each username in `feed-users.txt` once a day into `docs/feed/`, and the site adds those entries to a matching imported diary. Entries collected there are public on the site.
