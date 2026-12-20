import {
  ExternalLink,
  FolderKanban,
  Pencil,
  Plus,
  Search,
  Trash2
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import api, { getApiError } from '../api/client';
import ConfirmDialog from '../components/ConfirmDialog';
import ProjectFormModal from '../components/ProjectFormModal';
import { EmptyState, ErrorAlert, LoadingState, PageHeader } from '../components/ui';
import { formatDate } from '../utils/format';

export default function Projects() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [modal, setModal] = useState(() =>
    searchParams.get('new') === '1' ? { type: 'create', project: null } : null
  );
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/projects');
      setProjects(res.data.data);
    } catch (err) {
      setError(getApiError(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (searchParams.get('new') === '1') {
      setSearchParams({}, { replace: true });
    }
    // Run once on mount to clear the quick-action query param.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return projects;
    return projects.filter(
      (project) =>
        project.name.toLowerCase().includes(query) ||
        (project.description || '').toLowerCase().includes(query)
    );
  }, [projects, search]);

  const handleCreate = async (payload) => {
    const res = await api.post('/projects', payload);
    setProjects((prev) => [{ ...res.data.data, deploymentCount: 0 }, ...prev]);
    setModal(null);
  };

  const handleUpdate = async (payload) => {
    const id = modal.project._id;
    const res = await api.put(`/projects/${id}`, payload);
    setProjects((prev) =>
      prev.map((project) =>
        project._id === id
          ? { ...project, ...res.data.data, deploymentCount: project.deploymentCount }
          : project
      )
    );
    setModal(null);
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    setDeleteError('');
    try {
      await api.delete(`/projects/${deleteTarget._id}`);
      setProjects((prev) => prev.filter((project) => project._id !== deleteTarget._id));
      setDeleteTarget(null);
    } catch (err) {
      setDeleteError(getApiError(err));
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="page-stack">
      <PageHeader
        eyebrow="Workspace"
        title="Projects"
        subtitle="Manage the applications and services you deploy."
        actions={
          <button type="button" className="btn btn-primary" onClick={() => setModal({ type: 'create' })}>
            <Plus size={16} /> New project
          </button>
        }
      />

      {projects.length > 0 && (
        <div className="toolbar">
          <div className="input-wrap search-input">
            <Search size={16} className="input-icon" aria-hidden="true" />
            <input
              type="search"
              placeholder="Search projects…"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              aria-label="Search projects"
            />
          </div>
          <span className="toolbar-count">
            {filtered.length} of {projects.length} project{projects.length === 1 ? '' : 's'}
          </span>
        </div>
      )}

      {loading && <LoadingState label="Loading projects…" />}
      {error && <ErrorAlert message={error} onRetry={load} />}

      {!loading && !error && projects.length === 0 && (
        <div className="card">
          <EmptyState
            icon={FolderKanban}
            title="No projects yet"
            message="Create your first project to start tracking deployments and logs."
            action={
              <button type="button" className="btn btn-primary" onClick={() => setModal({ type: 'create' })}>
                <Plus size={16} /> Create your first project
              </button>
            }
          />
        </div>
      )}

      {!loading && !error && projects.length > 0 && filtered.length === 0 && (
        <div className="card">
          <EmptyState
            icon={Search}
            title="No matching projects"
            message={`Nothing matches “${search}”. Try a different search term.`}
            action={
              <button type="button" className="btn btn-secondary" onClick={() => setSearch('')}>
                Clear search
              </button>
            }
          />
        </div>
      )}

      {filtered.length > 0 && (
        <div className="project-grid">
          {filtered.map((project) => (
            <article className="card project-card" key={project._id}>
              <div className="project-card-top">
                <div className="project-icon">
                  <FolderKanban size={20} />
                </div>
                <div className="project-card-actions">
                  <button
                    type="button"
                    className="icon-btn"
                    onClick={() => setModal({ type: 'edit', project })}
                    aria-label={`Edit ${project.name}`}
                    title="Edit project"
                  >
                    <Pencil size={15} />
                  </button>
                  <button
                    type="button"
                    className="icon-btn icon-btn-danger"
                    onClick={() => {
                      setDeleteError('');
                      setDeleteTarget(project);
                    }}
                    aria-label={`Delete ${project.name}`}
                    title="Delete project"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              </div>

              <Link to={`/projects/${project._id}`} className="project-card-title">
                {project.name}
              </Link>
              <p className="project-card-desc">
                {project.description || 'No description provided.'}
              </p>

              {project.repositoryUrl ? (
                <a
                  href={project.repositoryUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="repo-link"
                  title={project.repositoryUrl}
                >
                  <ExternalLink size={14} /> {project.repositoryUrl.replace(/^https?:\/\//, '')}
                </a>
              ) : (
                <span className="repo-link muted">No repository linked</span>
              )}

              <div className="project-card-meta">
                <span className="meta-chip">
                  {project.deploymentCount ?? 0} deployment{project.deploymentCount === 1 ? '' : 's'}
                </span>
                <span className="muted">Updated {formatDate(project.updatedAt)}</span>
              </div>

              <Link to={`/projects/${project._id}`} className="btn btn-secondary btn-block">
                Open project
              </Link>
            </article>
          ))}
        </div>
      )}

      {modal?.type === 'create' && (
        <ProjectFormModal
          title="Create project"
          subtitle="Group deployments under a project."
          onClose={() => setModal(null)}
          onSubmit={handleCreate}
        />
      )}

      {modal?.type === 'edit' && (
        <ProjectFormModal
          title="Edit project"
          subtitle="Update project details and repository link."
          initial={modal.project}
          onClose={() => setModal(null)}
          onSubmit={handleUpdate}
        />
      )}

      {deleteTarget && (
        <ConfirmDialog
          title="Delete project"
          message={`Delete “${deleteTarget.name}” and all of its deployments? This action cannot be undone.`}
          confirmLabel="Delete project"
          loading={deleting}
          error={deleteError}
          onCancel={() => setDeleteTarget(null)}
          onConfirm={handleDelete}
        />
      )}
    </div>
  );
}
