# RosterIQ — Complete \$0 Setup Guide (GitHub Pages + Yahoo + Phone & Mac)

Everything runs **100% free (no credit card required)** and is **strictly read-only** (`fspt-r` scope — RosterIQ can never modify your Yahoo lineup or drop players).

---

## Step 1: Push to GitHub & Enable GitHub Pages (2 minutes)

1. Create a new repository on GitHub (e.g., `FanSportsApp`).
2. Push this project to the `main` branch:
   ```bash
   git init
   git add .
   git commit -m "Initial RosterIQ fantasy app"
   git branch -M main
   git remote add origin https://github.com/<YOUR_GITHUB_USERNAME>/FanSportsApp.git
   git push -u origin main
   ```
3. On GitHub, go to **Settings → Pages → Build and deployment → Source** and choose **GitHub Actions**.
4. The included `.github/workflows/deploy.yml` runs tests, builds the app, and publishes it to:
   ```
   https://<YOUR_GITHUB_USERNAME>.github.io/FanSportsApp/
   ```

---

## Step 2: Deploy Your Free Read-Only Yahoo Proxy on Cloudflare Workers (3 minutes)

Yahoo's Fantasy API blocks direct browser CORS requests and requires a server-side OAuth `Client Secret`. The tiny proxy in `worker/src/index.ts` handles this for **\$0** on Cloudflare's free tier (100,000 requests/day; personal usage is ~50–150/day).

1. Create a free account at [dash.cloudflare.com](https://dash.cloudflare.com) (no credit card required for Workers free tier).
2. In your terminal inside `/Users/barnetjd/FanSportsApp/worker`:
   ```bash
   cd worker
   npx wrangler login
   npx wrangler deploy
   ```
3. Note your deployed Worker URL, e.g.:
   ```
   https://rosteriq-yahoo-proxy.<your-subdomain>.workers.dev
   ```

---

## Step 3: Create Your Free Yahoo Developer App (2 minutes)

1. Go to [developer.yahoo.com/apps/create/](https://developer.yahoo.com/apps/create/) and sign in with your Yahoo account.
2. Fill in:
   - **Application Name:** `RosterIQ Personal`
   - **Application Type:** `Web Application`
   - **Homepage URL:** `https://<YOUR_GITHUB_USERNAME>.github.io/FanSportsApp/`
   - **Redirect URI(s):** `https://rosteriq-yahoo-proxy.<your-subdomain>.workers.dev/auth/callback`
     *(If also testing locally, you can add `http://localhost:8787/auth/callback` too.)*
   - **API Permissions:** Check **Fantasy Sports** → select **Read** (`fspt-r`).
3. Click **Create App** and copy your **Client ID** and **Client Secret**.
4. Store them securely as Cloudflare Worker secrets (they are never committed to GitHub!):
   ```bash
   cd worker
   npx wrangler secret put YAHOO_CLIENT_ID
   npx wrangler secret put YAHOO_CLIENT_SECRET
   ```
5. *(Recommended)* Restrict CORS to your GitHub Pages origin in `worker/wrangler.toml`:
   ```toml
   [vars]
   ALLOWED_ORIGIN = "https://<YOUR_GITHUB_USERNAME>.github.io"
   ```
   Then run `npx wrangler deploy` again.

---

## Step 4: Optional Free Mac ↔ Phone Cloud Sync for Notes & Keepers (1 minute)

Want notes and keeper plans you make on your Mac to show up on your iPhone (and vice versa)? Enable free **Cloudflare KV** on the same Worker:

1. Run:
   ```bash
   cd worker
   npx wrangler kv namespace create USER_STATE
   ```
2. Copy the returned `id`, uncomment the `[[kv_namespaces]]` section in `worker/wrangler.toml`, and paste the `id`.
3. Set a personal passphrase so only you can read/write your notes:
   ```bash
   npx wrangler secret put SYNC_PASSPHRASE
   npx wrangler deploy
   ```
4. In RosterIQ → **Connect Yahoo / Sync Settings**, enter that same passphrase and tap **Push** / **Pull**.

---

## Step 5: Connect & Add to Your Phone Home Screen

1. Open `https://<YOUR_GITHUB_USERNAME>.github.io/FanSportsApp/` on your Mac or iPhone/Android.
2. Tap **Connect Yahoo** → paste your Worker URL → tap **Test Proxy Connection** → tap **Sign In with Yahoo**.
3. Yahoo redirects you right back and automatically pulls all your active **MLB & NFL** leagues, every team's roster, standings, live matchup scoreboard, and top available free agents!
4. **Install on iPhone (Safari):** Tap the **Share** button → **Add to Home Screen**.
   **Install on Android (Chrome):** Tap the menu `⋮` → **Install App / Add to Home screen**.

---

## Alternative: Local-Only Proxy (Zero Cloudflare Account)

If you just want to run live Yahoo sync on your Mac without creating a Cloudflare account:
```bash
# Terminal 1: Start local read-only proxy on http://localhost:8787
YAHOO_CLIENT_ID="your_id" YAHOO_CLIENT_SECRET="your_secret" npm run proxy

# Terminal 2: Start RosterIQ dev server
npm run dev
```
Set Proxy URL to `http://localhost:8787` in **Sync Settings** (and make sure `http://localhost:8787/auth/callback` is listed as a Redirect URI in your Yahoo Developer App).
