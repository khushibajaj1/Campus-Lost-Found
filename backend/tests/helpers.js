import mongoose from 'mongoose';
import request from 'supertest';
import { createApp } from '../src/app.js';
import { connectDB, disconnectDB } from '../src/config/db.js';
import { User } from '../src/models/User.js';

let memory;
export const app = createApp();

// Uses TEST_MONGODB_URI (e.g. mongodb://127.0.0.1:27017) if set, otherwise an in-memory server
export async function setupDb(name) {
  let base = process.env.TEST_MONGODB_URI;
  if (!base) {
    const { MongoMemoryServer } = await import('mongodb-memory-server');
    memory = await MongoMemoryServer.create();
    base = memory.getUri().replace(/\/$/, '');
  }
  await connectDB(`${base.replace(/\/$/, '')}/clf-test-${name}`);
  await mongoose.connection.dropDatabase();
  await Promise.all(Object.values(mongoose.models).map((m) => m.init()));
}

export async function teardownDb() {
  await mongoose.connection.dropDatabase();
  await disconnectDB();
  if (memory) await memory.stop();
}

export async function clearDb() {
  await Promise.all(Object.values(mongoose.connection.collections).map((c) => c.deleteMany({})));
}

export const PASSWORD = 'Passw0rdOK';

export async function registerAgent(name, email = `${name.toLowerCase().replace(/\s/g, '')}@campus.edu`) {
  const agent = request.agent(app);
  const res = await agent.post('/api/auth/register').send({ name, email, password: PASSWORD, confirmPassword: PASSWORD });
  if (res.status !== 201) throw new Error(`register failed: ${JSON.stringify(res.body)}`);
  return { agent, user: res.body.data.user };
}

export async function adminAgent() {
  await User.create({ name: 'Admin User', email: 'admin@campus.edu', password: PASSWORD, role: 'admin' });
  const agent = request.agent(app);
  await agent.post('/api/auth/login').send({ email: 'admin@campus.edu', password: PASSWORD }).expect(200);
  return agent;
}

const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==', 'base64');
export const tinyPng = () => PNG;

export function postItem(agent, over = {}) {
  const f = {
    itemType: 'found', title: 'Black backpack', description: 'A black backpack with a laptop sleeve',
    category: 'bags', location: 'Main Library', eventDate: new Date(Date.now() - 86400000).toISOString(),
    additionalDetails: 'Red keychain inside', ...over,
  };
  const req = agent.post('/api/items');
  Object.entries(f).forEach(([k, v]) => req.field(k, v));
  return req;
}
