const mongoose = require('mongoose');

const playerSchema = new mongoose.Schema({
  name: String,
  position: String,
  team: String,
  season: String,
  GW: Number,
  minutes: Number,
  goals_scored: Number,
  assists: Number,
  clean_sheets: Number,
  goals_conceded: Number,
  saves: Number,
  penalties_saved: Number,
  penalties_missed: Number,
  yellow_cards: Number,
  red_cards: Number,
  bonus: Number,
  bps: Number,
  influence: Number,
  creativity: Number,
  threat: Number,
  ict_index: Number,
  expected_goals: Number,
  expected_assists: Number,
  expected_goal_involvements: Number,
  expected_goals_conceded: Number,
  total_points: Number,
  starts: Number,
  clearances_blocks_interceptions: Number,
  recoveries: Number,
  tackles: Number,
  was_home: Boolean,
  opponent_team: Number,
  fixture: Number,
});

playerSchema.index({ name: 1, season: 1 });
playerSchema.index({ team: 1, season: 1 });

module.exports = mongoose.model('Player', playerSchema);
