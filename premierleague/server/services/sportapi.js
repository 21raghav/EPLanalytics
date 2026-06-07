const axios = require('axios');

const EPL_TOURNAMENT_ID = 17;

const client = axios.create({
  baseURL: 'https://sportapi7.p.rapidapi.com',
  headers: {
    'X-RapidAPI-Key': process.env.RAPIDAPI_KEY,
    'X-RapidAPI-Host': 'sportapi7.p.rapidapi.com',
    'Content-Type': 'application/json',
  },
  timeout: 15000,
});

async function getCurrentSeasonId() {
  const res = await client.get(`/api/v1/unique-tournament/${EPL_TOURNAMENT_ID}/seasons`);
  const seasons = res.data.seasons || [];
  return seasons[0]?.id;
}

async function getStandings(seasonId) {
  const res = await client.get(
    `/api/v1/unique-tournament/${EPL_TOURNAMENT_ID}/season/${seasonId}/standings/total`
  );
  return res.data.standings?.[0]?.rows || [];
}

async function getScheduledEventsByDate(date) {
  // date: YYYY-MM-DD
  const res = await client.get(`/api/v1/sport/football/scheduled-events/${date}`);
  const events = res.data.events || [];
  return events.filter(e => e.tournament?.uniqueTournament?.id === EPL_TOURNAMENT_ID);
}

async function getUpcomingEvents(seasonId) {
  const res = await client.get(
    `/api/v1/unique-tournament/${EPL_TOURNAMENT_ID}/season/${seasonId}/events/next/0`
  );
  return res.data.events || [];
}

function transformEventToMatches(event) {
  const kickoff = new Date(event.startTimestamp * 1000);
  const dateStr = kickoff.toISOString().split('T')[0];
  const timeStr = kickoff.toTimeString().slice(0, 5);
  const round = event.roundInfo?.round ? `Matchweek ${event.roundInfo.round}` : '';
  const homeScore = event.homeScore?.current ?? null;
  const awayScore = event.awayScore?.current ?? null;

  if (homeScore === null || awayScore === null) return [];

  const homeResult = homeScore > awayScore ? 'W' : homeScore < awayScore ? 'L' : 'D';
  const awayResult = awayScore > homeScore ? 'W' : awayScore < homeScore ? 'L' : 'D';

  return [
    {
      date: kickoff,
      time: timeStr,
      round,
      day: kickoff.toLocaleDateString('en-US', { weekday: 'short' }),
      venue: 'Home',
      result: homeResult,
      gf: homeScore,
      ga: awayScore,
      opponent: event.awayTeam.name,
      team: event.homeTeam.name,
      xg: null, xa: null, xgc: null, threat: null, creativity: null, saves: null,
    },
    {
      date: kickoff,
      time: timeStr,
      round,
      day: kickoff.toLocaleDateString('en-US', { weekday: 'short' }),
      venue: 'Away',
      result: awayResult,
      gf: awayScore,
      ga: homeScore,
      opponent: event.homeTeam.name,
      team: event.awayTeam.name,
      xg: null, xa: null, xgc: null, threat: null, creativity: null, saves: null,
    },
  ];
}

module.exports = { getCurrentSeasonId, getStandings, getScheduledEventsByDate, getUpcomingEvents, transformEventToMatches };
