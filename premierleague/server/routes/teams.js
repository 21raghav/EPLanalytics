const express = require('express');
const router = express.Router();
const Match = require('../models/Match');

router.get('/teams', async (req, res) => {
  try {
    const teams = await Match.distinct('team');
    res.json({ teams: teams.sort() });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/team/:team_name/form', async (req, res) => {
  try {
    const n = Math.min(parseInt(req.query.n) || 10, 50);
    const matches = await Match.find({ team: req.params.team_name })
      .sort({ date: -1 }).limit(n).lean();

    if (!matches.length) return res.json({ error: `Team '${req.params.team_name}' not found` });

    const form = matches.map(m => ({
      date: m.date.toISOString().split('T')[0],
      opponent: m.opponent,
      venue: m.venue,
      result: m.result,
      gf: m.gf,
      ga: m.ga,
      xg: m.xg != null ? Math.round(m.xg * 100) / 100 : null,
    }));

    res.json({
      team: req.params.team_name,
      form,
      summary: {
        wins: form.filter(f => f.result === 'W').length,
        draws: form.filter(f => f.result === 'D').length,
        losses: form.filter(f => f.result === 'L').length,
        goals_scored: form.reduce((s, f) => s + (f.gf || 0), 0),
        goals_conceded: form.reduce((s, f) => s + (f.ga || 0), 0),
      },
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/head2head', async (req, res) => {
  try {
    const { team1, team2 } = req.query;
    const limit = Math.min(parseInt(req.query.limit) || 10, 50);
    if (!team1 || !team2) return res.status(400).json({ error: 'team1 and team2 required' });

    const matches = await Match.find({ team: team1, opponent: team2 })
      .sort({ date: -1 }).limit(limit).lean();

    const matchList = matches.map(m => ({
      date: m.date.toISOString().split('T')[0],
      venue: m.venue,
      result: m.result,
      gf: m.gf,
      ga: m.ga,
      xg: m.xg != null ? Math.round(m.xg * 100) / 100 : null,
      season: m.season,
      round: m.round,
    }));

    const wins = matchList.filter(m => m.result === 'W').length;
    const draws = matchList.filter(m => m.result === 'D').length;
    const losses = matchList.filter(m => m.result === 'L').length;
    const total = matchList.length || 1;

    res.json({
      team: team1, opponent: team2,
      total_matches: matchList.length,
      wins, draws, losses,
      avg_goals_scored: Math.round(matchList.reduce((s, m) => s + (m.gf || 0), 0) / total * 100) / 100,
      avg_goals_conceded: Math.round(matchList.reduce((s, m) => s + (m.ga || 0), 0) / total * 100) / 100,
      matches: matchList,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/team/:team_name/xg_trend', async (req, res) => {
  try {
    const season = req.query.season || '2025-26';
    const matches = await Match.find({ team: req.params.team_name, season }).sort({ date: 1 }).lean();
    if (!matches.length) return res.json({ error: `No data for ${req.params.team_name} in ${season}` });

    let cumGf = 0, cumXg = 0, cumGa = 0, cumXgc = 0;
    const trend = matches.map(m => {
      cumGf += m.gf || 0;
      cumXg += m.xg || 0;
      cumGa += m.ga || 0;
      cumXgc += m.xgc || 0;
      return {
        date: m.date.toISOString().split('T')[0],
        round: m.round,
        gf: m.gf,
        xg: m.xg != null ? Math.round(m.xg * 100) / 100 : null,
        ga: m.ga,
        xgc: m.xgc != null ? Math.round(m.xgc * 100) / 100 : null,
        cum_gf: cumGf,
        cum_xg: Math.round(cumXg * 100) / 100,
        cum_ga: cumGa,
        cum_xgc: Math.round(cumXgc * 100) / 100,
        opponent: m.opponent,
        venue: m.venue,
        result: m.result,
      };
    });

    res.json({ team: req.params.team_name, season, trend });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/team/:team_name/season_points', async (req, res) => {
  try {
    const seasonList = (req.query.seasons || '2025-26,2024-25').split(',').map(s => s.trim());
    const result = {};

    for (const s of seasonList) {
      const matches = await Match.find({ team: req.params.team_name, season: s }).sort({ date: 1 }).lean();
      if (!matches.length) continue;
      let cumPoints = 0;
      result[s] = matches.map((m, i) => {
        if (m.result === 'W') cumPoints += 3;
        else if (m.result === 'D') cumPoints += 1;
        return { match: i + 1, round: m.round, points: cumPoints, result: m.result, opponent: m.opponent };
      });
    }

    res.json({ team: req.params.team_name, seasons: result });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/team/:team_name/stats', async (req, res) => {
  try {
    const season = req.query.season || '2025-26';
    const matches = await Match.find({ team: req.params.team_name, season }).sort({ date: 1 }).lean();
    if (!matches.length) return res.json({ error: `No data for ${req.params.team_name} in ${season}` });

    const allSeasons = await Match.distinct('season', { team: req.params.team_name });

    const wins = matches.filter(m => m.result === 'W').length;
    const draws = matches.filter(m => m.result === 'D').length;
    const losses = matches.filter(m => m.result === 'L').length;
    const gf = matches.reduce((s, m) => s + (m.gf || 0), 0);
    const ga = matches.reduce((s, m) => s + (m.ga || 0), 0);
    const cleanSheets = matches.filter(m => m.ga === 0).length;
    const home = matches.filter(m => m.venue === 'Home');
    const away = matches.filter(m => m.venue === 'Away');

    const teamRecord = arr => ({
      played: arr.length,
      wins: arr.filter(m => m.result === 'W').length,
      draws: arr.filter(m => m.result === 'D').length,
      losses: arr.filter(m => m.result === 'L').length,
      gf: arr.reduce((s, m) => s + (m.gf || 0), 0),
      ga: arr.reduce((s, m) => s + (m.ga || 0), 0),
    });

    const recent = matches.slice(-10).reverse();

    res.json({
      team: req.params.team_name,
      season,
      available_seasons: allSeasons.sort(),
      played: matches.length,
      wins, draws, losses, gf, ga,
      gd: gf - ga,
      points: wins * 3 + draws,
      clean_sheets: cleanSheets,
      xg: Math.round(matches.reduce((s, m) => s + (m.xg || 0), 0) * 10) / 10,
      xa: Math.round(matches.reduce((s, m) => s + (m.xa || 0), 0) * 10) / 10,
      xgc: Math.round(matches.reduce((s, m) => s + (m.xgc || 0), 0) * 10) / 10,
      avg_threat: Math.round(matches.reduce((s, m) => s + (m.threat || 0), 0) / (matches.length || 1) * 10) / 10,
      avg_creativity: Math.round(matches.reduce((s, m) => s + (m.creativity || 0), 0) / (matches.length || 1) * 10) / 10,
      form: matches.slice(-5).map(m => m.result),
      home_record: teamRecord(home),
      away_record: teamRecord(away),
      recent_matches: recent.map(m => ({
        date: m.date.toISOString().split('T')[0],
        opponent: m.opponent,
        venue: m.venue,
        result: m.result,
        gf: m.gf,
        ga: m.ga,
        xg: m.xg != null ? Math.round(m.xg * 100) / 100 : null,
        round: m.round,
      })),
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
