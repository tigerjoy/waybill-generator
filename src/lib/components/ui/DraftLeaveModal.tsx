import { useTranslation } from 'react-i18next';
import { useBackHandler } from '../../useBackHandler.ts';
import Icon from './Icon.tsx';

type DraftLeaveModalProps = {
  open: boolean;
  onCancel: () => void;
  onDiscard: () => void;
  onSaveDraft: () => void;
};

/** Prompts whether to save or discard a newly-created empty way bill draft. */
export default function DraftLeaveModal({
  open,
  onCancel,
  onDiscard,
  onSaveDraft,
}: DraftLeaveModalProps) {
  const { t } = useTranslation();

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
        aria-labelledby="draft-leave-title"
        aria-describedby="draft-leave-body"
        className="w-full max-w-sm rounded-md bg-light-surface-container-lowest border border-light-outline-variant p-gutter-xl flex flex-col gap-gutter-md shadow-xl"
      >
        <div className="flex items-start justify-between gap-gutter-sm">
          <div className="flex items-start gap-gutter-sm">
            <span className="inline-flex items-center justify-center w-10 h-10 shrink-0 rounded-full bg-light-surface-container text-light-primary">
              <Icon name="save_as" className="text-[20px]" />
            </span>
            <h2
              id="draft-leave-title"
              className="font-title text-title-lg text-light-on-surface"
            >
              {t('draft.leaveTitle')}
            </h2>
          </div>
          <button
            type="button"
            aria-label={t('common.cancel')}
            onClick={onCancel}
            className="inline-flex items-center justify-center w-8 h-8 rounded-full text-light-on-surface-variant hover:bg-light-surface-container"
          >
            <Icon name="close" className="text-[18px]" />
          </button>
        </div>

        <p
          id="draft-leave-body"
          className="font-body text-body-md text-light-on-surface-variant"
        >
          {t('draft.leaveBody')}
        </p>

        <div className="grid grid-cols-2 gap-gutter-sm">
          <button
            type="button"
            onClick={onDiscard}
            className="min-h-[48px] w-full rounded-md border border-light-outline-variant bg-light-surface-container-low text-light-error font-label text-label-lg hover:bg-light-error-container/40 transition-colors"
          >
            {t('draft.discard')}
          </button>
          <button
            type="button"
            autoFocus
            onClick={onSaveDraft}
            className="min-h-[48px] w-full rounded-md bg-light-primary text-light-on-primary font-label text-label-lg hover:bg-light-primary-container transition-colors"
          >
            {t('draft.saveDraft')}
          </button>
        </div>
      </div>
    </div>
  );
}
