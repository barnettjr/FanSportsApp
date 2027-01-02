# RosterIQ v2.10.0 — Personal MLB Keeper & Dynasty Command Center

A **\$0/month**, zero-build static web app built for **GitHub Pages**, Mac, and Phone ("Add to Home Screen").

## Project Structure
- `index.html` — Clean HTML shell with version metadata (`v2.10.0`), zero-FOUC theme boot script, Web App Manifest link, and cache-busted asset links
- `styles.css` — Human-readable, touch-friendly mobile-first stylesheet (7 switchable CSS theme skins, Light/Dark/System modes, 3 desktop navigation layouts, 5-tier stat grading)
- `js/analytics.js` — 5-tier stat grading, advanced metrics (wOBA/xwOBA/Hard-Hit%/Barrel%/Contact%/FIP/xERA/Whiff%/Stuff+), Current vs Expected & Floor-to-Ceiling grades, Pitch Arsenal, 20–80 Prospect Scouting & Expert News Feeds
- `js/engine.js` — MLB multi-source loader (stats + fielding + sabermetrics), 2027 projections, prospects, ECR, position scarcity, dynasty values, trade engine & newest-wins Google Drive auto-sync
- `js/app.js` — App context & all React UI views
- `js/vendor.js` — Bundled React 19, ReactDOM & Lucide icons runtime
- `CHANGELOG.md` — Version history

## Key Features
- **Advanced Metrics, Stat Grading & Player Ratings:** 5-tier color grading (**Elite → Good → Avg → Below → Poor**) on all standard and advanced metrics, **Current vs. Expected** grades (`Buy Low` / `Sell High` / `Earned`), **Floor → Ceiling** (`A+`–`F` & `20–80`), **Pitcher Pitch Arsenal**, **20–80 Prospect Scouting**, and live **Expert News & Research Feeds** (FanGraphs, Baseball Savant, RotoBaller, Pitcher List, MLB.com).
- **2027 Projections & Multi-Source Live MLB Stats (`statsapi.mlb.com`):** Pulls current season, prior season (2-year baseline), live sabermetrics, and MLB fielding splits (Yahoo 5-GS / 10-G multi-position eligibility) each session — zero API key, zero backend.
- **All-MLB Leaderboard, Top Prospects, 2027 ECR & Dynasty Rankings:** Browse & sort all 1,600+ MLB players & 56 top prospects, including taken players, with stat filters, click-to-sort columns, and Buy-Low / Expected Grade sorting across Free Agents and Trade Lab.
- **2027 Draft Planner & Custom Cheat Sheet:** Positional ADP target boards, league-wide keeper tracking (with 1-click keeper removal), post-keeper projected stats & weak/strong category needs, and a customizable drag/rank Cheat Sheet.
- **Always-On Newest-Wins Auto-Sync (Mac ↔ Phone):** Automatically syncs on load, tab focus, and whenever notes or changes are made via Google Drive (`rosteriq-mlb-league.json`) — the newest data always wins.

See [SETUP.md](./SETUP.md) for the 2-minute Google Drive sync setup and [CHANGELOG.md](./CHANGELOG.md) for release notes.
