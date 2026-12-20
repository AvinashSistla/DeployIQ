const request = require('supertest');
const app = require('../src/app');
const { connect, clear, disconnect, registerUser } = require('./helpers');

let alice;
let bob;

beforeAll(async () => {
  await connect();
});

beforeEach(async () => {
  await clear();
  alice = await registerUser(app);
  bob = await registerUser(app);
});

afterAll(async () => {
  await disconnect();
});

const auth = (user) => ({ Authorization: `Bearer ${user.token}` });

describe('Projects CRUD', () => {
  it('requires authentication', async () => {
    const res = await request(app).get('/api/projects');
    expect(res.status).toBe(401);
  });

  it('creates a project owned by the authenticated user', async () => {
    const res = await request(app)
      .post('/api/projects')
      .set(auth(alice))
      .send({
        name: 'DeployIQ API',
        description: 'Backend service',
        repositoryUrl: 'https://github.com/Avinashs-22/DeployIQ'
      });

    expect(res.status).toBe(201);
    expect(res.body.data.name).toBe('DeployIQ API');
    expect(res.body.data.owner).toBe(alice.user.id);
    expect(res.body.data.createdAt).toBeDefined();
    expect(res.body.data.updatedAt).toBeDefined();
  });

  it('rejects invalid project payloads', async () => {
    const res = await request(app)
      .post('/api/projects')
      .set(auth(alice))
      .send({ name: 'X', repositoryUrl: 'not-a-url' });

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
    expect(res.body.error).toMatch(/name/i);
    expect(res.body.error).toMatch(/Repository URL/i);
  });

  it('lists only the authenticated user projects with deployment counts', async () => {
    const project = await request(app)
      .post('/api/projects')
      .set(auth(alice))
      .send({ name: 'Alice Project' });
    await request(app)
      .post('/api/projects')
      .set(auth(bob))
      .send({ name: 'Bob Project' });

    await request(app).post('/api/deployments').set(auth(alice)).send({
      project: project.body.data._id,
      version: 'v1.0.0',
      environment: 'production'
    });

    const res = await request(app).get('/api/projects').set(auth(alice));
    expect(res.status).toBe(200);
    expect(res.body.count).toBe(1);
    expect(res.body.data[0].name).toBe('Alice Project');
    expect(res.body.data[0].deploymentCount).toBe(1);
  });

  it('gets, updates and deletes a project', async () => {
    const created = await request(app)
      .post('/api/projects')
      .set(auth(alice))
      .send({ name: 'Initial Name', description: 'Old description' });
    const id = created.body.data._id;

    const fetched = await request(app).get(`/api/projects/${id}`).set(auth(alice));
    expect(fetched.status).toBe(200);
    expect(fetched.body.data.name).toBe('Initial Name');
    expect(fetched.body.data.deploymentCount).toBe(0);

    const updated = await request(app)
      .put(`/api/projects/${id}`)
      .set(auth(alice))
      .send({ name: 'Updated Name', repositoryUrl: 'https://github.com/example/repo' });
    expect(updated.status).toBe(200);
    expect(updated.body.data.name).toBe('Updated Name');
    expect(updated.body.data.repositoryUrl).toBe('https://github.com/example/repo');

    const deleted = await request(app).delete(`/api/projects/${id}`).set(auth(alice));
    expect(deleted.status).toBe(200);

    const missing = await request(app).get(`/api/projects/${id}`).set(auth(alice));
    expect(missing.status).toBe(404);
  });

  it('deleting a project also removes its deployments', async () => {
    const created = await request(app)
      .post('/api/projects')
      .set(auth(alice))
      .send({ name: 'Project With Deployments' });
    const id = created.body.data._id;

    const deployment = await request(app).post('/api/deployments').set(auth(alice)).send({
      project: id,
      version: 'v1'
    });
    expect(deployment.status).toBe(201);

    await request(app).delete(`/api/projects/${id}`).set(auth(alice));
    const deployments = await request(app).get('/api/deployments').set(auth(alice));
    expect(deployments.body.count).toBe(0);
  });

  it('prevents users from accessing or modifying another user project', async () => {
    const created = await request(app)
      .post('/api/projects')
      .set(auth(alice))
      .send({ name: 'Private Project' });
    const id = created.body.data._id;

    expect((await request(app).get(`/api/projects/${id}`).set(auth(bob))).status).toBe(404);
    expect(
      (await request(app).put(`/api/projects/${id}`).set(auth(bob)).send({ name: 'Hacked' })).status
    ).toBe(404);
    expect((await request(app).delete(`/api/projects/${id}`).set(auth(bob))).status).toBe(404);
    expect((await request(app).get(`/api/projects/${id}/deployments`).set(auth(bob))).status).toBe(
      404
    );
  });

  it('returns 400 for malformed project ids', async () => {
    const res = await request(app).get('/api/projects/not-an-object-id').set(auth(alice));
    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
  });
});
