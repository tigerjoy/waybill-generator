import { useTranslation } from 'react-i18next';
import { chhitItemCount, rateCalc } from '../../../calculations.ts';
import { fmtINR, parseOptionalDigits } from '../../../format.ts';
import type { Rate } from '../../../types.ts';
import Icon from '../../ui/Icon.tsx';
import TicketModeToggle from '../../ui/TicketModeToggle.tsx';

type RateReturnedEditorProps = {
  rate: Rate;
  onChange: (updater: (r: Rate) => Rate) => void;
  autoFocusDirect?: boolean;
};

/**
 * Shared editor for returned tickets on a rate: supports either Full + Chhit
 * bundle entry or direct total returned count entry.
 */
export default function RateReturnedEditor({
  rate,
  onChange,
  autoFocusDirect = false,
}: RateReturnedEditorProps) {
  const { t } = useTranslation();
  const rc = rateCalc(rate);
  const mode = rate.returnedInputMode ?? 'bundles';
  const decDisabled = rc.retFull <= 0;
  const incDisabled = rc.retFull >= rc.fullIssuedCount;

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
                        aria-label={t('closing.removeReturnedChhit', {
                          index: cIdx + 1,
                        })}
                        onClick={() =>
                          onChange((r) => ({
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
                          const nextVal = parseOptionalDigits(e.target.value);
                          onChange((r) => ({
                            ...r,
                            returnedChhits: r.returnedChhits.map((item, idx) =>
                              idx === cIdx ? { ...item, first: nextVal } : item,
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
                          const nextVal = parseOptionalDigits(e.target.value);
                          onChange((r) => ({
                            ...r,
                            returnedChhits: r.returnedChhits.map((item, idx) =>
                              idx === cIdx ? { ...item, last: nextVal } : item,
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
                onChange((r) => ({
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
