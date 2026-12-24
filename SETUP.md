# RosterIQ MLB — \$0 Hosting & Google Drive Sync Setup

No Yahoo API. No Cloudflare. No GitHub Actions. No `npm`. **Just one `index.html` file.**

---

## Step 1: Host on GitHub Pages (15 seconds)

1. Upload **`index.html`** to the root of `https://github.com/barnettjr/FanSportsApp` (you can delete any old `scripts/` or `.github/` folders on GitHub — they aren't needed anymore).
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
5. Open `https://barnettjr.github.io/FanSportsApp/` → tap **Google Drive** → paste your Client ID → tap **Save to Google Drive** (or **Load from Google Drive** on your phone!).

---

## Add to Your Phone Home Screen
* **iPhone (Safari):** Open `https://barnettjr.github.io/FanSportsApp/` → **Share** → **Add to Home Screen**.
* **Android (Chrome):** Menu `⋮` → **Install App / Add to Home screen**.
