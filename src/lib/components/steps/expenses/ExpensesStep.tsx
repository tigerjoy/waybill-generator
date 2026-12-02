import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  applyStaffPercent,
  computeClosingSummary,
  computeExpenses,
  isEmptyRate,
  rateCalc,
  sortRatesByPrice,
} from '../../../calculations.ts';
import { fmtINR, parseNum } from '../../../format.ts';
import { advanceInputFocus, isEnterKey } from '../../../keyboard.ts';
import type {
  ExpenseRoadKey,
  ExpensesInput,
  Rate,
  Step,
} from '../../../types.ts';
import StepHeader from '../../shell/StepHeader.tsx';
import Icon from '../../ui/Icon.tsx';
import StatusPill from '../../ui/StatusPill.tsx';

type ExpensesStepProps = {
  totalSale: number;
  rates: Rate[];
  expenses: ExpensesInput;
  onChangeExpenses: (next: ExpensesInput) => void;
  onNavigate: (step: Step) => void;
  onGenerateWaybill: () => void;
  onOpenMenu: () => void;
};

const ROAD_FIELDS: readonly ExpenseRoadKey[] = [
  'diesel',
  'pujo',
  'petty',
  'syndicate',
  'toll',
  'lateFine',
  'tyreWork',
  'mobil',
  'bata',
  'others',
];

/** Keep digits and the decimal point, and drop redundant leading zeros. */
function normalizePercent(raw: string): string {
  return raw.replace(/[^\d.]/g, '').replace(/^0+(?=\d)/, '');
}

type PercentInputProps = {
  value: number;
  ariaLabel: string;
  onChange: (pct: number) => void;
};

function PercentInput({ value, ariaLabel, onChange }: PercentInputProps) {
  const [focused, setFocused] = useState(false);
  const [draft, setDraft] = useState(`${value}%`);
  const inputRef = useRef<HTMLInputElement>(null);

  const displayed = focused ? draft : value === 0 ? '' : `${value}%`;

  // Select after the draft (without the '%') has been rendered.
  useEffect(() => {
    if (focused) inputRef.current?.select();
  }, [focused]);

  return (
    <input
      ref={inputRef}
      type="text"
      inputMode="numeric"
      enterKeyHint="next"
      value={displayed}
      placeholder="0"
      aria-label={ariaLabel}
      onFocus={() => {
        setFocused(true);
        setDraft(String(value));
      }}
      onBlur={() => {
        setFocused(false);
        const cleaned = normalizePercent(draft);
        setDraft(cleaned);
        onChange(parseNum(cleaned));
      }}
      onChange={(e) => {
        const cleaned = normalizePercent(e.target.value);
        setDraft(cleaned);
        onChange(parseNum(cleaned));
      }}
      className="w-16 min-h-[44px] px-gutter-sm rounded bg-light-surface-container-lowest border border-light-outline-variant font-mono text-mono-md text-center text-light-on-surface tabular-nums focus:border-light-primary focus:ring-2 focus:ring-light-primary/20 focus:outline-none"
    />
  );
}

