const express = require('express');
const cors = require('cors');

const env = require('./config/env');
const { getConnectionState } = require('./config/database');
const { notFoundHandler, errorHandler } = require('./middleware/error.middleware');

const authRoutes = require('./routes/auth.routes');
const issueRoutes = require('./routes/issue.routes');
const aiRoutes = require('./routes/ai.routes');

function createApp() {
  const app = express();

  app.use(cors());
  app.use(express.json({ limit: '1mb' }));

  // Health check — no auth required.
  app.get('/api/health', (_req, res) => {
    res.status(200).json({
      success: true,
      message: 'Service is healthy',
      data: {
        status: 'ok',
        environment: env.nodeEnv,
        timestamp: new Date().toISOString(),
        database: getConnectionState(),
        aiDemoMode: env.aiDemoMode || !env.llmApiKey,
      },
    });
  });

  app.use('/api/auth', authRoutes);
  app.use('/api/issues', issueRoutes);
  app.use('/api/issues', aiRoutes);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}

module.exports = createApp;
