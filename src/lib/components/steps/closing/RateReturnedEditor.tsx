import { useTranslation } from 'react-i18next';
import {
  chhitItemCount,
  rateCalc,
  suggestNextHundred,
} from '../../../calculations.ts';
import { fmtINR, parseOptionalDigits } from '../../../format.ts';
import { isEnterKey } from '../../../keyboard.ts';
import type { Rate } from '../../../types.ts';
import Icon from '../../ui/Icon.tsx';
import TicketModeToggle from '../../ui/TicketModeToggle.tsx';

type RateReturnedEditorProps = {
  rate: Rate;
  onChange: (updater: (r: Rate) => Rate) => void;
  autoFocusDirect?: boolean;
  onDone?: () => void;
};

function getChhitRows(rate: Rate, issued: number) {
  if (issued > 0) {
    return rate.returnedChhits.length > 0
      ? rate.returnedChhits
      : [{ first: '' as const, last: '' as const }];
  }
  return rate.returnedChhits.filter((c) => c.first !== '' || c.last !== '');
}

/**
 * Shared editor for returned tickets on a rate: supports either Full + Chhit
 * bundle entry or direct total returned count entry.
 */
export default function RateReturnedEditor({
  rate,
  onChange,
  autoFocusDirect = false,
  onDone,
}: RateReturnedEditorProps) {
  const { t } = useTranslation();
  const rc = rateCalc(rate);
  const mode = rate.returnedInputMode ?? 'bundles';

  const showFullReturned = rc.issued >= 100 && rc.fullIssuedCount > 0;
  const decDisabled = rc.retFull <= 0;
  const incDisabled =
    rc.retFull >= rc.fullIssuedCount ||
    rc.rawReturned + rc.perBundle > rc.issued;
  const addChhitDisabled = rc.rawReturned >= rc.issued;
  const chhitRows = getChhitRows(rate, rc.issued);

  return (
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

      <TicketModeToggle
        mode={mode}
        onChange={(nextMode) =>
          onChange((r) => ({ ...r, returnedInputMode: nextMode }))
        }
      />

      {mode === 'direct' ? (
        <div className="rounded bg-light-surface-container-low border border-light-outline-variant p-gutter-md flex flex-col gap-gutter-sm">
          <label className="flex flex-col gap-gutter-xs">
            <span
              data-design-text-token="label-lg"
              className="font-label text-label-lg text-light-on-surface"
            >
              {t('closing.directReturnedLabel')}
            </span>
            <input
              type="text"
              inputMode="numeric"
              enterKeyHint="done"
              autoFocus={autoFocusDirect}
              value={
                rate.directReturned === '' || rate.directReturned === undefined
                  ? ''
                  : rate.directReturned
              }
              placeholder={t('opening.enterNo')}
              onChange={(e) => {
                const nextVal = parseOptionalDigits(e.target.value);
                onChange((r) => ({ ...r, directReturned: nextVal }));
              }}
              onKeyDown={(e) => {
                if (isEnterKey(e)) {
                  e.preventDefault();
                  if (onDone) onDone();
                  else e.currentTarget.blur();
                }
              }}
              className="w-full min-h-[48px] px-gutter-md rounded bg-light-surface-container-lowest border border-light-outline-variant font-mono text-mono-lg text-light-on-surface tabular-nums placeholder:text-light-outline focus:border-light-primary focus:ring-2 focus:ring-light-primary/20 focus:outline-none"
            />
          </label>
          <p
            data-design-text-token="body-md"
            className="font-body text-body-md text-light-on-surface-variant"
          >
            {t('closing.directReturnedHint')}
          </p>
        </div>
      ) : (
        <>
          <div className="flex flex-col gap-gutter-sm">
            <span
              data-design-text-token="label-lg"
              className="font-label text-label-lg text-light-on-surface"
            >
              {t('closing.chhitReturned')}
            </span>

            {chhitRows.map((c, cIdx) => {
              const cCount = chhitItemCount(c);
              const canRemove =
                chhitRows.length > 1 || c.first !== '' || c.last !== '';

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
                      {canRemove && (
                        <button
                          type="button"
                          aria-label={t('closing.removeReturnedChhit', {
                            index: cIdx + 1,
                          })}
                          onClick={() =>
                            onChange((r) => {
                              const rows = getChhitRows(r, rc.issued);
                              return {
                                ...r,
                                returnedChhits:
                                  rows.length <= 1
                                    ? []
                                    : rows.filter((_, idx) => idx !== cIdx),
                              };
                            })
                          }
                          className="inline-flex items-center justify-center w-7 h-7 rounded-full text-light-on-surface-variant hover:bg-light-error-container hover:text-light-error transition-colors duration-state-change ease-state-change"
                        >
                          <Icon name="close" className="text-[18px]" />
                        </button>
                      )}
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
                        enterKeyHint="done"
                        value={c.first === '' ? '' : c.first}
                        aria-invalid={rc.exceeded}
                        placeholder={t('opening.enterNo')}
                        onKeyDown={(e) => {
                          if (isEnterKey(e)) {
                            e.preventDefault();
                            e.currentTarget.blur();
                          }
                        }}
                        onChange={(e) => {
                          const nextVal = parseOptionalDigits(e.target.value);
                          onChange((r) => {
                            const rows = getChhitRows(r, rc.issued);
                            return {
                              ...r,
                              returnedChhits: rows.map((item, idx) =>
                                idx === cIdx
                                  ? {
                                      ...item,
                                      first: nextVal,
                                      last: suggestNextHundred(nextVal),
                                    }
                                  : item,
                              ),
                            };
                          });
                        }}
                        className={`w-full min-h-[48px] px-gutter-md py-gutter-sm rounded bg-light-surface-container-lowest border font-mono text-mono-md tabular-nums placeholder:text-light-outline focus:ring-2 focus:outline-none ${
                          rc.exceeded
                            ? 'border-light-error text-light-error focus:border-light-error focus:ring-light-error/20'
                            : 'border-light-outline-variant text-light-on-surface focus:border-light-primary focus:ring-light-primary/20'
                        }`}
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
                        placeholder={t('closing.auto')}
                        readOnly
                        className="w-full min-h-[48px] px-gutter-md py-gutter-sm rounded bg-light-surface-container border border-light-outline-variant font-mono text-mono-md text-light-on-surface-variant tabular-nums placeholder:text-light-outline cursor-default"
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
              disabled={addChhitDisabled}
              onClick={() =>
                onChange((r) => {
                  const base =
                    r.returnedChhits.length > 0
                      ? r.returnedChhits
                      : [{ first: '' as const, last: '' as const }];
                  return {
                    ...r,
                    returnedChhits: [...base, { first: '', last: '' }],
                  };
                })
              }
              className={`w-full inline-flex items-center justify-center gap-gutter-sm min-h-[44px] px-gutter-lg py-gutter-sm rounded border border-dashed border-light-outline-variant font-label text-label-lg transition-colors ${
                addChhitDisabled
                  ? 'bg-light-surface-container text-light-on-surface-variant opacity-50 cursor-not-allowed'
                  : 'bg-light-surface-container-low text-light-primary hover:bg-light-surface-container'
              }`}
            >
              <Icon name="add" className="text-[20px]" />
              <span data-design-text-token="label-lg">
                {t('closing.addReturnedChhit')}
              </span>
            </button>
          </div>

          {showFullReturned && (
            <div className="flex items-center justify-between gap-gutter-sm pt-gutter-sm border-t border-light-outline-variant">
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
                    onChange((r) => ({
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
                    onChange((r) => ({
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
          )}
        </>
      )}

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
  );
}
