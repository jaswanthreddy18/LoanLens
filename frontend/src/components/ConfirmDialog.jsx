export const ConfirmDialog = ({
  title,
  message,
  confirmText = 'Confirm',
  onConfirm,
  onCancel,
}) => {
  return (
    <div className="confirm-backdrop" onMouseDown={(event) => event.target === event.currentTarget && onCancel()}>
      <section className="confirm-dialog" role="dialog" aria-modal="true" aria-labelledby="confirm-title">
        <button className="modal-close" type="button" onClick={onCancel} aria-label="Close">×</button>
        <div className="confirm-mark">?</div>
        <h2 id="confirm-title">{title}</h2>
        <p>{message}</p>
        <div className="confirm-actions">
          <button className="button secondary" type="button" onClick={onCancel}>Cancel</button>
          <button className="button confirm-danger" type="button" onClick={onConfirm}>{confirmText}</button>
        </div>
      </section>
    </div>
  )
}
