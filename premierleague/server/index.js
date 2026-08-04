require('dotenv').config({ path: require('path').resolve(__dirname, '../.env') });

const express = require('express');
const cors = require('cors');
const connectDB = require('./db');
const { startRefreshJob } = require('./jobs/refresh');

const matchesRouter = require('./routes/matches');
const teamsRouter = require('./routes/teams');
const playersRouter = require('./routes/players');
const predictionsRouter = require('./routes/predictions');
const healthRouter = require('./routes/health');

const app = express();
const PORT = process.env.PORT || 8000;

const allowedOrigins = (process.env.CORS_ORIGINS || 'http://localhost:3000').split(',').map(o => o.trim());
app.use(cors({ origin: allowedOrigins }));
app.use(express.json());

app.use('/api', matchesRouter);
app.use('/api', teamsRouter);
app.use('/api', playersRouter);
app.use('/api', predictionsRouter);
app.use('/api', healthRouter);

async function start() {
  await connectDB();
  if (process.env.SKIP_STARTUP_REFRESH === 'true') {
    console.log('[server] Startup refresh skipped (SKIP_STARTUP_REFRESH=true)');
  } else {
    startRefreshJob();
  }
  app.listen(PORT, () => console.log(`[server] Running on port ${PORT}`));
}

start().catch(err => {
  console.error('[server] Failed to start:', err);
  process.exit(1);
});
