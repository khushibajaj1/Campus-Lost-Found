import { createApp } from './app.js';
import { connectDB } from './config/db.js';
import { env } from './config/env.js';

try {
  await connectDB();
  console.log('MongoDB connected');
  createApp().listen(env.port, () => console.log(`API listening on http://localhost:${env.port} (docs: /api/docs)`));
} catch (err) {
  console.error('Failed to start server:', err.message);
  process.exit(1);
}
