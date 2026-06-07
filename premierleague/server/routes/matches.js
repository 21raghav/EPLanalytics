const express = require('express');
const router = express.Router();
const Match = require('../models/Match');
const Fixture = require('../models/Fixture');

router.get('/upcoming', async (req, res) => {
  try {
    const fixtures = await Fixture.find().sort({ date: 1 }).lean();
    res.json({ fixtures });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/matches', async (req, res) => {
  try {
    const { team, season } = req.query;
    const limit = Math.min(parseInt(req.query.limit) || 50, 500);
    const filter = {};
    if (team) filter.team = team;
    if (season) filter.season = season;

    const matches = await Match.find(filter).sort({ date: -1 }).limit(limit).lean();
    res.json({
      matches: matches.map(m => ({
        date: m.date.toISOString().split('T')[0],
        team: m.team,
        opponent: m.opponent,
        venue: m.venue,
        result: m.result,
        gf: m.gf,
        ga: m.ga,
        xg: m.xg != null ? Math.round(m.xg * 100) / 100 : null,
        season: m.season,
        round: m.round,
      })),
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/standings', async (req, res) => {
  try {
    const season = req.query.season || '2025-26';
    const standings = await computeStandings(season, false);
    res.json({ standings, season });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/standings_with_form', async (req, res) => {
  try {
    const season = req.query.season || '2025-26';
    const standings = await computeStandings(season, true);
    res.json({ standings, season });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/gameweek', async (req, res) => {
  try {
    const season = req.query.season || '2025-26';
    let gwRound = req.query.gw_round || '';

    const allMatches = await Match.find({ season }).sort({ date: 1 }).lean();
    if (!allMatches.length) return res.json({ matches: [], rounds: [], season });

    const roundSet = new Set(allMatches.map(m => m.round).filter(Boolean));
    const availableRounds = [...roundSet].sort((a, b) => {
      const numA = parseInt(a.replace(/\D+/, '')) || 0;
      const numB = parseInt(b.replace(/\D+/, '')) || 0;
      return numA - numB;
    });

    if (!gwRound && availableRounds.length) gwRound = availableRounds[availableRounds.length - 1];

    const gwMatches = allMatches.filter(m => m.round === gwRound && m.venue === 'Home');
    res.json({
      matches: gwMatches.map(m => ({
        date: m.date.toISOString().split('T')[0],
        home_team: m.team,
        away_team: m.opponent,
        home_gf: m.gf,
        away_gf: m.ga,
        home_xg: m.xg != null ? Math.round(m.xg * 100) / 100 : null,
        result: m.result,
        round: m.round,
      })),
      rounds: availableRounds,
      current_round: gwRound,
      season,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

async function computeStandings(season, withForm) {
  const matches = await Match.find({ season }).sort({ date: 1 }).lean();
  const teamMap = {};

  for (const m of matches) {
    if (!teamMap[m.team]) {
      teamMap[m.team] = { team: m.team, played: 0, wins: 0, draws: 0, losses: 0, gf: 0, ga: 0, points: 0, xg: 0, xa: 0, _results: [] };
    }
    const t = teamMap[m.team];
    t.played++;
    t.gf += m.gf || 0;
    t.ga += m.ga || 0;
    t.xg += m.xg || 0;
    t.xa += m.xa || 0;
    if (m.result === 'W') { t.wins++; t.points += 3; }
    else if (m.result === 'D') { t.draws++; t.points++; }
    else if (m.result === 'L') t.losses++;
    t._results.push(m.result);
  }

  const standings = Object.values(teamMap).map(t => {
    const entry = {
      team: t.team,
      played: t.played,
      wins: t.wins,
      draws: t.draws,
      losses: t.losses,
      gf: t.gf,
      ga: t.ga,
      gd: t.gf - t.ga,
      points: t.points,
      xg: Math.round(t.xg * 10) / 10,
      xa: Math.round(t.xa * 10) / 10,
    };
    if (withForm) entry.form = t._results.slice(-5);
    return entry;
  });

  standings.sort((a, b) => b.points - a.points || b.gd - a.gd || b.gf - a.gf);
  standings.forEach((t, i) => { t.position = i + 1; });
  return standings;
}

module.exports = router;
