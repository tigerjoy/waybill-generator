import { useEffect, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { useBackHandler } from '../../useBackHandler.ts';
import Icon from './Icon.tsx';

type ViewportRect = {
  top: number;
  height: number;
};

function readVisualViewport(): ViewportRect | null {
  if (typeof window === 'undefined' || !window.visualViewport) return null;
  return {
    top: window.visualViewport.offsetTop,
    height: window.visualViewport.height,
  };
}

type TicketEntryModalProps = {
  open: boolean;
  title: string;
  badge?: ReactNode;
  onCancel: () => void;
  onSave: () => void;
  children: ReactNode;
};

/** Modal shell used by tabular Opening and Closing cells to edit a single rate. */
export default function TicketEntryModal({
  open,
  title,
  badge,
  onCancel,
  onSave,
  children,
}: TicketEntryModalProps) {
  const { t } = useTranslation();
  const [viewportRect, setViewportRect] = useState<ViewportRect | null>(null);

  useBackHandler(open, onCancel);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCancel();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onCancel]);

  useEffect(() => {
    if (!open) {
      setViewportRect(null);
      return;
    }

    const syncViewport = () => setViewportRect(readVisualViewport());
    syncViewport();

    const vv = window.visualViewport;
    if (!vv) return;
    vv.addEventListener('resize', syncViewport);
    vv.addEventListener('scroll', syncViewport);
    return () => {
      vv.removeEventListener('resize', syncViewport);
      vv.removeEventListener('scroll', syncViewport);
    };
  }, [open]);

  if (!open) return null;

  return (
    <div
      className="fixed left-0 right-0 z-50 flex items-center justify-center bg-black/45 px-page-margin py-gutter-md overscroll-contain"
      style={
        viewportRect
          ? { top: `${viewportRect.top}px`, height: `${viewportRect.height}px` }
          : { top: 0, bottom: 0 }
      }
      role="presentation"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onCancel();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="ticket-entry-modal-title"
        className="w-full max-w-md max-h-full rounded-lg bg-light-surface-container-lowest border border-light-outline-variant shadow-xl flex flex-col overflow-hidden"
        onFocusCapture={(e) => {
          const target = e.target;
          if (target instanceof HTMLElement) {
            requestAnimationFrame(() => {
              target.scrollIntoView({ block: 'nearest' });
            });
          }
        }}
      >
        <header className="px-gutter-lg py-gutter-md border-b border-light-outline-variant bg-light-surface flex items-center justify-between gap-gutter-sm shrink-0">
          <div className="flex items-center gap-gutter-sm min-w-0">
            <h2
              id="ticket-entry-modal-title"
              data-design-text-token="title-lg"
              className="font-title text-title-lg text-light-on-surface truncate"
            >
              {title}
            </h2>
            {badge}
          </div>
          <button
            type="button"
            aria-label={t('common.cancel')}
            onClick={onCancel}
            className="inline-flex items-center justify-center w-9 h-9 rounded-full text-light-on-surface-variant hover:bg-light-surface-container transition-colors shrink-0"
          >
            <Icon name="close" className="text-[20px]" />
          </button>
        </header>

        <div className="flex-1 overflow-y-auto px-gutter-lg py-gutter-lg flex flex-col gap-gutter-lg">
          {children}
        </div>

        <footer className="px-gutter-lg py-gutter-md border-t border-light-outline-variant bg-light-surface-container-lowest grid grid-cols-3 gap-gutter-sm shrink-0">
          <button
            type="button"
            onClick={onCancel}
            className="col-span-1 min-h-[48px] px-gutter-md rounded-md border border-light-outline-variant bg-light-surface-container-low text-light-on-surface font-label text-label-lg"
          >
            {t('common.cancel')}
          </button>
          <button
            type="button"
            onClick={onSave}
            className="col-span-2 min-h-[48px] px-gutter-lg rounded-md bg-light-primary text-light-on-primary font-label text-label-lg hover:bg-light-primary-container transition-colors duration-state-change ease-state-change"
          >
            {t('common.save')}
          </button>
        </footer>
      </div>
    </div>
  );
}
