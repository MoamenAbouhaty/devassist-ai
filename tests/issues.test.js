const request = require('supertest');
const createApp = require('../src/app');
const { connectTestDatabase, clearTestDatabase, disconnectTestDatabase } = require('./helpers/db');

const app = createApp();

async function registerAndLogin(email) {
  const res = await request(app)
    .post('/api/auth/register')
    .send({ name: 'Test User', email, password: 'SuperSecret123' });
  return res.body.data.token;
}

describe('Issue endpoints', () => {
  let tokenA;
  let tokenB;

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
    tokenA = await registerAndLogin('userA@example.com');
    tokenB = await registerAndLogin('userB@example.com');
  });

  const sampleIssue = {
    title: 'App crashes on startup',
    description: 'The app throws a TypeError immediately after launch on a clean install.',
    language: 'javascript',
    severity: 'high',
  };

  test('rejects issue creation without authentication', async () => {
    const res = await request(app).post('/api/issues').send(sampleIssue);
    expect(res.status).toBe(401);
  });

  test('creates an issue for the authenticated user', async () => {
    const res = await request(app)
      .post('/api/issues')
      .set('Authorization', `Bearer ${tokenA}`)
      .send(sampleIssue);

    expect(res.status).toBe(201);
    expect(res.body.data.issue.title).toBe(sampleIssue.title);
    expect(res.body.data.issue.analysisStatus).toBe('none');
  });

  test('rejects issue creation with invalid input', async () => {
    const res = await request(app)
      .post('/api/issues')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ title: 'ab', description: 'short' });

    expect(res.status).toBe(400);
    expect(res.body.error).toBe('VALIDATION_ERROR');
  });

  test('lists only the authenticated user\'s issues', async () => {
    await request(app).post('/api/issues').set('Authorization', `Bearer ${tokenA}`).send(sampleIssue);
    await request(app)
      .post('/api/issues')
      .set('Authorization', `Bearer ${tokenB}`)
      .send({ ...sampleIssue, title: 'A different bug' });

    const res = await request(app).get('/api/issues').set('Authorization', `Bearer ${tokenA}`);

    expect(res.status).toBe(200);
    expect(res.body.data.count).toBe(1);
    expect(res.body.data.issues[0].title).toBe(sampleIssue.title);
  });

  test('prevents a user from accessing another user\'s issue', async () => {
    const createRes = await request(app)
      .post('/api/issues')
      .set('Authorization', `Bearer ${tokenA}`)
      .send(sampleIssue);
    const issueId = createRes.body.data.issue._id;

    const res = await request(app)
      .get(`/api/issues/${issueId}`)
      .set('Authorization', `Bearer ${tokenB}`);

    expect(res.status).toBe(404);
    expect(res.body.error).toBe('ISSUE_NOT_FOUND');
  });

  test('allows the owner to update their issue', async () => {
    const createRes = await request(app)
      .post('/api/issues')
      .set('Authorization', `Bearer ${tokenA}`)
      .send(sampleIssue);
    const issueId = createRes.body.data.issue._id;

    const res = await request(app)
      .patch(`/api/issues/${issueId}`)
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ status: 'in_progress' });

    expect(res.status).toBe(200);
    expect(res.body.data.issue.status).toBe('in_progress');
  });

  test('allows the owner to delete their issue', async () => {
    const createRes = await request(app)
      .post('/api/issues')
      .set('Authorization', `Bearer ${tokenA}`)
      .send(sampleIssue);
    const issueId = createRes.body.data.issue._id;

    const deleteRes = await request(app)
      .delete(`/api/issues/${issueId}`)
      .set('Authorization', `Bearer ${tokenA}`);
    expect(deleteRes.status).toBe(200);

    const getRes = await request(app)
      .get(`/api/issues/${issueId}`)
      .set('Authorization', `Bearer ${tokenA}`);
    expect(getRes.status).toBe(404);
  });
});
