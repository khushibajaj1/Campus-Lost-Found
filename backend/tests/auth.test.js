import request from 'supertest';
import { app, setupDb, teardownDb, clearDb, registerAgent, PASSWORD, adminAgent } from './helpers.js';

beforeAll(() => setupDb('auth'));
afterAll(teardownDb);
beforeEach(clearDb);

describe('registration', () => {
  it('creates a student, sets an httpOnly cookie and never returns the password', async () => {
    const res = await request(app).post('/api/auth/register').send({ name: 'Asha Rao', email: 'ASHA@campus.edu', password: PASSWORD, confirmPassword: PASSWORD });
    expect(res.status).toBe(201);
    expect(res.body.data.user).toMatchObject({ email: 'asha@campus.edu', role: 'student' });
    expect(res.body.data.user.password).toBeUndefined();
    expect(res.headers['set-cookie'][0]).toMatch(/token=.*HttpOnly/i);
  });

  it('rejects duplicate emails with 409', async () => {
    await registerAgent('Asha Rao', 'asha@campus.edu');
    const res = await request(app).post('/api/auth/register').send({ name: 'Other', email: 'asha@campus.edu', password: PASSWORD, confirmPassword: PASSWORD });
    expect(res.status).toBe(409);
  });

  it.each([
    [{ password: 'short', confirmPassword: 'short' }, 'weak password'],
    [{ confirmPassword: 'Different1' }, 'mismatched confirmation'],
    [{ email: 'not-an-email' }, 'invalid email'],
    [{ name: '' }, 'missing name'],
  ])('validates input (%j: %s)', async (override) => {
    const res = await request(app).post('/api/auth/register').send({ name: 'Asha Rao', email: 'asha@campus.edu', password: PASSWORD, confirmPassword: PASSWORD, ...override });
    expect(res.status).toBe(400);
    expect(res.body.errors.length).toBeGreaterThan(0);
  });

  it('ignores a role sent by the client', async () => {
    const res = await request(app).post('/api/auth/register').send({ name: 'Mallory', email: 'm@campus.edu', password: PASSWORD, confirmPassword: PASSWORD, role: 'admin' });
    expect(res.body.data.user.role).toBe('student');
  });
});

describe('login, session and logout', () => {
  it('logs in with correct credentials and rejects wrong ones with a generic message', async () => {
    await registerAgent('Asha Rao', 'asha@campus.edu');
    const ok = await request(app).post('/api/auth/login').send({ email: 'asha@campus.edu', password: PASSWORD });
    expect(ok.status).toBe(200);
    const bad = await request(app).post('/api/auth/login').send({ email: 'asha@campus.edu', password: 'WrongPass1' });
    const unknown = await request(app).post('/api/auth/login').send({ email: 'nobody@campus.edu', password: PASSWORD });
    expect(bad.status).toBe(401);
    expect(unknown.body.message).toBe(bad.body.message);
  });

  it('GET /me requires authentication', async () => {
    expect((await request(app).get('/api/auth/me')).status).toBe(401);
    const { agent } = await registerAgent('Asha Rao');
    const me = await agent.get('/api/auth/me');
    expect(me.status).toBe(200);
    expect(me.body.data.user.name).toBe('Asha Rao');
  });

  it('logout clears the session', async () => {
    const { agent } = await registerAgent('Asha Rao');
    await agent.post('/api/auth/logout').expect(200);
    expect((await agent.get('/api/auth/me')).status).toBe(401);
  });

  it('rejects a forged token', async () => {
    const res = await request(app).get('/api/auth/me').set('Cookie', 'token=not.a.real.jwt');
    expect(res.status).toBe(401);
  });
});

describe('profile and password', () => {
  it('updates profile fields', async () => {
    const { agent } = await registerAgent('Asha Rao');
    const res = await agent.patch('/api/auth/profile').send({ department: 'Physics', phone: '9999999999' });
    expect(res.body.data.user.profile).toMatchObject({ department: 'Physics', phone: '9999999999' });
  });

  it('changes password only with the correct current password', async () => {
    const { agent } = await registerAgent('Asha Rao', 'asha@campus.edu');
    const bad = await agent.patch('/api/auth/change-password').send({ currentPassword: 'Nope12345', newPassword: 'NewPassw0rd', confirmPassword: 'NewPassw0rd' });
    expect(bad.status).toBe(400);
    await agent.patch('/api/auth/change-password').send({ currentPassword: PASSWORD, newPassword: 'NewPassw0rd', confirmPassword: 'NewPassw0rd' }).expect(200);
    await request(app).post('/api/auth/login').send({ email: 'asha@campus.edu', password: 'NewPassw0rd' }).expect(200);
  });
});

describe('authorization', () => {
  it('blocks students from admin routes and allows admins', async () => {
    const { agent } = await registerAgent('Asha Rao');
    expect((await agent.get('/api/admin/dashboard')).status).toBe(403);
    expect((await request(app).get('/api/admin/dashboard')).status).toBe(401);
    const admin = await adminAgent();
    expect((await admin.get('/api/admin/dashboard')).status).toBe(200);
  });
});
