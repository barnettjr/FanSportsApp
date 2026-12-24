# RosterIQ Changelog

## v2.2.0 — 2026-12-24
- **Modular, Human-Readable Codebase:** Split the single-file bundle into clean, formatted files that still run directly on GitHub Pages with zero build step:
  - `index.html` — semantic HTML shell with version metadata & cache-busted asset links
  - `styles.css` — structured, commented stylesheet
  - `js/vendor.js` — isolated React 19, ReactDOM & Lucide icons runtime
  - `js/engine.js` — readable MLB multi-source loader, projections, ECR, position scarcity, dynasty & Drive sync engine
  - `js/app.js` — readable React context & UI views
- **App Versioning:** Added `APP_VERSION` (`2.2.0`) displayed in the sidebar and Drive modal, embedded in synced JSON payloads (`appVersion`), and appended as `?v=2.2.0` cache-busting query strings.
- **Touch-Friendly Mobile Formatting:** Upgraded touch targets (`42–44px` on coarse pointers/mobile), larger checkboxes (`22px` inside `44px` tap labels), `16px` mobile inputs (no iOS Safari focus zoom), bottom-sheet modals on phones, stacked full-width Position Board action rows, side-by-side touch rank arrows (`▲`/`▼`) on Cheat Sheet, and spacious scrollable mobile navigation.
- **Always-On Newest-Wins Auto-Sync:** Persists OAuth token & Google `loginHint` email for seamless silent refreshes; automatically syncs on app load, tab focus, 1.2s after any edit or note/tag/watchlist update, and flushes pending edits on `pagehide` / app switch. Live top-bar sync indicator (`Syncing…`, `Synced`, or 1-tap `Sync Now`).

## v2.1.0 — 2026-12-23
- **Player Card History & Injury Risk:** Added year-by-year Historical MLB Stats table (with highlighted `2027*` projected row) and a clickable **Injury Risk** chip revealing official MLB Injured List history & estimated games missed over the last 4 seasons.
- **Multi-Source Session Data & 4-Pillar Valuation:** Pulls current + prior MLB season stats and fielding splits each session; blends 2027 ECR, Position Scarcity (VORP), 2-year Projections, Dynasty Values, and Team Needs across Rankings and Trade Lab.

## v2.0.0 — 2026-12-23
- **2027 Projections, Top 56 Prospects & Dynasty Rankings:** Added `2027 Proj` mode, curated prospect pool, and 1–100 Dynasty Rankings tab.
- **Dedicated 2027 Draft Planner & Custom Cheat Sheet:** Separated Draft Planner from Dynasty Rankings with Positional ADP Target Boards, Yahoo 5-GS / 10-G multi-position eligibility (+ Paste Yahoo Pos importer & per-player toggle), League Keepers (other teams) management, Post-Keeper Projected Stats & Needs panel, and a customizable drag/rank Cheat Sheet.
- **Removed FAAB:** Replaced FAAB widgets and bid suggestions with clean record & waiver priority guidance.

## v1.0.0 — 2026-12-23
- Initial GitHub Pages release with live `statsapi.mlb.com` stats, H2H Scoreboard, Rosters & CSV/OCR Import, Free Agents, Keeper Planner, Trade Lab, Notes & Watchlist, and Google Drive sync.
