import { ArrowUpRight, Rocket } from 'lucide-react';
import { Link } from 'react-router-dom';
import { EmptyState, StatusBadge } from './ui';
import { ENVIRONMENT_LABELS, duration, formatDate, projectName, timeAgo } from '../utils/format';

export default function DeploymentTable({ deployments, emptyAction }) {
  if (!deployments || deployments.length === 0) {
    return (
      <EmptyState
        icon={Rocket}
        title="No deployments yet"
        message="Create a deployment to start tracking releases, logs and failures."
        action={emptyAction}
      />
    );
  }

  return (
    <div className="table-wrap">
      <table className="data-table">
        <thead>
          <tr>
            <th>Deployment</th>
            <th>Environment</th>
            <th>Status</th>
            <th>Started</th>
            <th>Duration</th>
            <th aria-label="Actions" />
          </tr>
        </thead>
        <tbody>
          {deployments.map((deployment) => (
            <tr key={deployment._id}>
              <td>
                <Link to={`/deployments/${deployment._id}`} className="table-primary">
                  {deployment.version}
                </Link>
                <span className="table-secondary">{projectName(deployment)}</span>
              </td>
              <td>
                <span className="env-pill">{ENVIRONMENT_LABELS[deployment.environment] || deployment.environment}</span>
              </td>
              <td>
                <StatusBadge status={deployment.status} />
              </td>
              <td>
                <span className="table-time" title={formatDate(deployment.startedAt)}>
                  {timeAgo(deployment.startedAt || deployment.createdAt)}
                </span>
              </td>
              <td className="mono">{duration(deployment.startedAt, deployment.completedAt)}</td>
              <td className="table-action">
                <Link
                  to={`/deployments/${deployment._id}`}
                  className="icon-btn"
                  aria-label={`View deployment ${deployment.version}`}
                >
                  <ArrowUpRight size={16} />
                </Link>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
