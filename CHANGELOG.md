# RosterIQ Changelog

## v2.10.0 — 2027-01-01
- **7 Bold Switchable CSS Theme Skins (Zero Functionality or Chip Changes):**
  - Added an interactive **Appearance & Navigation** switcher accessible from the Top Bar, Desktop Sidebar, and Mobile **More** sheet with 7 pure-CSS skins: **Original**, **Minimalist** (Swiss/Linear), **Editorial Print** (*The Athletic* serif), **BI Dashboard** (Power BI/Looker), **Ballpark TV** (MLB Network/Statcast), **Retro Box Score** (1980s Almanac), and **Neon Terminal** (Bloomberg Quant OLED Dark).
  - Added explicit **Color Scheme** controls (**System (Dark/Light)**, **Light**, **Dark**) backed by `<meta name="color-scheme">`, CSS `light-dark()`, a synchronous FOUC-prevention boot script in `index.html`, and cross-tab `storage` sync.
- **3 Switchable Desktop Navigation Layouts:**
  - **Grouped Sidebar (Default):** Organizes navigation into **In-Season**, **Preseason**, and **Research** groups with a clean, compact footer and collapsible **Sources ▾** toggle instead of a wall of text.
  - **Full-Width Top Tabs:** Moves desktop navigation into a sleek sticky horizontal bar below the top header so wide tables and Draft Boards get full screen width.
  - **Slim Icon Rail:** Collapses the desktop sidebar to a compact `72px` icon rail with tooltips and a 1-click expand/collapse (`»`/`«`) toggle.
- **Strict Anti-Overflow Card & Chip Containment:**
  - Added `min-inline-size: 0; max-inline-size: 100%;` containment across all grid tiles, cards, and chips, with smart badge/grade-strip wrapping and calibrated monospace scaling for **Neon Terminal** so long badges (`A+ → A+ • Flr A- / Ceil A+`, prospect chips, category rank pills) never spill past a card border.

## v2.9.8 — 2027-01-01
- **Fixed Disappearing 2027 Signings & Draft Cheat Sheet Gaps (New Year Rollover Fix):**
  - Fixed a New Year's Day rollover bug in `xp()` where falling back from 2027 to 2026 MLB stats discarded the **2027 MLB 40-man roster directory**, dropping newly signed international players (such as **Teruaki Sato**) and newly promoted 2027 rookies. RosterIQ now merges the current-year (`2027`) MLB 40-man roster directory on top of the stats season (also updating offseason team changes!).
  - Added a FantasyPros ranked-player safety net inside `enrichMlbWithProspectsAndDynasty()` so any player ranked in FantasyPros 2027 ECR/Dynasty with projections (like Teruaki Sato, Munetaka Murakami, etc.) is guaranteed to remain in the player pool even before MLB adds them to a 40-man roster.
  - Added name fallback resolution and visible unavailable-player rows in **My Custom Cheat Sheet** so missing IDs never create invisible rank gaps (`1, 3, 4`).
  - Added an ADP sanity guard (`>= 20` named entries & outlier check) so incomplete 1-row preseason ADP tables never assign bogus ADP values (e.g., `729.5` on Shohei Ohtani).
- **Printable Draft-Day Cheat Sheet & Position Boards:**
  - Added **Print Sheet** (in **My 2027 Custom Cheat Sheet**) and **Print Boards** (in **Position Boards**) generating ink-friendly, black-on-white landscape draft-day sheets (Print or Save as PDF) with checkoff boxes (`☐`), your Post-Keeper Positional Needs & Weak Categories summary, custom tiers/notes, `KEPT` strikethroughs, and 2027 projections.

