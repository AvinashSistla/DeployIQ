import {
  ArrowLeft,
  Calendar,
  ExternalLink,
  GitBranch,
  Pencil,
  Plus,
  Rocket,
  Trash2
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import api, { getApiError } from '../api/client';
import ConfirmDialog from '../components/ConfirmDialog';
import DeploymentFormModal from '../components/DeploymentFormModal';
import DeploymentTable from '../components/DeploymentTable';
import ProjectFormModal from '../components/ProjectFormModal';
import { ErrorAlert, LoadingState, PageHeader, StatCard } from '../components/ui';
import { formatDate } from '../utils/format';

export default function ProjectDetail() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [project, setProject] = useState(null);
  const [deployments, setDeployments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showEdit, setShowEdit] = useState(false);
  const [showCreateDeployment, setShowCreateDeployment] = useState(false);
  const [showDelete, setShowDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [projectRes, deploymentsRes] = await Promise.all([
        api.get(`/projects/${id}`),
        api.get(`/projects/${id}/deployments`)
      ]);
      setProject(projectRes.data.data);
      setDeployments(deploymentsRes.data.data);
    } catch (err) {
      setError(getApiError(err));
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  const handleUpdate = async (payload) => {
    const res = await api.put(`/projects/${id}`, payload);
    setProject((prev) => ({ ...res.data.data, deploymentCount: prev.deploymentCount }));
    setShowEdit(false);
  };

  const handleCreateDeployment = async (payload) => {
    const res = await api.post('/deployments', { ...payload, project: id });
    setShowCreateDeployment(false);
    navigate(`/deployments/${res.data.data._id}`);
  };

  const handleDelete = async () => {
    setDeleting(true);
    setDeleteError('');
    try {
      await api.delete(`/projects/${id}`);
      navigate('/projects', { replace: true });
    } catch (err) {
      setDeleteError(getApiError(err));
      setDeleting(false);
    }
  };

  const successful = deployments.filter((item) => item.status === 'success').length;
  const failed = deployments.filter((item) => item.status === 'failed').length;

  if (loading) {
    return (
      <div className="page-stack">
        <LoadingState label="Loading project…" />
      </div>
    );
  }

  if (error || !project) {
    return (
      <div className="page-stack">
        <Link to="/projects" className="back-link">
          <ArrowLeft size={16} /> Back to projects
        </Link>
        <ErrorAlert message={error || 'Project not found.'} onRetry={load} />
      </div>
    );
  }

  return (
    <div className="page-stack">
      <Link to="/projects" className="back-link">
        <ArrowLeft size={16} /> Back to projects
      </Link>

      <PageHeader
        eyebrow="Project"
        title={project.name}
        subtitle={project.description || 'No description provided for this project.'}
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
            <button type="button" className="btn btn-primary" onClick={() => setShowCreateDeployment(true)}>
              <Plus size={16} /> New deployment
            </button>
          </>
        }
      />

      <section className="stats-grid stats-grid-3">
        <StatCard label="Deployments" value={deployments.length} icon={Rocket} tone="indigo" />
        <StatCard label="Successful" value={successful} icon={Rocket} tone="green" />
        <StatCard label="Failed" value={failed} icon={Rocket} tone="red" />
      </section>

      <section className="card project-info-card">
        <div className="info-item">
          <span className="info-label">
            <GitBranch size={14} /> Repository
          </span>
          {project.repositoryUrl ? (
            <a href={project.repositoryUrl} target="_blank" rel="noreferrer" className="repo-link">
              <ExternalLink size={14} /> {project.repositoryUrl}
            </a>
          ) : (
            <span className="muted">Not linked</span>
          )}
        </div>
        <div className="info-item">
          <span className="info-label">
            <Calendar size={14} /> Created
          </span>
          <span>{formatDate(project.createdAt)}</span>
        </div>
        <div className="info-item">
          <span className="info-label">
            <Calendar size={14} /> Last updated
          </span>
          <span>{formatDate(project.updatedAt)}</span>
        </div>
      </section>

      <section className="card">
        <div className="card-header">
          <div>
            <h2>Deployments</h2>
            <p className="card-subtitle">All deployments created under this project</p>
          </div>
          <button type="button" className="btn btn-primary btn-sm" onClick={() => setShowCreateDeployment(true)}>
            <Plus size={15} /> New deployment
          </button>
        </div>
        <DeploymentTable
          deployments={deployments}
          emptyAction={
            <button type="button" className="btn btn-primary" onClick={() => setShowCreateDeployment(true)}>
              <Plus size={16} /> Create deployment
            </button>
          }
        />
      </section>

      {showEdit && (
        <ProjectFormModal
          title="Edit project"
          initial={project}
          onClose={() => setShowEdit(false)}
          onSubmit={handleUpdate}
        />
      )}

      {showCreateDeployment && (
        <DeploymentFormModal
          title="New deployment"
          subtitle={`Create a deployment for ${project.name}`}
          lockedProject={project}
          onClose={() => setShowCreateDeployment(false)}
          onSubmit={handleCreateDeployment}
        />
      )}

      {showDelete && (
        <ConfirmDialog
          title="Delete project"
          message={`Delete “${project.name}” and all of its deployments? This action cannot be undone.`}
          confirmLabel="Delete project"
          loading={deleting}
          error={deleteError}
          onCancel={() => setShowDelete(false)}
          onConfirm={handleDelete}
        />
      )}
    </div>
  );
}
