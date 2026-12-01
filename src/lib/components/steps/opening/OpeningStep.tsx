import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { formatRateSubtitle } from '../../../i18n/labels.ts';
import {
  bundleIssued,
  getChhitBundles,
  getFullBundles,
  getPerBundle,
  hasDuplicatePrice,
  isDuplicateRatePrice,
  rateIssued,
  suggestNextHundred,
} from '../../../calculations.ts';
import { parseIntDigits } from '../../../format.ts';
import type { Bundle, Rate, Step } from '../../../types.ts';
import DateRow from '../../shell/DateRow.tsx';
import StepHeader from '../../shell/StepHeader.tsx';
import Icon from '../../ui/Icon.tsx';
import StatusPill from '../../ui/StatusPill.tsx';

type OpeningStepProps = {
  dateDisplay: string;
  rates: Rate[];
  savedRates: number[];
  onChangeRates: (next: Rate[]) => void;
  onSaveRate: (price: number) => void;
  onNavigate: (step: Step) => void;
};

function setFullBundleCountOnRate(rate: Rate, nextCount: number): Rate {
  const clamped = Math.max(0, nextCount);
  const per = getPerBundle(rate);
  let fulls = getFullBundles(rate);
  const chhits = getChhitBundles(rate);

  if (clamped > fulls.length) {
    const added: Bundle[] = [];
    for (let i = fulls.length; i < clamped; i++) {
      added.push({
        mode: 'full',
        qty: 1,
        perBundle: per,
        first: '',
        last: '',
        firstReturned: 'all_sold',
      });
    }
    fulls = [...fulls, ...added];
  } else if (clamped < fulls.length) {
    fulls = fulls.slice(0, clamped);
  }

  return {
    ...rate,
    perBundle: per,
    bundles: [...fulls, ...chhits],
  };
}

/** An empty input stays empty; digits become a number. Never a fake 25 or 0. */
function parseOptionalPrice(raw: string): number | '' {
  const digits = raw.replace(/[^\d]/g, '');
  return digits ? parseInt(digits, 10) : '';
}

