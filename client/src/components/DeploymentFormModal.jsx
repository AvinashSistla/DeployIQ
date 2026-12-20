import { useState } from 'react';
import { getApiError } from '../api/client';
import { ENVIRONMENTS, STATUSES, STATUS_LABELS, ENVIRONMENT_LABELS } from '../utils/format';
import { ErrorAlert, Modal, Spinner } from './ui';

export default function DeploymentFormModal({
  title,
  subtitle,
  projects = [],
  initial,
  lockedProject,
  onClose,
  onSubmit
}) {
  const isEdit = Boolean(initial);
  const [form, setForm] = useState({
    project: initial?.project?._id || initial?.project || lockedProject?._id || '',
    version: initial?.version || '',
    environment: initial?.environment || 'production',
    status: initial?.status || 'pending',
    commitHash: initial?.commitHash || ''
  });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleChange = (event) => {
    setForm((prev) => ({ ...prev, [event.target.name]: event.target.value }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');

    if (!isEdit && !form.project) {
      setError('Please select a project.');
      return;
    }
    if (form.version.trim().length < 1) {
      setError('Version is required (for example v1.0.0).');
      return;
    }

    const payload = {
      version: form.version.trim(),
      environment: form.environment,
      status: form.status,
      commitHash: form.commitHash.trim()
    };
    if (!isEdit) payload.project = form.project;

    setSubmitting(true);
    try {
      await onSubmit(payload);
    } catch (err) {
      setError(getApiError(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal title={title} subtitle={subtitle} onClose={onClose}>
      <form className="form" onSubmit={handleSubmit} noValidate>
        <ErrorAlert message={error} />

        {!isEdit && (
          <div className="field">
            <label htmlFor="deployment-project">Project</label>
            {lockedProject ? (
              <input id="deployment-project" type="text" value={lockedProject.name} disabled />
            ) : (
              <select id="deployment-project" name="project" value={form.project} onChange={handleChange} required>
                <option value="">Select a project…</option>
                {projects.map((project) => (
                  <option key={project._id} value={project._id}>
                    {project.name}
                  </option>
                ))}
              </select>
            )}
          </div>
        )}

        <div className="field-row">
          <div className="field">
            <label htmlFor="deployment-version">Version / tag</label>
            <input
              id="deployment-version"
              name="version"
              type="text"
              placeholder="v1.0.0"
              value={form.version}
              onChange={handleChange}
              maxLength={80}
              autoFocus={isEdit}
              required
            />
          </div>

          <div className="field">
            <label htmlFor="deployment-commit">Commit hash</label>
            <input
              id="deployment-commit"
              name="commitHash"
              type="text"
              placeholder="a1b2c3d (optional)"
              value={form.commitHash}
              onChange={handleChange}
              maxLength={80}
            />
          </div>
        </div>

        <div className="field-row">
          <div className="field">
            <label htmlFor="deployment-env">Environment</label>
            <select id="deployment-env" name="environment" value={form.environment} onChange={handleChange}>
              {ENVIRONMENTS.map((env) => (
                <option key={env} value={env}>
                  {ENVIRONMENT_LABELS[env]}
                </option>
              ))}
            </select>
          </div>

          <div className="field">
            <label htmlFor="deployment-status">Status</label>
            <select id="deployment-status" name="status" value={form.status} onChange={handleChange}>
              {STATUSES.map((status) => (
                <option key={status} value={status}>
                  {STATUS_LABELS[status]}
                </option>
              ))}
            </select>
          </div>
        </div>

        {!isEdit && (
          <p className="form-note">Logs can be added from the deployment&apos;s Logs page after creation.</p>
        )}

        <div className="modal-actions">
          <button type="button" className="btn btn-secondary" onClick={onClose} disabled={submitting}>
            Cancel
          </button>
          <button type="submit" className="btn btn-primary" disabled={submitting}>
            {submitting ? (
              <>
                <Spinner size={16} /> {isEdit ? 'Saving…' : 'Creating…'}
              </>
            ) : isEdit ? (
              'Save changes'
            ) : (
              'Create deployment'
            )}
          </button>
        </div>
      </form>
    </Modal>
  );
}
