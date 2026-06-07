const axios = require('axios');
const { parse } = require('csv-parse/sync');

const FPL_BASE = 'https://raw.githubusercontent.com/vaastav/Fantasy-Premier-League/master/data';
const PLAYER_SEASON = '2025-26';
const SEASONS = ['2019-20', '2020-21', '2021-22', '2022-23', '2023-24', '2024-25', '2025-26'];

async function fetchCSV(url) {
  const res = await axios.get(url, { timeout: 30000 });
  return parse(res.data, { columns: true, skip_empty_lines: true, cast: true });
}

async function fetchSeasonMatches(season) {
  const [fixtures, teams, gw] = await Promise.all([
    fetchCSV(`${FPL_BASE}/${season}/fixtures.csv`),
    fetchCSV(`${FPL_BASE}/${season}/teams.csv`),
    fetchCSV(`${FPL_BASE}/${season}/gws/merged_gw.csv`),
  ]);

  const teamMap = Object.fromEntries(teams.map(t => [t.id, t.name]));

  // Some seasons don't have a team column — derive it from fixture data
  if (!gw[0] || !('team' in gw[0])) {
    const fixHome = Object.fromEntries(fixtures.map(f => [f.id, f.team_h]));
    const fixAway = Object.fromEntries(fixtures.map(f => [f.id, f.team_a]));
    for (const row of gw) {
      const wasHome = row.was_home === true || row.was_home === 'True';
      const teamId = wasHome ? fixHome[row.fixture] : fixAway[row.fixture];
      row.team = teamMap[teamId] || null;
    }
  }

  // Ensure xG columns exist
  for (const row of gw) {
    if (row.expected_goals === undefined) row.expected_goals = 0;
    if (row.expected_assists === undefined) row.expected_assists = 0;
    if (row.expected_goals_conceded === undefined) row.expected_goals_conceded = 0;
  }

  // Group player rows into team-match rows
  const groups = {};
  for (const row of gw) {
    const wasHome = row.was_home === true || row.was_home === 'True';
    const key = `${row.fixture}||${row.team}||${wasHome}`;
    if (!groups[key]) {
      groups[key] = {
        fixture: row.fixture, team: row.team, was_home: wasHome,
        opponent_team: row.opponent_team, kickoff_time: row.kickoff_time,
        team_h_score: row.team_h_score, team_a_score: row.team_a_score,
        round: row.round, xg: 0, xa: 0, xgc: null, saves: 0, threat: 0, creativity: 0,
      };
    }
    const g = groups[key];
    g.xg  += Number(row.expected_goals)        || 0;
    g.xa  += Number(row.expected_assists)       || 0;
    g.saves      += Number(row.saves)           || 0;
    g.threat     += Number(row.threat)          || 0;
    g.creativity += Number(row.creativity)      || 0;
    if (g.xgc === null) g.xgc = Number(row.expected_goals_conceded) || 0;
  }

  // Transform into match documents
  const rows = [];
  for (const g of Object.values(groups)) {
    const homeScore = Number(g.team_h_score);
    const awayScore = Number(g.team_a_score);
    if (!g.team || isNaN(homeScore) || isNaN(awayScore)) continue;

    const gf = g.was_home ? homeScore : awayScore;
    const ga = g.was_home ? awayScore : homeScore;
    const kickoff = new Date(g.kickoff_time);

    rows.push({
      date: kickoff,
      time: kickoff.toTimeString().slice(0, 5),
      round: `Matchweek ${g.round}`,
      day: kickoff.toLocaleDateString('en-US', { weekday: 'short' }),
      venue: g.was_home ? 'Home' : 'Away',
      result: gf > ga ? 'W' : gf < ga ? 'L' : 'D',
      gf, ga,
      opponent: teamMap[g.opponent_team] || String(g.opponent_team),
      xg:        Math.round(g.xg  * 100) / 100,
      xa:        Math.round(g.xa  * 100) / 100,
      xgc:       g.xgc !== null ? Math.round(g.xgc * 100) / 100 : null,
      threat:    Math.round(g.threat     * 10) / 10,
      creativity:Math.round(g.creativity * 10) / 10,
      saves:     Math.round(g.saves),
      season, team: g.team,
    });
  }

  return rows;
}

async function fetchAllSeasonMatches() {
  const all = [];
  for (const season of SEASONS) {
    try {
      const rows = await fetchSeasonMatches(season);
      all.push(...rows);
      console.log(`  [fpl] ${season}: ${rows.length} match rows`);
    } catch (err) {
      console.log(`  [fpl] ${season}: skipped — ${err.message}`);
    }
  }
  return all;
}

async function fetchPlayerGameweeks() {
  const url = `${FPL_BASE}/${PLAYER_SEASON}/gws/merged_gw.csv`;
  const res = await axios.get(url, { timeout: 30000 });
  const records = parse(res.data, { columns: true, skip_empty_lines: true, cast: true });

  const NUM_COLS = [
    'minutes', 'goals_scored', 'assists', 'clean_sheets', 'goals_conceded',
    'saves', 'penalties_saved', 'penalties_missed', 'yellow_cards', 'red_cards',
    'bonus', 'bps', 'influence', 'creativity', 'threat', 'ict_index',
    'expected_goals', 'expected_assists', 'expected_goal_involvements',
    'expected_goals_conceded', 'total_points', 'starts',
    'clearances_blocks_interceptions', 'recoveries', 'tackles',
  ];

  return records.map(row => {
    const doc = { ...row, season: PLAYER_SEASON };
    for (const col of NUM_COLS) {
      if (doc[col] !== undefined) {
        doc[col] = isNaN(Number(doc[col])) ? 0 : Number(doc[col]);
      }
    }
    // CSV stores booleans as "True"/"False" strings
    if (doc.was_home !== undefined) {
      doc.was_home = doc.was_home === true || doc.was_home === 'True';
    }
    return doc;
  });
}

async function fetchUpcomingFixtures() {
  const fixturesUrl = `${FPL_BASE}/${PLAYER_SEASON}/fixtures.csv`;
  const teamsUrl = `${FPL_BASE}/${PLAYER_SEASON}/teams.csv`;

  const [fixturesRes, teamsRes] = await Promise.all([
    axios.get(fixturesUrl, { timeout: 30000 }),
    axios.get(teamsUrl, { timeout: 30000 }),
  ]);

  const fixtures = parse(fixturesRes.data, { columns: true, skip_empty_lines: true, cast: true });
  const teams = parse(teamsRes.data, { columns: true, skip_empty_lines: true, cast: true });
  const teamMap = Object.fromEntries(teams.map(t => [t.id, t.name]));

  return fixtures
    .filter(f => !f.team_h_score && f.kickoff_time)
    .sort((a, b) => new Date(a.kickoff_time) - new Date(b.kickoff_time))
    .map(f => {
      const kickoff = new Date(f.kickoff_time);
      return {
        date: kickoff.toISOString().split('T')[0],
        time: kickoff.toTimeString().slice(0, 5),
        home_team: teamMap[f.team_h] || `Team ${f.team_h}`,
        away_team: teamMap[f.team_a] || `Team ${f.team_a}`,
        event: f.event ? Number(f.event) : null,
        season: PLAYER_SEASON,
      };
    });
}

module.exports = { fetchPlayerGameweeks, fetchUpcomingFixtures, fetchAllSeasonMatches, PLAYER_SEASON, SEASONS };
