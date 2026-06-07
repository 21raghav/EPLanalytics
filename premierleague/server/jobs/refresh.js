const cron = require('node-cron');
const Match = require('../models/Match');
const Player = require('../models/Player');
const Fixture = require('../models/Fixture');
const { getCurrentSeasonId, getScheduledEventsByDate, getUpcomingEvents, transformEventToMatches } = require('../services/sportapi');
const { fetchPlayerGameweeks, fetchUpcomingFixtures, fetchAllSeasonMatches, PLAYER_SEASON } = require('../services/fpl');

async function refreshSportAPIData() {
  console.log('[refresh] Fetching current season data from SportAPI...');
  try {
    const seasonId = await getCurrentSeasonId();

    // Fetch last 14 days of EPL matches
    const today = new Date();
    for (let i = 14; i >= 0; i--) {
      const d = new Date(today);
      d.setDate(d.getDate() - i);
      const dateStr = d.toISOString().split('T')[0];
      const events = await getScheduledEventsByDate(dateStr);
      for (const event of events) {
        const matchRows = transformEventToMatches(event);
        for (const row of matchRows) {
          await Match.findOneAndUpdate(
            { team: row.team, opponent: row.opponent, date: row.date },
            { ...row, season: PLAYER_SEASON },
            { upsert: true, new: true }
          );
        }
      }
    }

    // Fetch upcoming fixtures
    const upcoming = await getUpcomingEvents(seasonId);
    await Fixture.deleteMany({ season: PLAYER_SEASON });
    const fixtureDocs = upcoming.map(event => {
      const kickoff = new Date(event.startTimestamp * 1000);
      return {
        date: kickoff.toISOString().split('T')[0],
        time: kickoff.toTimeString().slice(0, 5),
        home_team: event.homeTeam.name,
        away_team: event.awayTeam.name,
        event: event.roundInfo?.round || null,
        season: PLAYER_SEASON,
      };
    });
    if (fixtureDocs.length) await Fixture.insertMany(fixtureDocs);

    console.log(`[refresh] SportAPI: updated matches + ${fixtureDocs.length} fixtures`);
  } catch (err) {
    console.error('[refresh] SportAPI error:', err.message);
  }
}

async function refreshMatchData() {
  console.log('[refresh] Fetching all season match data from FPL GitHub...');
  try {
    const rows = await fetchAllSeasonMatches();
    if (!rows.length) return;

    // Group by season then replace each season's data in bulk
    const bySeason = {};
    for (const row of rows) {
      if (!bySeason[row.season]) bySeason[row.season] = [];
      bySeason[row.season].push(row);
    }

    for (const [season, seasonRows] of Object.entries(bySeason)) {
      await Match.deleteMany({ season });
      const BATCH = 500;
      for (let i = 0; i < seasonRows.length; i += BATCH) {
        await Match.insertMany(seasonRows.slice(i, i + BATCH), { ordered: false });
      }
      console.log(`  [refresh] ${season}: ${seasonRows.length} match rows`);
    }
  } catch (err) {
    console.error('[refresh] Match data error:', err.message);
  }
}

async function refreshPlayerData() {
  console.log('[refresh] Fetching player data from FPL GitHub...');
  try {
    const rows = await fetchPlayerGameweeks();
    if (!rows.length) return;

    // Replace all current season player data
    await Player.deleteMany({ season: PLAYER_SEASON });
    const BATCH = 500;
    for (let i = 0; i < rows.length; i += BATCH) {
      await Player.insertMany(rows.slice(i, i + BATCH), { ordered: false });
    }
    console.log(`[refresh] FPL: inserted ${rows.length} player-gameweek rows`);
  } catch (err) {
    console.error('[refresh] FPL player data error:', err.message);
  }
}

async function refreshFPLFixtures() {
  console.log('[refresh] Fetching upcoming fixtures from FPL GitHub...');
  try {
    const fixtures = await fetchUpcomingFixtures();
    await Fixture.deleteMany({ season: PLAYER_SEASON });
    if (fixtures.length) await Fixture.insertMany(fixtures);
    console.log(`[refresh] FPL: inserted ${fixtures.length} upcoming fixtures`);
  } catch (err) {
    console.error('[refresh] FPL fixtures error:', err.message);
  }
}

async function runFullRefresh() {
  await refreshMatchData();
  await refreshPlayerData();
  await refreshFPLFixtures();
  // SportAPI only if key is set (burns rate limit)
  if (process.env.RAPIDAPI_KEY && process.env.RAPIDAPI_KEY !== 'your_rapidapi_key_here') {
    await refreshSportAPIData();
  }
}

function startRefreshJob() {
  // Run on startup
  runFullRefresh().catch(err => console.error('[refresh] Startup refresh failed:', err.message));

  // Re-run every 2 hours
  cron.schedule('0 */2 * * *', () => {
    console.log('[refresh] Running scheduled refresh...');
    runFullRefresh().catch(err => console.error('[refresh] Scheduled refresh failed:', err.message));
  });

  console.log('[refresh] Job scheduled every 2 hours');
}

module.exports = { startRefreshJob, runFullRefresh };
