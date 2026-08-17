const Issue = require('../models/Issue');
const aiService = require('./ai.service');
const logger = require('../utils/logger');

/**
 * Processes a single batch of queued issues. This is the core unit of work
 * that the scheduled job (src/jobs/issue-analysis.job.js) calls repeatedly.
 *
 * Kept as a plain function (not tied to node-cron) so it can also be
 * called directly and synchronously from tests without waiting on a timer.
 */
async function processQueuedIssuesBatch(batchSize = 5) {
  const queuedIssues = await Issue.find({ analysisStatus: 'queued' })
    .sort({ analysisCreatedAt: 1 })
    .limit(batchSize);

  const results = [];

  for (const issue of queuedIssues) {
    results.push(await processSingleIssue(issue));
  }

  return results;
}

async function processSingleIssue(issue) {
  issue.analysisStatus = 'processing';
  await issue.save();

  try {
    const analysis = await aiService.analyzeIssue(issue);

    issue.aiAnalysis = analysis;
    issue.aiRecommendations = analysis.recommendedActions || [];
    issue.analysisStatus = 'completed';
    await issue.save();

    logger.info(`Analysis completed for issue ${issue._id}`);
    return { issueId: issue._id.toString(), status: 'completed' };
  } catch (err) {
    issue.analysisStatus = 'failed';
    await issue.save();

    logger.error(`Analysis failed for issue ${issue._id}: ${err.message}`);
    return { issueId: issue._id.toString(), status: 'failed', error: err.message };
  }
}

module.exports = { processQueuedIssuesBatch, processSingleIssue };
