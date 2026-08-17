/**
 * Centralized environment configuration.
 * All environment variables are read here, and only here, so the rest of
 * the codebase never reaches into process.env directly.
 */
require('dotenv').config();

function required(name, fallback) {
  const value = process.env[name] ?? fallback;
  return value;
}

const env = {
  nodeEnv: required('NODE_ENV', 'development'),
  port: parseInt(required('PORT', '5000'), 10),

  mongodbUri: required('MONGODB_URI', 'mongodb://127.0.0.1:27017/devassist_ai'),

  jwtSecret: required('JWT_SECRET', ''),
  jwtExpiresIn: required('JWT_EXPIRES_IN', '7d'),

  llmApiKey: required('LLM_API_KEY', ''),
  llmModel: required('LLM_MODEL', 'claude-sonnet-4-6'),
  llmApiUrl: required('LLM_API_URL', 'https://api.anthropic.com/v1/messages'),

  // Demo mode is forced on automatically if no API key is present, but can
  // also be explicitly requested via AI_DEMO_MODE=true.
  aiDemoMode: required('AI_DEMO_MODE', 'true') === 'true',

  analysisWorkerIntervalSeconds: parseInt(
    required('ANALYSIS_WORKER_INTERVAL_SECONDS', '10'),
    10
  ),

  isTest: required('NODE_ENV', 'development') === 'test',
};

// In test environment we don't require a JWT secret to be set manually;
// a safe default is used so `npm test` works out of the box.
if (!env.jwtSecret) {
  if (env.isTest) {
    env.jwtSecret = 'test-only-secret-not-for-production';
  } else if (env.nodeEnv === 'development') {
    // eslint-disable-next-line no-console
    console.warn(
      '[config] JWT_SECRET is not set. Using an insecure development-only default. ' +
        'Set JWT_SECRET in your .env file before deploying anywhere.'
    );
    env.jwtSecret = 'dev-only-insecure-secret-change-me';
  }
}

module.exports = env;
