import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  hasExceededReturns,
  isEmptyRate,
  rateCalc,
  sortRatesByPrice,
} from '../../../calculations.ts';
import { fmtINR } from '../../../format.ts';
import type { Rate, Step } from '../../../types.ts';
import type { UiMode } from '../../../uiMode.ts';
import DateRow from '../../shell/DateRow.tsx';
import RateSummaryPills, {
  useRateCardScroll,
} from '../../shell/RateSummaryPills.tsx';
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
  onOpenMenu: () => void;
};

export default function ClosingStep({
  dateDisplay,
  rates,
  uiMode,
  onChangeRates,
  onNavigate,
  onOpenMenu,
}: ClosingStepProps) {
  const { t } = useTranslation();
  // Display order is always cheapest-first; storage order stays newest-first.
  const visibleRates = sortRatesByPrice(rates.filter((r) => !isEmptyRate(r)));
  const [activeId, setActiveId] = useState<string | null>(
    visibleRates[0]?.id ?? null,
  );
  const anyExceeded = hasExceededReturns(visibleRates);
  const { registerCard, requestScrollTo } = useRateCardScroll(activeId);

  const updateRate = (rateId: string, updater: (r: Rate) => Rate) => {
    onChangeRates(rates.map((r) => (r.id === rateId ? updater(r) : r)));
  };

  return (
    <>
      <StepHeader
        title={t('closing.title')}
        currentStep="closing"
        onNavigate={onNavigate}
        onOpenMenu={onOpenMenu}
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
          compact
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

        {uiMode === 'present' && (
          <RateSummaryPills
            items={visibleRates.map((rate) => {
              const rc = rateCalc(rate);
              return {
                id: rate.id,
                price: rate.price,
                count: rc.sold,
                isError: rc.exceeded,
              };
            })}
            activeId={activeId}
            ariaLabel={t('closing.ticketSummary')}
            onSelect={(id) => {
              setActiveId(id);
              requestScrollTo(id);
            }}
          />
        )}
      </StepHeader>

      <main
        id="panel-evening"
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
            {visibleRates.map((rate) => {
              const rc = rateCalc(rate);

              if (rate.id !== activeId) {
                return (
                  <button
                    key={rate.id}
                    type="button"
                    onClick={() => setActiveId(rate.id)}
                    className={`w-full text-left rounded-md bg-light-surface-container-lowest border px-gutter-lg py-gutter-md flex items-center justify-between gap-gutter-sm hover:bg-light-surface-container-low transition-colors duration-state-change ease-state-change ${
                      rc.exceeded
                        ? 'border-light-error'
                        : 'border-light-outline-variant'
                    }`}
                  >
                    <div className="flex items-center gap-gutter-md">
                      <span
                        data-design-text-token="mono-md"
                        className={`font-mono text-mono-md tabular-nums font-bold ${
                          rc.exceeded ? 'text-light-error' : 'text-light-primary'
                        }`}
                      >
                        ₹{rate.price}
                      </span>
                      <span
                        data-design-text-token="body-md"
                        className={`font-body text-body-md tabular-nums ${
                          rc.exceeded
                            ? 'text-light-error'
                            : 'text-light-on-surface-variant'
                        }`}
                      >
                        {rc.exceeded
                          ? t('closing.exceeded', {
                              raw: rc.rawReturned,
                              issued: rc.issued,
                            })
                          : t('closing.sold', { value: rc.sold })}
                      </span>
                    </div>
                    <div className="flex items-center gap-gutter-sm shrink-0">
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
                  ref={registerCard(rate.id)}
                  data-component-id="card-action"
                  data-component-type="card"
                  data-component-variant="action"
                  className={`w-full rounded-md bg-light-surface-container-lowest border p-gutter-xl flex flex-col gap-gutter-lg shadow-sm ${
                    rc.exceeded ? 'border-light-error' : 'border-light-primary'
                  }`}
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

                  <div className="pt-gutter-md border-t border-light-outline-variant">
                    <button
                      type="button"
                      onClick={() => setActiveId(null)}
                      className="w-full inline-flex items-center justify-center gap-gutter-sm min-h-[44px] px-gutter-lg py-gutter-sm rounded-md bg-light-primary text-light-on-primary font-label text-label-lg hover:bg-light-primary-container transition-colors duration-state-change ease-state-change"
                    >
                      <Icon name="check" className="text-[20px]" />
                      <span data-design-text-token="label-lg">
                        {t('common.save')}
                      </span>
                    </button>
                  </div>
                </article>
              );
            })}
          </>
        )}
      </main>

      <footer className="sticky bottom-0 w-full z-30 bg-light-surface-container-lowest border-t border-light-outline-variant px-page-margin py-gutter-md shadow-lg flex flex-col gap-gutter-sm">
        {anyExceeded && (
          <p role="alert" className="font-label text-label-sm text-light-error">
            {t('validation.exceededBody')}
          </p>
        )}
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
            disabled={anyExceeded}
            onClick={() => onNavigate('expenses')}
            data-component-id="button-primary"
            data-component-type="button"
            data-component-variant="primary"
            className={`col-span-2 inline-flex items-center justify-center gap-gutter-sm min-h-[48px] px-gutter-lg py-gutter-md rounded-md bg-light-primary text-light-on-primary font-label text-label-lg transition-colors duration-state-change ease-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary focus-visible:ring-offset-2 ${
              anyExceeded
                ? 'opacity-50 cursor-not-allowed'
                : 'hover:bg-light-primary-container active:scale-[0.99]'
            }`}
          >
            <Icon name="check_circle" className="text-[20px]" />
            <span data-design-text-token="label-lg">{t('closing.submit')}</span>
          </button>
        </div>
      </footer>
    </>
  );
}
