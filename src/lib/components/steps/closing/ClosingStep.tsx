import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  chhitItemCount,
  computeClosingSummary,
  rateCalc,
  sortRatesByPrice,
} from '../../../calculations.ts';
import { fmtINR } from '../../../format.ts';
import type { Rate, Step } from '../../../types.ts';
import DateRow from '../../shell/DateRow.tsx';
import StageTabs from '../../shell/StageTabs.tsx';
import StepHeader from '../../shell/StepHeader.tsx';
import Icon from '../../ui/Icon.tsx';
import StatusPill from '../../ui/StatusPill.tsx';

type ClosingStepProps = {
  dateDisplay: string;
  rates: Rate[];
  onChangeRates: (next: Rate[]) => void;
  onNavigate: (step: Step) => void;
};

export default function ClosingStep({
  dateDisplay,
  rates,
  onChangeRates,
  onNavigate,
}: ClosingStepProps) {
  const { t } = useTranslation();
  // Display order is always cheapest-first; storage order stays newest-first.
  const visibleRates = sortRatesByPrice(rates);
  const [activeId, setActiveId] = useState<string | null>(
    visibleRates[0]?.id ?? null,
  );

  const summary = computeClosingSummary(rates);

  const updateRate = (rateId: string, updater: (r: Rate) => Rate) => {
    onChangeRates(rates.map((r) => (r.id === rateId ? updater(r) : r)));
  };

  return (
    <>
      <StepHeader
        title={t('closing.title')}
        currentStep="closing"
        onNavigate={onNavigate}
        badges={
          <StatusPill
            variant="secondary"
            icon={<Icon name="receipt_long" className="text-[16px]" />}
          >
            {t('shell.closing')}
          </StatusPill>
        }
      >
        <DateRow
          dateDisplay={dateDisplay}
          trailing={
            <StatusPill
              variant="success"
              icon={<Icon name="lock" className="text-[14px]" />}
            >
              {t('shell.openingSaved')}
            </StatusPill>
          }
        />
        <StageTabs
          active="closing"
          onSelect={(stage) => {
            if (stage === 'opening') onNavigate('opening');
          }}
        />
      </StepHeader>

      <main
        id="panel-evening"
        role="tabpanel"
        aria-labelledby="tab-evening"
        className="flex-1 px-page-margin py-gutter-lg flex flex-col gap-gutter-md pb-8"
      >
        <div className="rounded-md bg-light-surface-container-low border border-light-outline-variant px-gutter-md py-gutter-sm flex items-start gap-gutter-sm">
          <Icon
            name="info"
            className="text-light-secondary text-[20px] shrink-0"
          />
          <p
            data-design-text-token="body-md"
            className="font-body text-body-md text-light-on-surface-variant text-pretty"
          >
            {t('closing.info')}
          </p>
        </div>

        <article
          id="evening-summary-card"
          data-component-id="card-elevated"
          data-component-type="card"
          data-component-variant="elevated"
          className="w-full rounded-md bg-light-surface-container-lowest border border-light-outline-variant p-gutter-lg flex flex-col gap-gutter-md shadow-sm"
        >
          <header className="flex items-center justify-between gap-gutter-sm">
            <h2
              data-design-text-token="title-lg"
              className="font-title text-title-lg text-light-on-surface"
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

            <div className="pt-gutter-sm border-t border-light-outline-variant flex items-center justify-between">
              <span
                data-design-text-token="title-md"
                className="font-title text-title-md text-light-on-surface"
              >
                {t('closing.grandTotalCollection')}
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

        {visibleRates.map((rate) => {
          const rc = rateCalc(rate);

          if (rate.id !== activeId) {
            return (
              <button
                key={rate.id}
                type="button"
                onClick={() => setActiveId(rate.id)}
                className="w-full text-left rounded-md bg-light-surface-container-lowest border border-light-outline-variant px-gutter-lg py-gutter-md flex items-center justify-between gap-gutter-sm hover:bg-light-surface-container-low transition-colors duration-state-change ease-state-change"
              >
                <div className="flex items-center gap-gutter-md">
                  <span
                    data-design-text-token="mono-md"
                    className="font-mono text-mono-md text-light-primary tabular-nums font-bold"
                  >
                    ₹{rate.price}
                  </span>
                  <span
                    data-design-text-token="body-md"
                    className="font-body text-body-md text-light-on-surface-variant tabular-nums"
                  >
                    {t('closing.sold', { value: rc.sold })}
                  </span>
                </div>
                <div className="flex items-center gap-gutter-sm">
                  <span
                    data-design-text-token="label-md"
                    className="font-label text-label-md text-on-success-container tabular-nums"
                  >
                    {fmtINR(rc.amount)}
                  </span>
                  <Icon
                    name="expand_more"
                    className="text-light-outline text-[20px]"
                  />
                </div>
              </button>
            );
          }

          const decDisabled = rc.retFull <= 0;
          const incDisabled = rc.retFull >= rc.fullIssuedCount;

          return (
            <article
              key={rate.id}
              data-component-id="card-action"
              data-component-type="card"
              data-component-variant="action"
              className="w-full rounded-md bg-light-surface-container-lowest border border-light-primary p-gutter-xl flex flex-col gap-gutter-lg shadow-sm"
            >
              <header className="flex items-center justify-between gap-gutter-sm">
                <div className="flex items-center gap-gutter-sm min-w-0">
                  <h2
                    data-design-text-token="title-lg"
                    className="font-title text-title-lg text-light-on-surface whitespace-nowrap"
                  >
                    {t('opening.rateTitle', { price: rate.price })}
                  </h2>
                  <span
                    data-design-text-token="label-md"
                    className="font-label text-label-md text-on-success-container bg-success-container px-gutter-sm py-gutter-xs rounded-full tabular-nums whitespace-nowrap shrink-0"
                  >
                    {fmtINR(rc.amount)}
                  </span>
                </div>
                <button
                  data-component-id="button-icon-toggle"
                  data-component-type="button"
                  data-component-variant="icon"
                  type="button"
                  aria-expanded={true}
                  aria-label={t('closing.collapseRate', { price: rate.price })}
                  onClick={() => setActiveId(null)}
                  className="inline-flex items-center justify-center w-10 h-10 rounded-full text-light-primary hover:bg-light-surface-container transition-colors duration-state-change ease-state-change"
                >
                  <Icon name="expand_less" className="text-[22px]" />
                </button>
              </header>

              <div className="flex flex-col gap-gutter-lg">
                <div className="grid grid-cols-3 gap-gutter-sm rounded bg-light-surface-container-low border border-light-outline-variant px-gutter-md py-gutter-sm">
                  <div className="flex flex-col">
                    <span
                      data-design-text-token="label-sm"
                      className="font-label text-label-sm text-light-on-surface-variant"
                    >
                      {t('closing.issued')}
                    </span>
                    <span
                      data-design-text-token="mono-md"
                      className="font-mono text-mono-md text-light-on-surface tabular-nums"
                    >
                      {rc.issued}
                    </span>
                  </div>
                  <div className="flex flex-col items-center">
                    <span
                      data-design-text-token="label-sm"
                      className="font-label text-label-sm text-light-on-surface-variant"
                    >
                      {t('closing.returned')}
                    </span>
                    <span
                      data-design-text-token="mono-md"
                      className="font-mono text-mono-md text-light-on-surface tabular-nums"
                    >
                      {rc.returned}
                    </span>
                  </div>
                  <div className="flex flex-col items-end">
                    <span
                      data-design-text-token="label-sm"
                      className="font-label text-label-sm text-light-on-surface-variant"
                    >
                      {t('closing.soldLabel')}
                    </span>
                    <span
                      data-design-text-token="mono-md"
                      className="font-mono text-mono-md text-on-success-container font-bold tabular-nums"
                    >
                      {rc.sold}
                    </span>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-gutter-sm">
                  <div className="flex flex-col gap-0.5">
                    <span
                      data-design-text-token="label-lg"
                      className="font-label text-label-lg text-light-on-surface"
                    >
                      {t('closing.fullReturned')}
                    </span>
                    <span
                      data-design-text-token="label-sm"
                      className="font-label text-label-sm text-light-on-surface-variant tabular-nums"
                    >
                      {t('closing.issuedPerBundle', {
                        value: rc.fullIssuedCount,
                        per: rc.perBundle,
                      })}
                    </span>
                  </div>
                  <div className="inline-flex items-center rounded border border-light-outline-variant bg-light-surface-container-low shrink-0">
                    <button
                      type="button"
                      disabled={decDisabled}
                      aria-label={t('closing.decreaseFullReturned')}
                      onClick={() =>
                        updateRate(rate.id, (r) => ({
                          ...r,
                          returnedFullCount: Math.max(0, rc.retFull - 1),
                        }))
                      }
                      className={`w-10 h-10 inline-flex items-center justify-center transition-colors ${
                        decDisabled
                          ? 'text-light-outline cursor-not-allowed'
                          : 'text-light-on-surface hover:bg-light-surface-container'
                      }`}
                    >
                      <Icon name="remove" className="text-[20px]" />
                    </button>
                    <span className="w-9 text-center font-mono text-mono-md text-light-on-surface tabular-nums font-bold">
                      {rc.retFull}
                    </span>
                    <button
                      type="button"
                      disabled={incDisabled}
                      aria-label={t('closing.increaseFullReturned')}
                      onClick={() =>
                        updateRate(rate.id, (r) => ({
                          ...r,
                          returnedFullCount: Math.min(
                            rc.fullIssuedCount,
                            rc.retFull + 1,
                          ),
                        }))
                      }
                      className={`w-10 h-10 inline-flex items-center justify-center transition-colors ${
                        incDisabled
                          ? 'text-light-outline cursor-not-allowed'
                          : 'text-light-primary hover:bg-light-surface-container'
                      }`}
                    >
                      <Icon name="add" className="text-[20px]" />
                    </button>
                  </div>
                </div>

                <div className="flex flex-col gap-gutter-sm pt-gutter-sm border-t border-light-outline-variant">
                  <span
                    data-design-text-token="label-lg"
                    className="font-label text-label-lg text-light-on-surface"
                  >
                    {t('closing.chhitReturned')}
                  </span>

                  {rate.returnedChhits.map((c, cIdx) => {
                    const cCount = chhitItemCount(c);
                    return (
                      <div
                        key={cIdx}
                        className="rounded bg-light-surface-container-low border border-light-outline-variant p-gutter-md flex flex-col gap-gutter-sm"
                      >
                        <div className="flex items-center justify-between gap-gutter-sm">
                          <span
                            data-design-text-token="label-lg"
                            className="font-label text-label-lg text-light-on-surface"
                          >
                            {t('closing.returnedChhit', { index: cIdx + 1 })}
                          </span>
                          <div className="flex items-center gap-gutter-xs">
                            <span
                              data-design-text-token="label-md"
                              className="font-label text-label-md text-light-primary tabular-nums"
                            >
                              {t('opening.tickets', { value: cCount })}
                            </span>
                            <button
                              type="button"
                              aria-label={t('closing.removeReturnedChhit', { index: cIdx + 1 })}
                              onClick={() =>
                                updateRate(rate.id, (r) => ({
                                  ...r,
                                  returnedChhits: r.returnedChhits.filter(
                                    (_, idx) => idx !== cIdx,
                                  ),
                                }))
                              }
                              className="inline-flex items-center justify-center w-7 h-7 rounded-full text-light-on-surface-variant hover:bg-light-error-container hover:text-light-error transition-colors duration-state-change ease-state-change"
                            >
                              <Icon name="close" className="text-[18px]" />
                            </button>
                          </div>
                        </div>

                        <div className="grid grid-cols-2 gap-gutter-md">
                          <label className="flex flex-col gap-gutter-xs">
                            <span
                              data-design-text-token="label-sm"
                              className="font-label text-label-sm text-light-on-surface-variant"
                            >
                              {t('closing.firstReturned')}
                            </span>
                            <input
                              type="text"
                              inputMode="numeric"
                              value={c.first === '' ? '' : c.first}
                              placeholder={t('opening.enterNo')}
                              onChange={(e) => {
                                const raw = e.target.value.replace(/[^\d]/g, '');
                                const nextVal: number | '' = raw
                                  ? parseInt(raw, 10)
                                  : '';
                                updateRate(rate.id, (r) => ({
                                  ...r,
                                  returnedChhits: r.returnedChhits.map(
                                    (item, idx) =>
                                      idx === cIdx
                                        ? { ...item, first: nextVal }
                                        : item,
                                  ),
                                }));
                              }}
                              className="w-full min-h-[48px] px-gutter-md py-gutter-sm rounded bg-light-surface-container-lowest border border-light-outline-variant font-mono text-mono-md text-light-on-surface tabular-nums placeholder:text-light-outline focus:border-light-primary focus:ring-2 focus:ring-light-primary/20 focus:outline-none"
                            />
                          </label>

                          <label className="flex flex-col gap-gutter-xs">
                            <span
                              data-design-text-token="label-sm"
                              className="font-label text-label-sm text-light-on-surface-variant"
                            >
                              {t('closing.lastReturned')}
                            </span>
                            <input
                              type="text"
                              inputMode="numeric"
                              value={c.last === '' ? '' : c.last}
                              placeholder={t('opening.enterNo')}
                              onChange={(e) => {
                                const raw = e.target.value.replace(/[^\d]/g, '');
                                const nextVal: number | '' = raw
                                  ? parseInt(raw, 10)
                                  : '';
                                updateRate(rate.id, (r) => ({
                                  ...r,
                                  returnedChhits: r.returnedChhits.map(
                                    (item, idx) =>
                                      idx === cIdx
                                        ? { ...item, last: nextVal }
                                        : item,
                                  ),
                                }));
                              }}
                              className="w-full min-h-[48px] px-gutter-md py-gutter-sm rounded bg-light-surface-container-lowest border border-light-outline-variant font-mono text-mono-md text-light-on-surface tabular-nums placeholder:text-light-outline focus:border-light-primary focus:ring-2 focus:ring-light-primary/20 focus:outline-none"
                            />
                          </label>
                        </div>
                      </div>
                    );
                  })}

                  <button
                    data-component-id="button-with-icon"
                    data-component-type="button"
                    data-component-variant="with-icon"
                    type="button"
                    onClick={() =>
                      updateRate(rate.id, (r) => ({
                        ...r,
                        returnedChhits: [
                          ...r.returnedChhits,
                          { first: '', last: '' },
                        ],
                      }))
                    }
                    className="w-full inline-flex items-center justify-center gap-gutter-sm min-h-[44px] px-gutter-lg py-gutter-sm rounded border border-dashed border-light-outline-variant bg-light-surface-container-low text-light-primary font-label text-label-lg hover:bg-light-surface-container transition-colors"
                  >
                    <Icon name="add" className="text-[20px]" />
                    <span data-design-text-token="label-lg">
                      {t('closing.addReturnedChhit')}
                    </span>
                  </button>
                </div>

                {rc.exceeded && (
                  <div
                    role="alert"
                    className="flex items-center gap-gutter-sm rounded bg-light-error-container border border-light-error/30 px-gutter-md py-gutter-sm text-light-on-error-container"
                  >
                    <Icon name="warning" className="text-[18px] shrink-0" />
                    <span
                      data-design-text-token="label-sm"
                      className="font-label text-label-sm"
                    >
                      {t('closing.exceeded', {
                        raw: rc.rawReturned,
                        issued: rc.issued,
                      })}
                    </span>
                  </div>
                )}

                <footer className="pt-gutter-xs border-t border-light-outline-variant flex items-center justify-between gap-gutter-sm">
                  <span
                    data-design-text-token="label-md"
                    className="font-label text-label-md text-light-on-surface-variant"
                  >
                    {t('closing.rateTotal', { sold: rc.sold, price: rate.price })}
                  </span>
                  <span
                    data-design-text-token="mono-lg"
                    className="font-mono text-mono-lg text-success tabular-nums"
                  >
                    {fmtINR(rc.amount)}
                  </span>
                </footer>
              </div>
            </article>
          );
        })}
      </main>

      <footer className="sticky bottom-0 w-full z-30 bg-light-surface-container-lowest border-t border-light-outline-variant px-page-margin py-gutter-md shadow-lg flex flex-col gap-gutter-sm">
        <div className="flex items-center justify-between gap-gutter-md">
          <span
            id="evening-footer-label"
            data-design-text-token="label-md"
            className="font-label text-label-md text-light-on-surface-variant"
          >
            {t('closing.grandTotal', { sold: summary.totalSold })}
          </span>
          <span
            id="evening-footer-amount"
            data-design-text-token="mono-lg"
            className="font-mono text-mono-lg text-success tabular-nums"
          >
            {fmtINR(summary.grandTotal)}
          </span>
        </div>
        <div className="grid grid-cols-3 gap-gutter-sm">
          <button
            type="button"
            onClick={() => onNavigate('opening')}
            data-component-id="button-tertiary"
            data-component-type="button"
            data-component-variant="tertiary"
            className="col-span-1 inline-flex items-center justify-center gap-gutter-xs min-h-[48px] px-gutter-md rounded-md border border-light-outline-variant bg-light-surface-container-low text-light-on-surface font-label text-label-lg"
          >
            <span data-design-text-token="label-lg">{t('common.back')}</span>
          </button>
          <button
            id="btn-submit-closing"
            type="button"
            onClick={() => onNavigate('expenses')}
            data-component-id="button-primary"
            data-component-type="button"
            data-component-variant="primary"
            className="col-span-2 inline-flex items-center justify-center gap-gutter-sm min-h-[48px] px-gutter-lg py-gutter-md rounded-md bg-light-primary text-light-on-primary font-label text-label-lg hover:bg-light-primary-container active:scale-[0.99] transition-colors duration-state-change ease-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary focus-visible:ring-offset-2"
          >
            <Icon name="check_circle" className="text-[20px]" />
            <span data-design-text-token="label-lg">{t('closing.submit')}</span>
          </button>
        </div>
      </footer>
    </>
  );
}
