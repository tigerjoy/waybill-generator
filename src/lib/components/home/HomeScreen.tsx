import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { formatWaybillDateShort } from '../../format.ts';
import { useLanguage } from '../../i18n/useLanguage.ts';
import type { WaybillRecord } from '../../types.ts';
import TopHeaderBar from '../shell/TopHeaderBar.tsx';
import ConfirmModal from '../ui/ConfirmModal.tsx';
import Icon from '../ui/Icon.tsx';
import StatusPill from '../ui/StatusPill.tsx';

type HomeScreenProps = {
  incompleteWaybills: WaybillRecord[];
  onOpenMenu: () => void;
  onCreateWaybill: () => void;
  onResumeWaybill: (id: string) => void;
  onDeleteWaybill: (id: string) => void;
};

/** Landing screen with Create Way Bill CTA and resumable incomplete drafts. */
export default function HomeScreen({
  incompleteWaybills,
  onOpenMenu,
  onCreateWaybill,
  onResumeWaybill,
  onDeleteWaybill,
}: HomeScreenProps) {
  const { t } = useTranslation();
  const { language } = useLanguage();
  const [deleteId, setDeleteId] = useState<string | null>(null);

  const sorted = [...incompleteWaybills].sort(
    (a, b) => b.updatedAt - a.updatedAt,
  );

  return (
    <>
      <header className="sticky top-0 z-20 bg-light-surface border-b border-light-outline-variant px-page-margin pt-gutter-lg pb-gutter-md">
        <TopHeaderBar title={t('home.title')} onOpenMenu={onOpenMenu} />
      </header>

      <main className="flex-1 px-page-margin py-gutter-lg flex flex-col gap-gutter-xl pb-12">
        <button
          type="button"
          onClick={onCreateWaybill}
          data-component-id="button-primary"
          data-component-type="button"
          data-component-variant="primary"
          className="w-full rounded-md bg-light-primary text-light-on-primary p-gutter-lg shadow-sm hover:bg-light-primary-container active:scale-[0.99] transition-all duration-state-change ease-state-change flex items-center justify-between gap-gutter-md text-left"
        >
          <div className="flex flex-col gap-0.5 min-w-0">
            <span
              data-design-text-token="title-lg"
              className="font-title text-title-lg"
            >
              {t('home.createWaybill')}
            </span>
            <span
              data-design-text-token="body-md"
              className="font-body text-body-md text-light-on-primary/85"
            >
              {t('home.createSubtitle')}
            </span>
          </div>
          <span className="inline-flex items-center justify-center w-11 h-11 rounded-full bg-light-on-primary/15 shrink-0">
            <Icon name="add" className="text-[24px]" />
          </span>
        </button>

        <section className="flex flex-col gap-gutter-md">
          <div className="flex items-center justify-between gap-gutter-sm">
            <h2
              data-design-text-token="title-lg"
              className="font-title text-title-lg text-light-on-surface"
            >
              {t('home.incompleteTitle')}
            </h2>
            <StatusPill variant={sorted.length > 0 ? 'secondary' : 'surface'}>
              {sorted.length}
            </StatusPill>
          </div>

          {sorted.length === 0 ? (
            <div className="rounded-md bg-light-surface-container-lowest border border-dashed border-light-outline-variant p-gutter-xl text-center flex flex-col items-center gap-gutter-sm">
              <Icon
                name="assignment"
                className="text-[28px] text-light-outline"
              />
              <p
                data-design-text-token="body-md"
                className="font-body text-body-md text-light-on-surface-variant"
              >
                {t('home.incompleteEmpty')}
              </p>
            </div>
          ) : (
            <div className="flex flex-col gap-gutter-md">
              {sorted.map((w) => {
                const busLabel = w.trip.busNo.trim() || t('home.busUnset');
                const dateLabel = formatWaybillDateShort(
                  w.trip.dateISO,
                  language,
                );
                const driver = w.trip.driverName.trim();
                const stepLabel = t(`step.labels.${w.currentStep}`);

                return (
                  <article
                    key={w.id}
                    className="w-full rounded-md bg-light-surface-container-lowest border border-light-outline-variant p-gutter-lg flex flex-col gap-gutter-md shadow-sm"
                  >
                    <div className="flex items-start justify-between gap-gutter-sm">
                      <div className="flex flex-col gap-0.5 min-w-0">
                        <span
                          data-design-text-token="title-md"
                          className={`font-mono text-title-md truncate ${
                            w.trip.busNo.trim()
                              ? 'text-light-primary font-bold'
                              : 'text-light-on-surface-variant'
                          }`}
                        >
                          {busLabel}
                        </span>
                        {driver && (
                          <span
                            data-design-text-token="body-md"
                            className="font-body text-body-md text-light-on-surface-variant truncate"
                          >
                            {t('home.driverLabel', { name: driver })}
                          </span>
                        )}
                      </div>
                      <span className="font-label text-label-sm text-light-on-surface-variant tabular-nums shrink-0">
                        {dateLabel}
                      </span>
                    </div>

                    <div className="flex items-center gap-gutter-xs">
                      <StatusPill variant="surface">{stepLabel}</StatusPill>
                    </div>

                    <div className="pt-gutter-sm border-t border-light-outline-variant grid grid-cols-3 gap-gutter-sm">
                      <button
                        type="button"
                        onClick={() => setDeleteId(w.id)}
                        className="col-span-1 inline-flex items-center justify-center gap-gutter-xs min-h-[44px] px-gutter-sm rounded-md border border-light-outline-variant bg-light-surface-container-low text-light-error font-label text-label-md hover:bg-light-error-container/40 transition-colors"
                      >
                        <Icon name="delete_outline" className="text-[18px]" />
                        <span>{t('common.delete')}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onResumeWaybill(w.id)}
                        className="col-span-2 inline-flex items-center justify-center gap-gutter-xs min-h-[44px] px-gutter-md rounded-md bg-light-primary text-light-on-primary font-label text-label-md hover:bg-light-primary-container transition-colors"
                      >
                        <Icon name="play_arrow" className="text-[20px]" />
                        <span>{t('home.resume')}</span>
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      </main>

      <ConfirmModal
        open={deleteId !== null}
        title={t('home.confirmDeleteTitle')}
        body={t('home.confirmDeleteBody')}
        cancelLabel={t('common.cancel')}
        confirmLabel={t('home.confirmDeleteAction')}
        onCancel={() => setDeleteId(null)}
        onConfirm={() => {
          if (deleteId) onDeleteWaybill(deleteId);
          setDeleteId(null);
        }}
      />
    </>
  );
}