## v2.9.7 — 2026-12-31
- **Android & iOS Installable PWA Support:**
  - Added W3C Web App Manifest ([manifest.webmanifest](manifest.webmanifest)) with relative GitHub Pages scope (`./`), `standalone` display mode, and separate `any` and `maskable` icons.
  - Generated real raster PNG icons (`icons/icon-192.png`, `icons/icon-512.png`, `icons/icon-maskable-192.png`, `icons/icon-maskable-512.png`, and `icons/apple-touch-icon-180.png`) required by Android Chrome's **Install app** prompt and iOS Home Screen.
  - Added a network-first, same-origin Service Worker ([sw.js](sw.js)) registered on load so updates always load fresh when online while satisfying full PWA installability criteria (never intercepting Google OAuth/Drive or external APIs).
  - Added a 1-tap **Install** button (`beforeinstallprompt`) in the Top Bar, Mobile **More** sheet, and Desktop Sidebar whenever Chrome/Edge offers installation.

## v2.9.6 — 2026-12-26
- **Full-Board FantasyPros Sync (500+ Players) + Authenticated API v2 Merge:**
  - Discovered that FantasyPros's free Public API tier caps responses to top 10 players per request (`{ ecr: 20, dynastyEcr: 10, projections: 20 }`) while FantasyPros web pages return full 500–800+ player boards from GitHub Actions with HTTP 200.
  - Updated [scripts/fetch-market-data.mjs](scripts/fetch-market-data.mjs) to **always** fetch all 5 full-board FantasyPros feeds (`overall.php` ECR, `adp/overall.php` Consensus ADP, `dynasty-overall.php` Dynasty ECR, `projections/hitters.php`, and `projections/pitchers.php`) and merge authenticated FantasyPros API v2 data on top.
  - Added header-driven `parseFantasyProsAdpHtml()` and `parseFantasyProsProjectionsHtml()` parsers in [js/engine.js](js/engine.js) so full consensus ADP and full FantasyPros consensus hitting/pitching projections load cleanly even when FanGraphs returns HTTP 403.
  - Prioritized fresh same-origin `./data/live-market.json` first in `fetchLiveMarketData()` so Mac and Phone load instantly with zero browser CORS errors.

## v2.9.5 — 2026-12-26
- **Exact OpenAPI 3.1.1 FantasyPros Public API v2 Implementation:**
  - Fixed `MLBRankingTypes` query parameters to match the official OpenAPI enum (`position=ALL&type=DRAFT`, `type=ADP`, `type=DYN` instead of lowercase `draft`/`dynasty`), plus `/mlb/{season}/rankings` nested `rank.ECR` fallback.
  - Added official **FantasyPros MLB Projections** (`GET /mlb/{season}/projections?type=preseason&position=H` & `P`, parsing the singular `data.player` array with `ave`/`hrs`/`runs`/`hits`/`qs`/`hd`/`k`/`era`/`whip`/`svh`).
  - Added automatic **Yahoo Position Eligibility** extraction from FantasyPros `yahoo_positions` / `player_yahoo_positions` (`site_eligibility=Y`).
  - Added official **FantasyPros Breaking News & Fantasy Impact** (`GET /mlb/news?MLBAMID={id}`) inside Player Card News feeds when an API key is configured.
  - Added full HTTP error message parsing (`ej.message`), automatic CORS setup drawer with **GitHub Actions `FANTASYPROS_API_KEY` instructions**, and a 1-click **Copy Cloudflare Worker Code** button for live browser sync.

## v2.9.4 — 2026-12-26
- **Fixed FantasyPros API v2 `/mlb/players` & `/consensus-rankings` Integration:**
  - Added full support for the official `GET /public/v2/json/mlb/players?ecr=included&show=pos_rank&external_ids=mlbam:yahoo` endpoint (handling both array and object-map `players` responses, extracting `rank_ecr`, `rank_adp`, `rank_ecr_pos`, and exact `mlbam` ID matching).
  - Updated `/mlb/{season}/consensus-rankings` query sequence to use `?position=ALL&type=draft` and `?type=dynasty&position=ALL` without aborting `/mlb/players` on 403/tier limits.
  - Added persistent FantasyPros API cache (`rosteriq_fp_market_cache_v1`) so synced API rankings apply immediately and are never wiped by subsequent MLB stat refreshes.
  - Added live endpoint-by-endpoint diagnostics (`200 OK`, `HTTP 401/403`, or `CORS blocked`) plus an optional Personal CORS Proxy URL setting inside the FantasyPros API Key panel.

