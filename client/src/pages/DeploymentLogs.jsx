import {
  ArrowLeft,
  FileTerminal,
  Filter,
  Plus,
  Send,
  Sparkles
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import api, { getApiError } from '../api/client';
import {
  EmptyState,
  ErrorAlert,
  LoadingState,
  PageHeader,
  SeverityBadge,
  Spinner,
  StatusBadge
} from '../components/ui';
import { SEVERITIES, formatTime, projectName } from '../utils/format';

export default function DeploymentLogs() {
  const { id } = useParams();

  const [deployment, setDeployment] = useState(null);
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [severityFilter, setSeverityFilter] = useState('all');

  const [form, setForm] = useState({ severity: 'info', message: '' });
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [deploymentRes, logsRes] = await Promise.all([
        api.get(`/deployments/${id}`),
        api.get(`/deployments/${id}/logs`)
      ]);
      setDeployment(deploymentRes.data.data);
      setLogs(logsRes.data.data);
    } catch (err) {
      setError(getApiError(err));
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  const counts = useMemo(() => {
    const base = { all: logs.length, info: 0, warn: 0, error: 0 };
    logs.forEach((log) => {
      if (log.severity in base) base[log.severity] += 1;
    });
    return base;
  }, [logs]);

  const filtered = useMemo(() => {
    if (severityFilter === 'all') return logs;
    return logs.filter((log) => log.severity === severityFilter);
  }, [logs, severityFilter]);

  const handleAddLog = async (event) => {
    event.preventDefault();
    setFormError('');
    if (!form.message.trim()) {
      setFormError('Enter a log message before adding it.');
      return;
    }
    setSubmitting(true);
    try {
      const res = await api.post(`/deployments/${id}/logs`, {
        message: form.message.trim(),
        severity: form.severity
      });
      setLogs((prev) => [...prev, res.data.data]);
      setDeployment((prev) => (prev ? { ...prev, logs: [...prev.logs, res.data.data] } : prev));
      setForm({ severity: 'info', message: '' });
    } catch (err) {
      setFormError(getApiError(err));
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="page-stack">
        <LoadingState label="Loading deployment logs…" />
      </div>
    );
  }

  if (error || !deployment) {
    return (
      <div className="page-stack">
        <Link to="/deployments" className="back-link">
          <ArrowLeft size={16} /> Back to deployments
        </Link>
        <ErrorAlert message={error || 'Deployment not found.'} onRetry={load} />
      </div>
    );
  }

  return (
    <div className="page-stack">
      <Link to={`/deployments/${id}`} className="back-link">
        <ArrowLeft size={16} /> Back to deployment
      </Link>

      <PageHeader
        eyebrow="Logs"
        title={`Logs · ${deployment.version}`}
        subtitle={
          <>
            {projectName(deployment)} · {deployment.environment} · <StatusBadge status={deployment.status} />
          </>
        }
        actions={
          <Link to={`/ai-analysis?deployment=${id}`} className="btn btn-primary">
            <Sparkles size={16} /> Analyse with AI
          </Link>
        }
      />

      {deployment.status === 'failed' && (
        <div className="callout callout-ai">
          <Sparkles size={18} />
          <div>
            <strong>This deployment failed.</strong>
            <span>Send these logs to Gemini to get a root cause and suggested fixes.</span>
          </div>
          <Link to={`/ai-analysis?deployment=${id}`} className="btn btn-primary btn-sm">
            <Sparkles size={14} /> Analyse failure
          </Link>
        </div>
      )}

      <div className="logs-layout">
        <section className="card logs-card">
          <div className="card-header">
            <div>
              <h2>Deployment logs</h2>
              <p className="card-subtitle">
                {filtered.length} of {logs.length} log{logs.length === 1 ? '' : 's'} shown
              </p>
            </div>
          </div>

          <div className="filter-tabs" role="tablist" aria-label="Filter logs by severity">
            {['all', ...SEVERITIES].map((severity) => (
              <button
                key={severity}
                type="button"
                role="tab"
                aria-selected={severityFilter === severity}
                className={`filter-tab${severityFilter === severity ? ' active' : ''}`}
                onClick={() => setSeverityFilter(severity)}
              >
                {severity === 'all' ? 'All' : severity.toUpperCase()}
                <span className="filter-tab-count">{counts[severity]}</span>
              </button>
            ))}
          </div>

          {logs.length === 0 ? (
            <EmptyState
              icon={FileTerminal}
              title="No logs yet"
              message="Add the first log entry using the form to start building the deployment timeline."
            />
          ) : filtered.length === 0 ? (
            <EmptyState
              icon={Filter}
              title={`No ${severityFilter} logs`}
              message="Try a different severity filter to inspect the other log entries."
              action={
                <button type="button" className="btn btn-secondary" onClick={() => setSeverityFilter('all')}>
                  Show all logs
                </button>
              }
            />
          ) : (
            <div className="log-console log-console-full">
              {filtered.map((log) => (
                <div className={`log-line log-${log.severity}`} key={log._id || `${log.timestamp}-${log.message}`}>
                  <span className="log-time" title={new Date(log.timestamp).toLocaleString()}>
                    {formatTime(log.timestamp)}
                  </span>
                  <SeverityBadge severity={log.severity} />
                  <span className="log-message">{log.message}</span>
                </div>
              ))}
            </div>
          )}
        </section>

        <aside className="card add-log-card">
          <h2>Add log entry</h2>
          <p className="card-subtitle">Append a timestamped log line to this deployment.</p>

          <form className="form" onSubmit={handleAddLog} noValidate>
            <ErrorAlert message={formError} />

            <div className="field">
              <label htmlFor="log-severity">Severity</label>
              <select
                id="log-severity"
                value={form.severity}
                onChange={(event) => setForm((prev) => ({ ...prev, severity: event.target.value }))}
              >
                {SEVERITIES.map((severity) => (
                  <option key={severity} value={severity}>
                    {severity.toUpperCase()}
                  </option>
                ))}
              </select>
            </div>

            <div className="field">
              <label htmlFor="log-message">Message</label>
              <textarea
                id="log-message"
                rows={6}
                placeholder="e.g. npm ERR! Missing script: &quot;build&quot;"
                value={form.message}
                onChange={(event) => setForm((prev) => ({ ...prev, message: event.target.value }))}
                maxLength={5000}
                required
              />
              <span className="field-hint">A timestamp is added automatically.</span>
            </div>

            <button type="submit" className="btn btn-primary btn-block" disabled={submitting}>
              {submitting ? (
                <>
                  <Spinner size={16} /> Adding log…
                </>
              ) : (
                <>
                  <Plus size={16} /> Add log
                </>
              )}
            </button>
          </form>

          <div className="add-log-tip">
            <Send size={15} />
            <p>
              Add error lines from your CI/CD output, then run{' '}
              <Link to={`/ai-analysis?deployment=${id}`} className="text-link">
                AI analysis
              </Link>{' '}
              for root cause and fixes.
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}
