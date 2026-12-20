import {
  Activity,
  ArrowLeft,
  CheckCircle2,
  Clock,
  FileTerminal,
  GitBranch,
  Pencil,
  Play,
  Rocket,
  Sparkles,
  Trash2,
  XCircle
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import api, { getApiError } from '../api/client';
import ConfirmDialog from '../components/ConfirmDialog';
import DeploymentFormModal from '../components/DeploymentFormModal';
import {
  EmptyState,
  ErrorAlert,
  LoadingState,
  PageHeader,
  SeverityBadge,
  Spinner,
  StatusBadge
} from '../components/ui';
import {
  ENVIRONMENT_LABELS,
  STATUSES,
  STATUS_LABELS,
  duration,
  formatDate,
  formatTime,
  projectName
} from '../utils/format';

const STATUS_ICONS = {
  pending: Clock,
  running: Play,
  success: CheckCircle2,
  failed: XCircle
};

export default function DeploymentDetail() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [deployment, setDeployment] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [statusError, setStatusError] = useState('');
  const [updatingStatus, setUpdatingStatus] = useState('');
  const [showEdit, setShowEdit] = useState(false);
  const [showDelete, setShowDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get(`/deployments/${id}`);
      setDeployment(res.data.data);
    } catch (err) {
      setError(getApiError(err));
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  const handleStatusChange = async (status) => {
    if (status === deployment.status) return;
    setUpdatingStatus(status);
    setStatusError('');
    try {
      const res = await api.patch(`/deployments/${id}/status`, { status });
      setDeployment(res.data.data);
    } catch (err) {
      setStatusError(getApiError(err));
    } finally {
      setUpdatingStatus('');
    }
  };

  const handleUpdate = async (payload) => {
    const res = await api.put(`/deployments/${id}`, payload);
    setDeployment(res.data.data);
    setShowEdit(false);
  };

  const handleDelete = async () => {
    setDeleting(true);
    setDeleteError('');
    try {
      await api.delete(`/deployments/${id}`);
      navigate('/deployments', { replace: true });
    } catch (err) {
      setDeleteError(getApiError(err));
      setDeleting(false);
    }
  };

  if (loading) {
    return (
      <div className="page-stack">
        <LoadingState label="Loading deployment…" />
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

  const projectId = deployment.project?._id || deployment.project;
  const recentLogs = deployment.logs.slice(-5).reverse();

  return (
    <div className="page-stack">
      <Link to="/deployments" className="back-link">
        <ArrowLeft size={16} /> Back to deployments
      </Link>

      <PageHeader
        eyebrow="Deployment"
        title={deployment.version}
        subtitle={
          <>
            {projectName(deployment)} · {ENVIRONMENT_LABELS[deployment.environment] || deployment.environment}
          </>
        }
        actions={
          <>
            <button type="button" className="btn btn-secondary" onClick={() => setShowEdit(true)}>
              <Pencil size={15} /> Edit
            </button>
            <button
              type="button"
              className="btn btn-danger-soft"
              onClick={() => {
                setDeleteError('');
                setShowDelete(true);
              }}
            >
              <Trash2 size={15} /> Delete
            </button>
            <Link to={`/deployments/${id}/logs`} className="btn btn-secondary">
              <FileTerminal size={15} /> Logs
            </Link>
            <Link to={`/ai-analysis?deployment=${id}`} className="btn btn-primary">
              <Sparkles size={15} /> Analyse with AI
            </Link>
          </>
        }
      />

      <section className="card status-panel">
        <div className="status-panel-head">
          <div>
            <h2>Deployment status</h2>
            <p className="card-subtitle">Move this deployment through its lifecycle.</p>
          </div>
          <StatusBadge status={deployment.status} />
        </div>

        <div className="status-actions" role="group" aria-label="Update deployment status">
          {STATUSES.map((status) => {
            const Icon = STATUS_ICONS[status];
            const isCurrent = deployment.status === status;
            return (
              <button
                key={status}
                type="button"
                className={`status-option status-option-${status}${isCurrent ? ' current' : ''}`}
                onClick={() => handleStatusChange(status)}
                disabled={Boolean(updatingStatus) || isCurrent}
                aria-pressed={isCurrent}
              >
                {updatingStatus === status ? <Spinner size={16} /> : <Icon size={16} />}
                {STATUS_LABELS[status]}
              </button>
            );
          })}
        </div>
        <ErrorAlert message={statusError} />
      </section>

      {deployment.status === 'failed' && (
        <div className="callout callout-ai">
          <Sparkles size={18} />
          <div>
            <strong>This deployment failed.</strong>
            <span>
              Inspect the logs, then let Gemini summarise the root cause and suggest fixes.
            </span>
          </div>
          <Link to={`/ai-analysis?deployment=${id}`} className="btn btn-primary btn-sm">
            <Sparkles size={14} /> Analyse failure
          </Link>
        </div>
      )}

      <section className="detail-grid">
        <div className="card detail-card">
          <h2>Deployment details</h2>
          <dl className="detail-list">
            <div>
              <dt>
                <Rocket size={14} /> Project
              </dt>
              <dd>
                <Link to={`/projects/${projectId}`} className="text-link">
                  {projectName(deployment)}
                </Link>
              </dd>
            </div>
            <div>
              <dt>
                <GitBranch size={14} /> Version
              </dt>
              <dd className="mono">{deployment.version}</dd>
            </div>
            <div>
              <dt>
                <Activity size={14} /> Environment
              </dt>
              <dd>{ENVIRONMENT_LABELS[deployment.environment] || deployment.environment}</dd>
            </div>
            <div>
              <dt>Commit</dt>
              <dd className="mono">{deployment.commitHash || '—'}</dd>
            </div>
            <div>
              <dt>Status</dt>
              <dd>
                <StatusBadge status={deployment.status} />
              </dd>
            </div>
          </dl>
        </div>

        <div className="card detail-card">
          <h2>Timeline</h2>
          <dl className="detail-list">
            <div>
              <dt>
                <Clock size={14} /> Started
              </dt>
              <dd>{formatDate(deployment.startedAt)}</dd>
            </div>
            <div>
              <dt>
                <CheckCircle2 size={14} /> Completed
              </dt>
              <dd>{deployment.completedAt ? formatDate(deployment.completedAt) : 'Not completed yet'}</dd>
            </div>
            <div>
              <dt>
                <Activity size={14} /> Duration
              </dt>
              <dd className="mono">{duration(deployment.startedAt, deployment.completedAt)}</dd>
            </div>
            <div>
              <dt>Created</dt>
              <dd>{formatDate(deployment.createdAt)}</dd>
            </div>
            <div>
              <dt>Last updated</dt>
              <dd>{formatDate(deployment.updatedAt)}</dd>
            </div>
          </dl>
        </div>
      </section>

      <section className="card">
        <div className="card-header">
          <div>
            <h2>Recent logs</h2>
            <p className="card-subtitle">
              {deployment.logs.length} log{deployment.logs.length === 1 ? '' : 's'} recorded · showing latest{' '}
              {recentLogs.length}
            </p>
          </div>
          <Link to={`/deployments/${id}/logs`} className="btn btn-secondary btn-sm">
            <FileTerminal size={14} /> Open logs
          </Link>
        </div>

        {recentLogs.length === 0 ? (
          <EmptyState
            icon={FileTerminal}
            title="No logs recorded"
            message="Add logs from the Logs page to capture build output and errors."
            action={
              <Link to={`/deployments/${id}/logs`} className="btn btn-primary">
                <FileTerminal size={16} /> Go to logs
              </Link>
            }
          />
        ) : (
          <div className="log-console">
            {recentLogs.map((log) => (
              <div className={`log-line log-${log.severity}`} key={log._id || `${log.timestamp}-${log.message}`}>
                <span className="log-time">{formatTime(log.timestamp)}</span>
                <SeverityBadge severity={log.severity} />
                <span className="log-message">{log.message}</span>
              </div>
            ))}
          </div>
        )}
      </section>

      {showEdit && (
        <DeploymentFormModal
          title="Edit deployment"
          subtitle="Update version, environment, status or commit."
          initial={deployment}
          onClose={() => setShowEdit(false)}
          onSubmit={handleUpdate}
        />
      )}

      {showDelete && (
        <ConfirmDialog
          title="Delete deployment"
          message={`Delete deployment “${deployment.version}” and all of its logs? This action cannot be undone.`}
          confirmLabel="Delete deployment"
          loading={deleting}
          error={deleteError}
          onCancel={() => setShowDelete(false)}
          onConfirm={handleDelete}
        />
      )}
    </div>
  );
}
