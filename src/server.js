import http from 'http';
import app from './app.js';
import { connectRedis } from './config/redis.js';
import './events/appointment.listener.js';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { initWebSocket } from './websocket.js';
import { initDatabase } from './database.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.resolve(__dirname, '../.env') });

const startServer = async () => {
  await initDatabase();
  await connectRedis();

  const PORT = process.env.PORT || 5000;
  const server = http.createServer(app);
  initWebSocket(server);

  server.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
    console.log(`WebSocket server ready on ws://localhost:${PORT}`);
  });
};

startServer().catch((error) => {
  console.error('Server failed to start', error);
  process.exit(1);
});
