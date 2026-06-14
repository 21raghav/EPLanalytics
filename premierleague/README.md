# EPL Analytics

A full-stack Premier League analytics platform with ML-powered match predictions, live standings, player stats, and upcoming fixture tracking.

**Live site:** [epl-analytics.vercel.app](https://epl-analytics.vercel.app/)

---

## What it does

- **Standings** — season-by-season table with points, GD, xG, and a form streak indicator for each team
- **Match Predictor** — select any two teams and get win/draw/loss probabilities from a Random Forest model trained on 7 seasons of data
- **Score Predictor** — Poisson model generates expected goals and the top most-likely scorelines
- **Head-to-Head** — historical record between any two teams over the last 5 meetings
- **Team Pages** — per-team match history, xG trend chart, season-over-season comparison
- **Players** — gameweek-level player stats with position-aware performance scores
- **Gameweek** — current gameweek fixtures and results
- **Predictions Audit** — model predictions vs actual results with accuracy and precision metrics

---

## Architecture

The platform is a **polyglot microservice setup** — each backend uses the right tool for its job, and the frontend only ever talks to a single gateway URL.

```
                ┌──────────────────────────────────────────────┐
  Browser ──▶   │  Next.js frontend  (Vercel)                  │
                │  /py-api/* rewrite → BACKEND_URL              │
                └───────────────────────┬──────────────────────┘
                                         │
                ┌────────────────────────▼─────────────────────┐
                │  Node.js / Express gateway  (:8000)           │
                │  • serves data from MongoDB:                  │
                │    standings, teams, players, gameweek,       │
                │    head-to-head, matches, upcoming            │
                │  • cron job refreshes data every 2h           │
                │  • proxies prediction requests ──────────┐    │
                └──────────────────────────────────────────┼────┘
                                                            │
                ┌───────────────────────────────────────────▼──┐
                │  Python / FastAPI ML service  (:8001)         │
                │  • Random Forest (W/D/L) + Poisson (scores)   │
                │  • /predict, /predict_score, /predictions     │
                └───────────────────────────────────────────────┘
```

**Why two backends?** The machine learning requires Python (scikit-learn / scipy / pandas), while the data/web layer is best served by Node + Express + MongoDB. Rather than force everything into one language, the **Node gateway is the single front door** and proxies the prediction endpoints over HTTP to the dedicated Python ML service.

| Service | Tech | Responsibility |
|---|---|---|
| Frontend | Next.js 16, React 19, TypeScript, Tailwind CSS 4, Recharts | UI, charts, calls the gateway via a `/py-api/*` rewrite |
| Gateway | Node.js, Express, Mongoose (MongoDB), node-cron | Data API + scheduled refresh; proxies ML calls |
| ML service | FastAPI, Python 3.11, scikit-learn, scipy, pandas, numpy | Match outcome & scoreline predictions |
| Data | [vaastav/Fantasy-Premier-League](https://github.com/vaastav/Fantasy-Premier-League) GitHub repo (CSV) | 7 seasons: 2019-20 → 2025-26 |
| Deployment | Vercel (frontend), backends hosted separately | — |

---

## How the ML works

**Match outcome (W/D/L):**
A `RandomForestClassifier` (50 estimators) is trained on matches up to July 2024. Features are computed as 3-game rolling averages per team:

- Goals for / against
- Expected goals (xG), expected assists (xA), expected goals conceded (xGC)
- Threat, creativity, saves
- Encoded venue (home/away), opponent, hour, day of week

**Scoreline prediction:**
A Poisson model uses each team's attack and defense strength relative to league averages to produce expected goals, then computes probabilities across all scorelines up to 6-6.

---

## Data pipeline

Match and player data is sourced from the FPL GitHub repo covering 7 seasons (2019-20 through 2025-26). The Node gateway persists it to MongoDB and refreshes it on a 2-hour cron schedule; the Python ML service loads the match data (cached to `data/matches.csv`) to train its models on startup and via its own background refresh.

---

## Local setup

Copy `.env.example` to `.env` and fill in `MONGODB_URI`, `CORS_ORIGINS`, `ALLOWED_HOSTS`, `ML_SERVICE_URL`, and `BACKEND_URL` as needed.

**1. Python ML service** (port 8001)
```bash
python -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
uvicorn backend.main:app --reload --port 8001
```

**2. Node gateway** (port 8000)
```bash
cd server
npm install
npm run seed   # one-time: load match/player data into MongoDB
npm run dev
```

**3. Frontend** (port 3000)
```bash
cd frontend
npm install
npm run dev    # BACKEND_URL defaults to http://localhost:8000
```

Open [http://localhost:3000](http://localhost:3000).
