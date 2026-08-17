const express = require('express');
const issueController = require('../controllers/issue.controller');
const { requireAuth } = require('../middleware/auth.middleware');
const {
  validateCreateIssue,
  validateUpdateIssue,
} = require('../middleware/validation.middleware');

const router = express.Router();

// All issue routes require authentication.
router.use(requireAuth);

router.post('/', validateCreateIssue, issueController.createIssue);
router.get('/', issueController.listIssues);
router.get('/:id', issueController.getIssue);
router.patch('/:id', validateUpdateIssue, issueController.updateIssue);
router.delete('/:id', issueController.deleteIssue);

module.exports = router;