## v2.9.3 — 2026-12-26
- **Official FantasyPros API Key Support (Public API v2):**
  - Added a masked **FantasyPros API Key (v2)** input with **Save & Sync API**, Show/Hide, Clear, and live status badge inside **Scoreboard → League & Categories Settings** and **Draft Planner → FP API / CSV**.
  - Connects directly to `api.fantasypros.com/public/v2/json/mlb/{season}/consensus-rankings` (`x-api-key` header) for official Overall & Dynasty ECR (with automatic 2027 → 2026 season detection and clear auth/CORS feedback). Stored privately in browser `localStorage` and synced across Mac & Phone via your private Google Drive file — never committed to GitHub.
  - Upgraded the daily GitHub Action ([.github/workflows/refresh-market-data.yml](.github/workflows/refresh-market-data.yml)) and [scripts/fetch-market-data.mjs](scripts/fetch-market-data.mjs) to also accept a `FANTASYPROS_API_KEY` GitHub Actions secret for zero-CORS daily server-side refreshes.
  - Added honest chip labels (`ECR #56` when backed by FantasyPros API/Live/CSV vs `Est #56` when falling back to the local MLB model).

## v2.9.2 — 2026-12-26
- **Always-Fresh Live ECR, ADP, Dynasty & FanGraphs Projections:**
  - Removed the stale hardcoded 2026 preseason ECR lookup table (which previously pinned players like Kyle Tucker at #11 despite 2026 performance).
  - Added live session fetching (`fetchLiveMarketData()`) for **FantasyPros Live Overall ECR**, **FantasyPros Consensus ADP**, **FantasyPros Dynasty ECR**, and **FanGraphs Live Projections** (ATC / Steamer / Depth Charts), running automatically alongside official MLB Stats API loads and refreshing on every version bump, new session, or 2-hour TTL.
  - Added a zero-CORS daily GitHub Action ([.github/workflows/refresh-market-data.yml](.github/workflows/refresh-market-data.yml)) + Node updater ([scripts/fetch-market-data.mjs](scripts/fetch-market-data.mjs)) that keeps `data/live-market.json` updated every morning automatically on GitHub Pages.
  - When offline or upstream proxies are unavailable, ECR, ADP, Dynasty, and player values are now computed **100% dynamically** from the latest live MLB stats, Statcast expected metrics, age curves, and position scarcity (never stale static ranks).
  - Added a **Live ECR & Rankings** status tile in **Draft Planner** with 1-click **Refresh Live** plus optional **FantasyPros CSV** paste/upload (synced across devices via Google Drive), and added expert range tooltips (`Best #X–#Y • FantasyPros Live`) on Player Card ECR chips.

## v2.9.1 — 2026-12-26
- **Full Player Chips on Mobile View:**
  - Unhid `ECR #`, `ADP`, `Position Scarcity` (e.g., `Premium (SP) (+3)`), and `Dynasty` chips in the mobile **Player Card** modal header so mobile displays 100% of the same chips as desktop.
  - Added a unified `MobilePlayerChips` chip strip across mobile player cards in **Rosters**, **Free Agents**, **All-MLB Leaderboard**, **Keeper Planner**, and **Dynasty Rankings** (showing Position, Team, Age, Value, Grade, Signal, ECR, ADP, Position Scarcity, Dynasty, Prospect, and Hot chips with clean compact mobile wrapping).

## v2.9.0 — 2026-12-26
- **Two-Way Player Split (e.g., Shohei Ohtani Batter & Pitcher):**
  - Automatically splits two-way MLB players (such as **Shohei Ohtani** and any player with `TWP` status or qualifying MLB hitting & pitching volume) into two independent fantasy players — **`Shohei Ohtani (Batter)`** (`Util`) and **`Shohei Ohtani (Pitcher)`** (`SP`) — matching Yahoo Fantasy Baseball and standard fantasy leagues.
  - Each half carries its own isolated stats, 2027 projections, ECR/ADP, Dynasty rank, 5-tier Statcast grades, Pitch Arsenal (Pitcher half), Year-by-Year MLB History (hitting vs pitching), and independent team ownership / keeper slots (Hitting Keepers vs Pitching Keepers).
  - Existing saved references to Ohtani remain backward-compatible with **`Shohei Ohtani (Batter)`**, while CSV/paste/OCR roster imports and Yahoo position imports smartly match `(Batter)` vs `(Pitcher)` using name suffixes or position/slot hints (`Util`/`DH` vs `SP`/`RP`/`P`).

## v2.8.1 — 2026-12-26
- **Keeper-vs-Keeper Category Rankings:** Combined 2027 Projected Keeper Stats cards (in Keeper Planner and Draft Planner) now rank each category strictly against the **kept players** on other league teams (ignoring unkept roster players and 0-keeper teams), displaying a color-coded `#Rank/Total` pill right on each stat card and calibrating Strong / Balanced / Need status and strength bars relative to the keeper field.

## v2.8.0 — 2026-12-26
- **Streamlined Flat Keeper Planner (Split Hitters & Pitchers):**
  - Removed Keeper Format selector (always flat-count), removed Max Years Kept, removed Round Conflicts / Collisions, and removed Draft Round, Years Kept, and Next Cost columns from the Keeper tables.
  - Split **Max Keepers** into **Max Hitting Keepers** and **Max Pitching Keepers** with separate live KPI counters and Hitter/Pitcher-aware **Auto-Pick**.
  - Split Keeper Boards into two dedicated cards: **Hitters Keeper Board** and **Pitchers Keeper Board** (with clean sortable columns: `Player`, `Keep?`, `Pos`, `MLB Val`, `ECR`, `Dynasty`, `Verdict`).

## v2.7.1 — 2026-12-26
- **Multi-Team Keeper Planner Synced to Draft Planner:** Added a team switcher bar in **Keeper Planner** (showing every league team and its `kept / max` count) so you can toggle keepers, run **Auto-Pick**, or clear keepers on any rival team — keeping every selected player on that team's roster and automatically syncing to **Draft Planner** (removing them from available Position Boards, updating Adjusted ADP, and listing them under League Keepers).

## v2.7.0 — 2026-12-26
- **Predictive Active-Lineup Matchup Tracker (22 Regular + 3 Playoff Weeks):** Replaced live box-score lookup with a forward-looking predictive weekly matchup engine that **excludes bench players** (simulating daily active starting slots `C/1B/2B/3B/SS/3×OF/2×Util` and daily SP/RP rotation across scheduled MLB games), shows **only upcoming weeks** (automatically advancing to the next MLB season during the offseason and ending before October MLB postseason), defaults strictly **Monday–Sunday**, and allows custom start/end date overrides for odd weeks like Opening Week or All-Star Week (with 1-click Reset Mon–Sun).
- **Season Archive & Multi-Year Rollover (2026 → 2027 → 2028 → 2029…):** New **Season Archive & Rollover** modal (accessible from Rosters, Scoreboard Settings, Sidebar, and Mobile More sheet) saves full snapshots of your rosters, keepers, cheat sheet, trades, notes, and watchlist, clears everything for the new season, and opens **Rosters → CSV / Import** ready for post-draft uploads — with Inspect, JSON Download, Restore, and Delete support.
- **Clear All in Notes & Watchlist:** Added confirmed **Clear All** buttons for Player Scouting Notes, Watchlist, League Strategy Notebook, plus a one-click **Clear All Notes & Watchlist** action.
- **Improved Player News Fetching & Name Disambiguation:** Fixed missing articles for players with common or accented names (like Miguel Vargas) by stripping accents, disambiguating queries with the player’s MLB team nickname, filtering out non-baseball homonyms, adding an XML fallback when `rss2json` rate-limits, and merging exact-`playerId` official MLB Wire transactions from the past 60 days.

## v2.6.0 — 2026-12-25
- **Multi-Player Trade Finder (`1-for-1`, `2-for-1`, `1-for-2`, `2-for-2`, `3-for-2`, `2-for-3`):** Trade Finder now discovers multi-player deals across every opponent roster — supporting **Many-for-1** (consolidate for a star), **1-for-Many** (split a star to fill multiple needs), and **Many-for-Many** packages, with quick deal-type filter pills (`All`, `1-for-1`, `Many-for-1`, `1-for-Many`, `Many-for-Many`).
- **Yahoo Fantasy League ID & 1-Click Homepage Link:** Enter your Yahoo League ID (or full URL) inside **League & Categories** settings (synced via Google Drive) to get a direct **Yahoo Fantasy • Open League ↗** card on the Scoreboard homepage, plus quick links in the desktop sidebar and mobile **More** sheet.
- **Cleaner Scoreboard & Injury History:** Removed the unused **My Record** KPI card on the Scoreboard and removed redundant generic `"10-day injured list"` text next to IL chips in Injury History (retaining specific injury reasons when MLB provides them).

## v2.5.1 — 2026-12-25
- **Clean League Power Rankings:** Removed `W` and `L` columns/inputs from the Scoreboard standings table and sorted teams live by Power (`#`, `Team`, `Players`, `Power`).
- **Clickable Player Tier Scale:** Clicking/tapping the **Tier** tile in the Player Card (both desktop and mobile) reveals the full 0–100 Tier Scale (**Stream**, **Depth**, **Solid**, **Core**, **Elite**) with a live pin showing exactly where the player sits and how many points to the next tier.
- **Readable Color-Coded Grade Strip:** Replaced the plain gray `C→B- • Flr C-/Ceil A` pill with a segmented, labeled, color-coded **Now → Exp | Flr – Ceil** strip across Free Agents, Dynasty, and Leaderboard.
- **Full-Height Mobile Player Card & Larger Close Button:** Locked the mobile Player Card sheet to `94dvh` so it stays anchored cleanly to the top across all 4 tabs (even on shorter tabs like History), and enlarged the `X` close button (`42×42px` circular button with `22px` icon) in both desktop and mobile views.

## v2.5.0 — 2026-12-25
- **Mobile-Only Native App Redesign (Desktop 100% Untouched):**
  - **4 Pinned Mobile Bottom Tabs + “More” Sheet:** Pinned **Scores**, **Rosters**, **FAs**, and **Leaders** on the mobile bottom bar, plus a **More** bottom sheet drawer housing **Draft Planner**, **Dynasty Rankings**, **Keeper Planner**, **Trade Lab**, **Notes & Watchlist**, **Google Drive Sync**, and **Refresh MLB**.
  - **4-Tab Player Detail Bottom Sheet:** On mobile, Player Cards now include a native drag handle and 4 sticky internal tabs (**Overview**, **Statcast**, **History**, **News & Notes**) for effortless thumb navigation without endless vertical scrolling.
  - **Mobile Card Views (`Cards | Table` Toggle):** Added compact, color-graded mobile Player Cards with a 1-tap `Cards | Table` switch on **Rosters**, **Leaderboard**, **Dynasty Rankings**, and **Keeper Planner** (with touch `− / +` round & years steppers).
  - **Focused Mobile Flows Across All 9 Screens:** Matchup-first 3-column **Scoreboard**; collapsible Team Settings on **Rosters**; slide-up **Filters** bottom sheet + collapsible `Why add ▾` on **Free Agents**; collapsible `Post-Keeper Needs` bar & single-position horizontal tab bar on **Draft Planner**; slim summary banner on **Dynasty**; collapsible `Edit Rules ▾` bar on **Keepers**; 2-step `1. You Give` / `2. You Get` builder + **Sticky Floating Verdict Bar** & breakdown sheet on **Trade Lab**; and 3-way segmented tabs (`Notes | Watch | Strategy`) on **Notes & Watchlist**.

## v2.4.1 — 2026-12-24
- **Strict 60-Day News Cutoff & Newest-First Sorting:** Expert News feeds now query `when:60d` and strictly filter out any article older than 60 days (2 months) client-side with Safari-safe date parsing, sorted newest-first.
- **15-Minute Live Intel Auto-Refresh:** Player Card live sabermetrics, pitch arsenal, and news feeds automatically expire and re-fetch after 15 minutes instead of caching for the entire browser session.

## v2.4.0 — 2026-12-24
- **5-Tier Color-Graded Scale for ALL Metrics:** Every standard hitting/pitching stat, advanced Statcast/sabermetric stat, pitch grade, and scouting tool is color-coded across a 5-tier scale (**Elite → Good → Avg → Below → Poor**) with percentile bars on Player Cards and colored stat values across Rosters, Free Agents, and the All-MLB Leaderboard.
- **Advanced Metrics & Statcast Profile:** Added **wOBA, xwOBA, wRC+, Hard-Hit%, Barrel%, Contact%, Avg EV, ISO, BB%, K%** for hitters and **FIP, xERA, K%, BB%, Whiff%, GB%, Stuff+** for pitchers — pulling live `statsapi.mlb.com` sabermetrics & `seasonAdvanced` data blended with Statcast-calibrated expected models.
- **Current vs. Expected & Floor-to-Ceiling Player Grades:** Every player is now rated with **Current Performance (`A+`–`F`) vs. Expected Performance (`A+`–`F`)**, automatic **Buy Low / Sell High / Earned** signals with plain-English explanations, and a visual **Floor → Ceiling** range bar (`A+`–`F` and `20–80` scouting scale). Expected performance is blended directly into player valuations, Free Agent sorting, Trade Lab analysis, Dynasty Rankings, and the All-MLB Leaderboard.
- **Pitcher Pitch Arsenal Breakdown:** Live MLB `pitchArsenal` integration showing every pitcher's pitch types, usage % bars, average velocity, Whiff% / BAA, and color-graded **20–80 Pitch Grades** (with estimated fallback when MLB hasn't published pitch-level splits yet).
- **FanGraphs-Style 20–80 Prospect Scouting Reports:** Top prospects now include 20–80 tool grades (`Hit`, `Raw Power`, `Game Power`, `Run/Speed`, `Field` or `Fastball`, `Breaking`, `Offspeed`, `Command`), `FV`, `Risk`, `ETA`, and scouting summaries.
- **Expert Player News, Recommendations & Research Feeds:** Added live multi-source fantasy news & recommendation headlines (FanGraphs, Rotoworld, RotoBaller, Statcast, MLB news via RSS) inside every Player Card alongside 1-click links to FanGraphs, Baseball Savant, RotoBaller, Pitcher List, and MLB.com.

