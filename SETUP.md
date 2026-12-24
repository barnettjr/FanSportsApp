# RosterIQ MLB v2.2.0 — \$0 Hosting & Google Drive Auto-Sync Setup

No Yahoo API. No Cloudflare. No GitHub Actions. No `npm` build step. Just clean static files (`index.html`, `styles.css`, and `js/`).

---

## Step 1: Host on GitHub Pages (15 seconds)

1. Push **`index.html`**, **`styles.css`**, and the **`js/`** folder (`vendor.js`, `engine.js`, `app.js`) to the root of `https://github.com/barnettjr/FanSportsApp`.
2. Under **Settings → Pages**, keep **Source** on **Deploy from a branch** → **`main`** → **`/ (root)`**.
3. Open `https://barnettjr.github.io/FanSportsApp/` — live MLB stats load automatically right away!

---

## Step 2: Set Up Free Google Drive Sync (Mac ↔ Phone, 2 minutes)

Google Drive sync uses **Google Identity Services** directly in your browser (`drive.file` scope — RosterIQ can ONLY access its own `rosteriq-mlb-league.json` file, never your other Drive files). No Client Secret or server needed.

1. Open [Google Cloud Console](https://console.cloud.google.com/) and create a free project (e.g., `RosterIQ MLB`).
2. Go to **APIs & Services → Library** → search **Google Drive API** → click **Enable**.
3. Go to **APIs & Services → OAuth consent screen** (or **Google Auth Platform → Audience**):
   - Choose **External** → enter App Name (`RosterIQ`) and your email.
   - Under **Test users**, add your own Gmail address → Save.
4. Go to **APIs & Services → Credentials → + Create Credentials → OAuth client ID**:
   - **Application type:** `Web application`
   - **Authorized JavaScript origins:** Add `https://barnettjr.github.io`
   - Click **Create** and copy the **Client ID** (`...apps.googleusercontent.com`).
5. **Make it 1-click Google Login on every device (recommended):**
   - Paste your Client ID into `<meta name="google-client-id" content="YOUR_CLIENT_ID_HERE" />` near the top of `index.html` and commit/push to GitHub. (An OAuth Web Client ID is public — no secret is involved.)
   - From then on, tapping **Drive** on your Mac or phone goes straight to **Sign in with Google** with zero setup!
   - Alternatively, paste the Client ID in the **Drive** dialog once on your Mac and click **Copy Phone Login Link** to auto-configure your phone with one tap.

---

## Add to Your Phone Home Screen
* **iPhone (Safari):** Open `https://barnettjr.github.io/FanSportsApp/` → **Share** → **Add to Home Screen**.
* **Android (Chrome):** Menu `⋮` → **Install App / Add to Home screen**.
