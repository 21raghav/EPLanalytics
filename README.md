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

## Stack

| Layer | Tech |
|---|---|
| Frontend | Next.js 16, React 19, TypeScript, Tailwind CSS 4, Recharts |
| Backend | FastAPI, Python 3.11, uvicorn |
| ML | scikit-learn (Random Forest), scipy (Poisson), pandas, numpy |
| Data | [vaastav/Fantasy-Premier-League](https://github.com/vaastav/Fantasy-Premier-League) GitHub repo (CSV) |
| Deployment | Vercel (frontend), backend hosted separately |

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

Data is scraped from the FPL GitHub repo on startup (or from a cached `data/matches.csv`) and automatically refreshed every 2 hours in a background thread. The pipeline covers 7 seasons: 2019-20 through 2025-26.

---

## Local setup

**Backend**
```bash
python -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
uvicorn backend.main:app --reload
```

**Frontend**
```bash
cd frontend
npm install
npm run dev
```

Copy `.env.example` to `.env` and set `CORS_ORIGINS` and `ALLOWED_HOSTS` as needed.
