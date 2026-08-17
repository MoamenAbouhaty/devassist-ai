const cron = require('node-cron');
const env = require('../config/env');
const logger = require('../utils/logger');
const { connectDatabase } = require('../config/database');
const { processQueuedIssuesBatch } = require('../services/background.service');

/**
 * Background worker for AI issue analysis.
 *
 * How it works:
 * 1. On an interval controlled by ANALYSIS_WORKER_INTERVAL_SECONDS
 *    (default: every 10 seconds), a node-cron schedule fires.
 * 2. Each tick, it looks up all issues with analysisStatus === "queued"
 *    (oldest first, in small batches) and processes them one at a time:
 *      queued -> processing -> (completed | failed)
 * 3. Processing calls the dedicated AI service (src/services/ai.service.js),
 *    which either calls a real LLM or returns a demo-mode analysis if no
 *    LLM_API_KEY is configured.
 *
 * This file can be run:
 *   - As a standalone process: `npm run worker`
 *   - Or embedded in the main server process (see src/server.js), which is
 *     the default for this capstone so a single `npm start` is enough to
 *     demo the whole system.
 *
 * node-cron uses standard cron syntax. We convert the configured interval
 * (in seconds) into a "every N seconds" expression (star-slash-N syntax),
 * which node-cron supports via its six-field (seconds-included) mode.
 */

let scheduledTask = null;

function buildCronExpression(intervalSeconds) {
  const safeInterval = Math.max(1, Math.min(59, intervalSeconds));
  return `*/${safeInterval} * * * * *`;
}

function startAnalysisWorker() {
  if (scheduledTask) {
    return scheduledTask;
  }

  const cronExpression = buildCronExpression(env.analysisWorkerIntervalSeconds);

  scheduledTask = cron.schedule(cronExpression, async () => {
    try {
      const results = await processQueuedIssuesBatch();
      if (results.length > 0) {
        logger.info(`Background worker processed ${results.length} issue(s)`);
      }
    } catch (err) {
      logger.error(`Background worker tick failed: ${err.message}`);
    }
  });

  logger.info(
    `Issue analysis background worker started (schedule: "${cronExpression}", ` +
      `every ${env.analysisWorkerIntervalSeconds}s)`
  );

  return scheduledTask;
}

function stopAnalysisWorker() {
  if (scheduledTask) {
    scheduledTask.stop();
    scheduledTask = null;
  }
}

module.exports = { startAnalysisWorker, stopAnalysisWorker };

// Allow running this file directly as a standalone worker process:
//   node src/jobs/issue-analysis.job.js  (or: npm run worker)
if (require.main === module) {
  (async () => {
    await connectDatabase();
    startAnalysisWorker();
    logger.info('Standalone worker process running. Press Ctrl+C to stop.');
  })().catch((err) => {
    logger.error(`Failed to start standalone worker: ${err.message}`);
    process.exit(1);
  });
}
