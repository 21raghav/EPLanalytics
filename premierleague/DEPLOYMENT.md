# Deployment Guide

This project has two parts that deploy separately:
- **Backend** (FastAPI) → [Render](https://render.com) (free tier)
- **Frontend** (Next.js) → [Vercel](https://vercel.com) (free tier)

Both are free. No credit card required.

---

## Step 1 — Test the production build locally

Before pushing anything, confirm the frontend builds without errors:

```bash
cd /Users/raghavgulati/premierleague/frontend
npm run build
```

Fix any TypeScript or build errors before continuing. A successful build prints
`✓ Compiled successfully`.

---

## Step 2 — Create a new GitHub repository

Your current git remotes point to unrelated projects. You need a clean repo.

1. Go to https://github.com/new
2. Name it `premierleague` (or anything you like)
3. Set it to **Private** (recommended — don't expose your code publicly yet)
4. Do **not** add a README or .gitignore (you already have one)
5. Click **Create repository**

GitHub will show you a URL like `git@github.com:21raghav/premierleague.git`.

---

## Step 3 — Push your code to GitHub

Run these commands from your project root:

```bash
cd /Users/raghavgulati/premierleague

# Add the new remote (replace the URL with your actual repo URL from Step 2)
git remote add deploy git@github.com:21raghav/premierleague.git

# Stage all project files (your .gitignore will exclude .venv, data/, __pycache__, node_modules)
git add .

# Commit
git commit -m "initial commit — premier league analytics"

# Push to your new repo
git push deploy main
```

> If GitHub says `main` doesn't exist, try: `git push deploy karl-updates:main`

Verify on GitHub that `data/`, `.venv/`, `node_modules/`, and `__pycache__/` are
**not** present in the repo. If they are, your `.gitignore` didn't apply — run
`git rm -r --cached data/ .venv/ frontend/node_modules/` then commit again.

---

## Step 4 — Deploy the backend on Render

1. Go to https://render.com and sign up (use GitHub login)
2. Click **New → Web Service**
3. Connect your GitHub account and select your `premierleague` repo
4. Configure the service:

| Setting | Value |
|---|---|
| **Name** | `premierleague-api` |
| **Root Directory** | *(leave blank)* |
| **Runtime** | `Python 3` |
| **Build Command** | `pip install -r requirements.txt` |
| **Start Command** | `python3 -m uvicorn backend.main:app --host 0.0.0.0 --port $PORT` |
| **Instance Type** | Free |

5. Scroll down to **Environment Variables** and add:

| Key | Value |
|---|---|
| `APP_ENV` | `production` |
| `CORS_ORIGINS` | *(leave blank for now — fill in after Step 5)* |
| `ALLOWED_HOSTS` | *(your Render hostname — e.g. `premierleague-api.onrender.com`)* |

6. Click **Create Web Service**

Render will build and deploy. It takes 2–5 minutes the first time. Watch the
logs — you should see `[startup] Auto-refresh scheduled every Xh` when it's ready.

7. **Copy your backend URL** — it looks like `https://premierleague-api.onrender.com`.
   You'll need it in the next step.

> **Note:** Free Render services spin down after 15 minutes of inactivity and take
> ~30 seconds to cold-start. This is fine for a portfolio project.

---

## Step 5 — Deploy the frontend on Vercel

1. Go to https://vercel.com and sign up (use GitHub login)
2. Click **Add New → Project**
3. Import your `premierleague` repo
4. Configure the project:

| Setting | Value |
|---|---|
| **Framework Preset** | `Next.js` |
| **Root Directory** | `frontend` |
| **Build Command** | `npm run build` *(auto-detected)* |
| **Output Directory** | `.next` *(auto-detected)* |

5. Expand **Environment Variables** and add:

| Key | Value |
|---|---|
| `BACKEND_URL` | `https://premierleague-api.onrender.com` *(your Render URL from Step 4)* |

6. Click **Deploy**

Vercel builds and deploys in ~1 minute. When done, copy your Vercel URL —
it looks like `https://premierleague-abc123.vercel.app`.

---

## Step 6 — Connect backend CORS to your Vercel URL

Now that you have both URLs, update the backend environment variable on Render:

1. Go to your Render service dashboard → **Environment**
2. Set `CORS_ORIGINS` to your Vercel URL: `https://premierleague-abc123.vercel.app`
3. Set `ALLOWED_HOSTS` to your Render hostname: `premierleague-api.onrender.com`
4. Click **Save Changes** — Render will automatically redeploy

---

## Step 7 — Smoke test everything

Open your Vercel URL in the browser and check each page:

- [ ] Home / standings page loads
- [ ] Team page works and shows charts
- [ ] Players page loads
- [ ] Predictions page loads
- [ ] Upcoming fixtures bar scrolls at the top
- [ ] `/py-api/health` returns `{"status": "ok", ...}` (open in browser directly)

If the frontend loads but data doesn't appear, open browser DevTools → Network
tab and look for failed `/py-api/` requests. The most common causes:
- Wrong `BACKEND_URL` on Vercel (check it has no trailing slash)
- CORS not updated on Render (Step 6)
- Render service still cold-starting (wait 30s and refresh)

---

## Step 8 — Custom domain (optional)

If you want `yourname.com` instead of `.vercel.app`:

1. Buy a domain from Namecheap / Cloudflare Registrar (~$10/year)
2. In Vercel dashboard → your project → **Settings → Domains** → add your domain
3. Follow Vercel's DNS instructions (add a CNAME record at your registrar)
4. Update `CORS_ORIGINS` on Render to your custom domain

---

## Environment variable reference

| Variable | Where set | Example value |
|---|---|---|
| `APP_ENV` | Render | `production` |
| `CORS_ORIGINS` | Render | `https://premierleague-abc123.vercel.app` |
| `ALLOWED_HOSTS` | Render | `premierleague-api.onrender.com` |
| `BACKEND_URL` | Vercel | `https://premierleague-api.onrender.com` |

---

## Future deploys

After the initial setup, every `git push deploy main` will automatically trigger
a redeploy on both Render and Vercel. No manual steps needed.
