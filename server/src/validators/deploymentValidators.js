const { z } = require('zod');
const {
  DEPLOYMENT_STATUSES,
  ENVIRONMENTS,
  LOG_SEVERITIES
} = require('../models/Deployment');

const logSchema = z.object({
  message: z.string().trim().min(1, 'Log message is required').max(5000),
  severity: z.enum(LOG_SEVERITIES).optional().default('info'),
  timestamp: z.coerce.date().optional()
});

const createDeploymentSchema = z
  .object({
    project: z.string().trim().min(1, 'Project is required'),
    version: z.string().trim().min(1, 'Version is required').max(80),
    environment: z.enum(ENVIRONMENTS).optional().default('production'),
    status: z.enum(DEPLOYMENT_STATUSES).optional().default('pending'),
    commitHash: z.string().trim().max(80).optional().default(''),
    logs: z.array(logSchema).max(500).optional().default([]),
    startedAt: z.coerce.date().optional(),
    completedAt: z.coerce.date().optional()
  })
  .strict();

const updateDeploymentSchema = z
  .object({
    version: z.string().trim().min(1, 'Version is required').max(80).optional(),
    environment: z.enum(ENVIRONMENTS).optional(),
    status: z.enum(DEPLOYMENT_STATUSES).optional(),
    commitHash: z.string().trim().max(80).optional(),
    startedAt: z.coerce.date().optional(),
    completedAt: z.coerce.date().nullable().optional()
  })
  .strict()
  .refine((data) => Object.keys(data).length > 0, 'At least one field is required');

const updateStatusSchema = z
  .object({
    status: z.enum(DEPLOYMENT_STATUSES)
  })
  .strict();

const addLogSchema = z
  .object({
    message: z.string().trim().min(1, 'Log message is required').max(5000),
    severity: z.enum(LOG_SEVERITIES).optional().default('info'),
    timestamp: z.coerce.date().optional()
  })
  .strict();

module.exports = {
  createDeploymentSchema,
  updateDeploymentSchema,
  updateStatusSchema,
  addLogSchema
};
