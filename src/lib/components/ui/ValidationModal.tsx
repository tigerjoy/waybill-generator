import { useBackHandler } from '../../useBackHandler.ts';
import Icon from './Icon.tsx';

type ValidationModalProps = {
  open: boolean;
  title: string;
  body: string;
  actionLabel: string;
  onClose: () => void;
};

/** Blocks the UI until the user acknowledges that a ticket rate needs a price. */
export default function ValidationModal({
  open,
  title,
  body,
  actionLabel,
  onClose,
}: ValidationModalProps) {
  useBackHandler(open, onClose);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-page-margin"
      role="presentation"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="price-validation-title"
        aria-describedby="price-validation-body"
        className="w-full max-w-sm rounded-md bg-light-surface-container-lowest border border-light-outline-variant p-gutter-xl flex flex-col gap-gutter-md shadow-xl"
      >
        <div className="flex items-start gap-gutter-sm">
          <span className="inline-flex items-center justify-center w-10 h-10 shrink-0 rounded-full bg-light-error-container text-light-error">
            <Icon name="warning" className="text-[20px]" />
          </span>
          <h2
            id="price-validation-title"
            className="font-title text-title-lg text-light-on-surface"
          >
            {title}
          </h2>
        </div>
        <p id="price-validation-body" className="font-body text-body-md text-light-on-surface-variant">
          {body}
        </p>
        <button
          type="button"
          autoFocus
          onClick={onClose}
          className="min-h-[48px] w-full rounded-md bg-light-primary text-light-on-primary font-label text-label-lg"
        >
          {actionLabel}
        </button>
      </div>
    </div>
  );
}
