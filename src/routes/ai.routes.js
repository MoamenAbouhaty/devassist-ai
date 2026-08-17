const express = require('express');
const aiController = require('../controllers/ai.controller');
const { requireAuth } = require('../middleware/auth.middleware');

const router = express.Router();

// Mounted at /api/issues in app.js, alongside issue.routes.js, so the
// final paths are:
//   POST /api/issues/:id/analyze
//   GET  /api/issues/:id/analysis
router.use(requireAuth);

router.post('/:id/analyze', aiController.requestAnalysis);
router.get('/:id/analysis', aiController.getAnalysis);

module.exports = router;
