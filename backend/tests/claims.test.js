import request from 'supertest';
import { app, setupDb, teardownDb, clearDb, registerAgent, postItem } from './helpers.js';

beforeAll(() => setupDb('claims'));
afterAll(teardownDb);
beforeEach(clearDb);

const claimBody = (itemId, extra = {}) => ({ itemId, message: 'This backpack is mine, I lost it on Monday.', verificationDetails: 'Red keychain inside', ...extra });

async function setup() {
  const owner = await registerAgent('Finder Owner');
  const alice = await registerAgent('Alice Claimant');
  const bob = await registerAgent('Bob Claimant');
  const itemId = (await postItem(owner.agent)).body.data.item.id;
  return { owner, alice, bob, itemId };
}

describe('creating claims', () => {
  it('creates a pending claim and notifies the owner', async () => {
    const { owner, alice, itemId } = await setup();
    const res = await alice.agent.post('/api/claims').send(claimBody(itemId));
    expect(res.status).toBe(201);
    expect(res.body.data.claim).toMatchObject({ claimStatus: 'pending', kind: 'ownership' });
    const notes = await owner.agent.get('/api/notifications');
    expect(notes.body.data.unreadCount).toBe(1);
    expect(notes.body.data.items[0].type).toBe('claim_received');
  });

  it('blocks claiming your own listing, duplicates and invalid ids', async () => {
    const { owner, alice, itemId } = await setup();
    expect((await owner.agent.post('/api/claims').send(claimBody(itemId))).status).toBe(403);
    await alice.agent.post('/api/claims').send(claimBody(itemId)).expect(201);
    expect((await alice.agent.post('/api/claims').send(claimBody(itemId))).status).toBe(409);
    expect((await alice.agent.post('/api/claims').send(claimBody('bad'))).status).toBe(400);
    expect((await alice.agent.post('/api/claims').send({ itemId, message: 'short' })).status).toBe(400);
  });

  it('prevents duplicate claims even under concurrent requests (database-level guarantee)', async () => {
    const { alice, itemId } = await setup();
    const results = await Promise.all(Array.from({ length: 5 }, () => alice.agent.post('/api/claims').send(claimBody(itemId))));
    expect(results.filter((r) => r.status === 201)).toHaveLength(1);
  });

  it('requires login and an active listing', async () => {
    const { owner, alice, itemId } = await setup();
    expect((await request(app).post('/api/claims').send(claimBody(itemId))).status).toBe(401);
    await owner.agent.patch(`/api/items/${itemId}/status`).send({ status: 'closed' });
    expect((await alice.agent.post('/api/claims').send(claimBody(itemId))).status).toBe(409);
  });

  it('uses the found_response kind for lost items', async () => {
    const { owner, alice } = await setup();
    const lost = (await postItem(owner.agent, { itemType: 'lost', title: 'Lost wallet' })).body.data.item.id;
    const res = await alice.agent.post('/api/claims').send(claimBody(lost, { message: 'I found your wallet near the cafeteria.' }));
    expect(res.body.data.claim.kind).toBe('found_response');
  });
});

