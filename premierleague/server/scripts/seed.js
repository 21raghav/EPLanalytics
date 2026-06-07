/**
 * One-time seed: reads data/matches.csv → inserts into MongoDB Match collection.
 * Run: node server/scripts/seed.js
 */
require('dotenv').config({ path: require('path').resolve(__dirname, '../../.env') });

const fs = require('fs');
const path = require('path');
const { parse } = require('csv-parse/sync');
const mongoose = require('mongoose');
const Match = require('../models/Match');

const CSV_PATH = path.resolve(__dirname, '../../data/matches.csv');

async function seed() {
  await mongoose.connect(process.env.MONGODB_URI);
  console.log('[seed] Connected to MongoDB');

  const existing = await Match.estimatedDocumentCount();
  if (existing > 0) {
    console.log(`[seed] ${existing} matches already in DB — skipping. Delete the collection first to re-seed.`);
    await mongoose.disconnect();
    return;
  }

  const content = fs.readFileSync(CSV_PATH, 'utf-8');
  // First column is a pandas index — skip it by using column headers
  const records = parse(content, { columns: true, skip_empty_lines: true });

  const docs = records.map(row => ({
    date: new Date(row.date),
    time: row.time || '',
    round: row.round || '',
    day: row.day || '',
    venue: row.venue || '',
    result: row.result || '',
    gf: row.gf !== '' ? Number(row.gf) : null,
    ga: row.ga !== '' ? Number(row.ga) : null,
    opponent: row.opponent || '',
    xg: row.xg !== '' ? Number(row.xg) : null,
    xa: row.xa !== '' ? Number(row.xa) : null,
    xgc: row.xgc !== '' ? Number(row.xgc) : null,
    threat: row.threat !== '' ? Number(row.threat) : null,
    creativity: row.creativity !== '' ? Number(row.creativity) : null,
    saves: row.saves !== '' ? Number(row.saves) : null,
    season: row.season || '',
    team: row.team || '',
  })).filter(d => d.gf !== null && d.ga !== null);

  const BATCH = 500;
  for (let i = 0; i < docs.length; i += BATCH) {
    await Match.insertMany(docs.slice(i, i + BATCH), { ordered: false });
    process.stdout.write(`\r[seed] Inserted ${Math.min(i + BATCH, docs.length)}/${docs.length}`);
  }

  console.log(`\n[seed] Done — ${docs.length} matches inserted`);
  await mongoose.disconnect();
}

seed().catch(err => {
  console.error('[seed] Error:', err.message);
  process.exit(1);
});
