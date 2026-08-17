const request = require('supertest');
const createApp = require('../src/app');
const { connectTestDatabase, clearTestDatabase, disconnectTestDatabase } = require('./helpers/db');
const aiService = require('../src/services/ai.service');
const { processQueuedIssuesBatch } = require('../src/services/background.service');

const app = createApp();

async function registerAndLogin(email) {
  const res = await request(app)
    .post('/api/auth/register')
    .send({ name: 'Test User', email, password: 'SuperSecret123' });
  return res.body.data.token;
}

const sampleIssue = {
  title: 'Infinite loop when parsing empty input',
  description: 'The parser never terminates when given an empty string as input.',
  language: 'javascript',
  severity: 'medium',
};

describe('AI analysis', () => {
  let token;

  beforeAll(async () => {
    await connectTestDatabase();
  });

  afterEach(async () => {
    await clearTestDatabase();
  });

  afterAll(async () => {
    await disconnectTestDatabase();
  });

  beforeEach(async () => {
    token = await registerAndLogin('dev@example.com');
  });

  test('ai.service runs in demo mode when no LLM_API_KEY is configured', () => {
    expect(aiService.isDemoMode()).toBe(true);
  });

  test('ai.service.analyzeIssue returns a clearly labeled demo analysis', async () => {
    const result = await aiService.analyzeIssue({
      _id: 'test-id',
      title: 'Sample bug',
      description: 'Something is broken',
      language: 'javascript',
      severity: 'low',
    });

    expect(result.demoMode).toBe(true);
    expect(result.probableRootCause).toContain('[DEMO MODE]');
    expect(Array.isArray(result.recommendedActions)).toBe(true);
    expect(result.confidence).toBeGreaterThanOrEqual(0);
    expect(result.confidence).toBeLessThanOrEqual(1);
  });

  test('rejects analysis request without authentication', async () => {
    const res = await request(app).post('/api/issues/000000000000000000000000/analyze');
    expect(res.status).toBe(401);
  });

  test('queues an issue for analysis and the worker completes it', async () => {
    const createRes = await request(app)
      .post('/api/issues')
      .set('Authorization', `Bearer ${token}`)
      .send(sampleIssue);
    const issueId = createRes.body.data.issue._id;

    const queueRes = await request(app)
      .post(`/api/issues/${issueId}/analyze`)
      .set('Authorization', `Bearer ${token}`);

    expect(queueRes.status).toBe(202);
    expect(queueRes.body.data.analysisStatus).toBe('queued');
    expect(queueRes.body.data.demoMode).toBe(true);

    // Simulate the background worker tick directly, rather than waiting on
    // a real timer, to keep the test fast and deterministic.
    const batchResults = await processQueuedIssuesBatch();
    expect(batchResults.some((r) => r.issueId === issueId && r.status === 'completed')).toBe(true);

    const analysisRes = await request(app)
      .get(`/api/issues/${issueId}/analysis`)
      .set('Authorization', `Bearer ${token}`);

    expect(analysisRes.status).toBe(200);
    expect(analysisRes.body.data.analysisStatus).toBe('completed');
    expect(analysisRes.body.data.aiAnalysis.demoMode).toBe(true);
  });

  test('rejects a duplicate analysis request while already queued', async () => {
    const createRes = await request(app)
      .post('/api/issues')
      .set('Authorization', `Bearer ${token}`)
      .send(sampleIssue);
    const issueId = createRes.body.data.issue._id;

    await request(app)
      .post(`/api/issues/${issueId}/analyze`)
      .set('Authorization', `Bearer ${token}`);

    const secondRes = await request(app)
      .post(`/api/issues/${issueId}/analyze`)
      .set('Authorization', `Bearer ${token}`);

    expect(secondRes.status).toBe(409);
    expect(secondRes.body.error).toBe('ANALYSIS_ALREADY_IN_PROGRESS');
  });
});
