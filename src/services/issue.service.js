const Issue = require('../models/Issue');
const { AppError } = require('../middleware/error.middleware');

async function createIssue(userId, data) {
  const issue = await Issue.create({
    title: data.title,
    description: data.description,
    codeSnippet: data.codeSnippet || '',
    language: data.language || 'unknown',
    severity: data.severity || 'medium',
    user: userId,
  });
  return issue;
}

async function listIssuesForUser(userId, { status } = {}) {
  const query = { user: userId };
  if (status) query.status = status;
  return Issue.find(query).sort({ createdAt: -1 });
}

/**
 * Loads an issue and enforces that it belongs to `userId`.
 * Throws 404 (not 403) if it belongs to someone else, so we never reveal
 * whether a given issue id exists for another account.
 */
async function getOwnedIssueOrThrow(issueId, userId) {
  const issue = await Issue.findById(issueId);
  if (!issue || issue.user.toString() !== userId.toString()) {
    throw new AppError('Issue not found', 404, 'ISSUE_NOT_FOUND');
  }
  return issue;
}

async function updateIssue(issueId, userId, updates) {
  const issue = await getOwnedIssueOrThrow(issueId, userId);

  const allowedFields = ['title', 'description', 'codeSnippet', 'language', 'severity', 'status'];
  for (const field of allowedFields) {
    if (updates[field] !== undefined) {
      issue[field] = updates[field];
    }
  }

  await issue.save();
  return issue;
}

async function deleteIssue(issueId, userId) {
  const issue = await getOwnedIssueOrThrow(issueId, userId);
  await issue.deleteOne();
}

/**
 * Marks an issue as queued for AI analysis. The actual AI call happens
 * asynchronously in the background worker (see jobs/issue-analysis.job.js),
 * not inline in the HTTP request.
 */
async function queueIssueForAnalysis(issueId, userId) {
  const issue = await getOwnedIssueOrThrow(issueId, userId);

  if (issue.analysisStatus === 'queued' || issue.analysisStatus === 'processing') {
    throw new AppError(
      'This issue is already queued or being analyzed',
      409,
      'ANALYSIS_ALREADY_IN_PROGRESS'
    );
  }

  issue.analysisStatus = 'queued';
  issue.analysisCreatedAt = new Date();
  await issue.save();

  return issue;
}

async function getAnalysis(issueId, userId) {
  const issue = await getOwnedIssueOrThrow(issueId, userId);
  return {
    analysisStatus: issue.analysisStatus,
    analysisCreatedAt: issue.analysisCreatedAt,
    aiAnalysis: issue.aiAnalysis,
    aiRecommendations: issue.aiRecommendations,
  };
}

module.exports = {
  createIssue,
  listIssuesForUser,
  getOwnedIssueOrThrow,
  updateIssue,
  deleteIssue,
  queueIssueForAnalysis,
  getAnalysis,
};
