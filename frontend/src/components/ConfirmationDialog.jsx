import Modal from './Modal';

export default function ConfirmationDialog({
  isOpen,
  onClose,
  onConfirm,
  title = 'Confirm Action',
  message = 'Are you sure you want to proceed?',
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  variant = 'danger',
}) {
  const confirmStyles =
    variant === 'danger'
      ? 'bg-rose-600 hover:bg-rose-500 text-white'
      : 'bg-amber-500 hover:bg-amber-400 text-zinc-950';

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={title} maxWidth="max-w-md">
      <p className="text-sm text-zinc-300 leading-relaxed">{message}</p>
      <div className="mt-6 flex items-center justify-end gap-3">
        <button
          onClick={onClose}
          className="px-4 py-2 rounded-xl border border-zinc-700 text-sm font-medium text-zinc-300 hover:bg-zinc-800 transition-colors cursor-pointer"
        >
          {cancelLabel}
        </button>
        <button
          onClick={() => {
            onConfirm?.();
            onClose?.();
          }}
          className={`px-4 py-2 rounded-xl text-sm font-semibold transition-colors cursor-pointer ${confirmStyles}`}
        >
          {confirmLabel}
        </button>
      </div>
    </Modal>
  );
}
