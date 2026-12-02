import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  computeClosingSummary,
  isEmptyRate,
  rateCalc,
  sortRatesByPrice,
} from '../../../calculations.ts';
import { fmtINR } from '../../../format.ts';
import type { Rate } from '../../../types.ts';
import Icon from '../../ui/Icon.tsx';
import StatusPill from '../../ui/StatusPill.tsx';
import TicketEntryModal from '../../ui/TicketEntryModal.tsx';
import RateReturnedEditor from './RateReturnedEditor.tsx';

type ClosingTabularViewProps = {
  rates: Rate[];
  onChangeRates: (next: Rate[]) => void;
};

const MIN_ROWS = 12;

function formatRateCell(price: number | ''): string {
  if (price === '' || !Number.isFinite(price)) return '';
  return Number(price).toFixed(2);
}

/**
 * Paper-waybill-style tabular view for Evening Closing:
 * 3 compact columns (Rate, read-only Issued, tappable Returned) fitting
 * without horizontal scroll, plus the Daily Collection Summary box.
 */
export default function ClosingTabularView({
  rates,
  onChangeRates,
}: ClosingTabularViewProps) {
  const { t } = useTranslation();
  const visibleRates = sortRatesByPrice(rates.filter((r) => !isEmptyRate(r)));
  const summary = computeClosingSummary(visibleRates);
  const blankRowCount = Math.max(0, MIN_ROWS - visibleRates.length);

  const [modalRateId, setModalRateId] = useState<string | null>(null);
  const [draftRate, setDraftRate] = useState<Rate | null>(null);

  const handleOpenReturnedModal = (rate: Rate) => {
    setModalRateId(rate.id);
    setDraftRate({
      ...rate,
      bundles: rate.bundles.map((b) => ({ ...b })),
      returnedChhits: rate.returnedChhits.map((c) => ({ ...c })),
    });
  };

  const handleSaveModal = () => {
    if (!modalRateId || !draftRate) return;
    onChangeRates(
      rates.map((r) => (r.id === modalRateId ? draftRate : r)),
    );
    setModalRateId(null);
    setDraftRate(null);
  };

  return (
    <div className="flex flex-col gap-gutter-md">
      <div className="w-full rounded-sm bg-light-surface-container-lowest border-2 border-light-secondary/75 shadow-sm overflow-hidden">
        <table className="w-full table-fixed border-collapse">
          <colgroup>
            <col className="w-[28%]" />
            <col className="w-[36%]" />
            <col className="w-[36%]" />
          </colgroup>
          <thead>
            <tr className="border-b-2 border-light-secondary/75 bg-light-surface-container-low/50">
              <th
                scope="col"
                className="border-r border-light-secondary/60 px-1.5 py-2 text-center font-title text-label-sm sm:text-label-md leading-tight text-light-secondary break-words"
              >
                {t('closing.tabularRateHeader')}
              </th>
              <th
                scope="col"
                className="border-r border-light-secondary/60 px-1.5 py-2 text-center font-title text-label-sm sm:text-label-md leading-tight text-light-secondary break-words"
              >
                {t('closing.tabularIssuedHeader')}
              </th>
              <th
                scope="col"
                className="px-1.5 py-2 text-center font-title text-label-sm sm:text-label-md leading-tight text-light-secondary break-words"
              >
                {t('closing.tabularReturnedHeader')}
              </th>
            </tr>
          </thead>
          <tbody>
            {visibleRates.map((rate) => {
              const rc = rateCalc(rate);
              const hasExplicitZero =
                rate.returnedInputMode === 'direct' &&
                rate.directReturned === 0;
              const showReturnedValue = rc.returned > 0 || hasExplicitZero;

              return (
                <tr
                  key={rate.id}
                  className="border-b border-light-secondary/45 last:border-b-0 h-11"
                >
                  <td className="border-r border-light-secondary/60 px-1.5 text-center font-mono text-mono-md font-bold text-light-secondary tabular-nums">
                    {formatRateCell(rate.price)}
                  </td>
                  <td
                    aria-readonly="true"
                    className="border-r border-light-secondary/60 px-1.5 text-center font-mono text-mono-md text-light-on-surface-variant bg-light-surface-container-low/55 tabular-nums select-none"
                  >
                    {rc.issued}
                  </td>
                  <td className="p-0 align-middle">
                    <button
                      type="button"
                      onClick={() => handleOpenReturnedModal(rate)}
                      aria-label={`${t('closing.tabularReturnedHeader')} ₹${rate.price}`}
                      className={`w-full h-11 px-1.5 flex items-center justify-center gap-1 font-mono text-mono-md tabular-nums transition-colors hover:bg-light-surface-container-low/70 focus:outline-none focus:ring-2 focus:ring-inset focus:ring-light-primary/40 ${
                        rc.exceeded
                          ? 'bg-light-error-container/40 text-light-error font-bold'
                          : ''
                      }`}
                    >
                      {showReturnedValue ? (
                        <>
                          <span className="font-semibold text-light-on-surface">
                            {rc.returned}
                          </span>
                          {rc.exceeded && (
                            <Icon
                              name="warning"
                              className="text-light-error text-[15px] shrink-0"
                            />
                          )}
                        </>
                      ) : (
                        <span className="font-label text-label-sm text-light-outline">
                          {t('opening.tapToEnter')}
                        </span>
                      )}
                    </button>
                  </td>
                </tr>
              );
            })}

            {Array.from({ length: blankRowCount }).map((_, idx) => (
              <tr
                key={`blank-closing-${idx}`}
                aria-hidden="true"
                className="border-b border-light-secondary/45 last:border-b-0 h-10"
              >
                <td className="border-r border-light-secondary/60" />
                <td className="border-r border-light-secondary/60 bg-light-surface-container-low/30" />
                <td />
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <article
        id="evening-summary-card"
        data-component-id="card-elevated"
        data-component-type="card"
        data-component-variant="elevated"
        className="w-full rounded-sm bg-light-surface-container-lowest border-2 border-light-secondary/75 p-gutter-lg flex flex-col gap-gutter-md shadow-sm"
      >
        <header className="flex items-center justify-between gap-gutter-sm">
          <h2
            data-design-text-token="title-lg"
            className="font-title text-title-lg text-light-secondary"
          >
            {t('closing.summary')}
          </h2>
          <StatusPill variant="success">{t('closing.auto')}</StatusPill>
        </header>

        <div className="flex flex-col gap-gutter-sm">
          {visibleRates.map((r) => {
            const rc = rateCalc(r);
            return (
              <div key={r.id} className="flex items-center justify-between">
                <span
                  data-design-text-token="body-md"
                  className="font-body text-body-md text-light-on-surface-variant"
                >
                  {t('closing.priceSold', { price: r.price, sold: rc.sold })}
                </span>
                <span
                  data-design-text-token="mono-md"
                  className="font-mono text-mono-md text-light-on-surface tabular-nums"
                >
                  {fmtINR(rc.amount)}
                </span>
              </div>
            );
          })}

          <div className="pt-gutter-sm border-t border-light-secondary/45 flex items-center justify-between">
            <span
              data-design-text-token="title-md"
              className="font-title text-title-md text-light-on-surface"
            >
              {t('closing.grandTotal', { sold: summary.totalSold })}
            </span>
            <span
              data-design-text-token="display-lg-mobile"
              className="font-display text-display-lg-mobile text-success tabular-nums"
            >
              {fmtINR(summary.grandTotal)}
            </span>
          </div>
        </div>
      </article>

      <TicketEntryModal
        open={Boolean(draftRate)}
        title={
          draftRate
            ? t('closing.returnedModalTitle', { price: draftRate.price })
            : ''
        }
        onCancel={() => {
          setModalRateId(null);
          setDraftRate(null);
        }}
        onSave={handleSaveModal}
      >
        {draftRate && (
          <RateReturnedEditor
            rate={draftRate}
            autoFocusDirect={draftRate.returnedInputMode === 'direct'}
            onDone={handleSaveModal}
            onChange={(updater) =>
              setDraftRate((prev) => (prev ? updater(prev) : prev))
            }
          />
        )}
      </TicketEntryModal>
    </div>
  );
}
