import { useState } from 'react';
import { computeExpenses } from '../../../calculations.ts';
import { fmtINR, parseNum } from '../../../format.ts';
import type { ExpenseRoadKey, ExpensesInput, Step } from '../../../types.ts';
import StepHeader from '../../shell/StepHeader.tsx';
import Icon from '../../ui/Icon.tsx';

type ExpensesStepProps = {
  totalSale: number;
  expenses: ExpensesInput;
  onChangeExpenses: (next: ExpensesInput) => void;
  onNavigate: (step: Step) => void;
};

const ROAD_FIELDS: ReadonlyArray<{ key: ExpenseRoadKey; label: string }> = [
  { key: 'diesel', label: 'Diesel (₹)' },
  { key: 'pujo', label: 'Pujo (₹)' },
  { key: 'petty', label: 'Petty (Starter) (₹)' },
  { key: 'syndicate', label: 'Syndicate Fund (₹)' },
  { key: 'toll', label: 'Toll Tax (₹)' },
  { key: 'lateFine', label: 'Late Fine (₹)' },
  { key: 'tyreWork', label: 'Tyre Work (₹)' },
  { key: 'mobil', label: 'Mobil (₹)' },
];

type PercentInputProps = {
  value: number;
  ariaLabel: string;
  onChange: (pct: number) => void;
};

function PercentInput({ value, ariaLabel, onChange }: PercentInputProps) {
  const [focused, setFocused] = useState(false);
  const [draft, setDraft] = useState(`${value}%`);

  const displayed = focused ? draft : `${value}%`;

  return (
    <input
      type="text"
      inputMode="numeric"
      value={displayed}
      aria-label={ariaLabel}
      onFocus={() => {
        setFocused(true);
        setDraft(String(value));
      }}
      onBlur={() => {
        setFocused(false);
      }}
      onChange={(e) => {
        setDraft(e.target.value);
        onChange(parseNum(e.target.value));
      }}
      className="w-16 min-h-[44px] px-gutter-sm rounded bg-light-surface-container-lowest border border-light-outline-variant font-mono text-mono-md text-center text-light-on-surface tabular-nums focus:border-light-primary focus:ring-2 focus:ring-light-primary/20 focus:outline-none"
    />
  );
}

export default function ExpensesStep({
  totalSale,
  expenses,
  onChangeExpenses,
  onNavigate,
}: ExpensesStepProps) {
  const computed = computeExpenses(totalSale, expenses);

  const stepTripBy = (delta: number) => {
    const val = parseFloat(expenses.tripNo) || 0;
    const next = Math.max(0, Math.round((val + delta) * 2) / 2);
    onChangeExpenses({ ...expenses, tripNo: String(next) });
  };

  return (
    <>
      <StepHeader
        title="Daily Expenses"
        currentStep="expenses"
        onNavigate={onNavigate}
      >
        <div className="rounded bg-success-container px-gutter-md py-gutter-sm flex items-center justify-between gap-gutter-sm">
          <span
            data-design-text-token="label-md"
            className="font-label text-label-md text-on-success-container"
          >
            Total Ticket Sale
          </span>
          <span
            data-design-text-token="mono-md"
            className="font-mono text-mono-md text-on-success-container tabular-nums"
          >
            {fmtINR(totalSale)}
          </span>
        </div>
      </StepHeader>

      <main className="flex-1 px-page-margin py-gutter-lg flex flex-col gap-gutter-lg pb-36">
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
              Trip No. (Cycles)
            </h2>
            <span
              data-design-text-token="label-sm"
              className="font-label text-label-sm text-light-on-surface-variant"
            >
              Steps of 0.5
            </span>
          </header>

          <div className="flex items-center gap-gutter-sm">
            <button
              type="button"
              id="trip-dec"
              aria-label="Decrease trip number by 0.5"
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
              <span className="sr-only">Trip number</span>
              <input
                id="trip-input"
                type="number"
                step="0.5"
                min="0"
                inputMode="decimal"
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
              aria-label="Increase trip number by 0.5"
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
            Tap +0.5 / −0.5 or type any number (e.g. 3.5, 4, 5).
          </span>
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
              Staff Pay
            </h2>
            <span
              data-design-text-token="label-sm"
              className="font-label text-label-sm px-gutter-sm py-gutter-xs rounded-full bg-light-surface-container text-light-on-surface-variant"
            >
              Auto-calculated
            </span>
          </header>

          <div className="rounded bg-light-surface-container-low border border-light-outline-variant p-gutter-md flex items-center justify-between gap-gutter-md">
            <div className="flex flex-col gap-gutter-xs">
              <span
                data-design-text-token="label-lg"
                className="font-label text-label-lg text-light-on-surface"
              >
                Driver&apos;s Pay
              </span>
              <span
                data-design-text-token="label-sm"
                className="font-label text-label-sm text-light-on-surface-variant tabular-nums"
              >
                {expenses.driverPct}% of {fmtINR(totalSale)}
              </span>
            </div>
            <div className="flex items-center gap-gutter-sm">
              <PercentInput
                value={expenses.driverPct}
                ariaLabel="Driver pay percentage"
                onChange={(pct) =>
                  onChangeExpenses({ ...expenses, driverPct: pct })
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
                Conductor&apos;s Pay
              </span>
              <span
                data-design-text-token="label-sm"
                className="font-label text-label-sm text-light-on-surface-variant tabular-nums"
              >
                {expenses.conductorPct}% of {fmtINR(totalSale)}
              </span>
            </div>
            <div className="flex items-center gap-gutter-sm">
              <PercentInput
                value={expenses.conductorPct}
                ariaLabel="Conductor pay percentage"
                onChange={(pct) =>
                  onChangeExpenses({ ...expenses, conductorPct: pct })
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
              Fuel &amp; Road Expenses
            </h2>
            <span
              data-design-text-token="label-sm"
              className="font-label text-label-sm text-light-on-surface-variant"
            >
              Blank = ₹0
            </span>
          </header>

          <div className="grid grid-cols-2 gap-gutter-md">
            {ROAD_FIELDS.map(({ key, label }) => {
              const val = expenses[key];
              return (
                <label key={key} className="flex flex-col gap-gutter-xs">
                  <span
                    data-design-text-token="label-sm"
                    className="font-label text-label-sm text-light-on-surface-variant"
                  >
                    {label}
                  </span>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={val === 0 ? '' : String(val)}
                    placeholder="0"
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
              Total Expenses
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
              Cash in Hand (Malik)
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
            <span data-design-text-token="label-lg">Back</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigate('final')}
            data-component-id="button-primary"
            data-component-type="button"
            data-component-variant="primary"
            className="col-span-2 inline-flex items-center justify-center gap-gutter-sm min-h-[48px] px-gutter-lg rounded-md bg-light-primary text-light-on-primary font-label text-label-lg hover:bg-light-primary-container transition-colors duration-state-change ease-state-change"
          >
            <span data-design-text-token="label-lg">Generate Way Bill</span>
            <Icon name="receipt_long" className="text-[20px]" />
          </button>
        </div>
      </footer>
    </>
  );
}
