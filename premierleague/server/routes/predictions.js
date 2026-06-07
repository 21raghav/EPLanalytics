const express = require('express');
const router = express.Router();
const axios = require('axios');

const ML_URL = process.env.ML_SERVICE_URL || 'http://localhost:8001';

async function proxyToML(req, res) {
  try {
    const url = `${ML_URL}${req.originalUrl.replace('/api', '/api')}`;
    const mlRes = await axios.get(url, { params: req.query, timeout: 30000 });
    res.json(mlRes.data);
  } catch (err) {
    if (err.response) {
      res.status(err.response.status).json(err.response.data);
    } else {
      res.status(503).json({ error: 'ML service unavailable', detail: err.message });
    }
  }
}

router.get('/predict', proxyToML);
router.get('/predict_score', proxyToML);
router.get('/predictions', proxyToML);

module.exports = router;
