# RosterIQ — Simple \$0 GitHub-Only Setup (Phone & Mac)

**No build step. No `npm`. No Cloudflare. No local server.**

---

## Step 1: Host `index.html` on GitHub Pages (15 seconds)

1. Upload `index.html` (and optionally `scripts/sync-yahoo.mjs` + `.github/workflows/sync-yahoo.yml` for live Yahoo sync) to `https://github.com/barnettjr/FanSportsApp`.
2. In **Settings → Pages**, leave **Source** set to **Deploy from a branch** → **`main`** → **`/ (root)`**.
3. Open `https://barnettjr.github.io/FanSportsApp/` — it works immediately in Demo Mode on both Mac and Phone!

---

## Step 2: Create a GitHub Token & Private Sync Gist (2 minutes)

Your live Yahoo leagues, refresh token, and personal notes/keepers are stored in a **Secret (Private) GitHub Gist** — nobody else can see them.

1. Open [Create GitHub Token](https://github.com/settings/tokens/new?description=RosterIQ+Fantasy+Sync&scopes=gist,workflow) (make sure **`gist`** and **`workflow`** are checked) → **Generate token** → copy it (`ghp_...`).
2. Open `https://barnettjr.github.io/FanSportsApp/` → tap **Connect Yahoo**.
3. Paste your GitHub Token and tap **Create Private Gist** — copy the returned **Private Sync Gist ID**.

---

## Step 3: Create Your Free Read-Only Yahoo Developer App (2 minutes)

1. Go to [developer.yahoo.com/apps/create/](https://developer.yahoo.com/apps/create/) and sign in with Yahoo.
2. Fill in:
   - **Application Name:** `RosterIQ Personal`
   - **Application Type:** `Web Application`
   - **Homepage URL:** `https://barnettjr.github.io/FanSportsApp/`
   - **Redirect URI(s):** `https://barnettjr.github.io/FanSportsApp/`
   - **API Permissions:** Check **Fantasy Sports** → **Read** (`fspt-r`).
3. Click **Create App** and copy your **Client ID** and **Client Secret**.

---

## Step 4: Add 4 Secrets & Sign In Once (1 minute)

Go to `https://github.com/barnettjr/FanSportsApp/settings/secrets/actions` and add these 4 repository secrets:

| Secret Name | Value |
|---|---|
| `YAHOO_CLIENT_ID` | Your Yahoo App Client ID |
| `YAHOO_CLIENT_SECRET` | Your Yahoo App Client Secret |
| `SYNC_GIST_ID` | Your Private Sync Gist ID from Step 2 |
| `GIST_PAT` | Your GitHub Token (`ghp_...`) from Step 2 |

Then make sure `scripts/sync-yahoo.mjs` and `.github/workflows/sync-yahoo.yml` are in your repo, open `https://barnettjr.github.io/FanSportsApp/` → **Connect Yahoo**, paste your **Yahoo Client ID**, click **Save Settings**, and tap **Sign In with Yahoo (Read-Only)**.

---

## Add to Your Phone Home Screen
* **iPhone (Safari):** Open `https://barnettjr.github.io/FanSportsApp/` → **Share** → **Add to Home Screen**.
* **Android (Chrome):** Menu `⋮` → **Install App / Add to Home screen**.
