const issueService = require('../services/issue.service');
const aiService = require('../services/ai.service');

/**
 * Queues an issue for AI analysis. The actual analysis is performed
 * asynchronously by the background worker (src/jobs/issue-analysis.job.js),
 * not inline in this request handler.
 */
async function requestAnalysis(req, res, next) {
  try {
    const issue = await issueService.queueIssueForAnalysis(req.params.id, req.user._id);

    res.status(202).json({
      success: true,
      message: 'Issue queued for AI analysis. Poll GET /api/issues/:id/analysis for the result.',
      data: {
        issueId: issue._id,
        analysisStatus: issue.analysisStatus,
        analysisCreatedAt: issue.analysisCreatedAt,
        demoMode: aiService.isDemoMode(),
      },
    });
  } catch (err) {
    next(err);
  }
}

async function getAnalysis(req, res, next) {
  try {
    const analysis = await issueService.getAnalysis(req.params.id, req.user._id);

    res.status(200).json({
      success: true,
      message: 'Analysis status retrieved successfully',
      data: analysis,
    });
  } catch (err) {
    next(err);
  }
}

module.exports = { requestAnalysis, getAnalysis };
