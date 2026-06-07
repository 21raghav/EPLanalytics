const express = require('express');
const router = express.Router();
const Player = require('../models/Player');

const POSITION_WEIGHTS = {
  GK:  { saves: 3, clean_sheets: 5, penalties_saved: 8, minutes: 0.01, xgc: -1, goals_conceded: -1 },
  DEF: { clean_sheets: 4, tackles: 2, clearances: 1.5, recoveries: 1, goals: 6, assists: 4, xgc: -0.5, creativity: 0.05, minutes: 0.01 },
  MID: { goals: 5, assists: 4, xg: 3, xa: 3, creativity: 0.1, threat: 0.08, ict_index: 0.3, minutes: 0.01 },
  FWD: { goals: 5, assists: 3, xg: 3, threat: 0.1, ict_index: 0.2, minutes: 0.01 },
};

function computeRating(p) {
  const weights = POSITION_WEIGHTS[p.position] || {};
  let rating = 0;
  for (const [stat, w] of Object.entries(weights)) {
    rating += (p[stat] || 0) * w;
  }
  return Math.round(rating * 10) / 10;
}

async function aggregatePlayers(matchFilter = {}) {
  const pipeline = [
    ...(Object.keys(matchFilter).length ? [{ $match: matchFilter }] : []),
    {
      $group: {
        _id: { name: '$name', position: '$position', team: '$team' },
        appearances: { $sum: '$starts' },
        minutes: { $sum: '$minutes' },
        goals: { $sum: '$goals_scored' },
        assists: { $sum: '$assists' },
        clean_sheets: { $sum: '$clean_sheets' },
        goals_conceded: { $sum: '$goals_conceded' },
        saves: { $sum: '$saves' },
        penalties_saved: { $sum: '$penalties_saved' },
        yellow_cards: { $sum: '$yellow_cards' },
        red_cards: { $sum: '$red_cards' },
        bonus: { $sum: '$bonus' },
        total_points: { $sum: '$total_points' },
        influence: { $sum: '$influence' },
        creativity: { $sum: '$creativity' },
        threat: { $sum: '$threat' },
        ict_index: { $sum: '$ict_index' },
        xg: { $sum: '$expected_goals' },
        xa: { $sum: '$expected_assists' },
        xgi: { $sum: '$expected_goal_involvements' },
        xgc: { $sum: '$expected_goals_conceded' },
        tackles: { $sum: '$tackles' },
        recoveries: { $sum: '$recoveries' },
        clearances: { $sum: '$clearances_blocks_interceptions' },
      },
    },
    { $match: { minutes: { $gte: 270 } } },
    {
      $project: {
        _id: 0,
        name: '$_id.name', position: '$_id.position', team: '$_id.team',
        appearances: 1, minutes: 1, goals: 1, assists: 1, clean_sheets: 1,
        goals_conceded: 1, saves: 1, penalties_saved: 1, yellow_cards: 1,
        red_cards: 1, bonus: 1, total_points: 1, influence: 1, creativity: 1,
        threat: 1, ict_index: 1, xg: 1, xa: 1, xgi: 1, xgc: 1,
        tackles: 1, recoveries: 1, clearances: 1,
      },
    },
  ];

  const players = await Player.aggregate(pipeline);

  return players.map(p => {
    const mins90 = (p.minutes / 90) || 0.001;
    return {
      ...p,
      goals_per90: Math.round(p.goals / mins90 * 100) / 100,
      assists_per90: Math.round(p.assists / mins90 * 100) / 100,
      xg_per90: Math.round(p.xg / mins90 * 100) / 100,
      saves_per90: Math.round(p.saves / mins90 * 100) / 100,
      tackles_per90: Math.round(p.tackles / mins90 * 100) / 100,
      xg: Math.round(p.xg * 100) / 100,
      xa: Math.round(p.xa * 100) / 100,
      xgi: Math.round(p.xgi * 100) / 100,
      xgc: Math.round(p.xgc * 100) / 100,
      creativity: Math.round(p.creativity * 10) / 10,
      threat: Math.round(p.threat * 10) / 10,
      influence: Math.round(p.influence * 10) / 10,
      ict_index: Math.round(p.ict_index * 10) / 10,
      rating: computeRating(p),
    };
  });
}

