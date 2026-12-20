const { GoogleGenAI, Type } = require('@google/genai');
const Deployment = require('../models/Deployment');
const asyncHandler = require('../utils/asyncHandler');
const ApiError = require('../utils/ApiError');
const env = require('../config/env');

const SYSTEM_INSTRUCTION = `You are DeployIQ, a senior DevOps engineer specialising in CI/CD and deployment failures.
Analyse ONLY the deployment logs and context provided by the user. Never invent commands, services, file names or errors that are not supported by the logs.
If the logs do not contain enough information, say so clearly in the summary and root cause instead of guessing.
Be specific, practical and concise. Return the requested JSON structure.`;

const responseSchema = {
  type: Type.OBJECT,
  properties: {
    summary: { type: Type.STRING, description: 'A concise summary of what failed.' },
    rootCause: { type: Type.STRING, description: 'The most probable root cause, based only on the logs.' },
    solutions: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: 'Ordered, actionable steps to fix the failure.'
    },
    prevention: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: 'Recommendations to prevent this failure in future.'
    }
  },
  required: ['summary', 'rootCause', 'solutions', 'prevention']
};

const normalizeLogs = (logs) => {
  if (!logs) return [];
  if (Array.isArray(logs)) {
    return logs
      .map((entry) => {
        if (typeof entry === 'string') return entry;
        if (entry && typeof entry === 'object' && entry.message) {
          const severity = entry.severity ? `[${entry.severity}]` : '';
          const time = entry.timestamp ? `[${entry.timestamp}]` : '';
          return `${time}${severity} ${entry.message}`.trim();
        }
        return '';
      })
      .filter(Boolean);
  }
  return String(logs)
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean);
};

const extractJson = (text) => {
  if (!text) return null;
  const cleaned = text
    .trim()
    .replace(/^```(?:json)?/i, '')
    .replace(/```$/, '')
    .trim();
  try {
    return JSON.parse(cleaned);
  } catch {
    const start = cleaned.indexOf('{');
    const end = cleaned.lastIndexOf('}');
    if (start !== -1 && end > start) {
      try {
        return JSON.parse(cleaned.slice(start, end + 1));
      } catch {
        return null;
      }
    }
    return null;
  }
};

const analyze = asyncHandler(async (req, res) => {
  const { deploymentId, logs, context } = req.body;

  if (!env.GEMINI_API_KEY) {
    throw new ApiError(
      503,
      'Gemini AI is not configured. Add GEMINI_API_KEY to server/.env and restart the server.'
    );
  }

  let deployment = null;
  let logLines = normalizeLogs(logs);

  if (deploymentId) {
    deployment = await Deployment.findOne({ _id: deploymentId, owner: req.user._id }).populate(
      'project',
      'name repositoryUrl'
    );
    if (!deployment) throw new ApiError(404, 'Deployment not found.');

    if (logLines.length === 0) {
      logLines = normalizeLogs(
        deployment.logs.map((entry) => ({
          message: entry.message,
          severity: entry.severity,
          timestamp: entry.timestamp ? entry.timestamp.toISOString() : ''
        }))
      );
    }
  }

  if (logLines.length === 0) {
    throw new ApiError(400, 'No deployment logs were provided to analyse.');
  }

  // Limit payload size to keep the AI request predictable.
  const logText = logLines.slice(-200).join('\n').slice(0, 20000);

  const details = [];
  if (deployment) {
    details.push(`Deployment version: ${deployment.version}`);
    details.push(`Environment: ${deployment.environment}`);
    details.push(`Status: ${deployment.status}`);
    if (deployment.project) details.push(`Project: ${deployment.project.name}`);
  }
  if (context) details.push(`Additional context: ${context}`);

  const prompt = `${details.length ? `Deployment context:\n${details.join('\n')}\n\n` : ''}Deployment logs:\n"""\n${logText}\n"""

Analyse the failure and return JSON with:
- summary: a short summary of the failure.
- rootCause: the most probable root cause supported by the logs.
- solutions: an array of concrete fix steps.
- prevention: an array of recommendations to prevent recurrence.`;

  let response;
  try {
    const ai = new GoogleGenAI({ apiKey: env.GEMINI_API_KEY });
    response = await ai.models.generateContent({
      model: env.GEMINI_MODEL,
      contents: prompt,
      config: {
        systemInstruction: SYSTEM_INSTRUCTION,
        responseMimeType: 'application/json',
        responseSchema,
        temperature: 0.2
      }
    });
  } catch (error) {
    const status = error.status || error.statusCode || 502;
    throw new ApiError(
      status === 429 ? 429 : 502,
      `Gemini analysis failed: ${error.message || 'unknown upstream error'}`
    );
  }

  const parsed = extractJson(response.text);
  if (!parsed || !parsed.summary || !parsed.rootCause) {
    throw new ApiError(502, 'Gemini returned an unexpected response. Please try again.');
  }

  res.json({
    success: true,
    data: {
      summary: String(parsed.summary),
      rootCause: String(parsed.rootCause),
      solutions: Array.isArray(parsed.solutions) ? parsed.solutions.map(String) : [],
      prevention: Array.isArray(parsed.prevention) ? parsed.prevention.map(String) : [],
      deployment: deployment
        ? {
            id: deployment._id.toString(),
            version: deployment.version,
            environment: deployment.environment,
            status: deployment.status,
            project: deployment.project ? deployment.project.name : null
          }
        : null,
      analysedLogCount: logLines.length,
      model: env.GEMINI_MODEL,
      generatedAt: new Date().toISOString()
    }
  });
});

module.exports = { analyze };
