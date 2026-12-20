const request = require('supertest');
const app = require('../src/app');
const { connect, clear, disconnect, registerUser } = require('./helpers');

let alice;
let bob;
let project;

const auth = (user) => ({ Authorization: `Bearer ${user.token}` });

beforeAll(async () => {
  await connect();
});

beforeEach(async () => {
  await clear();
  alice = await registerUser(app);
  bob = await registerUser(app);

  const res = await request(app)
    .post('/api/projects')
    .set(auth(alice))
    .send({ name: 'DeployIQ Frontend' });
  project = res.body.data;
});

afterAll(async () => {
  await disconnect();
});

describe('Deployments CRUD', () => {
  it('creates a deployment under a project with default values', async () => {
    const res = await request(app).post('/api/deployments').set(auth(alice)).send({
      project: project._id,
      version: 'v1.2.0',
      environment: 'production'
    });

    expect(res.status).toBe(201);
    expect(res.body.data.status).toBe('pending');
    expect(res.body.data.version).toBe('v1.2.0');
    expect(res.body.data.project.name).toBe('DeployIQ Frontend');
    expect(res.body.data.owner).toBe(alice.user.id);
    expect(res.body.data.startedAt).toBeDefined();
  });

  it('rejects deployment creation for another user project', async () => {
    const res = await request(app).post('/api/deployments').set(auth(bob)).send({
      project: project._id,
      version: 'v1.0.0'
    });
    expect(res.status).toBe(404);
  });

  it('validates deployment payloads', async () => {
    const res = await request(app).post('/api/deployments').set(auth(alice)).send({
      project: project._id,
      version: '',
      environment: 'moon',
      status: 'exploded'
    });
    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
  });

  it('lists deployments filtered by project and status', async () => {
    await request(app)
      .post('/api/deployments')
      .set(auth(alice))
      .send({ project: project._id, version: 'v1', status: 'success', environment: 'production' });
    await request(app)
      .post('/api/deployments')
      .set(auth(alice))
      .send({ project: project._id, version: 'v2', status: 'failed', environment: 'staging' });

    const all = await request(app).get('/api/deployments').set(auth(alice));
    expect(all.status).toBe(200);
    expect(all.body.count).toBe(2);

    const filtered = await request(app)
      .get(`/api/deployments?project=${project._id}&status=failed`)
      .set(auth(alice));
    expect(filtered.body.count).toBe(1);
    expect(filtered.body.data[0].version).toBe('v2');
  });

  it('gets deployment details and updates status with completion time', async () => {
    const created = await request(app)
      .post('/api/deployments')
      .set(auth(alice))
      .send({ project: project._id, version: 'v2.0.0', environment: 'staging' });
    const id = created.body.data._id;

    const detail = await request(app).get(`/api/deployments/${id}`).set(auth(alice));
    expect(detail.status).toBe(200);
    expect(detail.body.data.completedAt).toBeNull();

    const running = await request(app)
      .patch(`/api/deployments/${id}/status`)
      .set(auth(alice))
      .send({ status: 'running' });
    expect(running.status).toBe(200);
    expect(running.body.data.status).toBe('running');
    expect(running.body.data.completedAt).toBeNull();

    const failed = await request(app)
      .patch(`/api/deployments/${id}/status`)
      .set(auth(alice))
      .send({ status: 'failed' });
    expect(failed.status).toBe(200);
    expect(failed.body.data.status).toBe('failed');
    expect(failed.body.data.completedAt).toEqual(expect.any(String));

    const invalid = await request(app)
      .patch(`/api/deployments/${id}/status`)
      .set(auth(alice))
      .send({ status: 'unknown' });
    expect(invalid.status).toBe(400);
  });

  it('updates deployment details', async () => {
    const created = await request(app)
      .post('/api/deployments')
      .set(auth(alice))
      .send({ project: project._id, version: 'v1.0.0' });
    const id = created.body.data._id;

    const res = await request(app)
      .put(`/api/deployments/${id}`)
      .set(auth(alice))
      .send({ version: 'v1.1.0', status: 'success', commitHash: 'abc1234' });

    expect(res.status).toBe(200);
    expect(res.body.data.version).toBe('v1.1.0');
    expect(res.body.data.status).toBe('success');
    expect(res.body.data.commitHash).toBe('abc1234');
    expect(res.body.data.completedAt).toEqual(expect.any(String));
  });

  it('stores and returns deployment logs with severity and timestamp', async () => {
    const created = await request(app)
      .post('/api/deployments')
      .set(auth(alice))
      .send({ project: project._id, version: 'v3.0.0', status: 'failed' });
    const id = created.body.data._id;

    const log = await request(app)
      .post(`/api/deployments/${id}/logs`)
      .set(auth(alice))
      .send({ message: 'npm ERR! Missing script: build', severity: 'error' });
    expect(log.status).toBe(201);
    expect(log.body.data.severity).toBe('error');
    expect(log.body.data.timestamp).toEqual(expect.any(String));

    const logs = await request(app).get(`/api/deployments/${id}/logs`).set(auth(alice));
    expect(logs.status).toBe(200);
    expect(logs.body.count).toBe(1);
    expect(logs.body.data[0].message).toMatch(/Missing script/);

    const invalidLog = await request(app)
      .post(`/api/deployments/${id}/logs`)
      .set(auth(alice))
      .send({ message: '', severity: 'fatal' });
    expect(invalidLog.status).toBe(400);
  });

  it('enforces ownership on deployment endpoints', async () => {
    const created = await request(app)
      .post('/api/deployments')
      .set(auth(alice))
      .send({ project: project._id, version: 'v1.0.0' });
    const id = created.body.data._id;

    expect((await request(app).get(`/api/deployments/${id}`).set(auth(bob))).status).toBe(404);
    expect(
      (await request(app).put(`/api/deployments/${id}`).set(auth(bob)).send({ version: 'hacked' }))
        .status
    ).toBe(404);
    expect(
      (
        await request(app)
          .patch(`/api/deployments/${id}/status`)
          .set(auth(bob))
          .send({ status: 'failed' })
      ).status
    ).toBe(404);
    expect((await request(app).get(`/api/deployments/${id}/logs`).set(auth(bob))).status).toBe(404);
    expect((await request(app).delete(`/api/deployments/${id}`).set(auth(bob))).status).toBe(404);
    expect((await request(app).get('/api/deployments').set(auth(bob))).body.count).toBe(0);
  });

  it('deletes a deployment', async () => {
    const created = await request(app)
      .post('/api/deployments')
      .set(auth(alice))
      .send({ project: project._id, version: 'v1.0.0' });
    const id = created.body.data._id;

    const deleted = await request(app).delete(`/api/deployments/${id}`).set(auth(alice));
    expect(deleted.status).toBe(200);

    const missing = await request(app).get(`/api/deployments/${id}`).set(auth(alice));
    expect(missing.status).toBe(404);
  });

  it('returns dashboard statistics for the authenticated user', async () => {
    await request(app)
      .post('/api/deployments')
      .set(auth(alice))
      .send({ project: project._id, version: 'v1', status: 'success' });
    await request(app)
      .post('/api/deployments')
      .set(auth(alice))
      .send({ project: project._id, version: 'v2', status: 'failed' });
    await request(app)
      .post('/api/deployments')
      .set(auth(alice))
      .send({ project: project._id, version: 'v3', status: 'running' });

    const res = await request(app).get('/api/dashboard/stats').set(auth(alice));
    expect(res.status).toBe(200);
    expect(res.body.data).toMatchObject({
      totalProjects: 1,
      totalDeployments: 3,
      successfulDeployments: 1,
      failedDeployments: 1,
      runningDeployments: 1
    });
    expect(res.body.data.recentDeployments).toHaveLength(3);
    expect(res.body.data.statusDistribution).toEqual({
      pending: 0,
      running: 1,
      success: 1,
      failed: 1
    });
  });
});
