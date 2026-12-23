# RosterIQ — Personal Yahoo Fantasy MLB & NFL Command Center

A **\$0/month, 100% GitHub-only**, read-only (`fspt-r`) fantasy app hosted directly on **GitHub Pages** with **zero build steps, zero `node_modules`, and zero Cloudflare**.

## Files in This Repo
- `index.html` — The complete, self-contained web app (works directly with GitHub Pages **Deploy from a branch: `main` / `(root)`**).
- `scripts/sync-yahoo.mjs` — Zero-dependency script that pulls your live Yahoo MLB & NFL leagues, all teams' rosters, scores, standings, and free agents into your private GitHub Gist.
- `.github/workflows/sync-yahoo.yml` — Runs `sync-yahoo.mjs` automatically every 20 minutes and on demand when you tap **Sync Yahoo** on your phone or Mac.

## Features
- **Live Scoreboard & Swing Categories** (MLB H2H Categories + NFL H2H Points)
- **League-Wide Roster Spy** (your team + every other team's roster & category ranks)
- **Free Agent & Waiver Wire Advisor** (tailored pickups, drop candidates, 2-start pitchers, 1-click Yahoo add links)
- **Keeper Planner** (Draft Round Cost, Auction Salary, or Flat Count + Surplus Value & Optimal Keeper picker)
- **Trade Lab** (Proposed/Hypothetical Analyzer with category deltas + Auto Trade Finder across all teams)
- **Notes & Watchlist** (synced privately between Mac & Phone via your private GitHub Gist)

See [SETUP.md](./SETUP.md) for the 4-step live Yahoo connection guide.
