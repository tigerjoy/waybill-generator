import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  computeClosingSummary,
  isEmptyRate,
  rateCalc,
  sortRatesByPrice,
} from '../../../calculations.ts';
import { fmtINR } from '../../../format.ts';
import type { Rate, Step } from '../../../types.ts';
import type { UiMode } from '../../../uiMode.ts';
import DateRow from '../../shell/DateRow.tsx';
import StageTabs from '../../shell/StageTabs.tsx';
import StepHeader from '../../shell/StepHeader.tsx';
import Icon from '../../ui/Icon.tsx';
import StatusPill from '../../ui/StatusPill.tsx';
import ClosingTabularView from './ClosingTabularView.tsx';
import RateReturnedEditor from './RateReturnedEditor.tsx';

type ClosingStepProps = {
  dateDisplay: string;
  rates: Rate[];
  uiMode: UiMode;
  onChangeRates: (next: Rate[]) => void;
  onNavigate: (step: Step) => void;
};

export default function ClosingStep({
  dateDisplay,
  rates,
  uiMode,
  onChangeRates,
  onNavigate,
}: ClosingStepProps) {
  const { t } = useTranslation();
  // Display order is always cheapest-first; storage order stays newest-first.
  const visibleRates = sortRatesByPrice(rates.filter((r) => !isEmptyRate(r)));
  const [activeId, setActiveId] = useState<string | null>(
    visibleRates[0]?.id ?? null,
  );

  const summary = computeClosingSummary(visibleRates);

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

        {uiMode === 'tabular' ? (
          <ClosingTabularView rates={rates} onChangeRates={onChangeRates} />
        ) : (
          <>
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

                  <RateReturnedEditor
                    rate={rate}
                    onChange={(updater) => updateRate(rate.id, updater)}
                  />
                </article>
              );
            })}
          </>
        )}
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
