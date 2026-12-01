import { useState } from 'react';
import {
  computeClosingSummary,
  computeExpenses,
  rateCalc,
} from '../../../calculations.ts';
import { fmtINR } from '../../../format.ts';
import type { ExpensesInput, Rate, Step, Trip } from '../../../types.ts';
import StepHeader from '../../shell/StepHeader.tsx';
import Icon from '../../ui/Icon.tsx';

type FinalWaybillStepProps = {
  trip: Trip;
  rates: Rate[];
  expenses: ExpensesInput;
  onNavigate: (step: Step) => void;
};

export default function FinalWaybillStep({
  trip,
  rates,
  expenses,
  onNavigate,
}: FinalWaybillStepProps) {
  const [copied, setCopied] = useState(false);

  const summary = computeClosingSummary(rates);
  const computedExp = computeExpenses(summary.grandTotal, expenses);
  const shortDate = trip.date.replace(/^[A-Za-z]+,\s*/, '');
  const bagMoneyValue = parseFloat(trip.bagMoney) || 0;

  const expenseRows: ReadonlyArray<[string, number]> = [
    [`Driver's Pay (${computedExp.driverPct}%)`, computedExp.driverPay],
    [
      `Conductor's Pay (${computedExp.conductorPct}%)`,
      computedExp.conductorPay,
    ],
    ['Diesel', computedExp.diesel],
    ['Pujo', computedExp.pujo],
    ['Petty (Starter)', computedExp.petty],
    ['Syndicate Fund', computedExp.syndicate],
    ['Toll Tax', computedExp.toll],
    ['Late Fine', computedExp.lateFine],
    ['Tyre Work', computedExp.tyreWork],
    ['Mobil', computedExp.mobil],
  ];

  const handleShare = () => {
    const bus = trip.busNo || 'WB 07 J 4625';
    const text = `Joy Maa Travels — Daily Way Bill\nBus: ${bus}\nTotal Sale: ${fmtINR(summary.grandTotal)}\nTotal Expenses: ${fmtINR(computedExp.totalExpenses)}\nCash in Hand (Malik): ${fmtINR(computedExp.cashInHand)}`;

    if (navigator.share) {
      navigator.share({ title: 'Daily Way Bill', text }).catch(() => {});
    } else if (navigator.clipboard) {
      navigator.clipboard
        .writeText(text)
        .then(() => {
          setCopied(true);
          window.setTimeout(() => setCopied(false), 1500);
        })
        .catch(() => {});
    }
  };

  return (
    <>
      <StepHeader
        title="Final Way Bill"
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
              JOY GURU / JOY MAA TRAVELS
            </span>
            <span
              data-design-text-token="label-sm"
              className="font-label text-label-sm text-light-on-surface-variant"
            >
              DAILY WAY BILL RECORD
            </span>
          </div>

          <div className="grid grid-cols-2 gap-gutter-sm">
            <div className="flex flex-col">
              <span
                data-design-text-token="label-sm"
                className="font-label text-label-sm text-light-on-surface-variant"
              >
                Date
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
                Bus No.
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
                Driver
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
                Conductor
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
                Trips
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
                Bag Money (Ref)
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
              Ticket Sales
            </h2>
            <span
              data-design-text-token="label-sm"
              className="font-label text-label-sm text-light-on-surface-variant tabular-nums"
            >
              {summary.totalSold} sold
            </span>
          </header>

          <div className="grid grid-cols-4 gap-gutter-xs pb-gutter-xs border-b border-light-outline-variant">
            <span
              data-design-text-token="label-sm"
              className="font-label text-label-sm text-light-on-surface-variant"
            >
              Rate
            </span>
            <span
              data-design-text-token="label-sm"
              className="font-label text-label-sm text-light-on-surface-variant text-right"
            >
              Iss
            </span>
            <span
              data-design-text-token="label-sm"
              className="font-label text-label-sm text-light-on-surface-variant text-right"
            >
              Ret
            </span>
            <span
              data-design-text-token="label-sm"
              className="font-label text-label-sm text-light-on-surface-variant text-right"
            >
              Amount
            </span>
          </div>

          {rates.map((r) => {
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
              TOTAL SALE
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
              Expenses &amp; Staff Pay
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
              TOTAL EXPENSES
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
              Total Sale − Total Expenses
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
              Cash in Hand (Malik)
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
          <span data-design-text-token="label-md">Edit</span>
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
            {copied ? 'Copied!' : 'Share'}
          </span>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('trip')}
          data-component-id="button-primary"
          data-component-type="button"
          data-component-variant="primary"
          className="inline-flex items-center justify-center gap-gutter-xs min-h-[48px] px-gutter-sm rounded-md bg-light-primary text-light-on-primary font-label text-label-md hover:bg-light-primary-container transition-colors duration-state-change ease-state-change"
        >
          <Icon name="check_circle" className="text-[18px]" />
          <span data-design-text-token="label-md">Done</span>
        </button>
      </footer>
    </>
  );
}
