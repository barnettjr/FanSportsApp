# RosterIQ — 100% GitHub-Only \$0 Setup Guide (Phone & Mac)

**Zero Cloudflare. Zero Vercel. Zero local server.**
Everything runs **100% free on GitHub** (GitHub Pages + GitHub Actions + a Private GitHub Gist) with strictly read-only (`fspt-r`) Yahoo access.

---

## Step 1: Push to GitHub & Fix the White Screen (Enable GitHub Actions Pages)

> **Why was it a white screen?** If GitHub Pages is set to *"Deploy from a branch (`main`)"*, GitHub serves the raw unbuilt `index.html`. Switching **Source** to **GitHub Actions** runs Vite to build the app into `dist/` and deploys it cleanly.

1. Push all files (including the hidden `.github/` workflows folder!) from Terminal:
   ```bash
   cd /Users/barnetjd/FanSportsApp
   git init
   git add .
   git commit -m "RosterIQ 100% GitHub-only Yahoo Fantasy app"
   git branch -M main
   git remote add origin https://github.com/barnettjr/FanSportsApp.git
   git push -u origin main --force
   ```
2. On GitHub, go to **Settings → Pages → Build and deployment → Source** and select **GitHub Actions** (NOT "Deploy from a branch").
3. Open the **Actions** tab → wait ~45 seconds for **Deploy to GitHub Pages** to turn green (or click **Run workflow**).
4. Open `https://barnettjr.github.io/FanSportsApp/` — the full app will load immediately in Demo Mode!

---

## Step 2: Create a Free GitHub Personal Access Token & Private Sync Gist (2 minutes)

Your synced Yahoo rosters, scores, tokens, and personal notes are stored in a **Secret (Private) GitHub Gist** — completely private even though your GitHub Pages repo is public.

1. Open [Create GitHub Token (pre-selected scopes)](https://github.com/settings/tokens/new?description=RosterIQ+Fantasy+Sync&scopes=gist,workflow)
   - Make sure **`gist`** and **`workflow`** are checked.
   - Click **Generate token** and copy it (`ghp_...`).
2. Open `https://barnettjr.github.io/FanSportsApp/` → tap **Connect Yahoo** (Sync Settings).
3. Paste your GitHub Token and click **Create Private Gist** — it creates your private Gist automatically and fills in the **Private Sync Gist ID**. Copy that Gist ID!

---

## Step 3: Create Your Free Yahoo Developer App (2 minutes)

1. Go to [developer.yahoo.com/apps/create/](https://developer.yahoo.com/apps/create/) and sign in with Yahoo.
2. Fill in:
   - **Application Name:** `RosterIQ Personal`
   - **Application Type:** `Web Application`
   - **Homepage URL:** `https://barnettjr.github.io/FanSportsApp/`
   - **Redirect URI(s):** `https://barnettjr.github.io/FanSportsApp/`
   - **API Permissions:** Check **Fantasy Sports** → select **Read** (`fspt-r`).
3. Click **Create App** and copy your **Client ID** and **Client Secret**.

---

## Step 4: Add 4 Encrypted Secrets to Your GitHub Repo (1 minute)

On GitHub, go to `https://github.com/barnettjr/FanSportsApp/settings/secrets/actions` → **New repository secret** and add these 4 secrets:

| Secret Name | Value |
|---|---|
| `YAHOO_CLIENT_ID` | Your Yahoo App Client ID |
| `YAHOO_CLIENT_SECRET` | Your Yahoo App Client Secret *(never leaves GitHub Actions!)* |
| `SYNC_GIST_ID` | The Private Sync Gist ID created in Step 2 |
| `GIST_PAT` | Your GitHub Token (`ghp_...`) from Step 2 |

---

## Step 5: One-Time Yahoo Sign-In (Works From Phone or Mac!)

1. In `https://barnettjr.github.io/FanSportsApp/` → **Connect Yahoo**, paste your **Yahoo Client ID** (public) and click **Save Settings**.
2. Click **Sign In with Yahoo (Read-Only)**.
3. Approve read-only access on Yahoo — it redirects you straight back to RosterIQ, triggers GitHub Actions automatically, saves your refresh token securely inside your **private Gist**, and loads all your live **MLB & NFL** leagues within ~30 seconds!
4. From then on:
   - **Auto-Sync:** GitHub Actions refreshes your scores, rosters, standings, and free agents automatically **every 20 minutes**.
   - **On-Demand Refresh:** Tap **Sync Yahoo** anytime on your iPhone or Mac to trigger a fresh pull (~30s).
   - **Mac ↔ Phone Notes & Keepers:** On your other device, open `https://barnettjr.github.io/FanSportsApp/`, enter the same GitHub Token + Private Gist ID once, and tap **Pull From GitHub**!

---

## Add to Your Phone Home Screen (PWA)
* **iPhone (Safari):** Open `https://barnettjr.github.io/FanSportsApp/` → tap **Share** → **Add to Home Screen**.
* **Android (Chrome):** Tap menu `⋮` → **Install App / Add to Home screen**.
