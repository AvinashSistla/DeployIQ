import { AlertTriangle } from 'lucide-react';
import { ErrorAlert, Modal, Spinner } from './ui';

export default function ConfirmDialog({
  title,
  message,
  confirmLabel = 'Delete',
  onCancel,
  onConfirm,
  loading = false,
  error = ''
}) {
  return (
    <Modal title={title} onClose={onCancel} size="sm">
      <div className="confirm-body">
        <div className="confirm-icon">
          <AlertTriangle size={20} />
        </div>
        <p>{message}</p>
      </div>
      <ErrorAlert message={error} />
      <div className="modal-actions">
        <button type="button" className="btn btn-secondary" onClick={onCancel} disabled={loading}>
          Cancel
        </button>
        <button type="button" className="btn btn-danger" onClick={onConfirm} disabled={loading}>
          {loading ? (
            <>
              <Spinner size={16} /> Deleting…
            </>
          ) : (
            confirmLabel
          )}
        </button>
      </div>
    </Modal>
  );
}