export default function ExpensesStep({
  totalSale,
  rates,
  expenses,
  onChangeExpenses,
  onNavigate,
  onGenerateWaybill,
  onOpenMenu,
}: ExpensesStepProps) {
  const { t } = useTranslation();
  const mainRef = useRef<HTMLElement>(null);
  const computed = computeExpenses(totalSale, expenses);
  const validRates = sortRatesByPrice(rates.filter((r) => !isEmptyRate(r)));
  const summary = computeClosingSummary(validRates);
  const visibleRates = validRates;

  const stepTripBy = (delta: number) => {
    const val = parseFloat(expenses.tripNo) || 0;
    const next = Math.max(0, Math.round((val + delta) * 2) / 2);
    onChangeExpenses({ ...expenses, tripNo: String(next) });
  };

  return (
    <>
      <StepHeader
        title={t('expenses.title')}
        currentStep="expenses"
        onNavigate={onNavigate}
        onOpenMenu={onOpenMenu}
      >
        <div className="rounded bg-success-container px-gutter-md py-gutter-sm flex items-center justify-between gap-gutter-sm">
          <span
            data-design-text-token="label-md"
            className="font-label text-label-md text-on-success-container"
          >
            {t('expenses.totalSale')}
          </span>
          <span
            data-design-text-token="mono-md"
            className="font-mono text-mono-md text-on-success-container tabular-nums"
          >
            {fmtINR(totalSale)}
          </span>
        </div>
      </StepHeader>

      <main
        ref={mainRef}
        onKeyDown={(e) => {
          if (e.target instanceof HTMLInputElement && isEnterKey(e)) {
            e.preventDefault();
            advanceInputFocus(e.target, mainRef.current);
          }
        }}
        className="flex-1 px-page-margin py-gutter-lg flex flex-col gap-gutter-lg pb-36"
      >
        <article
          data-component-id="card-action"
          data-component-type="card"
          data-component-variant="action"
          className="w-full rounded-md bg-light-surface-container-lowest border border-light-outline-variant p-gutter-lg flex flex-col gap-gutter-md"
        >
          <header className="flex items-center justify-between gap-gutter-sm">
            <h2
              data-design-text-token="title-lg"
              className="font-title text-title-lg text-light-on-surface"
            >
              {t('expenses.tripNo')}
            </h2>
            <span
              data-design-text-token="label-sm"
              className="font-label text-label-sm text-light-on-surface-variant"
            >
              {t('expenses.steps')}
            </span>
          </header>

          <div className="flex items-center gap-gutter-sm">
            <button
              type="button"
              id="trip-dec"
              aria-label={t('expenses.decreaseTrip')}
              onClick={() => stepTripBy(-0.5)}
              className="min-h-[48px] px-gutter-md rounded-md border border-light-outline-variant bg-light-surface-container-low font-mono text-mono-md text-light-on-surface hover:bg-light-surface-container transition-colors duration-state-change ease-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary"
            >
              <span data-design-text-token="mono-md">−0.5</span>
            </button>

            <label
              data-component-id="input-field-text"
              data-component-type="input-field"
              data-component-variant="text"
              className="flex-1"
            >
              <span className="sr-only">{t('expenses.tripNumberAria')}</span>
              <input
                id="trip-input"
                type="number"
                step="0.5"
                min="0"
                inputMode="decimal"
                enterKeyHint="next"
                value={expenses.tripNo}
                placeholder="0.0"
                onChange={(e) =>
                  onChangeExpenses({ ...expenses, tripNo: e.target.value })
                }
                className="w-full min-h-[48px] px-gutter-md py-gutter-sm rounded bg-light-surface-container-lowest border border-light-outline-variant font-mono text-mono-lg text-center text-light-on-surface tabular-nums placeholder:text-light-outline focus:border-light-primary focus:ring-2 focus:ring-light-primary/20 focus:outline-none"
              />
            </label>

            <button
              type="button"
              id="trip-inc"
              aria-label={t('expenses.increaseTrip')}
              onClick={() => stepTripBy(0.5)}
              className="min-h-[48px] px-gutter-md rounded-md border border-light-primary bg-light-surface-container-lowest font-mono text-mono-md text-light-primary hover:bg-light-surface-container-low transition-colors duration-state-change ease-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary"
            >
              <span data-design-text-token="mono-md">+0.5</span>
            </button>
          </div>

          <span
            data-design-text-token="label-sm"
            className="font-label text-label-sm text-light-on-surface-variant"
          >
            {t('expenses.tripHint')}
          </span>
        </article>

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
                {t('closing.grandTotal', { sold: summary.totalSold })}
              </span>
              <span
                data-design-text-token="display-lg-mobile"
                className="font-display text-display-lg-mobile text-success tabular-nums"
              >
                {fmtINR(totalSale)}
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
          <header className="flex items-center justify-between gap-gutter-sm">
            <h2
              data-design-text-token="title-lg"
              className="font-title text-title-lg text-light-on-surface"
            >
              {t('expenses.staffPay')}
            </h2>
            <span
              data-design-text-token="label-sm"
              className="font-label text-label-sm px-gutter-sm py-gutter-xs rounded-full bg-light-surface-container text-light-on-surface-variant"
            >
              {t('expenses.autoCalculated')}
            </span>
          </header>

          <div className="rounded bg-light-surface-container-low border border-light-outline-variant p-gutter-md flex items-center justify-between gap-gutter-md">
            <div className="flex flex-col gap-gutter-xs">
              <span
                data-design-text-token="label-lg"
                className="font-label text-label-lg text-light-on-surface"
              >
                {t('expenses.driverPay')}
              </span>
              <span
                data-design-text-token="label-sm"
                className="font-label text-label-sm text-light-on-surface-variant tabular-nums"
              >
                {t('expenses.percentOf', {
                  percent: expenses.driverPct,
                  amount: fmtINR(totalSale),
                })}
              </span>
            </div>
            <div className="flex items-center gap-gutter-sm">
              <PercentInput
                value={expenses.driverPct}
                ariaLabel={t('expenses.driverPayAria')}
                onChange={(pct) =>
                  onChangeExpenses({
                    ...expenses,
                    ...applyStaffPercent(expenses, 'driverPct', pct),
                  })
                }
              />
              <span
                data-design-text-token="mono-md"
                className="font-mono text-mono-md text-light-primary tabular-nums min-w-[64px] text-right"
              >
                {fmtINR(computed.driverPay)}
              </span>
            </div>
          </div>

          <div className="rounded bg-light-surface-container-low border border-light-outline-variant p-gutter-md flex items-center justify-between gap-gutter-md">
            <div className="flex flex-col gap-gutter-xs">
              <span
                data-design-text-token="label-lg"
                className="font-label text-label-lg text-light-on-surface"
              >
                {t('expenses.conductorPay')}
              </span>
              <span
                data-design-text-token="label-sm"
                className="font-label text-label-sm text-light-on-surface-variant tabular-nums"
              >
                {t('expenses.percentOf', {
                  percent: expenses.conductorPct,
                  amount: fmtINR(totalSale),
                })}
              </span>
            </div>
            <div className="flex items-center gap-gutter-sm">
              <PercentInput
                value={expenses.conductorPct}
                ariaLabel={t('expenses.conductorPayAria')}
                onChange={(pct) =>
                  onChangeExpenses({
                    ...expenses,
                    ...applyStaffPercent(expenses, 'conductorPct', pct),
                  })
                }
              />
              <span
                data-design-text-token="mono-md"
                className="font-mono text-mono-md text-light-primary tabular-nums min-w-[64px] text-right"
              >
                {fmtINR(computed.conductorPay)}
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
          <header className="flex items-center justify-between gap-gutter-sm">
            <h2
              data-design-text-token="title-lg"
              className="font-title text-title-lg text-light-on-surface"
            >
              {t('expenses.fuelRoad')}
            </h2>
            <span
              data-design-text-token="label-sm"
              className="font-label text-label-sm text-light-on-surface-variant"
            >
              {t('expenses.blankZero')}
            </span>
          </header>

          <div className="grid grid-cols-2 gap-gutter-md">
            {ROAD_FIELDS.map((key, idx) => {
              const val = expenses[key];
              const isLast = idx === ROAD_FIELDS.length - 1;
              return (
                <label key={key} className="flex flex-col gap-gutter-xs">
                  <span
                    data-design-text-token="label-sm"
                    className="font-label text-label-sm text-light-on-surface-variant"
                  >
                    {t(`expenses.${key}`)}
                  </span>
                  <input
                    type="text"
                    inputMode="numeric"
                    enterKeyHint={isLast ? 'done' : 'next'}
                    value={val === 0 ? '' : String(val)}
                    placeholder="0"
                    onFocus={(e) => e.currentTarget.select()}
                    onChange={(e) =>
                      onChangeExpenses({
                        ...expenses,
                        [key]: parseNum(e.target.value),
                      })
                    }
                    className="w-full min-h-[48px] px-gutter-md rounded bg-light-surface-container-lowest border border-light-outline-variant font-mono text-mono-md text-light-on-surface tabular-nums placeholder:text-light-outline focus:border-light-primary focus:ring-2 focus:ring-light-primary/20 focus:outline-none"
                  />
                </label>
              );
            })}
          </div>
        </article>
      </main>

      <footer className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-md z-30 bg-light-surface-container-lowest border-t border-light-outline-variant px-page-margin py-gutter-md shadow-lg flex flex-col gap-gutter-sm">
        <div className="flex items-center justify-between gap-gutter-md">
          <div className="flex flex-col">
            <span
              data-design-text-token="label-sm"
              className="font-label text-label-sm text-light-on-surface-variant"
            >
              {t('expenses.totalExpenses')}
            </span>
            <span
              data-design-text-token="mono-md"
              className="font-mono text-mono-md text-light-secondary tabular-nums"
            >
              {fmtINR(computed.totalExpenses)}
            </span>
          </div>
          <div className="flex flex-col items-end">
            <span
              data-design-text-token="label-sm"
              className="font-label text-label-sm text-light-on-surface-variant"
            >
              {t('expenses.cashInHand')}
            </span>
            <span
              data-design-text-token="mono-lg"
              className="font-mono text-mono-lg text-success tabular-nums"
            >
              {fmtINR(computed.cashInHand)}
            </span>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-gutter-sm">
          <button
            type="button"
            onClick={() => onNavigate('closing')}
            data-component-id="button-tertiary"
            data-component-type="button"
            data-component-variant="tertiary"
            className="col-span-1 inline-flex items-center justify-center gap-gutter-xs min-h-[48px] px-gutter-md rounded-md border border-light-outline-variant bg-light-surface-container-low text-light-on-surface font-label text-label-lg"
          >
            <span data-design-text-token="label-lg">{t('common.back')}</span>
          </button>
          <button
            type="button"
            onClick={onGenerateWaybill}
            data-component-id="button-primary"
            data-component-type="button"
            data-component-variant="primary"
            className="col-span-2 inline-flex items-center justify-center gap-gutter-sm min-h-[48px] px-gutter-lg rounded-md bg-light-primary text-light-on-primary font-label text-label-lg hover:bg-light-primary-container transition-colors duration-state-change ease-state-change"
          >
            <span data-design-text-token="label-lg">{t('expenses.generate')}</span>
            <Icon name="receipt_long" className="text-[20px]" />
          </button>
        </div>
      </footer>
    </>
  );
}