describe('claim workflow', () => {
  it('approve → item claimed, competing claims auto-rejected, contact revealed only after approval', async () => {
    const { owner, alice, bob, itemId } = await setup();
    const a = (await alice.agent.post('/api/claims').send(claimBody(itemId))).body.data.claim;
    const b = (await bob.agent.post('/api/claims').send(claimBody(itemId))).body.data.claim;
    expect(a.contact).toBeUndefined();

    const approved = await owner.agent.patch(`/api/claims/${a.id}/status`).send({ status: 'approved' });
    expect(approved.status).toBe(200);
    expect(approved.body.data.claim.contact.email).toBe('alice claimant'.replace(' ', '') + '@campus.edu');

    expect((await request(app).get(`/api/items/${itemId}`)).body.data.item.listingStatus).toBe('claimed');
    const bobView = await bob.agent.get(`/api/claims/${b.id}`);
    expect(bobView.body.data.claim.claimStatus).toBe('rejected');
    expect(bobView.body.data.claim.contact).toBeUndefined();
    const aliceView = await alice.agent.get(`/api/claims/${a.id}`);
    expect(aliceView.body.data.claim.contact.email).toBe('finderowner@campus.edu');
    // Bob can no longer claim a claimed item
    expect((await bob.agent.post('/api/claims').send(claimBody(itemId))).status).toBe(409);
  });

  it('complete → item returned; terminal states cannot change', async () => {
    const { owner, alice, itemId } = await setup();
    const a = (await alice.agent.post('/api/claims').send(claimBody(itemId))).body.data.claim;
    await owner.agent.patch(`/api/claims/${a.id}/status`).send({ status: 'approved' }).expect(200);
    await owner.agent.patch(`/api/claims/${a.id}/status`).send({ status: 'completed', note: 'Handed over' }).expect(200);
    expect((await request(app).get(`/api/items/${itemId}`)).body.data.item.listingStatus).toBe('returned');
    expect((await owner.agent.patch(`/api/claims/${a.id}/status`).send({ status: 'pending' })).status).toBe(409);
    expect((await owner.agent.patch(`/api/claims/${a.id}/status`).send({ status: 'rejected' })).status).toBe(409);
    const history = (await alice.agent.get(`/api/claims/${a.id}`)).body.data.claim.statusHistory.map((h) => h.status);
    expect(history).toEqual(['pending', 'approved', 'completed']);
  });

  it('rejects invalid transitions (pending → completed)', async () => {
    const { owner, alice, itemId } = await setup();
    const a = (await alice.agent.post('/api/claims').send(claimBody(itemId))).body.data.claim;
    expect((await owner.agent.patch(`/api/claims/${a.id}/status`).send({ status: 'completed' })).status).toBe(409);
  });

  it('rejecting an approved claim re-opens the listing', async () => {
    const { owner, alice, itemId } = await setup();
    const a = (await alice.agent.post('/api/claims').send(claimBody(itemId))).body.data.claim;
    await owner.agent.patch(`/api/claims/${a.id}/status`).send({ status: 'approved' });
    await owner.agent.patch(`/api/claims/${a.id}/status`).send({ status: 'rejected', note: 'Fell through' }).expect(200);
    expect((await request(app).get(`/api/items/${itemId}`)).body.data.item.listingStatus).toBe('active');
  });

  it('only one of two simultaneous approvals can win', async () => {
    const { owner, alice, bob, itemId } = await setup();
    const a = (await alice.agent.post('/api/claims').send(claimBody(itemId))).body.data.claim;
    const b = (await bob.agent.post('/api/claims').send(claimBody(itemId))).body.data.claim;
    const [r1, r2] = await Promise.all([
      owner.agent.patch(`/api/claims/${a.id}/status`).send({ status: 'approved' }),
      owner.agent.patch(`/api/claims/${b.id}/status`).send({ status: 'approved' }),
    ]);
    expect([r1.status, r2.status].sort()).toEqual([200, 409]);
  });

  it('closing a listing rejects open claims and notifies claimants', async () => {
    const { owner, alice, itemId } = await setup();
    const a = (await alice.agent.post('/api/claims').send(claimBody(itemId))).body.data.claim;
    await owner.agent.patch(`/api/items/${itemId}/status`).send({ status: 'closed' }).expect(200);
    expect((await alice.agent.get(`/api/claims/${a.id}`)).body.data.claim.claimStatus).toBe('rejected');
    const notes = (await alice.agent.get('/api/notifications')).body.data.items;
    expect(notes[0].type).toBe('claim_rejected');
  });
});

describe('claim authorization', () => {
  it('only the listing owner can review or list claims; strangers cannot view them', async () => {
    const { owner, alice, bob, itemId } = await setup();
    const a = (await alice.agent.post('/api/claims').send(claimBody(itemId))).body.data.claim;
    expect((await alice.agent.patch(`/api/claims/${a.id}/status`).send({ status: 'approved' })).status).toBe(403);
    expect((await bob.agent.patch(`/api/claims/${a.id}/status`).send({ status: 'approved' })).status).toBe(403);
    expect((await bob.agent.get(`/api/claims/${a.id}`)).status).toBe(403);
    expect((await bob.agent.get(`/api/claims/item/${itemId}`)).status).toBe(403);
    const list = await owner.agent.get(`/api/claims/item/${itemId}`);
    expect(list.body.data.claims).toHaveLength(1);
    expect(list.body.data.claims[0].verificationDetails).toBe('Red keychain inside');
  });

  it('my-claims lists only the caller’s claims, filterable by status', async () => {
    const { alice, bob, itemId } = await setup();
    await alice.agent.post('/api/claims').send(claimBody(itemId));
    expect((await alice.agent.get('/api/claims/my-claims')).body.data.items).toHaveLength(1);
    expect((await bob.agent.get('/api/claims/my-claims')).body.data.items).toHaveLength(0);
    expect((await alice.agent.get('/api/claims/my-claims?status=approved')).body.data.items).toHaveLength(0);
  });
});

describe('notifications', () => {
  it('marks one and all as read, scoped to the recipient', async () => {
    const { owner, alice, bob, itemId } = await setup();
    await alice.agent.post('/api/claims').send(claimBody(itemId));
    await bob.agent.post('/api/claims').send(claimBody(itemId));
    const list = (await owner.agent.get('/api/notifications')).body.data;
    expect(list.unreadCount).toBe(2);
    expect((await alice.agent.patch(`/api/notifications/${list.items[0].id}/read`)).status).toBe(404);
    await owner.agent.patch(`/api/notifications/${list.items[0].id}/read`).expect(200);
    expect((await owner.agent.get('/api/notifications')).body.data.unreadCount).toBe(1);
    await owner.agent.patch('/api/notifications/read-all').expect(200);
    expect((await owner.agent.get('/api/notifications')).body.data.unreadCount).toBe(0);
  });
});
