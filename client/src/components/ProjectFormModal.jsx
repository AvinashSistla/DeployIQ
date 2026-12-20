import { useState } from 'react';
import { getApiError } from '../api/client';
import { ErrorAlert, Modal, Spinner } from './ui';

export default function ProjectFormModal({ title, subtitle, initial, onClose, onSubmit }) {
  const isEdit = Boolean(initial);
  const [form, setForm] = useState({
    name: initial?.name || '',
    description: initial?.description || '',
    repositoryUrl: initial?.repositoryUrl || ''
  });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleChange = (event) => {
    setForm((prev) => ({ ...prev, [event.target.name]: event.target.value }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');

    if (form.name.trim().length < 2) {
      setError('Project name must be at least 2 characters.');
      return;
    }
    if (form.repositoryUrl.trim() && !/^https?:\/\/\S+$/i.test(form.repositoryUrl.trim())) {
      setError('Repository URL must start with http:// or https://');
      return;
    }

    setSubmitting(true);
    try {
      await onSubmit({
        name: form.name.trim(),
        description: form.description.trim(),
        repositoryUrl: form.repositoryUrl.trim()
      });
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

        <div className="field">
          <label htmlFor="project-name">Project name</label>
          <input
            id="project-name"
            name="name"
            type="text"
            placeholder="e.g. DeployIQ API"
            value={form.name}
            onChange={handleChange}
            maxLength={120}
            autoFocus
            required
          />
        </div>

        <div className="field">
          <label htmlFor="project-description">Description</label>
          <textarea
            id="project-description"
            name="description"
            rows={3}
            placeholder="What does this project do?"
            value={form.description}
            onChange={handleChange}
            maxLength={2000}
          />
        </div>

        <div className="field">
          <label htmlFor="project-repo">Repository URL</label>
          <input
            id="project-repo"
            name="repositoryUrl"
            type="url"
            placeholder="https://github.com/username/repo"
            value={form.repositoryUrl}
            onChange={handleChange}
            maxLength={500}
          />
          <span className="field-hint">Optional. Must be a valid http(s) URL.</span>
        </div>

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
              'Create project'
            )}
          </button>
        </div>
      </form>
    </Modal>
  );
}
