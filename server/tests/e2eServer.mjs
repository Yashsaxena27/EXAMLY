import express from 'express';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';

process.env.NODE_ENV = 'test';
process.env.SERVE_CLIENT = 'true';
process.env.JWT_SECRET = 'e2e-test-jwt-secret-key-at-least-32-characters-long';
process.env.JWT_EXPIRES_IN = '1d';
process.env.CLIENT_URL = 'http://127.0.0.1:5055';

const PORT = Number(process.env.E2E_PORT) || 5055;

async function startE2EServer() {
  const mongoServer = await MongoMemoryServer.create();
  await mongoose.connect(mongoServer.getUri());

  const [
    { default: app },
    { default: User },
    { default: Question },
    { default: Attempt },
    { seedQuestions },
    { seedAdmin },
  ] = await Promise.all([
    import('../src/app.js'),
    import('../src/models/User.js'),
    import('../src/models/Question.js'),
    import('../src/models/Attempt.js'),
    import('../src/seeds/seedQuestions.js'),
    import('../src/seeds/seedAdmin.js'),
  ]);

  await Promise.all([
    User.syncIndexes(),
    Question.syncIndexes(),
    Attempt.syncIndexes(),
  ]);

  await seedQuestions();
  await seedAdmin({
    name: 'E2E Admin',
    email: 'admin-e2e@examly.test',
    password: 'AdminE2EPassword123!',
  });

  const wrapperApp = express();
  wrapperApp.post('/__e2e__/expire-attempt/:attemptId', async (req, res, next) => {
    try {
      await Attempt.findByIdAndUpdate(req.params.attemptId, {
        $set: {
          startedAt: new Date(Date.now() - 12 * 60 * 1000),
          expiresAt: new Date(Date.now() - 60 * 1000),
        },
      });
      res.json({ ok: true });
    } catch (error) {
      next(error);
    }
  });
  wrapperApp.use(app);

  const server = wrapperApp.listen(PORT, '127.0.0.1', () => {
    console.log(`[e2e-server] Ready on http://127.0.0.1:${PORT}`);
  });

  const cleanup = async () => {
    server.close(async () => {
      await mongoose.disconnect();
      await mongoServer.stop();
      process.exit(0);
    });
  };

  process.on('SIGINT', cleanup);
  process.on('SIGTERM', cleanup);
}

startE2EServer().catch((error) => {
  console.error('[e2e-server] Failed:', error);
  process.exit(1);
});
