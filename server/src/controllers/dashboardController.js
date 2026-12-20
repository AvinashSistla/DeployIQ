const Project = require('../models/Project');
const Deployment = require('../models/Deployment');
const asyncHandler = require('../utils/asyncHandler');

const getStats = asyncHandler(async (req, res) => {
  const owner = req.user._id;

  const [totalProjects, totalDeployments, statusRows, recentDeployments, recentProjects] =
    await Promise.all([
      Project.countDocuments({ owner }),
      Deployment.countDocuments({ owner }),
      Deployment.aggregate([
        { $match: { owner } },
        { $group: { _id: '$status', count: { $sum: 1 } } }
      ]),
      Deployment.find({ owner })
        .sort({ createdAt: -1 })
        .limit(8)
        .populate('project', 'name'),
      Project.find({ owner }).sort({ createdAt: -1 }).limit(4)
    ]);

  const statusDistribution = { pending: 0, running: 0, success: 0, failed: 0 };
  statusRows.forEach((row) => {
    if (row._id in statusDistribution) statusDistribution[row._id] = row.count;
  });

  const successRate =
    totalDeployments > 0 ? Math.round((statusDistribution.success / totalDeployments) * 100) : 0;

  res.json({
    success: true,
    data: {
      totalProjects,
      totalDeployments,
      successfulDeployments: statusDistribution.success,
      failedDeployments: statusDistribution.failed,
      runningDeployments: statusDistribution.running,
      pendingDeployments: statusDistribution.pending,
      successRate,
      statusDistribution,
      recentDeployments,
      recentProjects
    }
  });
});

module.exports = { getStats };
