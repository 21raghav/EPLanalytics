const mongoose = require('mongoose');

const matchSchema = new mongoose.Schema({
  date: { type: Date, required: true },
  time: String,
  round: String,
  day: String,
  venue: String,
  result: String,
  gf: Number,
  ga: Number,
  opponent: String,
  xg: Number,
  xa: Number,
  xgc: Number,
  threat: Number,
  creativity: Number,
  saves: Number,
  season: { type: String, index: true },
  team: { type: String, index: true },
});

matchSchema.index({ team: 1, season: 1 });
matchSchema.index({ date: -1 });

module.exports = mongoose.model('Match', matchSchema);
