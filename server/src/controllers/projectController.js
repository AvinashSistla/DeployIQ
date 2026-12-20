const Project = require('../models/Project');
const Deployment = require('../models/Deployment');
const asyncHandler = require('../utils/asyncHandler');
const ApiError = require('../utils/ApiError');

const listProjects = asyncHandler(async (req, res) => {
  const projects = await Project.find({ owner: req.user._id }).sort({ createdAt: -1 }).lean();

  const counts = await Deployment.aggregate([
    { $match: { owner: req.user._id } },
    { $group: { _id: '$project', count: { $sum: 1 } } }
  ]);
  const countMap = new Map(counts.map((item) => [item._id.toString(), item.count]));

  const data = projects.map((project) => ({
    ...project,
    id: project._id.toString(),
    deploymentCount: countMap.get(project._id.toString()) || 0
  }));

  res.json({ success: true, count: data.length, data });
});

const createProject = asyncHandler(async (req, res) => {
  const project = await Project.create({ ...req.body, owner: req.user._id });
  res.status(201).json({ success: true, data: project });
});

const getProject = asyncHandler(async (req, res) => {
  const project = await Project.findOne({ _id: req.params.id, owner: req.user._id });
  if (!project) throw new ApiError(404, 'Project not found.');

  const deploymentCount = await Deployment.countDocuments({
    project: project._id,
    owner: req.user._id
  });

  res.json({ success: true, data: { ...project.toObject(), deploymentCount } });
});

const updateProject = asyncHandler(async (req, res) => {
  const project = await Project.findOneAndUpdate(
    { _id: req.params.id, owner: req.user._id },
    req.body,
    { new: true, runValidators: true }
  );
  if (!project) throw new ApiError(404, 'Project not found.');

  res.json({ success: true, data: project });
});

const deleteProject = asyncHandler(async (req, res) => {
  const project = await Project.findOneAndDelete({ _id: req.params.id, owner: req.user._id });
  if (!project) throw new ApiError(404, 'Project not found.');

  await Deployment.deleteMany({ project: project._id, owner: req.user._id });

  res.json({ success: true, message: 'Project and its deployments were deleted.' });
});

const getProjectDeployments = asyncHandler(async (req, res) => {
  const project = await Project.findOne({ _id: req.params.id, owner: req.user._id });
  if (!project) throw new ApiError(404, 'Project not found.');

  const deployments = await Deployment.find({ project: project._id, owner: req.user._id })
    .sort({ createdAt: -1 })
    .populate('project', 'name');

  res.json({ success: true, count: deployments.length, data: deployments });
});

module.exports = {
  listProjects,
  createProject,
  getProject,
  updateProject,
  deleteProject,
  getProjectDeployments
};
