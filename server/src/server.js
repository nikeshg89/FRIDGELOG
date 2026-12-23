import app from './app.js';
import { connectDB, disconnectDB } from './config/db.js';
import { env } from './config/env.js';

async function startServer() {
  try {
    await connectDB();

    const server = app.listen(env.port, () => {
      console.log(`[SERVER] FRIDGELOG API running on http://localhost:${env.port} (${env.nodeEnv})`);
      console.log(`[SERVER] Timezone strategy: ${env.appTimezone}`);
    });

    const shutdown = async (signal) => {
      console.log(`[SERVER] Received ${signal}. Shutting down gracefully...`);
      server.close(async () => {
        await disconnectDB();
        process.exit(0);
      });
    };

    process.on('SIGINT', () => shutdown('SIGINT'));
    process.on('SIGTERM', () => shutdown('SIGTERM'));
  } catch (err) {
    console.error('[SERVER] Failed to start:', err.message);
    process.exit(1);
  }
}

startServer();
