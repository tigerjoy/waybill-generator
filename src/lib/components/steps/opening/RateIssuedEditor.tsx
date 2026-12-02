import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  bundleIssued,
  getChhitBundles,
  getFullBundles,
  getPerBundle,
  setFullBundleCountOnRate,
  suggestNextHundred,
} from '../../../calculations.ts';
import { parseIntDigits, parseOptionalDigits } from '../../../format.ts';
import { isEnterKey } from '../../../keyboard.ts';
import type { Bundle, Rate } from '../../../types.ts';
import Icon from '../../ui/Icon.tsx';
import TicketModeToggle from '../../ui/TicketModeToggle.tsx';

type RateIssuedEditorProps = {
  rate: Rate;
  onChange: (updater: (r: Rate) => Rate) => void;
  autoFocusDirect?: boolean;
  onDone?: () => void;
};

function emptyChhitBundle(): Bundle {
  return {
    mode: 'chhit',
    qty: 1,
    perBundle: 0,
    first: '',
    last: '',
    _autoLast: true,
    firstReturned: 'all_sold',
  };
}

/**
 * Shared editor for issued tickets on a rate: supports either Full + Chhit
 * bundle entry or direct total ticket count entry.
 */
export default function RateIssuedEditor({
  rate,
  onChange,
  autoFocusDirect = false,
  onDone,
}: RateIssuedEditorProps) {
  const { t } = useTranslation();
  const [editingPerBundle, setEditingPerBundle] = useState(false);

  const mode = rate.issuedInputMode ?? 'bundles';
  const fulls = getFullBundles(rate);
  const chhits = getChhitBundles(rate);
  const chhitRows = chhits.length > 0 ? chhits : [emptyChhitBundle()];
  const fullCount = fulls.length;
  const perBundle = getPerBundle(rate);
  const fullTotal = fullCount * perBundle;

  return (
    <div className="flex flex-col gap-gutter-lg">
      <TicketModeToggle
        mode={mode}
        onChange={(nextMode) =>
          onChange((r) => ({ ...r, issuedInputMode: nextMode }))
        }
      />

      {mode === 'direct' ? (
        <div className="rounded bg-light-surface-container-low border border-light-outline-variant p-gutter-md flex flex-col gap-gutter-sm">
          <label className="flex flex-col gap-gutter-xs">
            <span
              data-design-text-token="label-lg"
              className="font-label text-label-lg text-light-on-surface"
            >
              {t('opening.directIssuedLabel')}
            </span>
            <input
              type="text"
              inputMode="numeric"
              enterKeyHint="done"
              autoFocus={autoFocusDirect}
              value={
                rate.directIssued === '' || rate.directIssued === undefined
                  ? ''
                  : rate.directIssued
              }
              placeholder={t('opening.enterNo')}
              onChange={(e) => {
                const nextVal = parseOptionalDigits(e.target.value);
                onChange((r) => ({ ...r, directIssued: nextVal }));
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
            {t('opening.directIssuedHint')}
          </p>
        </div>
      ) : (
        <>
          <div className="flex flex-col gap-gutter-sm">
            <div className="flex items-center justify-between gap-gutter-sm">
              <span
                data-design-text-token="label-lg"
                className="font-label text-label-lg text-light-on-surface"
              >
                {t('opening.fullBundles')}
              </span>
              <div className="inline-flex items-center rounded border border-light-outline-variant bg-light-surface-container-low">
                <button
                  type="button"
                  aria-label={t('opening.decreaseFull')}
                  onClick={() =>
                    onChange((r) => setFullBundleCountOnRate(r, fullCount - 1))
                  }
                  className="w-11 h-11 inline-flex items-center justify-center text-light-on-surface hover:bg-light-surface-container transition-colors"
                >
                  <Icon name="remove" className="text-[20px]" />
                </button>
                <span className="w-10 text-center font-mono text-mono-md text-light-on-surface tabular-nums font-bold">
                  {fullCount}
                </span>
                <button
                  type="button"
                  aria-label={t('opening.increaseFull')}
                  onClick={() =>
                    onChange((r) => setFullBundleCountOnRate(r, fullCount + 1))
                  }
                  className="w-11 h-11 inline-flex items-center justify-center text-light-primary hover:bg-light-surface-container transition-colors"
                >
                  <Icon name="add" className="text-[20px]" />
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between gap-gutter-sm pt-gutter-xs">
              {editingPerBundle ? (
                <div className="flex items-center gap-gutter-sm w-full pt-gutter-xs">
                  <span
                    data-design-text-token="label-sm"
                    className="font-label text-label-sm text-light-on-surface-variant"
                  >
                    {t('opening.ticketsPerBundle')}
                  </span>
                  <input
                    type="text"
                    inputMode="numeric"
                    enterKeyHint="done"
                    value={perBundle}
                    aria-label={t('opening.ticketsPerBundleAria')}
                    onChange={(e) => {
                      const val = parseIntDigits(e.target.value);
                      onChange((r) => ({
                        ...r,
                        perBundle: val,
                        bundles: r.bundles.map((b) =>
                          b.mode === 'full' ? { ...b, perBundle: val } : b,
                        ),
                      }));
                    }}
                    onKeyDown={(e) => {
                      if (isEnterKey(e)) {
                        e.preventDefault();
                        setEditingPerBundle(false);
                      }
                    }}
                    className="w-20 min-h-[36px] px-gutter-sm rounded bg-light-surface-container-lowest border border-light-outline-variant font-mono text-mono-md text-center text-light-on-surface tabular-nums"
                  />
                  <button
                    type="button"
                    onClick={() => setEditingPerBundle(false)}
                    className="min-h-[36px] px-gutter-sm rounded bg-light-primary text-light-on-primary font-label text-label-sm"
                  >
                    {t('common.done')}
                  </button>
                </div>
              ) : (
                <>
                  <div className="flex items-center flex-wrap gap-x-gutter-md gap-y-gutter-xs">
                    <span
                      data-design-text-token="label-sm"
                      className="font-label text-label-sm text-light-on-surface-variant tabular-nums"
                    >
                      {t('opening.perBundle', { value: perBundle })}
                    </span>
                    <span
                      data-design-text-token="label-sm"
                      className="font-label text-label-sm font-semibold text-light-primary bg-light-surface-container px-2 py-0.5 rounded-full tabular-nums"
                    >
                      {t('opening.tickets', { value: fullTotal })}
                    </span>
                  </div>
                  <button
                    type="button"
                    aria-label={t('opening.editPerBundle')}
                    onClick={() => setEditingPerBundle(true)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full border border-light-outline-variant bg-light-surface-container-low text-light-primary font-label text-label-sm hover:bg-light-surface-container transition-colors shrink-0"
                  >
                    <Icon name="tune" className="text-[15px]" />
                    <span>{t('common.edit')}</span>
                  </button>
                </>
              )}
            </div>
          </div>

          <div className="flex flex-col gap-gutter-sm pt-gutter-sm border-t border-light-outline-variant">
            <span
              data-design-text-token="label-lg"
              className="font-label text-label-lg text-light-on-surface"
            >
              {t('opening.chhitBundles')}
            </span>

            {chhitRows.map((b, cIdx) => {
              const cCount = bundleIssued(b);
              const chhitBundleIdx = rate.bundles.indexOf(b);
              const canRemove =
                chhits.length > 1 || b.first !== '' || b.last !== '';

              return (
                <div
                  key={cIdx}
                  className="rounded bg-light-surface-container-low border border-light-outline-variant p-gutter-md flex flex-col gap-gutter-sm"
                >
                  <div className="flex items-center justify-between">
                    <span
                      data-design-text-token="label-lg"
                      className="font-label text-label-lg text-light-on-surface"
                    >
                      {t('opening.chhit', { index: cIdx + 1 })}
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
                          aria-label={t('opening.removeChhit', { index: cIdx + 1 })}
                          onClick={() => {
                            if (chhitBundleIdx === -1) return;
                            onChange((r) => ({
                              ...r,
                              bundles: r.bundles.filter(
                                (_, idx) => idx !== chhitBundleIdx,
                              ),
                            }));
                          }}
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
                        {t('opening.firstTicket')}
                      </span>
                      <input
                        type="text"
                        inputMode="numeric"
                        enterKeyHint="done"
                        value={b.first === '' ? '' : b.first}
                        placeholder={t('opening.enterNo')}
                        onKeyDown={(e) => {
                          if (isEnterKey(e)) {
                            e.preventDefault();
                            e.currentTarget.blur();
                          }
                        }}
                        onChange={(e) => {
                          const nextFirst = parseOptionalDigits(e.target.value);
                          onChange((r) => {
                            if (chhitBundleIdx === -1) {
                              return {
                                ...r,
                                bundles: [
                                  ...r.bundles,
                                  {
                                    ...emptyChhitBundle(),
                                    first: nextFirst,
                                    last: suggestNextHundred(nextFirst),
                                    _autoLast: true,
                                  },
                                ],
                              };
                            }
                            return {
                              ...r,
                              bundles: r.bundles.map((item, idx) =>
                                idx === chhitBundleIdx
                                  ? {
                                      ...item,
                                      first: nextFirst,
                                      last: suggestNextHundred(nextFirst),
                                      _autoLast: true,
                                    }
                                  : item,
                              ),
                            };
                          });
                        }}
                        className="w-full min-h-[48px] px-gutter-md rounded bg-light-surface-container-lowest border border-light-outline-variant font-mono text-mono-md text-light-on-surface tabular-nums placeholder:text-light-outline"
                      />
                    </label>

                    <label className="flex flex-col gap-gutter-xs">
                      <span
                        data-design-text-token="label-sm"
                        className="font-label text-label-sm text-light-on-surface-variant"
                      >
                        {t('opening.lastTicket')}
                      </span>
                      <input
                        type="text"
                        inputMode="numeric"
                        value={b.last === '' ? '' : b.last}
                        placeholder={t('opening.auto')}
                        readOnly
                        className="w-full min-h-[48px] px-gutter-md rounded bg-light-surface-container border border-light-outline-variant font-mono text-mono-md text-light-on-surface-variant tabular-nums placeholder:text-light-outline cursor-default"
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
              onClick={() => {
                onChange((r) => ({
                  ...r,
                  bundles:
                    getChhitBundles(r).length === 0
                      ? [...r.bundles, emptyChhitBundle(), emptyChhitBundle()]
                      : [...r.bundles, emptyChhitBundle()],
                }));
              }}
              className="w-full inline-flex items-center justify-center gap-gutter-sm min-h-[44px] px-gutter-lg py-gutter-sm rounded border border-dashed border-light-outline-variant bg-light-surface-container-low text-light-primary font-label text-label-lg hover:bg-light-surface-container transition-colors"
            >
              <Icon name="add" className="text-[20px]" />
              <span data-design-text-token="label-lg">
                {t('opening.addChhit')}
              </span>
            </button>
          </div>
        </>
      )}
    </div>
  );
}
