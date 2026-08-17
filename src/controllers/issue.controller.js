const issueService = require('../services/issue.service');

async function createIssue(req, res, next) {
  try {
    const issue = await issueService.createIssue(req.user._id, req.body);
    res.status(201).json({
      success: true,
      message: 'Issue created successfully',
      data: { issue },
    });
  } catch (err) {
    next(err);
  }
}

async function listIssues(req, res, next) {
  try {
    const { status } = req.query;
    const issues = await issueService.listIssuesForUser(req.user._id, { status });
    res.status(200).json({
      success: true,
      message: 'Issues retrieved successfully',
      data: { issues, count: issues.length },
    });
  } catch (err) {
    next(err);
  }
}

async function getIssue(req, res, next) {
  try {
    const issue = await issueService.getOwnedIssueOrThrow(req.params.id, req.user._id);
    res.status(200).json({
      success: true,
      message: 'Issue retrieved successfully',
      data: { issue },
    });
  } catch (err) {
    next(err);
  }
}

async function updateIssue(req, res, next) {
  try {
    const issue = await issueService.updateIssue(req.params.id, req.user._id, req.body);
    res.status(200).json({
      success: true,
      message: 'Issue updated successfully',
      data: { issue },
    });
  } catch (err) {
    next(err);
  }
}

async function deleteIssue(req, res, next) {
  try {
    await issueService.deleteIssue(req.params.id, req.user._id);
    res.status(200).json({
      success: true,
      message: 'Issue deleted successfully',
      data: null,
    });
  } catch (err) {
    next(err);
  }
}

module.exports = { createIssue, listIssues, getIssue, updateIssue, deleteIssue };