router.get('/players', async (req, res) => {
  try {
    const { team, position } = req.query;
    const limit = Math.min(parseInt(req.query.limit) || 50, 200);
    const sortBy = req.query.sort_by || 'rating';

    const filter = {};
    if (team) filter.team = team;
    if (position) filter.position = position;

    let players = await aggregatePlayers(filter);

    const sortMap = {
      rating: 'rating', goals: 'goals', assists: 'assists',
      points: 'total_points', minutes: 'minutes', xg: 'xg',
      xa: 'xa', clean_sheets: 'clean_sheets', saves: 'saves', tackles: 'tackles',
    };
    const sortCol = sortMap[sortBy] || 'rating';
    players.sort((a, b) => (b[sortCol] || 0) - (a[sortCol] || 0));
    players = players.slice(0, limit);

    res.json({ players, total: players.length });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/players/top_by_position', async (req, res) => {
  try {
    const limit = Math.min(parseInt(req.query.limit) || 5, 20);
    const all = await aggregatePlayers();
    const result = {};

    for (const pos of ['GK', 'DEF', 'MID', 'FWD']) {
      result[pos] = all
        .filter(p => p.position === pos)
        .sort((a, b) => b.rating - a.rating)
        .slice(0, limit)
        .map(p => {
          const base = { name: p.name, team: p.team, minutes: p.minutes, rating: p.rating };
          if (pos === 'GK') return { ...base, saves: p.saves, clean_sheets: p.clean_sheets, goals_conceded: p.goals_conceded, saves_per90: p.saves_per90 };
          if (pos === 'DEF') return { ...base, clean_sheets: p.clean_sheets, tackles: p.tackles, clearances: p.clearances, goals: p.goals, assists: p.assists };
          if (pos === 'MID') return { ...base, goals: p.goals, assists: p.assists, xg: p.xg, xa: p.xa, creativity: p.creativity };
          return { ...base, goals: p.goals, assists: p.assists, xg: p.xg, goals_per90: p.goals_per90, threat: p.threat };
        });
    }

    res.json({ positions: result });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/players/team_overview', async (req, res) => {
  try {
    const { team } = req.query;
    if (!team) return res.status(400).json({ error: 'team required' });

    const players = await aggregatePlayers({ team });
    if (!players.length) return res.json({ players: [], standouts: [], error: `No players found for ${team}` });

    const sorted = [...players].sort((a, b) => b.rating - a.rating);
    const standoutNames = new Set();

    for (const pos of ['GK', 'DEF', 'MID', 'FWD']) {
      const top = sorted.find(p => p.position === pos);
      if (top) standoutNames.add(top.name);
    }
    const topScorer = [...players].sort((a, b) => b.goals - a.goals)[0];
    if (topScorer?.goals > 0) standoutNames.add(topScorer.name);
    const topAssister = [...players].sort((a, b) => b.assists - a.assists)[0];
    if (topAssister?.assists > 0) standoutNames.add(topAssister.name);
    const topPoints = [...players].sort((a, b) => b.total_points - a.total_points)[0];
    if (topPoints) standoutNames.add(topPoints.name);

    const playersOut = sorted.map(p => ({ ...p, is_standout: standoutNames.has(p.name) }));
    res.json({ team, players: playersOut, standouts: playersOut.filter(p => p.is_standout), total: playersOut.length });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/player/:player_name', async (req, res) => {
  try {
    const rows = await Player.find({ name: req.params.player_name }).sort({ GW: 1 }).lean();
    if (!rows.length) return res.json({ error: `Player '${req.params.player_name}' not found` });

    const info = rows[0];
    const gameweeks = rows.map(r => ({
      gw: r.GW,
      opponent: r.opponent_team,
      was_home: r.was_home,
      minutes: r.minutes,
      goals: r.goals_scored,
      assists: r.assists,
      clean_sheets: r.clean_sheets,
      saves: r.saves,
      goals_conceded: r.goals_conceded,
      xg: Math.round((r.expected_goals || 0) * 100) / 100,
      xa: Math.round((r.expected_assists || 0) * 100) / 100,
      total_points: r.total_points,
      bonus: r.bonus,
      influence: Math.round((r.influence || 0) * 10) / 10,
      creativity: Math.round((r.creativity || 0) * 10) / 10,
      threat: Math.round((r.threat || 0) * 10) / 10,
      yellow_cards: r.yellow_cards,
      red_cards: r.red_cards,
    }));

    const sum = (col) => rows.reduce((s, r) => s + (r[col] || 0), 0);
    res.json({
      name: req.params.player_name,
      position: info.position,
      team: info.team,
      gameweeks,
      season_totals: {
        goals: sum('goals_scored'), assists: sum('assists'), clean_sheets: sum('clean_sheets'),
        saves: sum('saves'), minutes: sum('minutes'), total_points: sum('total_points'),
        xg: Math.round(sum('expected_goals') * 100) / 100,
        xa: Math.round(sum('expected_assists') * 100) / 100,
        bonus: sum('bonus'), yellow_cards: sum('yellow_cards'), red_cards: sum('red_cards'),
        appearances: rows.filter(r => r.minutes > 0).length,
      },
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
