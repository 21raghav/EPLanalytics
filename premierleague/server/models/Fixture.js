const mongoose = require('mongoose');

const fixtureSchema = new mongoose.Schema({
  date: String,
  time: String,
  home_team: String,
  away_team: String,
  event: Number,
  season: String,
});

fixtureSchema.index({ event: 1 });
fixtureSchema.index({ date: 1 });

module.exports = mongoose.model('Fixture', fixtureSchema);
