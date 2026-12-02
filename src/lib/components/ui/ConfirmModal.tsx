import { useBackHandler } from '../../useBackHandler.ts';
import Icon from './Icon.tsx';

type ConfirmModalProps = {
  open: boolean;
  title: string;
  body: string;
  cancelLabel: string;
  confirmLabel: string;
  onCancel: () => void;
  onConfirm: () => void;
};

/** Confirmation dialog for destructive or reset actions. */
export default function ConfirmModal({
  open,
  title,
  body,
  cancelLabel,
  confirmLabel,
  onCancel,
  onConfirm,
}: ConfirmModalProps) {
  useBackHandler(open, onCancel);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-page-margin"
      role="presentation"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onCancel();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="confirm-modal-title"
        aria-describedby="confirm-modal-body"
        className="w-full max-w-sm rounded-md bg-light-surface-container-lowest border border-light-outline-variant p-gutter-xl flex flex-col gap-gutter-md shadow-xl"
      >
        <div className="flex items-start gap-gutter-sm">
          <span className="inline-flex items-center justify-center w-10 h-10 shrink-0 rounded-full bg-light-error-container text-light-error">
            <Icon name="warning" className="text-[20px]" />
          </span>
          <h2
            id="confirm-modal-title"
            className="font-title text-title-lg text-light-on-surface"
          >
            {title}
          </h2>
        </div>
        <p
          id="confirm-modal-body"
          className="font-body text-body-md text-light-on-surface-variant"
        >
          {body}
        </p>
        <div className="grid grid-cols-2 gap-gutter-sm">
          <button
            type="button"
            autoFocus
            onClick={onCancel}
            className="min-h-[48px] w-full rounded-md border border-light-outline-variant bg-light-surface-container-low text-light-on-surface font-label text-label-lg"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="min-h-[48px] w-full rounded-md bg-light-error text-white font-label text-label-lg"
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
