import app from './app';
import { dbPool, testDatabaseConnection } from './config/db';
import { env } from './config/env';

async function startServer(): Promise<void> {
  try {
    await testDatabaseConnection();
    console.log(`[DB] Connected to MySQL (${env.DB_HOST}:${env.DB_PORT}/${env.DB_NAME})`);
  } catch (error) {
    console.warn(
      '[DB] Could not connect to MySQL on startup. Check backend/.env credentials and ensure schema is imported.',
      error instanceof Error ? error.message : error,
    );
  }

  const server = app.listen(env.PORT, () => {
    console.log(`[Server] An Tam Clinic API running at http://localhost:${env.PORT}/api`);
  });

  const shutdown = async (signal: string) => {
    console.log(`\n[Server] Received ${signal}, closing gracefully...`);
    server.close(async () => {
      await dbPool.end();
      process.exit(0);
    });
  };

  process.on('SIGINT', () => void shutdown('SIGINT'));
  process.on('SIGTERM', () => void shutdown('SIGTERM'));
}

void startServer();
