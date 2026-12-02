import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  computeClosingSummary,
  computeExpenses,
  isEmptyRate,
} from '../../calculations.ts';
import { fmtINR, formatWaybillDateShort } from '../../format.ts';
import { useLanguage } from '../../i18n/useLanguage.ts';
import type { WaybillRecord } from '../../types.ts';
import TopHeaderBar from '../shell/TopHeaderBar.tsx';
import ConfirmModal from '../ui/ConfirmModal.tsx';
import Icon from '../ui/Icon.tsx';

type PastWaybillsScreenProps = {
  completedWaybills: WaybillRecord[];
  onOpenMenu: () => void;
  onViewWaybill: (id: string) => void;
  onEditWaybill: (id: string) => void;
  onDeleteWaybill: (id: string) => void;
};

/** List of completed way bills accessible from the hamburger menu. */
export default function PastWaybillsScreen({
  completedWaybills,
  onOpenMenu,
  onViewWaybill,
  onEditWaybill,
  onDeleteWaybill,
}: PastWaybillsScreenProps) {
  const { t } = useTranslation();
  const { language } = useLanguage();
  const [deleteId, setDeleteId] = useState<string | null>(null);

  const sorted = [...completedWaybills].sort(
    (a, b) => (b.completedAt ?? b.updatedAt) - (a.completedAt ?? a.updatedAt),
  );

  return (
    <>
      <header className="sticky top-0 z-20 bg-light-surface border-b border-light-outline-variant px-page-margin pt-gutter-lg pb-gutter-md">
        <TopHeaderBar title={t('past.title')} onOpenMenu={onOpenMenu} />
      </header>

      <main className="flex-1 px-page-margin py-gutter-lg flex flex-col gap-gutter-md pb-12">
        {sorted.length === 0 ? (
          <div className="rounded-md bg-light-surface-container-lowest border border-dashed border-light-outline-variant p-gutter-xl text-center flex flex-col items-center gap-gutter-sm">
            <Icon
              name="receipt_long"
              className="text-[32px] text-light-outline"
            />
            <p
              data-design-text-token="title-md"
              className="font-title text-title-md text-light-on-surface"
            >
              {t('past.empty')}
            </p>
            <p
              data-design-text-token="body-md"
              className="font-body text-body-md text-light-on-surface-variant"
            >
              {t('past.emptyHint')}
            </p>
          </div>
        ) : (
          sorted.map((w) => {
            const validRates = w.rates.filter((r) => !isEmptyRate(r));
            const summary = computeClosingSummary(validRates);
            const computed = computeExpenses(summary.grandTotal, w.expenses);
            const busLabel = w.trip.busNo.trim() || t('home.busUnset');
            const dateLabel = formatWaybillDateShort(w.trip.dateISO, language);
            const driver = w.trip.driverName.trim();

            return (
              <article
                key={w.id}
                className="w-full rounded-md bg-light-surface-container-lowest border border-light-outline-variant p-gutter-lg flex flex-col gap-gutter-md shadow-sm"
              >
                <button
                  type="button"
                  onClick={() => onViewWaybill(w.id)}
                  className="w-full text-left flex flex-col gap-gutter-md cursor-pointer focus:outline-none"
                >
                  <div className="flex items-start justify-between gap-gutter-sm">
                    <div className="flex flex-col gap-0.5 min-w-0">
                      <span
                        data-design-text-token="title-md"
                        className="font-mono text-title-md text-light-primary font-bold truncate"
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
                    <div className="flex flex-col items-end gap-0.5 shrink-0">
                      <span className="font-label text-label-sm text-light-on-surface-variant tabular-nums">
                        {dateLabel}
                      </span>
                      {w.expenses.tripNo && (
                        <span className="font-label text-label-sm text-light-outline tabular-nums">
                          {t('past.tripsCount', { value: w.expenses.tripNo })}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-gutter-sm rounded bg-light-surface-container-low border border-light-outline-variant px-gutter-md py-gutter-sm">
                    <div className="flex flex-col">
                      <span className="font-label text-label-sm text-light-on-surface-variant">
                        {t('past.totalSale')}
                      </span>
                      <span className="font-mono text-mono-md text-light-on-surface tabular-nums">
                        {fmtINR(summary.grandTotal)}
                      </span>
                    </div>
                    <div className="flex flex-col items-end">
                      <span className="font-label text-label-sm text-light-on-surface-variant">
                        {t('past.cashInHand')}
                      </span>
                      <span className="font-mono text-mono-md text-success font-bold tabular-nums">
                        {fmtINR(computed.cashInHand)}
                      </span>
                    </div>
                  </div>
                </button>

                <div className="pt-gutter-sm border-t border-light-outline-variant grid grid-cols-3 gap-gutter-sm">
                  <button
                    type="button"
                    onClick={() => setDeleteId(w.id)}
                    className="inline-flex items-center justify-center gap-gutter-xs min-h-[42px] px-gutter-sm rounded-md border border-light-outline-variant bg-light-surface-container-low text-light-error font-label text-label-md hover:bg-light-error-container/40 transition-colors"
                  >
                    <Icon name="delete_outline" className="text-[18px]" />
                    <span>{t('common.delete')}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onEditWaybill(w.id)}
                    className="inline-flex items-center justify-center gap-gutter-xs min-h-[42px] px-gutter-sm rounded-md border border-light-outline-variant bg-light-surface-container-low text-light-on-surface font-label text-label-md hover:bg-light-surface-container transition-colors"
                  >
                    <Icon name="edit" className="text-[18px]" />
                    <span>{t('common.edit')}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onViewWaybill(w.id)}
                    className="inline-flex items-center justify-center gap-gutter-xs min-h-[42px] px-gutter-sm rounded-md bg-light-primary text-light-on-primary font-label text-label-md hover:bg-light-primary-container transition-colors"
                  >
                    <Icon name="visibility" className="text-[18px]" />
                    <span>{t('past.view')}</span>
                  </button>
                </div>
              </article>
            );
          })
        )}
      </main>

      <ConfirmModal
        open={deleteId !== null}
        title={t('past.confirmDeleteTitle')}
        body={t('past.confirmDeleteBody')}
        cancelLabel={t('common.cancel')}
        confirmLabel={t('past.confirmDeleteAction')}
        onCancel={() => setDeleteId(null)}
        onConfirm={() => {
          if (deleteId) onDeleteWaybill(deleteId);
          setDeleteId(null);
        }}
      />
    </>
  );
}
