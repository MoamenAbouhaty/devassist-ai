/**
 * Seed script — populates the database with fictional demo data so the
 * project can be explored immediately after installation.
 *
 * Run with: npm run seed
 */
const bcrypt = require('bcrypt');
const { connectDatabase, disconnectDatabase } = require('../src/config/database');
const User = require('../src/models/User');
const Issue = require('../src/models/Issue');
const logger = require('../src/utils/logger');

const DEMO_EMAIL = 'demo@devassist.local';
const DEMO_PASSWORD = 'DemoPass123!';

async function seed() {
  await connectDatabase();

  logger.info('Clearing existing demo data...');
  await User.deleteMany({ email: DEMO_EMAIL });

  const oldDemoUser = await User.findOne({ email: DEMO_EMAIL });
  if (oldDemoUser) {
    await Issue.deleteMany({ user: oldDemoUser._id });
  }

  logger.info('Creating demo user...');
  const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 10);
  const user = await User.create({
    name: 'Demo Developer',
    email: DEMO_EMAIL,
    passwordHash,
  });

  logger.info('Creating demo issues...');

  const issues = [
    {
      title: 'Null pointer when parsing user profile response',
      description:
        'The profile screen crashes intermittently when the API returns a user object without an ' +
        'avatarUrl field. Stack trace points to profileMapper.js line 42.',
      codeSnippet:
        "function mapProfile(user) {\n  return {\n    name: user.name,\n    avatar: user.avatarUrl.trim(),\n  };\n}",
      language: 'javascript',
      severity: 'high',
      status: 'open',
      analysisStatus: 'none',
    },
    {
      title: 'Race condition in payment status polling',
      description:
        'Two polling requests sometimes update the UI in reverse order, briefly showing "failed" for ' +
        'a payment that ultimately succeeded.',
      codeSnippet:
        'setInterval(() => {\n  fetch("/api/payments/status").then(updateUi);\n}, 1000);',
      language: 'javascript',
      severity: 'critical',
      status: 'in_progress',
      analysisStatus: 'queued',
      analysisCreatedAt: new Date(),
    },
    {
      title: 'CSV export truncates rows beyond 1000',
      description:
        'Large exports silently cut off at exactly 1000 rows with no error message or warning to the user.',
      codeSnippet: 'const rows = await Report.find(query).limit(1000);',
      language: 'javascript',
      severity: 'medium',
      status: 'open',
      analysisStatus: 'none',
    },
    {
      title: 'Off-by-one error in pagination page count',
      description:
        'The "total pages" indicator is sometimes one page short when the item count is an exact ' +
        'multiple of the page size.',
      codeSnippet: 'const totalPages = Math.floor(totalItems / pageSize);',
      language: 'javascript',
      severity: 'low',
      status: 'resolved',
      analysisStatus: 'completed',
      analysisCreatedAt: new Date(Date.now() - 1000 * 60 * 60),
      aiAnalysis: {
        probableRootCause:
          'Integer division with Math.floor undercounts total pages when totalItems is an exact multiple of pageSize.',
        explanation:
          'Using Math.floor(totalItems / pageSize) drops the final page in edge cases; Math.ceil is the ' +
          'correct operation for computing a page count from a total item count.',
        recommendedActions: [
          'Replace Math.floor with Math.ceil in the page count calculation.',
          'Add a unit test covering totalItems values that are exact multiples of pageSize.',
        ],
        confidence: 0.8,
        risks: ['Verify no other code depends on the old (incorrect) rounding behavior.'],
        demoMode: true,
      },
      aiRecommendations: [
        'Replace Math.floor with Math.ceil in the page count calculation.',
        'Add a unit test covering totalItems values that are exact multiples of pageSize.',
      ],
    },
    {
      title: 'Memory usage grows steadily under sustained load',
      description:
        'Long-running worker process shows steadily increasing memory usage over several hours, ' +
        'eventually triggering an OOM restart.',
      codeSnippet: 'const cache = {};\nfunction remember(key, value) {\n  cache[key] = value;\n}',
      language: 'javascript',
      severity: 'high',
      status: 'open',
      analysisStatus: 'failed',
      analysisCreatedAt: new Date(Date.now() - 1000 * 60 * 30),
    },
  ];

  await Issue.insertMany(issues.map((issue) => ({ ...issue, user: user._id })));

  logger.info('Seed complete.');
  logger.info(`Demo login -> email: ${DEMO_EMAIL} | password: ${DEMO_PASSWORD}`);

  await disconnectDatabase();
}

seed()
  .then(() => process.exit(0))
  .catch((err) => {
    logger.error(`Seed failed: ${err.message}`);
    process.exit(1);
  });