export default function OpeningStep({
  dateDisplay,
  rates,
  savedRates,
  onChangeRates,
  onSaveRate,
  onNavigate,
}: OpeningStepProps) {
  const { t } = useTranslation();
  const [activeId, setActiveId] = useState<string | null>(
    rates[0]?.id ?? null,
  );
  const [editingPriceId, setEditingPriceId] = useState<string | null>(null);
  const [editingPerBundleId, setEditingPerBundleId] = useState<string | null>(
    null,
  );
  const priceInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (editingPriceId) {
      priceInputRef.current?.focus();
      priceInputRef.current?.select();
    }
  }, [editingPriceId]);

  const totalIssued = rates.reduce((sum, r) => sum + rateIssued(r), 0);
  const hasAnyDuplicate = hasDuplicatePrice(rates);

  const updateRate = (rateId: string, updater: (r: Rate) => Rate) => {
    onChangeRates(rates.map((r) => (r.id === rateId ? updater(r) : r)));
  };

  const handleCollapseRate = (rate: Rate) => {
    if (
      typeof rate.price === 'number' &&
      rate.price > 0 &&
      !isDuplicateRatePrice(rates, rate.id, rate.price)
    ) {
      onSaveRate(rate.price);
    }
    setActiveId(null);
    setEditingPriceId(null);
    setEditingPerBundleId(null);
  };

  const handleAddRate = () => {
    const newId = `r${Date.now()}`;
    const newRate: Rate = {
      id: newId,
      price: '',
      bundles: [],
      returnedFullCount: 0,
      returnedChhits: [],
    };
    // Newest first, like a stack. It is expanded and ready for a price.
    onChangeRates([newRate, ...rates]);
    setActiveId(newId);
    setEditingPriceId(newId);
    setEditingPerBundleId(null);
  };

  return (
    <>
      <StepHeader
        title={t('opening.title')}
        currentStep="opening"
        onNavigate={onNavigate}
        badges={
          <StatusPill
            variant="secondary"
            icon={<Icon name="confirmation_number" className="text-[16px]" />}
          >
            {t('shell.opening')}
          </StatusPill>
        }
      >
        <DateRow
          compact
          dateDisplay={dateDisplay}
          trailing={
            <StatusPill id="morning-header-pill" variant="success">
              {t('shell.ratesPill', { value: rates.length, total: totalIssued })}
            </StatusPill>
          }
        />

        {rates.length > 0 && (
          <div
            role="group"
            aria-label={t('opening.ticketSummary')}
            className="flex flex-wrap items-center gap-gutter-xs"
          >
            {rates.map((rate) => {
              const isSelected = rate.id === activeId;
              const isDup = isDuplicateRatePrice(rates, rate.id, rate.price);
              return (
                <button
                  key={rate.id}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => {
                    setActiveId(rate.id);
                    setEditingPriceId(null);
                    setEditingPerBundleId(null);
                  }}
                  className={`inline-flex items-center font-mono text-label-sm px-gutter-sm py-gutter-xs rounded-full border tabular-nums transition-colors duration-state-change ease-state-change ${
                    isDup
                      ? 'bg-light-error-container text-light-error border-light-error'
                      : isSelected
                        ? 'bg-light-primary text-light-on-primary border-light-primary'
                        : 'bg-light-surface-container-lowest text-light-on-surface border-light-outline-variant hover:bg-light-surface-container'
                  }`}
                >
                  {t('opening.rateSummaryPill', {
                    price: rate.price === '' ? '—' : rate.price,
                    issued: rateIssued(rate),
                  })}
                </button>
              );
            })}
          </div>
        )}
      </StepHeader>

      <main className="flex-1 px-page-margin py-gutter-lg flex flex-col gap-gutter-md pb-8">
        <button
          data-component-id="button-secondary"
          data-component-type="button"
          data-component-variant="secondary"
          type="button"
          onClick={handleAddRate}
          className="w-full inline-flex items-center justify-center gap-gutter-sm min-h-[48px] px-gutter-lg py-gutter-md rounded-md border border-light-primary bg-light-surface-container-lowest text-light-primary font-label text-label-lg hover:bg-light-surface-container-low transition-colors duration-state-change ease-state-change"
        >
          <Icon name="add" className="text-[20px]" />
          <span data-design-text-token="label-lg">{t('opening.addRate')}</span>
        </button>

        {rates.map((rate) => {
          const priceText = rate.price === '' ? '' : rate.price;
          const issued = rateIssued(rate);
          const fulls = getFullBundles(rate);
          const chhits = getChhitBundles(rate);
          const fullCount = fulls.length;
          const perBundle = getPerBundle(rate);
          const fullTotal = fullCount * perBundle;
          const isDuplicate = isDuplicateRatePrice(rates, rate.id, rate.price);
          const isEditingPrice =
            editingPriceId === rate.id || rate.price === '' || isDuplicate;
          const availableSavedRates = savedRates.filter(
            (saved) =>
              !rates.some((other) => other.id !== rate.id && other.price === saved),
          );

          if (rate.id !== activeId) {
            return (
              <div
                key={rate.id}
                role="button"
                tabIndex={0}
                aria-expanded={false}
                onClick={() => {
                  setActiveId(rate.id);
                  setEditingPriceId(null);
                  setEditingPerBundleId(null);
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setActiveId(rate.id);
                    setEditingPriceId(null);
                    setEditingPerBundleId(null);
                  }
                }}
                className={`w-full rounded-md bg-light-surface-container-lowest border px-gutter-md py-gutter-md flex items-center justify-between gap-gutter-sm hover:bg-light-surface-container-low transition-colors duration-state-change ease-state-change cursor-pointer ${
                  isDuplicate ? 'border-light-error' : 'border-light-outline-variant'
                }`}
              >
                <div className="flex flex-col gap-0.5 min-w-0">
                  <div className="flex items-center gap-gutter-sm">
                    <span
                      data-design-text-token="mono-md"
                      className={`font-mono text-mono-md tabular-nums font-bold ${
                        isDuplicate ? 'text-light-error' : 'text-light-primary'
                      }`}
                    >
                      ₹{priceText}
                    </span>
                    {chhits.length > 0 && (
                      <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-light-surface-container border border-light-outline-variant font-label text-label-sm text-light-primary whitespace-nowrap">
                        {t('opening.chhitBadge', { value: chhits.length })}
                      </span>
                    )}
                  </div>
                  <span
                    data-design-text-token="label-sm"
                    className={`font-label text-label-sm truncate tabular-nums ${
                      isDuplicate ? 'text-light-error' : 'text-light-on-surface-variant'
                    }`}
                  >
                    {isDuplicate
                      ? t('opening.duplicateRate', { price: rate.price })
                      : formatRateSubtitle(rate, t)}
                  </span>
                </div>

                <div className="flex items-center gap-gutter-sm shrink-0">
                  <div className="inline-flex items-center rounded border border-light-outline-variant bg-light-surface-container-low">
                    <button
                      type="button"
                      aria-label={t('opening.decreaseFullFor', { price: priceText })}
                      onClick={(e) => {
                        e.stopPropagation();
                        updateRate(rate.id, (r) =>
                          setFullBundleCountOnRate(r, fullCount - 1),
                        );
                      }}
                      className="w-9 h-9 inline-flex items-center justify-center text-light-on-surface hover:bg-light-surface-container transition-colors"
                    >
                      <Icon name="remove" className="text-[18px]" />
                    </button>
                    <span className="w-8 text-center font-mono text-mono-md text-light-on-surface tabular-nums">
                      {fullCount}
                    </span>
                    <button
                      type="button"
                      aria-label={t('opening.increaseFullFor', { price: priceText })}
                      onClick={(e) => {
                        e.stopPropagation();
                        updateRate(rate.id, (r) =>
                          setFullBundleCountOnRate(r, fullCount + 1),
                        );
                      }}
                      className="w-9 h-9 inline-flex items-center justify-center text-light-primary hover:bg-light-surface-container transition-colors"
                    >
                      <Icon name="add" className="text-[18px]" />
                    </button>
                  </div>
                  <Icon
                    name="expand_more"
                    className="text-light-outline text-[20px]"
                  />
                </div>
              </div>
            );
          }

          return (
            <article
              key={rate.id}
              data-component-id="card-action"
              data-component-type="card"
              data-component-variant="action"
              className={`w-full rounded-md bg-light-surface-container-lowest border p-gutter-xl flex flex-col gap-gutter-lg shadow-sm ${
                isDuplicate ? 'border-light-error' : 'border-light-primary'
              }`}
            >
              <header className="flex items-center justify-between gap-gutter-sm">
                <div className="flex items-center gap-gutter-sm min-w-0">
                  {isEditingPrice ? (
                    <div className="flex items-center gap-gutter-xs min-w-0">
                      <span
                        className={`font-mono text-title-lg font-bold ${
                          isDuplicate ? 'text-light-error' : 'text-light-primary'
                        }`}
                      >
                        ₹
                      </span>
                      <input
                        ref={priceInputRef}
                        type="text"
                        inputMode="numeric"
                        value={rate.price}
                        aria-label={t('opening.ticketPriceAria')}
                        aria-invalid={isDuplicate}
                        placeholder="0"
                        onChange={(e) => {
                          const price = parseOptionalPrice(e.target.value);
                          updateRate(rate.id, (r) => ({ ...r, price }));
                        }}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') e.currentTarget.blur();
                        }}
                        onBlur={() => {
                          if (
                            typeof rate.price === 'number' &&
                            rate.price > 0 &&
                            !isDuplicateRatePrice(rates, rate.id, rate.price)
                          ) {
                            onSaveRate(rate.price);
                            setEditingPriceId(null);
                          }
                        }}
                        className={`w-20 min-h-[38px] px-gutter-sm rounded bg-light-surface-container-lowest border font-mono text-mono-md text-center tabular-nums focus:outline-none focus:ring-2 ${
                          isDuplicate
                            ? 'border-light-error text-light-error focus:border-light-error focus:ring-light-error/20'
                            : 'border-light-outline-variant text-light-on-surface focus:border-light-primary focus:ring-light-primary/20'
                        }`}
                      />
                    </div>
                  ) : (
                    <>
                      <h2
                        data-design-text-token="title-lg"
                        className="font-title text-title-lg text-light-on-surface whitespace-nowrap"
                      >
                        {t('opening.rateTitle', { price: priceText })}
                      </h2>
                      <button
                        type="button"
                        aria-label={t('opening.editPrice')}
                        onClick={() => setEditingPriceId(rate.id)}
                        className="inline-flex items-center justify-center w-7 h-7 rounded-full text-light-on-surface-variant hover:bg-light-surface-container hover:text-light-primary transition-colors"
                      >
                        <Icon name="edit" className="text-[16px]" />
                      </button>
                    </>
                  )}
                  <span
                    data-design-text-token="label-md"
                    className="font-label text-label-md text-on-success-container bg-success-container px-gutter-sm py-gutter-xs rounded-full tabular-nums whitespace-nowrap shrink-0"
                  >
                    {t('opening.issued', { value: issued })}
                  </span>
                </div>

                <div className="flex items-center gap-gutter-xs shrink-0">
                  <button
                    data-component-id="button-icon"
                    data-component-type="button"
                    data-component-variant="icon"
                    type="button"
                    aria-label={t('opening.deleteRate', { price: priceText })}
                    onClick={() => {
                      const remaining = rates.filter((r) => r.id !== rate.id);
                      onChangeRates(remaining);
                      setActiveId(remaining[0]?.id ?? null);
                      setEditingPriceId(null);
                      setEditingPerBundleId(null);
                    }}
                    className="inline-flex items-center justify-center w-10 h-10 rounded-full text-light-error hover:bg-light-error-container transition-colors duration-state-change ease-state-change"
                  >
                    <Icon name="delete_outline" className="text-[20px]" />
                  </button>
                  <button
                    data-component-id="button-icon-toggle"
                    data-component-type="button"
                    data-component-variant="icon"
                    type="button"
                    aria-expanded={true}
                    aria-label={t('opening.collapseRate', { price: priceText })}
                    onClick={() => handleCollapseRate(rate)}
                    className="inline-flex items-center justify-center w-10 h-10 rounded-full text-light-primary hover:bg-light-surface-container transition-colors duration-state-change ease-state-change"
                  >
                    <Icon name="expand_less" className="text-[22px]" />
                  </button>
                </div>
              </header>

              <div className="flex flex-col gap-gutter-lg">
                {isDuplicate && (
                  <div
                    role="alert"
                    className="rounded bg-light-error-container border border-light-error/30 px-gutter-md py-gutter-sm flex items-center gap-gutter-sm"
                  >
                    <Icon
                      name="error_outline"
                      className="text-light-error text-[18px] shrink-0"
                    />
                    <span className="font-label text-label-sm text-light-error">
                      {t('opening.duplicateRate', { price: rate.price })}
                    </span>
                  </div>
                )}

                {isEditingPrice && availableSavedRates.length > 0 && (
                  <div className="flex flex-wrap items-center gap-gutter-xs rounded bg-light-surface-container-low border border-light-outline-variant px-gutter-md py-gutter-sm">
                    <span className="font-label text-label-sm text-light-on-surface-variant">
                      {t('list.savedRates')}
                    </span>
                    {availableSavedRates.map((saved) => (
                      <button
                        key={saved}
                        type="button"
                        onMouseDown={(e) => e.preventDefault()}
                        onClick={() => {
                          updateRate(rate.id, (r) => ({ ...r, price: saved }));
                          onSaveRate(saved);
                          setEditingPriceId(null);
                        }}
                        className="px-gutter-sm py-gutter-xs rounded-full border border-light-outline-variant bg-light-surface-container-lowest text-light-primary font-label text-label-sm"
                      >
                        {t('list.useRate', { value: saved })}
                      </button>
                    ))}
                  </div>
                )}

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
                          updateRate(rate.id, (r) =>
                            setFullBundleCountOnRate(r, fullCount - 1),
                          )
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
                          updateRate(rate.id, (r) =>
                            setFullBundleCountOnRate(r, fullCount + 1),
                          )
                        }
                        className="w-11 h-11 inline-flex items-center justify-center text-light-primary hover:bg-light-surface-container transition-colors"
                      >
                        <Icon name="add" className="text-[20px]" />
                      </button>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-gutter-sm pt-gutter-xs">
                    {editingPerBundleId === rate.id ? (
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
                          value={perBundle}
                          aria-label={t('opening.ticketsPerBundleAria')}
                          onChange={(e) => {
                            const val = parseIntDigits(e.target.value);
                            updateRate(rate.id, (r) => ({
                              ...r,
                              perBundle: val,
                              bundles: r.bundles.map((b) =>
                                b.mode === 'full' ? { ...b, perBundle: val } : b,
                              ),
                            }));
                          }}
                          className="w-20 min-h-[36px] px-gutter-sm rounded bg-light-surface-container-lowest border border-light-outline-variant font-mono text-mono-md text-center text-light-on-surface tabular-nums"
                        />
                        <button
                          type="button"
                          onClick={() => setEditingPerBundleId(null)}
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
                          onClick={() => setEditingPerBundleId(rate.id)}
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

                  {chhits.map((b, cIdx) => {
                    const cCount = bundleIssued(b);
                    const chhitBundleIdx = rate.bundles.indexOf(b);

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
                            <button
                              type="button"
                              aria-label={t('opening.removeChhit', { index: cIdx + 1 })}
                              onClick={() => {
                                updateRate(rate.id, (r) => ({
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
                              value={b.first === '' ? '' : b.first}
                              placeholder={t('opening.enterNo')}
                              onChange={(e) => {
                                const raw = e.target.value.replace(/[^\d]/g, '');
                                const nextFirst: number | '' = raw
                                  ? parseInt(raw, 10)
                                  : '';
                                updateRate(rate.id, (r) => ({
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
                                }));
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
                      updateRate(rate.id, (r) => ({
                        ...r,
                        bundles: [
                          ...r.bundles,
                          {
                            mode: 'chhit',
                            qty: 1,
                            perBundle: 0,
                            first: '',
                            last: '',
                            _autoLast: true,
                            firstReturned: 'all_sold',
                          },
                        ],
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

                <div className="pt-gutter-md border-t border-light-outline-variant">
                  <button
                    type="button"
                    disabled={isDuplicate}
                    onClick={() => handleCollapseRate(rate)}
                    className={`w-full inline-flex items-center justify-center gap-gutter-sm min-h-[44px] px-gutter-lg py-gutter-sm rounded-md bg-light-primary text-light-on-primary font-label text-label-lg transition-colors duration-state-change ease-state-change ${
                      isDuplicate
                        ? 'opacity-50 cursor-not-allowed'
                        : 'hover:bg-light-primary-container'
                    }`}
                  >
                    <Icon name="check" className="text-[20px]" />
                    <span data-design-text-token="label-lg">{t('common.save')}</span>
                  </button>
                </div>
              </div>
            </article>
          );
        })}
      </main>

      <footer className="sticky bottom-0 w-full z-30 bg-light-surface-container-lowest border-t border-light-outline-variant px-page-margin py-gutter-md shadow-lg flex flex-col gap-gutter-sm">
        {hasAnyDuplicate && (
          <p role="alert" className="font-label text-label-sm text-light-error">
            {t('validation.duplicateBody')}
          </p>
        )}
        <div className="flex items-center justify-between">
          <span
            data-design-text-token="label-md"
            className="font-label text-label-md text-light-on-surface-variant"
          >
            {t('opening.totalIssued')}
          </span>
          <span
            id="morning-footer-total"
            data-design-text-token="mono-lg"
            className="font-mono text-mono-lg text-light-on-surface tabular-nums"
          >
            {t('opening.tickets', { value: totalIssued })}
          </span>
        </div>
        <div className="grid grid-cols-3 gap-gutter-sm">
          <button
            type="button"
            onClick={() => onNavigate('trip')}
            data-component-id="button-tertiary"
            data-component-type="button"
            data-component-variant="tertiary"
            className="col-span-1 inline-flex items-center justify-center gap-gutter-xs min-h-[48px] px-gutter-md rounded-md border border-light-outline-variant bg-light-surface-container-low text-light-on-surface font-label text-label-lg"
          >
            <span data-design-text-token="label-lg">{t('common.back')}</span>
          </button>
          <button
            id="btn-save-morning"
            type="button"
            disabled={hasAnyDuplicate}
            onClick={() => onNavigate('closing')}
            data-component-id="button-primary"
            data-component-type="button"
            data-component-variant="primary"
            className={`col-span-2 inline-flex items-center justify-center gap-gutter-sm min-h-[48px] px-gutter-lg py-gutter-md rounded-md bg-light-primary text-light-on-primary font-label text-label-lg transition-colors duration-state-change ease-state-change ${
              hasAnyDuplicate
                ? 'opacity-50 cursor-not-allowed'
                : 'hover:bg-light-primary-container'
            }`}
          >
            <Icon name="lock" className="text-[20px]" />
            <span data-design-text-token="label-lg">{t('opening.save')}</span>
          </button>
        </div>
      </footer>
    </>
  );
}
