import {
  Activity,
  CheckCircle2,
  CircleDot,
  FolderKanban,
  Rocket,
  Sparkles,
  TrendingUp,
  XCircle
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api, { getApiError } from '../api/client';
import DeploymentTable from '../components/DeploymentTable';
import { ErrorAlert, LoadingState, PageHeader, StatCard } from '../components/ui';
import { useAuth } from '../context/AuthContext';
import { STATUSES, STATUS_LABELS } from '../utils/format';

const STATUS_COLORS = {
  success: 'var(--green)',
  failed: 'var(--red)',
  running: 'var(--blue)',
  pending: 'var(--amber)'
};

export default function Dashboard() {
  const { user } = useAuth();
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/dashboard/stats');
      setStats(res.data.data);
    } catch (err) {
      setError(getApiError(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const firstName = (user?.name || '').split(' ')[0];

  return (
    <div className="page-stack">
      <PageHeader
        eyebrow="Overview"
        title={firstName ? `Welcome back, ${firstName}` : 'Dashboard'}
        subtitle="Live snapshot of your projects and deployment health."
        actions={
          <>
            <Link to="/projects?new=1" className="btn btn-secondary">
              <FolderKanban size={16} /> New project
            </Link>
            <Link to="/deployments?new=1" className="btn btn-primary">
              <Rocket size={16} /> New deployment
            </Link>
          </>
        }
      />

      {loading && !stats && <LoadingState label="Loading dashboard…" />}
      {error && !stats && <ErrorAlert message={error} onRetry={load} />}

      {stats && (
        <>
          {error && <ErrorAlert message={error} onRetry={load} />}

          <section className="stats-grid" aria-label="Deployment statistics">
            <StatCard
              label="Total projects"
              value={stats.totalProjects}
              icon={FolderKanban}
              tone="indigo"
              hint={`${stats.recentProjects?.length || 0} recently added`}
            />
            <StatCard
              label="Total deployments"
              value={stats.totalDeployments}
              icon={Rocket}
              tone="blue"
              hint="All environments"
            />
            <StatCard
              label="Successful"
              value={stats.successfulDeployments}
              icon={CheckCircle2}
              tone="green"
              hint={`${stats.successRate}% success rate`}
            />
            <StatCard
              label="Failed"
              value={stats.failedDeployments}
              icon={XCircle}
              tone="red"
              hint="Ready for AI analysis"
            />
            <StatCard
              label="Running"
              value={stats.runningDeployments}
              icon={Activity}
              tone="amber"
              hint={`${stats.pendingDeployments} pending`}
            />
          </section>

          <div className="dashboard-grid">
            <section className="card dashboard-activity">
              <div className="card-header">
                <div>
                  <h2>Recent deployment activity</h2>
                  <p className="card-subtitle">Latest deployments across all projects</p>
                </div>
                <Link to="/deployments" className="btn btn-ghost btn-sm">
                  View all
                </Link>
              </div>
              <DeploymentTable
                deployments={stats.recentDeployments}
                emptyAction={
                  <Link to="/deployments?new=1" className="btn btn-primary">
                    <Rocket size={16} /> Create deployment
                  </Link>
                }
              />
            </section>

            <div className="dashboard-side">
              <section className="card">
                <div className="card-header">
                  <div>
                    <h2>Status distribution</h2>
                    <p className="card-subtitle">Deployments by outcome</p>
                  </div>
                </div>

                <div className="success-ring-wrap">
                  <div
                    className="success-ring"
                    style={{
                      background: `conic-gradient(var(--green) ${stats.successRate * 3.6}deg, rgba(148, 163, 184, 0.15) 0deg)`
                    }}
                  >
                    <div className="success-ring-inner">
                      <span className="success-rate">{stats.successRate}%</span>
                      <span className="success-rate-label">success rate</span>
                    </div>
                  </div>
                  <div className="success-ring-copy">
                    <TrendingUp size={18} />
                    <p>
                      {stats.totalDeployments === 0
                        ? 'No deployments recorded yet.'
                        : `${stats.successfulDeployments} of ${stats.totalDeployments} deployments succeeded.`}
                    </p>
                  </div>
                </div>

                <div className="distribution-list">
                  {STATUSES.map((status) => {
                    const count = stats.statusDistribution[status] || 0;
                    const percent =
                      stats.totalDeployments > 0 ? Math.round((count / stats.totalDeployments) * 100) : 0;
                    return (
                      <div className="distribution-row" key={status}>
                        <div className="distribution-head">
                          <span className="distribution-label">
                            <span
                              className="legend-dot"
                              style={{ background: STATUS_COLORS[status] }}
                            />
                            {STATUS_LABELS[status]}
                          </span>
                          <span className="distribution-count">
                            {count} <span className="muted">({percent}%)</span>
                          </span>
                        </div>
                        <div className="progress-track">
                          <div
                            className="progress-fill"
                            style={{
                              width: `${percent}%`,
                              background: STATUS_COLORS[status],
                              minWidth: count > 0 ? '6px' : '0'
                            }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>

              <section className="card ai-cta-card">
                <div className="ai-cta-icon">
                  <Sparkles size={20} />
                </div>
                <h3>Analyse a failed deployment</h3>
                <p>
                  Let Gemini read your deployment logs and return a root cause with concrete fixes and
                  prevention steps.
                </p>
                <Link to="/ai-analysis" className="btn btn-primary btn-block">
                  <Sparkles size={16} /> Open AI analysis
                </Link>
              </section>

              {stats.recentProjects?.length > 0 && (
                <section className="card">
                  <div className="card-header">
                    <div>
                      <h2>Recent projects</h2>
                    </div>
                    <Link to="/projects" className="btn btn-ghost btn-sm">
                      View all
                    </Link>
                  </div>
                  <ul className="mini-project-list">
                    {stats.recentProjects.map((project) => (
                      <li key={project._id}>
                        <Link to={`/projects/${project._id}`} className="mini-project">
                          <span className="mini-project-icon">
                            <CircleDot size={16} />
                          </span>
                          <span className="mini-project-name">{project.name}</span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                </section>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
