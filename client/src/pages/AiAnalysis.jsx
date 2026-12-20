import {
  AlertCircle,
  CheckCircle2,
  ChevronRight,
  FileText,
  Lightbulb,
  ShieldCheck,
  Sparkles,
  Target,
  Wrench
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import api, { getApiError } from '../api/client';
import {
  ErrorAlert,
  LoadingState,
  PageHeader,
  SeverityBadge,
  Spinner,
  StatusBadge
} from '../components/ui';
import { ENVIRONMENT_LABELS, formatDate, formatTime, projectName } from '../utils/format';

export default function AiAnalysis() {
  const [searchParams] = useSearchParams();
  const initialDeploymentId = searchParams.get('deployment') || '';

  const [deployments, setDeployments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  const [mode, setMode] = useState('deployment');
  const [selectedId, setSelectedId] = useState(initialDeploymentId);
  const [manualLogs, setManualLogs] = useState('');

  const [analyzing, setAnalyzing] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);

  const loadDeployments = useCallback(async () => {
    setLoading(true);
    setLoadError('');
    try {
      const res = await api.get('/deployments');
      setDeployments(res.data.data);
    } catch (err) {
      setLoadError(getApiError(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDeployments();
  }, [loadDeployments]);

  // Put failed deployments first — they are the primary use case for AI analysis.
  const sortedDeployments = useMemo(() => {
    return [...deployments].sort((a, b) => {
      const aFailed = a.status === 'failed' ? 0 : 1;
      const bFailed = b.status === 'failed' ? 0 : 1;
      if (aFailed !== bFailed) return aFailed - bFailed;
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });
  }, [deployments]);

  const selectedDeployment = useMemo(
    () => deployments.find((item) => item._id === selectedId) || null,
    [deployments, selectedId]
  );

  const errorLogs = useMemo(() => {
    if (!selectedDeployment?.logs) return [];
    return selectedDeployment.logs.filter((log) => log.severity === 'error');
  }, [selectedDeployment]);

  const previewLogs = useMemo(() => {
    if (!selectedDeployment?.logs) return [];
    const source = errorLogs.length > 0 ? errorLogs : selectedDeployment.logs;
    return source.slice(-4);
  }, [selectedDeployment, errorLogs]);

  const handleModeChange = (nextMode) => {
    setMode(nextMode);
    setError('');
    setResult(null);
  };

  const handleAnalyze = async (event) => {
    event.preventDefault();
    setError('');

    if (mode === 'deployment') {
      if (!selectedId) {
        setError('Select a deployment to analyse.');
        return;
      }
      if (!selectedDeployment || selectedDeployment.logs.length === 0) {
        setError('This deployment has no logs to analyse. Add logs first or paste logs manually.');
        return;
      }
    } else if (!manualLogs.trim()) {
      setError('Paste at least one line of deployment logs to analyse.');
      return;
    }

    setAnalyzing(true);
    setResult(null);
    try {
      const payload =
        mode === 'deployment' ? { deploymentId: selectedId } : { logs: manualLogs.trim() };
      const res = await api.post('/ai/analyze', payload);
      setResult(res.data.data);
    } catch (err) {
      setError(getApiError(err));
    } finally {
      setAnalyzing(false);
    }
  };

  const missingKey = /GEMINI_API_KEY/i.test(error);

  return (
    <div className="page-stack">
      <PageHeader
        eyebrow="Gemini AI"
        title="AI error analysis"
        subtitle="Turn failed deployment logs into a clear root cause, fixes and prevention plan."
      />

      <div className="ai-layout">
        <section className="card ai-form-card">
          <div className="card-header">
            <div>
              <h2>Choose what to analyse</h2>
              <p className="card-subtitle">Use a tracked deployment or paste raw CI/CD logs.</p>
            </div>
          </div>

          {loading ? (
            <LoadingState label="Loading deployments…" />
          ) : loadError ? (
            <ErrorAlert message={loadError} onRetry={loadDeployments} />
          ) : (
            <form className="form" onSubmit={handleAnalyze} noValidate>
              <div className="segmented" role="tablist" aria-label="Analysis source">
                <button
                  type="button"
                  role="tab"
                  aria-selected={mode === 'deployment'}
                  className={`segmented-btn${mode === 'deployment' ? ' active' : ''}`}
                  onClick={() => handleModeChange('deployment')}
                >
                  <FileText size={15} /> From a deployment
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={mode === 'manual'}
                  className={`segmented-btn${mode === 'manual' ? ' active' : ''}`}
                  onClick={() => handleModeChange('manual')}
                >
                  <Wrench size={15} /> Paste logs manually
                </button>
              </div>

              {mode === 'deployment' ? (
                <>
                  <div className="field">
                    <label htmlFor="ai-deployment">Deployment</label>
                    <select
                      id="ai-deployment"
                      value={selectedId}
                      onChange={(event) => {
                        setSelectedId(event.target.value);
                        setError('');
                        setResult(null);
                      }}
                    >
                      <option value="">Select a deployment…</option>
                      {sortedDeployments.map((deployment) => (
                        <option key={deployment._id} value={deployment._id}>
                          {deployment.status === 'failed' ? '⚠ ' : ''}
                          {projectName(deployment)} · {deployment.version} ({deployment.status}) ·{' '}
                          {ENVIRONMENT_LABELS[deployment.environment] || deployment.environment}
                        </option>
                      ))}
                    </select>
                    {deployments.length === 0 && (
                      <span className="field-hint">
                        No deployments yet. Create one from the{' '}
                        <Link to="/deployments?new=1" className="text-link">
                          Deployments page
                        </Link>
                        , or paste logs manually instead.
                      </span>
                    )}
                  </div>

                  {selectedDeployment && (
                    <div className="ai-deployment-preview">
                      <div className="ai-preview-head">
                        <div>
                          <Link to={`/deployments/${selectedDeployment._id}`} className="text-link">
                            {selectedDeployment.version}
                          </Link>
                          <span className="muted"> · {projectName(selectedDeployment)}</span>
                        </div>
                        <StatusBadge status={selectedDeployment.status} />
                      </div>
                      <p className="ai-preview-meta">
                        {selectedDeployment.logs.length} log{selectedDeployment.logs.length === 1 ? '' : 's'} ·{' '}
                        {errorLogs.length} error{errorLogs.length === 1 ? '' : 's'} · started{' '}
                        {formatDate(selectedDeployment.startedAt)}
                      </p>

                      {selectedDeployment.logs.length === 0 ? (
                        <div className="inline-warning">
                          <AlertCircle size={15} /> This deployment has no logs yet. Add logs on the{' '}
                          <Link to={`/deployments/${selectedDeployment._id}/logs`} className="text-link">
                            Logs page
                          </Link>{' '}
                          or paste logs manually.
                        </div>
                      ) : (
                        <>
                          <p className="ai-preview-label">
                            {errorLogs.length > 0 ? 'Latest error logs' : 'Latest logs'}
                          </p>
                          <div className="log-console log-console-compact">
                            {previewLogs.map((log) => (
                              <div className={`log-line log-${log.severity}`} key={log._id || log.timestamp}>
                                <span className="log-time">{formatTime(log.timestamp)}</span>
                                <SeverityBadge severity={log.severity} />
                                <span className="log-message">{log.message}</span>
                              </div>
                            ))}
                          </div>
                        </>
                      )}
                    </div>
                  )}
                </>
              ) : (
                <div className="field">
                  <label htmlFor="ai-logs">Deployment logs</label>
                  <textarea
                    id="ai-logs"
                    rows={10}
                    className="mono-input"
                    placeholder={'npm ERR! Missing script: "build"\nnpm ERR! A complete log of this run can be found in: /root/.npm/_logs/…'}
                    value={manualLogs}
                    onChange={(event) => {
                      setManualLogs(event.target.value);
                      setError('');
                      setResult(null);
                    }}
                  />
                  <span className="field-hint">Paste the error output from your CI/CD or build logs.</span>
                </div>
              )}

              <ErrorAlert message={error} />
              {missingKey && (
                <p className="field-hint">
                  Add <code>GEMINI_API_KEY</code> to <code>server/.env</code> and restart the backend to
                  enable AI analysis.
                </p>
              )}

              <button type="submit" className="btn btn-primary btn-block btn-lg" disabled={analyzing}>
                {analyzing ? (
                  <>
                    <Spinner size={17} /> Gemini is analysing your logs…
                  </>
                ) : (
                  <>
                    <Sparkles size={17} /> Analyse with Gemini
                  </>
                )}
              </button>
              <p className="form-note">
                Logs are sent securely from the DeployIQ backend to Google Gemini. The API key never
                reaches your browser.
              </p>
            </form>
          )}
        </section>

        <section className="card ai-result-card" aria-live="polite">
          {analyzing && (
            <div className="ai-result-loading">
              <div className="ai-orb">
                <Sparkles size={26} />
              </div>
              <h3>Analysing deployment logs</h3>
              <p>Gemini is reading the logs to identify the root cause and practical fixes.</p>
              <div className="skeleton-lines">
                <span />
                <span />
                <span />
              </div>
            </div>
          )}

          {!analyzing && !result && (
            <div className="ai-result-empty">
              <div className="ai-orb soft">
                <Sparkles size={24} />
              </div>
              <h3>Analysis results</h3>
              <p>
                Select a deployment or paste logs, then choose <strong>Analyse with Gemini</strong>. You
                will get an error summary, probable root cause, suggested solutions and prevention tips.
              </p>
              <ul className="ai-result-promise">
                <li>
                  <ChevronRight size={15} /> Grounded only in the logs you provide
                </li>
                <li>
                  <ChevronRight size={15} /> Actionable, ordered fix steps
                </li>
                <li>
                  <ChevronRight size={15} /> Prevention recommendations for next time
                </li>
              </ul>
            </div>
          )}

          {!analyzing && result && (
            <div className="ai-result-content">
              <div className="ai-result-head">
                <div>
                  <p className="eyebrow">Analysis complete</p>
                  <h2>Gemini findings</h2>
                </div>
                <span className="ai-model-chip">
                  <Sparkles size={13} /> {result.model || 'Gemini'}
                </span>
              </div>
              <p className="ai-result-meta">
                {result.analysedLogCount} log line{result.analysedLogCount === 1 ? '' : 's'} analysed
                {result.generatedAt ? ` · ${formatDate(result.generatedAt)}` : ''}
                {result.deployment ? (
                  <>
                    {' '}
                    ·{' '}
                    <Link to={`/deployments/${result.deployment.id}`} className="text-link">
                      {result.deployment.project} {result.deployment.version}
                    </Link>
                  </>
                ) : null}
              </p>

              <div className="analysis-section analysis-summary">
                <h3>
                  <FileText size={17} /> Error summary
                </h3>
                <p>{result.summary}</p>
              </div>

              <div className="analysis-section analysis-root">
                <h3>
                  <Target size={17} /> Probable root cause
                </h3>
                <p>{result.rootCause}</p>
              </div>

              <div className="analysis-section analysis-solutions">
                <h3>
                  <Lightbulb size={17} /> Suggested solutions
                </h3>
                {result.solutions?.length > 0 ? (
                  <ol className="analysis-list">
                    {result.solutions.map((solution, index) => (
                      <li key={index}>{solution}</li>
                    ))}
                  </ol>
                ) : (
                  <p className="muted">No solutions were returned.</p>
                )}
              </div>

              <div className="analysis-section analysis-prevention">
                <h3>
                  <ShieldCheck size={17} /> Prevention recommendations
                </h3>
                {result.prevention?.length > 0 ? (
                  <ul className="analysis-checklist">
                    {result.prevention.map((item, index) => (
                      <li key={index}>
                        <CheckCircle2 size={15} /> <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="muted">No prevention recommendations were returned.</p>
                )}
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
