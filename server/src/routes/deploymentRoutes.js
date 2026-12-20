const express = require('express');
const authMiddleware = require('../middleware/authMiddleware');
const validate = require('../middleware/validateMiddleware');
const requireDB = require('../middleware/requireDB');
const {
  createDeploymentSchema,
  updateDeploymentSchema,
  updateStatusSchema,
  addLogSchema
} = require('../validators/deploymentValidators');
const {
  listDeployments,
  createDeployment,
  getDeployment,
  updateDeployment,
  updateDeploymentStatus,
  deleteDeployment,
  getDeploymentLogs,
  addDeploymentLog
} = require('../controllers/deploymentController');

const router = express.Router();

router.use(authMiddleware, requireDB);

router.route('/').get(listDeployments).post(validate(createDeploymentSchema), createDeployment);

router.get('/:id/logs', getDeploymentLogs);
router.post('/:id/logs', validate(addLogSchema), addDeploymentLog);
router.patch('/:id/status', validate(updateStatusSchema), updateDeploymentStatus);

router
  .route('/:id')
  .get(getDeployment)
  .put(validate(updateDeploymentSchema), updateDeployment)
  .delete(deleteDeployment);

module.exports = router;
