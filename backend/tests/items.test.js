import request from 'supertest';
import { app, setupDb, teardownDb, clearDb, registerAgent, postItem, tinyPng } from './helpers.js';

beforeAll(() => setupDb('items'));
afterAll(teardownDb);
beforeEach(clearDb);

const daysAgo = (n) => new Date(Date.now() - n * 86400000).toISOString();

describe('creating items', () => {
  it('requires authentication', async () => {
    expect((await postItem(request(app))).status).toBe(401);
  });

  it('creates a listing with an uploaded image', async () => {
    const { agent } = await registerAgent('Owner One');
    const res = await postItem(agent).attach('images', tinyPng(), { filename: 'bag.png', contentType: 'image/png' });
    expect(res.status).toBe(201);
    expect(res.body.data.item).toMatchObject({ title: 'Black backpack', listingStatus: 'active', isOwner: true });
    expect(res.body.data.item.images).toHaveLength(1);
  });

  it('rejects invalid fields and bad dates', async () => {
    const { agent } = await registerAgent('Owner One');
    const bad = await postItem(agent, { title: 'x', category: 'spaceship' });
    expect(bad.status).toBe(400);
    const future = await postItem(agent, { eventDate: new Date(Date.now() + 10 * 86400000).toISOString() });
    expect(future.status).toBe(400);
  });

  it('rejects non-image uploads and fake images', async () => {
    const { agent } = await registerAgent('Owner One');
    const txt = await postItem(agent).attach('images', Buffer.from('hello'), { filename: 'a.txt', contentType: 'text/plain' });
    expect(txt.status).toBe(400);
    const fake = await postItem(agent).attach('images', Buffer.from('not really a png at all'), { filename: 'a.png', contentType: 'image/png' });
    expect(fake.status).toBe(400);
  });
});

describe('listing, search, filters, pagination', () => {
  beforeEach(async () => {
    const { agent } = await registerAgent('Owner One');
    await postItem(agent, { itemType: 'lost', title: 'Blue water bottle', category: 'accessories', location: 'Sports Complex', description: 'Milton bottle lost after practice', eventDate: daysAgo(10) });
    await postItem(agent, { itemType: 'found', title: 'Laptop charger', category: 'electronics', location: 'Computer Lab', description: 'White USB-C laptop charger', eventDate: daysAgo(3) });
    await postItem(agent, { itemType: 'found', title: 'House keys', category: 'keys', location: 'Main Library', description: 'Three keys on a ring', eventDate: daysAgo(1) });
  });

  it('returns public listings with pagination metadata', async () => {
    const res = await request(app).get('/api/items?limit=2&page=1');
    expect(res.body.data.items).toHaveLength(2);
    expect(res.body.data.pagination).toMatchObject({ page: 1, limit: 2, total: 3, pages: 2 });
    const p2 = await request(app).get('/api/items?limit=2&page=2');
    expect(p2.body.data.items).toHaveLength(1);
  });

  it('searches by text, case-insensitively, across title and description', async () => {
    const byTitle = await request(app).get('/api/items?q=CHARGER');
    expect(byTitle.body.data.items.map((i) => i.title)).toEqual(['Laptop charger']);
    const byDescription = await request(app).get('/api/items?q=milton');
    expect(byDescription.body.data.items.map((i) => i.title)).toEqual(['Blue water bottle']);
  });

  it('filters by type, category, location and date range and combines them', async () => {
    expect((await request(app).get('/api/items?itemType=found')).body.data.pagination.total).toBe(2);
    expect((await request(app).get('/api/items?category=keys')).body.data.items).toHaveLength(1);
    expect((await request(app).get('/api/items?location=library')).body.data.items[0].title).toBe('House keys');
    const range = await request(app).get(`/api/items?dateFrom=${encodeURIComponent(daysAgo(5))}`);
    expect(range.body.data.pagination.total).toBe(2);
    const combo = await request(app).get('/api/items?itemType=found&category=electronics&q=charger');
    expect(combo.body.data.items).toHaveLength(1);
    expect((await request(app).get('/api/items?itemType=lost&category=electronics')).body.data.items).toHaveLength(0);
  });

  it('sorts by oldest and by event date', async () => {
    const oldest = await request(app).get('/api/items?sort=oldest');
    expect(oldest.body.data.items[0].title).toBe('Blue water bottle');
    const event = await request(app).get('/api/items?sort=event');
    expect(event.body.data.items[0].title).toBe('House keys');
  });

  it('rejects invalid query params', async () => {
    expect((await request(app).get('/api/items?category=nope')).status).toBe(400);
    expect((await request(app).get('/api/items?limit=9999')).status).toBe(400);
  });

  it('treats operator-style query input as plain text (no NoSQL injection)', async () => {
    const res = await request(app).get('/api/items').query({ q: '{"$ne":""}' });
    expect(res.status).toBe(200);
    expect(res.body.data.items).toHaveLength(0); // searched as literal words, operator not applied
  });
});

describe('item details and privacy', () => {
  it('hides identifying details of found items from strangers but not from the owner', async () => {
    const { agent: owner } = await registerAgent('Owner One');
    const { agent: stranger } = await registerAgent('Stranger Two');
    const created = await postItem(owner);
    const id = created.body.data.item.id;
    const asStranger = await stranger.get(`/api/items/${id}`);
    expect(asStranger.body.data.item.additionalDetails).toBeUndefined();
    expect(asStranger.body.data.item.hasHiddenDetails).toBe(true);
    expect(JSON.stringify(asStranger.body)).not.toMatch(/@campus\.edu/);
    const asOwner = await owner.get(`/api/items/${id}`);
    expect(asOwner.body.data.item.additionalDetails).toBe('Red keychain inside');
  });

  it('returns 404 for unknown ids and 400 for malformed ids', async () => {
    expect((await request(app).get('/api/items/64b7f0f0f0f0f0f0f0f0f0f0')).status).toBe(404);
    expect((await request(app).get('/api/items/not-an-id')).status).toBe(400);
  });
});

describe('ownership', () => {
  it('only the owner can edit, change status or delete', async () => {
    const { agent: owner } = await registerAgent('Owner One');
    const { agent: other } = await registerAgent('Other Two');
    const id = (await postItem(owner)).body.data.item.id;

    expect((await other.patch(`/api/items/${id}`).field('title', 'Hijacked title')).status).toBe(403);
    expect((await other.patch(`/api/items/${id}/status`).send({ status: 'closed' })).status).toBe(403);
    expect((await other.delete(`/api/items/${id}`)).status).toBe(403);

    const edit = await owner.patch(`/api/items/${id}`).field('title', 'Updated title');
    expect(edit.body.data.item.title).toBe('Updated title');
    const closed = await owner.patch(`/api/items/${id}/status`).send({ status: 'closed' });
    expect(closed.body.data.item.listingStatus).toBe('closed');
    // closed listings disappear from public browsing
    expect((await request(app).get(`/api/items/${id}`)).status).toBe(404);
    expect((await owner.get('/api/items/my-listings')).body.data.items).toHaveLength(1);
    await owner.delete(`/api/items/${id}`).expect(200);
  });
});
