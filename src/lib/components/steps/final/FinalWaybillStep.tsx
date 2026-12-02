import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  computeClosingSummary,
  computeExpenses,
  isEmptyRate,
  rateCalc,
  sortRatesByPrice,
} from '../../../calculations.ts';
import { fmtINR, formatWaybillDateShort } from '../../../format.ts';
import { useLanguage } from '../../../i18n/useLanguage.ts';
import { buildWaybillPdf } from '../../../waybillPdf.ts';
import type { ExpensesInput, Rate, Step, Trip } from '../../../types.ts';
import StepHeader from '../../shell/StepHeader.tsx';
import ConfirmModal from '../../ui/ConfirmModal.tsx';
import Icon from '../../ui/Icon.tsx';

type FinalWaybillStepProps = {
  trip: Trip;
  rates: Rate[];
  expenses: ExpensesInput;
  onNavigate: (step: Step) => void;
  onResetWaybill: () => void;
};

export default function FinalWaybillStep({
  trip,
  rates,
  expenses,
  onNavigate,
  onResetWaybill,
}: FinalWaybillStepProps) {
  const [shareFeedback, setShareFeedback] = useState<'downloaded' | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const { t } = useTranslation();
  const { language } = useLanguage();

  const visibleRates = sortRatesByPrice(rates.filter((r) => !isEmptyRate(r)));
  const summary = computeClosingSummary(visibleRates);
  const computedExp = computeExpenses(summary.grandTotal, expenses);
  const shortDate = formatWaybillDateShort(trip.dateISO, language);
  const bagMoneyValue = parseFloat(trip.bagMoney) || 0;

  const expenseRows: ReadonlyArray<[string, number]> = [
    [t('final.driverPay', { percent: computedExp.driverPct }), computedExp.driverPay],
    [t('final.conductorPay', { percent: computedExp.conductorPct }), computedExp.conductorPay],
    [t('final.diesel'), computedExp.diesel],
    [t('final.pujo'), computedExp.pujo],
    [t('final.petty'), computedExp.petty],
    [t('final.syndicate'), computedExp.syndicate],
    [t('final.toll'), computedExp.toll],
    [t('final.lateFine'), computedExp.lateFine],
    [t('final.tyreWork'), computedExp.tyreWork],
    [t('final.mobil'), computedExp.mobil],
    [t('final.bata'), computedExp.bata],
    [t('final.others'), computedExp.others],
  ];

  const handleShare = async () => {
    const bus = trip.busNo || '—';
    const text = t('final.shareText', {
      bus,
      sale: fmtINR(summary.grandTotal),
      expenses: fmtINR(computedExp.totalExpenses),
      cash: fmtINR(computedExp.cashInHand),
    });

    const pdfBytes = buildWaybillPdf({ trip, rates, expenses });
    const safeBus = (trip.busNo || 'waybill')
      .trim()
      .replace(/[^a-zA-Z0-9_-]+/g, '-')
      .replace(/^-+|-+$/g, '');
    const filename = `waybill-${safeBus || 'record'}-${trip.dateISO}.pdf`;
    const pdfFile = new File([pdfBytes], filename, { type: 'application/pdf' });

    const canShareFile =
      typeof navigator.share === 'function' &&
      (typeof navigator.canShare !== 'function' ||
        navigator.canShare({ files: [pdfFile] }));

    if (canShareFile) {
      try {
        await navigator.share({
          files: [pdfFile],
          title: t('final.shareTitle'),
          text,
        });
        return;
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') return;
        // Some mobile browsers reject combining `files` and `text`; retry files-only.
        try {
          await navigator.share({
            files: [pdfFile],
            title: t('final.shareTitle'),
          });
          return;
        } catch (retryErr) {
          if (retryErr instanceof DOMException && retryErr.name === 'AbortError') {
            return;
          }
        }
      }
    }

    // Fallback: download the PDF and still open the text share sheet if available.
    const url = URL.createObjectURL(pdfFile);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    setShareFeedback('downloaded');
    window.setTimeout(() => setShareFeedback(null), 2000);

    if (typeof navigator.share === 'function') {
      try {
        await navigator.share({ title: t('final.shareTitle'), text });
      } catch {
        // ignore cancel/unsupported share fallback
      }
    }
  };

  return (
    <>
      <StepHeader
        title={t('final.title')}
        currentStep="final"
        onNavigate={onNavigate}
      />

      <main className="flex-1 px-page-margin py-gutter-lg flex flex-col gap-gutter-lg pb-32">
        <article
          data-component-id="card-elevated"
          data-component-type="card"
          data-component-variant="elevated"
          className="w-full rounded-md bg-light-surface-container-lowest border border-light-outline-variant p-gutter-lg flex flex-col gap-gutter-md shadow-sm"
        >
          <div className="text-center border-b border-light-outline-variant pb-gutter-sm flex flex-col gap-gutter-xs">
            <span
              data-design-text-token="title-lg"
              className="font-title text-title-lg text-light-primary tracking-wide uppercase"
            >
              {t('final.brand')}
            </span>
            <span
              data-design-text-token="label-sm"
              className="font-label text-label-sm text-light-on-surface-variant"
            >
              {t('final.record')}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-gutter-sm">
            <div className="flex flex-col">
              <span
                data-design-text-token="label-sm"
                className="font-label text-label-sm text-light-on-surface-variant"
              >
                {t('final.date')}
              </span>
              <span
                data-design-text-token="label-md"
                className="font-label text-label-md text-light-on-surface tabular-nums"
              >
                {shortDate}
              </span>
            </div>
            <div className="flex flex-col items-end">
              <span
                data-design-text-token="label-sm"
                className="font-label text-label-sm text-light-on-surface-variant"
              >
                {t('final.busNo')}
              </span>
              <span
                data-design-text-token="mono-md"
                className="font-mono text-mono-md text-light-on-surface"
              >
                {trip.busNo}
              </span>
            </div>
            <div className="flex flex-col">
              <span
                data-design-text-token="label-sm"
                className="font-label text-label-sm text-light-on-surface-variant"
              >
                {t('final.driver')}
              </span>
              <span
                data-design-text-token="label-md"
                className="font-label text-label-md text-light-on-surface"
              >
                {trip.driverName}
              </span>
            </div>
            <div className="flex flex-col items-end">
              <span
                data-design-text-token="label-sm"
                className="font-label text-label-sm text-light-on-surface-variant"
              >
                {t('final.conductor')}
              </span>
              <span
                data-design-text-token="label-md"
                className="font-label text-label-md text-light-on-surface"
              >
                {trip.conductorName}
              </span>
            </div>
            <div className="flex flex-col">
              <span
                data-design-text-token="label-sm"
                className="font-label text-label-sm text-light-on-surface-variant"
              >
                {t('final.trips')}
              </span>
              <span
                data-design-text-token="label-md"
                className="font-label text-label-md text-light-on-surface tabular-nums"
              >
                {expenses.tripNo}
              </span>
            </div>
            <div className="flex flex-col items-end">
              <span
                data-design-text-token="label-sm"
                className="font-label text-label-sm text-light-on-surface-variant"
              >
                {t('final.bagMoney')}
              </span>
              <span
                data-design-text-token="label-md"
                className="font-label text-label-md text-light-on-surface-variant tabular-nums"
              >
                {fmtINR(bagMoneyValue)}
              </span>
            </div>
          </div>
        </article>

        <article
          data-component-id="card-action"
          data-component-type="card"
          data-component-variant="action"
          className="w-full rounded-md bg-light-surface-container-lowest border border-light-outline-variant p-gutter-lg flex flex-col gap-gutter-md"
        >
          <header className="flex items-center justify-between">
            <h2
              data-design-text-token="title-md"
              className="font-title text-title-md text-light-on-surface"
            >
              {t('final.ticketSales')}
            </h2>
            <span
              data-design-text-token="label-sm"
              className="font-label text-label-sm text-light-on-surface-variant tabular-nums"
            >
              {t('final.sold', { value: summary.totalSold })}
            </span>
          </header>

          <div className="grid grid-cols-4 gap-gutter-xs pb-gutter-xs border-b border-light-outline-variant">
            <span
              data-design-text-token="label-sm"
              className="font-label text-label-sm text-light-on-surface-variant"
            >
              {t('final.rate')}
            </span>
            <span
              data-design-text-token="label-sm"
              className="font-label text-label-sm text-light-on-surface-variant text-right"
            >
              {t('final.issued')}
            </span>
            <span
              data-design-text-token="label-sm"
              className="font-label text-label-sm text-light-on-surface-variant text-right"
            >
              {t('final.returned')}
            </span>
            <span
              data-design-text-token="label-sm"
              className="font-label text-label-sm text-light-on-surface-variant text-right"
            >
              {t('final.amount')}
            </span>
          </div>

          {visibleRates.map((r) => {
            const rc = rateCalc(r);
            return (
              <div
                key={r.id}
                className="grid grid-cols-4 gap-gutter-xs items-center"
              >
                <span
                  data-design-text-token="mono-md"
                  className="font-mono text-mono-md text-light-on-surface tabular-nums"
                >
                  ₹{r.price}
                </span>
                <span
                  data-design-text-token="mono-md"
                  className="font-mono text-mono-md text-light-on-surface-variant text-right tabular-nums"
                >
                  {rc.issued}
                </span>
                <span
                  data-design-text-token="mono-md"
                  className="font-mono text-mono-md text-light-on-surface-variant text-right tabular-nums"
                >
                  {rc.returned}
                </span>
                <span
                  data-design-text-token="mono-md"
                  className="font-mono text-mono-md text-light-on-surface text-right tabular-nums"
                >
                  {fmtINR(rc.amount)}
                </span>
              </div>
            );
          })}

          <footer className="pt-gutter-sm border-t border-light-outline-variant flex items-center justify-between">
            <span
              data-design-text-token="label-lg"
              className="font-label text-label-lg text-light-on-surface"
            >
              {t('final.totalSale')}
            </span>
            <span
              data-design-text-token="mono-lg"
              className="font-mono text-mono-lg text-success tabular-nums"
            >
              {fmtINR(summary.grandTotal)}
            </span>
          </footer>
        </article>

        <article
          data-component-id="card-action"
          data-component-type="card"
          data-component-variant="action"
          className="w-full rounded-md bg-light-surface-container-lowest border border-light-outline-variant p-gutter-lg flex flex-col gap-gutter-sm"
        >
          <header className="pb-gutter-xs border-b border-light-outline-variant">
            <h2
              data-design-text-token="title-md"
              className="font-title text-title-md text-light-on-surface"
            >
              {t('final.expensesStaff')}
            </h2>
          </header>

          {expenseRows.map(([label, amount]) => (
            <div key={label} className="flex items-center justify-between">
              <span
                data-design-text-token="body-md"
                className="font-body text-body-md text-light-on-surface-variant"
              >
                {label}
              </span>
              <span
                data-design-text-token="mono-md"
                className="font-mono text-mono-md text-light-on-surface tabular-nums"
              >
                {fmtINR(amount)}
              </span>
            </div>
          ))}

          <footer className="pt-gutter-sm border-t border-light-outline-variant flex items-center justify-between">
            <span
              data-design-text-token="label-lg"
              className="font-label text-label-lg text-light-on-surface"
            >
              {t('final.totalExpenses')}
            </span>
            <span
              data-design-text-token="mono-lg"
              className="font-mono text-mono-lg text-light-secondary tabular-nums"
            >
              {fmtINR(computedExp.totalExpenses)}
            </span>
          </footer>
        </article>

        <article
          data-component-id="card-filled"
          data-component-type="card"
          data-component-variant="filled"
          className="w-full rounded-md bg-success-container border border-light-outline-variant p-gutter-lg flex flex-col gap-gutter-sm"
        >
          <div className="flex items-center justify-between">
            <span
              data-design-text-token="label-md"
              className="font-label text-label-md text-on-success-container"
            >
              {t('final.saleMinusExpenses')}
            </span>
            <span
              data-design-text-token="label-md"
              className="font-label text-label-md text-on-success-container tabular-nums"
            >
              {fmtINR(summary.grandTotal)} − {fmtINR(computedExp.totalExpenses)}
            </span>
          </div>
          <div className="flex items-center justify-between pt-gutter-xs border-t border-light-outline-variant">
            <span
              data-design-text-token="title-lg"
              className="font-title text-title-lg text-on-success-container"
            >
              {t('final.cashInHand')}
            </span>
            <span
              data-design-text-token="display-lg-mobile"
              className="font-display text-display-lg-mobile text-on-success-container tabular-nums"
            >
              {fmtINR(computedExp.cashInHand)}
            </span>
          </div>
        </article>
      </main>

      <footer className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-md z-30 bg-light-surface-container-lowest border-t border-light-outline-variant px-page-margin py-gutter-md shadow-lg grid grid-cols-3 gap-gutter-sm">
        <button
          type="button"
          onClick={() => onNavigate('expenses')}
          data-component-id="button-tertiary"
          data-component-type="button"
          data-component-variant="tertiary"
          className="inline-flex items-center justify-center gap-gutter-xs min-h-[48px] px-gutter-sm rounded-md border border-light-outline-variant bg-light-surface-container-low text-light-on-surface font-label text-label-md"
        >
          <Icon name="edit" className="text-[18px]" />
          <span data-design-text-token="label-md">{t('common.edit')}</span>
        </button>

        <button
          data-component-id="button-secondary"
          data-component-type="button"
          data-component-variant="secondary"
          type="button"
          onClick={handleShare}
          className="inline-flex items-center justify-center gap-gutter-xs min-h-[48px] px-gutter-sm rounded-md border border-light-primary bg-light-surface-container-lowest text-light-primary font-label text-label-md"
        >
          <Icon name="share" className="text-[18px]" />
          <span data-design-text-token="label-md">
            {shareFeedback === 'downloaded'
              ? t('final.pdfDownloaded')
              : t('final.share')}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setConfirmReset(true)}
          data-component-id="button-primary"
          data-component-type="button"
          data-component-variant="primary"
          className="inline-flex items-center justify-center gap-gutter-xs min-h-[48px] px-gutter-sm rounded-md bg-light-primary text-light-on-primary font-label text-label-md hover:bg-light-primary-container transition-colors duration-state-change ease-state-change"
        >
          <Icon name="check_circle" className="text-[18px]" />
          <span data-design-text-token="label-md">{t('common.done')}</span>
        </button>
      </footer>

      <ConfirmModal
        open={confirmReset}
        title={t('final.confirmResetTitle')}
        body={t('final.confirmResetBody')}
        cancelLabel={t('common.cancel')}
        confirmLabel={t('final.confirmResetAction')}
        onCancel={() => setConfirmReset(false)}
        onConfirm={() => {
          setConfirmReset(false);
          onResetWaybill();
        }}
      />
    </>
  );
}
