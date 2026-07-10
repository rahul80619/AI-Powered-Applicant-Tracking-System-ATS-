import app from './app';
import { initDB } from './db';
import { initRedis } from './config/redis';

const PORT = process.env.PORT || 5001;

async function startServer() {
  console.log('Initializing services...');
  await initDB();
  await initRedis();
  app.listen(PORT, () => {
    console.log(`🚀 ATS Express Server running on http://localhost:${PORT}`);
  });
}

startServer();
