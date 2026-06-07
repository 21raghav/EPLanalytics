const express = require('express');
const router = express.Router();
const mongoose = require('mongoose');
const Match = require('../models/Match');
const Player = require('../models/Player');

router.get('/health', async (req, res) => {
  try {
    const [matchCount, playerCount] = await Promise.all([
      Match.estimatedDocumentCount(),
      Player.estimatedDocumentCount(),
    ]);
    res.json({
      status: 'ok',
      db: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected',
      match_count: matchCount,
      player_count: playerCount,
    });
  } catch (err) {
    res.status(500).json({ status: 'error', error: err.message });
  }
});

module.exports = router;
