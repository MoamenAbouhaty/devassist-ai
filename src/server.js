const env = require('./config/env');
const logger = require('./utils/logger');
const { connectDatabase } = require('./config/database');
const createApp = require('./app');
const { startAnalysisWorker } = require('./jobs/issue-analysis.job');

async function start() {
  await connectDatabase();

  const app = createApp();

  const server = app.listen(env.port, () => {
    logger.info(`DevAssist AI server listening on port ${env.port} (env: ${env.nodeEnv})`);
    if (env.aiDemoMode || !env.llmApiKey) {
      logger.info('AI service is running in DEMO MODE (no LLM_API_KEY configured).');
    }
  });

  // The background worker for AI issue analysis runs embedded in the main
  // process by default, so `npm start` alone is enough to demo the full
  // workflow. It can also be run as a separate process with `npm run worker`.
  startAnalysisWorker();

  const shutdown = (signal) => {
    logger.info(`Received ${signal}, shutting down gracefully...`);
    server.close(() => process.exit(0));
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

start().catch((err) => {
  logger.error(`Failed to start server: ${err.message}`);
  process.exit(1);
});
