# RosterIQ — Personal Yahoo Fantasy MLB & NFL Command Center

A **\$0/month**, read-only (`fspt-r`), mobile-first PWA built for **GitHub Pages** that connects to your Yahoo Fantasy **MLB** (H2H Categories Keeper focus) and **NFL** leagues.

## Key Features
- **Live Scoreboard & Swing Categories:** Track your live H2H Categories matchup (with automatic *Swing Category* detection for flippable stats like SB, SV, ERA, WHIP, W/QS) and H2H Points matchups, plus league standings.
- **League-Wide Roster Spy:** Pulls *your* team and **every other team's roster** automatically — inspect category ranks, strengths, and needs without copy-pasting.
- **Free Agent & Waiver Advisor:** Ranks available free agents & waiver claims specifically for your team's weak categories and this week's close matchup categories, pairs each pickup with your best drop candidate, flags 2-start pitchers, and gives 1-click **Claim on Yahoo** links.
- **Keeper Planner:** Supports **Draft Round Cost**, **Auction Salary**, and **Flat Count** rules. Calculates Surplus Value, detects round conflicts, supports inline overrides, and includes a 1-click **Auto-Pick Optimal Keepers** optimizer.
- **Trade Lab (Analyzer + Auto Trade Finder):** Evaluate proposed or hypothetical trades (including draft picks) with category-by-category impact for *both* teams and keeper surplus deltas. Or let **Trade Finder** scan every opponent in your league for win-win trade offers.
- **Notes & Watchlist:** Attach notes and tags (`Keep`, `Target`, `Trade Block`, `Stream`, `Sleeper`, `Injury Watch`) to any player, plus a League Strategy Notebook — with optional **\$0 Cloudflare KV sync** between your Mac and phone + JSON backup/restore.

## Quick Start (Local)
```bash
npm install
npm run dev
```
Open the local URL to explore **Demo Mode** (includes a full MLB H2H Categories Keeper League + NFL PPR League).

## \$0 Hosting & Live Yahoo Setup
Follow the step-by-step guide in [SETUP.md](./SETUP.md) to:
1. Host the app free on **GitHub Pages**
2. Deploy the tiny read-only **Cloudflare Worker** free tier (100k req/day, no credit card)
3. Connect your free **Yahoo Developer App** (`fspt-r` read-only)
4. Add RosterIQ to your **iPhone / Android Home Screen** and Mac