## v2.3.1 — 2026-12-24
- **Clean Roster Copy Format:** Simplified the **Copy Roster** output to `- Player Name (POS, TEAM)` grouped cleanly by Hitters and Pitchers with no extra ranks or stats.

## v2.3.0 — 2026-12-24
- **All-MLB Player Leaderboard Tab:** New dedicated **Leaderboard** view showing all 1,600+ MLB players & prospects (including taken/rostered and kept players), with pool/position/stat filters and full click-to-sort on every column.
- **Click-to-Sort Columns Across Tables:** Clicking any column header in Rosters, Leaderboard, Dynasty Rankings, Keeper Board, and League Keepers toggles ascending/descending sort with active `▲`/`▼` indicators.
- **Free Agents & Trade Lab Stat Search + Multi-Sort:** Filter by stat thresholds (`Stat ≥ / ≤ value` or inline queries like `HR>=25`, `ERA<=3.5`) and sort by Team Fit, 2027 ECR, Dynasty Value, Overall Value, or any Stat Leader in both Free Agents and Trade Lab (Analyzer + Trade Finder).
- **Roster Text Copy Button:** Added a 1-click **Copy Roster** button in Rosters that copies a clean, grouped plain-text Hitter/Pitcher roster summary.
- **Streamlined Draft Planner & Keeper Removal:** Removed the unused Draft Board subtab/buttons from Draft Planner, and added a **Remove** button on every keeper row in League Keepers (both rival and roster keepers) plus `×` unkeep buttons on Locked Keeper Core pills.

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
