import { Filter, Plus, Rocket, Search, X } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import api, { getApiError } from '../api/client';
import DeploymentFormModal from '../components/DeploymentFormModal';
import DeploymentTable from '../components/DeploymentTable';
import { EmptyState, ErrorAlert, LoadingState, PageHeader } from '../components/ui';
import { ENVIRONMENTS, ENVIRONMENT_LABELS, STATUSES, STATUS_LABELS, projectName } from '../utils/format';

const INITIAL_FILTERS = { status: '', environment: '', project: '', search: '' };

export default function Deployments() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const [deployments, setDeployments] = useState([]);
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filters, setFilters] = useState(INITIAL_FILTERS);
  const [showCreate, setShowCreate] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [deploymentsRes, projectsRes] = await Promise.all([
        api.get('/deployments'),
        api.get('/projects')
      ]);
      setDeployments(deploymentsRes.data.data);
      setProjects(projectsRes.data.data);
      if (searchParams.get('new') === '1') {
        if (projectsRes.data.data.length > 0) setShowCreate(true);
        setSearchParams({}, { replace: true });
      }
    } catch (err) {
      setError(getApiError(err));
    } finally {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleFilterChange = (event) => {
    setFilters((prev) => ({ ...prev, [event.target.name]: event.target.value }));
  };

  const filtered = useMemo(() => {
    const query = filters.search.trim().toLowerCase();
    return deployments.filter((deployment) => {
      if (filters.status && deployment.status !== filters.status) return false;
      if (filters.environment && deployment.environment !== filters.environment) return false;
      if (filters.project && (deployment.project?._id || deployment.project) !== filters.project) return false;
      if (query) {
        const haystack = `${deployment.version} ${projectName(deployment)} ${deployment.commitHash || ''}`.toLowerCase();
        if (!haystack.includes(query)) return false;
      }
      return true;
    });
  }, [deployments, filters]);

  const hasActiveFilters = Object.values(filters).some(Boolean);

  const handleCreate = async (payload) => {
    const res = await api.post('/deployments', payload);
    setShowCreate(false);
    navigate(`/deployments/${res.data.data._id}`);
  };

  const openCreate = () => {
    if (projects.length === 0) {
      navigate('/projects?new=1');
      return;
    }
    setShowCreate(true);
  };

  return (
    <div className="page-stack">
      <PageHeader
        eyebrow="Delivery"
        title="Deployments"
        subtitle="Every release across your projects, with status and timing."
        actions={
          <button type="button" className="btn btn-primary" onClick={openCreate}>
            <Plus size={16} /> New deployment
          </button>
        }
      />

      {loading && <LoadingState label="Loading deployments…" />}
      {error && <ErrorAlert message={error} onRetry={load} />}

      {!loading && !error && (
        <>
          {deployments.length > 0 && (
            <div className="card filters-card">
              <div className="filters-row">
                <div className="input-wrap search-input">
                  <Search size={16} className="input-icon" aria-hidden="true" />
                  <input
                    type="search"
                    name="search"
                    placeholder="Search version, project or commit…"
                    value={filters.search}
                    onChange={handleFilterChange}
                    aria-label="Search deployments"
                  />
                </div>
                <div className="filter-select">
                  <Filter size={15} aria-hidden="true" />
                  <select name="status" value={filters.status} onChange={handleFilterChange} aria-label="Filter by status">
                    <option value="">All statuses</option>
                    {STATUSES.map((status) => (
                      <option key={status} value={status}>
                        {STATUS_LABELS[status]}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="filter-select">
                  <select
                    name="environment"
                    value={filters.environment}
                    onChange={handleFilterChange}
                    aria-label="Filter by environment"
                  >
                    <option value="">All environments</option>
                    {ENVIRONMENTS.map((env) => (
                      <option key={env} value={env}>
                        {ENVIRONMENT_LABELS[env]}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="filter-select">
                  <select
                    name="project"
                    value={filters.project}
                    onChange={handleFilterChange}
                    aria-label="Filter by project"
                  >
                    <option value="">All projects</option>
                    {projects.map((project) => (
                      <option key={project._id} value={project._id}>
                        {project.name}
                      </option>
                    ))}
                  </select>
                </div>
                {hasActiveFilters && (
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    onClick={() => setFilters(INITIAL_FILTERS)}
                  >
                    <X size={14} /> Clear
                  </button>
                )}
              </div>
              <p className="filters-summary">
                Showing {filtered.length} of {deployments.length} deployment{deployments.length === 1 ? '' : 's'}
              </p>
            </div>
          )}

          <section className="card">
            {deployments.length === 0 ? (
              <EmptyState
                icon={Rocket}
                title="No deployments yet"
                message={
                  projects.length === 0
                    ? 'Create a project first, then add your first deployment.'
                    : 'Create your first deployment to start tracking releases and logs.'
                }
                action={
                  projects.length === 0 ? (
                    <Link to="/projects?new=1" className="btn btn-primary">
                      <Plus size={16} /> Create a project
                    </Link>
                  ) : (
                    <button type="button" className="btn btn-primary" onClick={() => setShowCreate(true)}>
                      <Plus size={16} /> Create deployment
                    </button>
                  )
                }
              />
            ) : filtered.length === 0 ? (
              <EmptyState
                icon={Filter}
                title="No deployments match these filters"
                message="Adjust or clear the filters to see more deployments."
                action={
                  <button type="button" className="btn btn-secondary" onClick={() => setFilters(INITIAL_FILTERS)}>
                    Clear filters
                  </button>
                }
              />
            ) : (
              <DeploymentTable deployments={filtered} />
            )}
          </section>
        </>
      )}

      {showCreate && (
        <DeploymentFormModal
          title="New deployment"
          subtitle="Record a deployment and track it through its lifecycle."
          projects={projects}
          onClose={() => setShowCreate(false)}
          onSubmit={handleCreate}
        />
      )}
    </div>
  );
}
