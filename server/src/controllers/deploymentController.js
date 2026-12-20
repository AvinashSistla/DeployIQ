const Deployment = require('../models/Deployment');
const Project = require('../models/Project');
const asyncHandler = require('../utils/asyncHandler');
const ApiError = require('../utils/ApiError');

const FINAL_STATUSES = ['success', 'failed'];

const ensureProjectOwnership = async (projectId, userId) => {
  const project = await Project.findOne({ _id: projectId, owner: userId });
  if (!project) throw new ApiError(404, 'Project not found.');
  return project;
};

const listDeployments = asyncHandler(async (req, res) => {
  const filter = { owner: req.user._id };
  if (req.query.project) filter.project = req.query.project;
  if (req.query.status) filter.status = req.query.status;
  if (req.query.environment) filter.environment = req.query.environment;

  const deployments = await Deployment.find(filter)
    .sort({ createdAt: -1 })
    .populate('project', 'name repositoryUrl');

  res.json({ success: true, count: deployments.length, data: deployments });
});

const createDeployment = asyncHandler(async (req, res) => {
  await ensureProjectOwnership(req.body.project, req.user._id);

  const payload = { ...req.body, owner: req.user._id };
  if (!payload.startedAt) payload.startedAt = new Date();
  if (FINAL_STATUSES.includes(payload.status) && !payload.completedAt) {
    payload.completedAt = new Date();
  }

  const deployment = await Deployment.create(payload);
  await deployment.populate('project', 'name repositoryUrl');

  res.status(201).json({ success: true, data: deployment });
});

const getDeployment = asyncHandler(async (req, res) => {
  const deployment = await Deployment.findOne({
    _id: req.params.id,
    owner: req.user._id
  }).populate('project', 'name repositoryUrl description');

  if (!deployment) throw new ApiError(404, 'Deployment not found.');
  res.json({ success: true, data: deployment });
});

const updateDeployment = asyncHandler(async (req, res) => {
  const deployment = await Deployment.findOne({ _id: req.params.id, owner: req.user._id });
  if (!deployment) throw new ApiError(404, 'Deployment not found.');

  Object.assign(deployment, req.body);

  if (FINAL_STATUSES.includes(deployment.status) && !deployment.completedAt) {
    deployment.completedAt = new Date();
  }
  if (!FINAL_STATUSES.includes(deployment.status)) {
    deployment.completedAt = null;
  }

  await deployment.save();
  await deployment.populate('project', 'name repositoryUrl');

  res.json({ success: true, data: deployment });
});

const updateDeploymentStatus = asyncHandler(async (req, res) => {
  const deployment = await Deployment.findOne({ _id: req.params.id, owner: req.user._id });
  if (!deployment) throw new ApiError(404, 'Deployment not found.');

  deployment.status = req.body.status;
  if (FINAL_STATUSES.includes(deployment.status)) {
    deployment.completedAt = deployment.completedAt || new Date();
  } else {
    deployment.completedAt = null;
    if (deployment.status === 'running' && !deployment.startedAt) {
      deployment.startedAt = new Date();
    }
  }

  await deployment.save();
  await deployment.populate('project', 'name repositoryUrl');

  res.json({ success: true, data: deployment });
});

const deleteDeployment = asyncHandler(async (req, res) => {
  const deployment = await Deployment.findOneAndDelete({
    _id: req.params.id,
    owner: req.user._id
  });
  if (!deployment) throw new ApiError(404, 'Deployment not found.');
  res.json({ success: true, message: 'Deployment deleted.' });
});

const getDeploymentLogs = asyncHandler(async (req, res) => {
  const deployment = await Deployment.findOne(
    { _id: req.params.id, owner: req.user._id },
    { logs: 1, version: 1, status: 1, environment: 1, project: 1 }
  ).populate('project', 'name');

  if (!deployment) throw new ApiError(404, 'Deployment not found.');
  res.json({ success: true, count: deployment.logs.length, data: deployment.logs });
});

const addDeploymentLog = asyncHandler(async (req, res) => {
  const deployment = await Deployment.findOne({ _id: req.params.id, owner: req.user._id });
  if (!deployment) throw new ApiError(404, 'Deployment not found.');

  deployment.logs.push({
    message: req.body.message,
    severity: req.body.severity || 'info',
    timestamp: req.body.timestamp || new Date()
  });
  await deployment.save();

  res.status(201).json({ success: true, data: deployment.logs[deployment.logs.length - 1] });
});

module.exports = {
  listDeployments,
  createDeployment,
  getDeployment,
  updateDeployment,
  updateDeploymentStatus,
  deleteDeployment,
  getDeploymentLogs,
  addDeploymentLog
};
