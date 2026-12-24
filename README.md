# RosterIQ v2.2.0 — Personal MLB Keeper & Dynasty Command Center

A **\$0/month**, zero-build static web app built for **GitHub Pages**, Mac, and Phone ("Add to Home Screen").

## Project Structure
- `index.html` — Clean HTML shell with version metadata (`v2.2.0`) and cache-busted asset links
- `styles.css` — Human-readable, touch-friendly mobile-first stylesheet (dark & light mode)
- `js/engine.js` — MLB multi-source loader, 2027 projections, prospects, ECR, position scarcity, dynasty values, trade engine & newest-wins Google Drive auto-sync
- `js/app.js` — App context & all React UI views
- `js/vendor.js` — Bundled React 19, ReactDOM & Lucide icons runtime
- `CHANGELOG.md` — Version history

## Key Features
- **2027 Projections & Multi-Source Live MLB Stats (`statsapi.mlb.com`):** Pulls current season, prior season (2-year baseline), and MLB fielding splits (Yahoo 5-GS / 10-G multi-position eligibility) each session — zero API key, zero backend.
- **Top MLB Prospects, 2027 ECR & Dynasty Rankings:** Includes 56 curated top MLB prospects, 2027 Expert Consensus Rankings (ECR), Position Scarcity (VORP), and 1–100 Dynasty Values.
- **2027 Draft Planner & Custom Cheat Sheet:** Positional ADP target boards, league-wide keeper tracking (yours + rival teams), post-keeper projected stats & weak/strong category needs, and a customizable drag/rank Cheat Sheet.
- **Player Detail Cards:** Live year-by-year Historical MLB Stats table (`2027*` projected row included) and a clickable **Injury Risk** chip showing official MLB IL history & estimated games missed.
- **Always-On Newest-Wins Auto-Sync (Mac ↔ Phone):** Automatically syncs on load, tab focus, and whenever notes or changes are made via Google Drive (`rosteriq-mlb-league.json`) — the newest data always wins.

See [SETUP.md](./SETUP.md) for the 2-minute Google Drive sync setup and [CHANGELOG.md](./CHANGELOG.md) for release notes.
