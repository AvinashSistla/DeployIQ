process.env.GEMINI_API_KEY = 'test-gemini-key';

jest.mock('@google/genai', () => {
  const generateContent = jest.fn();
  return {
    GoogleGenAI: jest.fn(() => ({ models: { generateContent } })),
    Type: { OBJECT: 'OBJECT', STRING: 'STRING', ARRAY: 'ARRAY' },
    __mockGenerateContent: generateContent
  };
});

const request = require('supertest');
const { __mockGenerateContent: mockGenerateContent } = require('@google/genai');
const app = require('../src/app');
const { connect, clear, disconnect, registerUser } = require('./helpers');

let alice;
let bob;
let project;
let deployment;

const auth = (user) => ({ Authorization: `Bearer ${user.token}` });

const validAnalysis = {
  summary: 'The build failed because the build script is missing.',
  rootCause: 'package.json does not define a "build" script that the pipeline runs.',
  solutions: ['Add a build script to package.json', 'Re-run the deployment pipeline'],
  prevention: ['Add a CI check that runs npm run build before deploying']
};

beforeAll(async () => {
  await connect();
});

beforeEach(async () => {
  await clear();
  mockGenerateContent.mockReset();

  alice = await registerUser(app);
  bob = await registerUser(app);

  const projectRes = await request(app)
    .post('/api/projects')
    .set(auth(alice))
    .send({ name: 'AI Test Project' });
  project = projectRes.body.data;

  const deploymentRes = await request(app).post('/api/deployments').set(auth(alice)).send({
    project: project._id,
    version: 'v1.0.0',
    status: 'failed',
    logs: [
      { message: 'npm ERR! Missing script: "build"', severity: 'error' },
      { message: 'Build step exited with code 1', severity: 'error' }
    ]
  });
  deployment = deploymentRes.body.data;
});

afterAll(async () => {
  await disconnect();
});

describe('POST /api/ai/analyze', () => {
  it('requires authentication', async () => {
    const res = await request(app).post('/api/ai/analyze').send({ logs: 'error happened' });
    expect(res.status).toBe(401);
    expect(mockGenerateContent).not.toHaveBeenCalled();
  });

  it('validates that logs or a deploymentId are provided', async () => {
    const res = await request(app).post('/api/ai/analyze').set(auth(alice)).send({});
    expect(res.status).toBe(400);
    expect(mockGenerateContent).not.toHaveBeenCalled();
  });

  it('analyses stored logs of an owned failed deployment', async () => {
    mockGenerateContent.mockResolvedValue({ text: JSON.stringify(validAnalysis) });

    const res = await request(app)
      .post('/api/ai/analyze')
      .set(auth(alice))
      .send({ deploymentId: deployment._id });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.summary).toBe(validAnalysis.summary);
    expect(res.body.data.rootCause).toBe(validAnalysis.rootCause);
    expect(res.body.data.solutions).toEqual(validAnalysis.solutions);
    expect(res.body.data.prevention).toEqual(validAnalysis.prevention);
    expect(res.body.data.analysedLogCount).toBe(2);
    expect(res.body.data.deployment.id).toBe(deployment._id);

    expect(mockGenerateContent).toHaveBeenCalledTimes(1);
    const callArg = mockGenerateContent.mock.calls[0][0];
    expect(callArg.contents).toContain('Missing script: "build"');
    expect(callArg.model).toBeDefined();
  });

  it('analyses raw log text without a deployment', async () => {
    mockGenerateContent.mockResolvedValue({
      text: '```json\n' + JSON.stringify(validAnalysis) + '\n```'
    });

    const res = await request(app)
      .post('/api/ai/analyze')
      .set(auth(alice))
      .send({ logs: 'ERROR: ECONNREFUSED 127.0.0.1:5432\nretrying...' });

    expect(res.status).toBe(200);
    expect(res.body.data.summary).toBe(validAnalysis.summary);
  });

  it('does not allow analysing another user deployment', async () => {
    const res = await request(app)
      .post('/api/ai/analyze')
      .set(auth(bob))
      .send({ deploymentId: deployment._id });

    expect(res.status).toBe(404);
    expect(mockGenerateContent).not.toHaveBeenCalled();
  });

  it('returns 400 when the deployment has no logs', async () => {
    const emptyRes = await request(app).post('/api/deployments').set(auth(alice)).send({
      project: project._id,
      version: 'v2.0.0',
      status: 'failed'
    });

    const res = await request(app)
      .post('/api/ai/analyze')
      .set(auth(alice))
      .send({ deploymentId: emptyRes.body.data._id });

    expect(res.status).toBe(400);
    expect(mockGenerateContent).not.toHaveBeenCalled();
  });

  it('returns a clear 502 error when Gemini fails', async () => {
    mockGenerateContent.mockRejectedValue(new Error('upstream unavailable'));

    const res = await request(app)
      .post('/api/ai/analyze')
      .set(auth(alice))
      .send({ deploymentId: deployment._id });

    expect(res.status).toBe(502);
    expect(res.body.success).toBe(false);
    expect(res.body.error).toMatch(/Gemini analysis failed/i);
  });

  it('returns 502 when Gemini returns unreadable output', async () => {
    mockGenerateContent.mockResolvedValue({ text: 'not json at all' });

    const res = await request(app)
      .post('/api/ai/analyze')
      .set(auth(alice))
      .send({ deploymentId: deployment._id });

    expect(res.status).toBe(502);
    expect(res.body.success).toBe(false);
  });
});
