const express = require('express');
const authMiddleware = require('../middleware/authMiddleware');
const validate = require('../middleware/validateMiddleware');
const requireDB = require('../middleware/requireDB');
const { createProjectSchema, updateProjectSchema } = require('../validators/projectValidators');
const {
  listProjects,
  createProject,
  getProject,
  updateProject,
  deleteProject,
  getProjectDeployments
} = require('../controllers/projectController');

const router = express.Router();

router.use(authMiddleware, requireDB);

router.route('/').get(listProjects).post(validate(createProjectSchema), createProject);
router.get('/:id/deployments', getProjectDeployments);
router
  .route('/:id')
  .get(getProject)
  .put(validate(updateProjectSchema), updateProject)
  .delete(deleteProject);

module.exports = router;
