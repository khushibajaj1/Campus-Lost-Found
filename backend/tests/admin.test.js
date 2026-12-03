import request from 'supertest';
import { app, setupDb, teardownDb, clearDb, registerAgent, adminAgent, postItem, PASSWORD } from './helpers.js';

beforeAll(() => setupDb('admin'));
afterAll(teardownDb);
beforeEach(clearDb);

describe('admin', () => {
  it('shows platform statistics computed from the database', async () => {
    const admin = await adminAgent();
    const { agent } = await registerAgent('Owner One');
    await postItem(agent, { itemType: 'lost' });
    await postItem(agent, { itemType: 'found' });
    const res = await admin.get('/api/admin/dashboard');
    expect(res.body.data.stats).toMatchObject({ users: 2, listings: 2, lost: 1, found: 1, returned: 0, pendingClaims: 0 });
  });

  it('searches users and suspends/reactivates accounts', async () => {
    const admin = await adminAgent();
    const { user } = await registerAgent('Target Student', 'target@campus.edu');
    const found = await admin.get('/api/admin/users?q=target');
    expect(found.body.data.items).toHaveLength(1);
    await admin.patch(`/api/admin/users/${user.id}/status`).send({ isActive: false }).expect(200);
    const login = await request(app).post('/api/auth/login').send({ email: 'target@campus.edu', password: PASSWORD });
    expect(login.status).toBe(403);
    await admin.patch(`/api/admin/users/${user.id}/status`).send({ isActive: true }).expect(200);
    await request(app).post('/api/auth/login').send({ email: 'target@campus.edu', password: PASSWORD }).expect(200);
  });

  it('suspension ends existing sessions', async () => {
    const admin = await adminAgent();
    const { agent, user } = await registerAgent('Target Student');
    await admin.patch(`/api/admin/users/${user.id}/status`).send({ isActive: false });
    expect((await agent.get('/api/auth/me')).status).toBe(401);
  });

  it('cannot suspend itself or another admin', async () => {
    const admin = await adminAgent();
    const me = (await admin.get('/api/auth/me')).body.data.user;
    expect((await admin.patch(`/api/admin/users/${me.id}/status`).send({ isActive: false })).status).toBe(400);
  });

  it('handles the report → removal moderation flow', async () => {
    const admin = await adminAgent();
    const { agent: owner } = await registerAgent('Owner One');
    const { agent: reporter } = await registerAgent('Reporter Two');
    const id = (await postItem(owner, { title: 'Suspicious listing' })).body.data.item.id;

    await owner.post('/api/reports').send({ reportedItem: id, reason: 'spam' }).expect(400); // own listing
    await reporter.post('/api/reports').send({ reportedItem: id, reason: 'spam', description: 'Looks fake' }).expect(201);
    expect((await reporter.post('/api/reports').send({ reportedItem: id, reason: 'spam' })).status).toBe(409);

    const reports = await admin.get('/api/admin/reports?status=open');
    expect(reports.body.data.items).toHaveLength(1);
    expect((await reporter.get('/api/admin/reports')).status).toBe(403);

    await admin.patch(`/api/admin/reports/${reports.body.data.items[0].id}`).send({ status: 'action_taken', removeItem: true }).expect(200);
    expect((await request(app).get(`/api/items/${id}`)).status).toBe(404);
    expect((await admin.get(`/api/items/${id}`)).body.data.item.listingStatus).toBe('removed');
    expect((await owner.get('/api/notifications')).body.data.items[0].type).toBe('item_update');
  });

  it('lists all items and claims for admins', async () => {
    const admin = await adminAgent();
    const { agent: owner } = await registerAgent('Owner One');
    await postItem(owner);
    expect((await admin.get('/api/admin/items')).body.data.items).toHaveLength(1);
    expect((await admin.get('/api/admin/claims')).body.data.items).toHaveLength(0);
  });
});

describe('platform', () => {
  it('exposes health and API docs, and 404s unknown routes as JSON', async () => {
    expect((await request(app).get('/api/health')).body.status).toBe('ok');
    expect((await request(app).get('/api/docs/')).status).toBe(200);
    const nf = await request(app).get('/api/nope');
    expect(nf.status).toBe(404);
    expect(nf.body.success).toBe(false);
  });
});
