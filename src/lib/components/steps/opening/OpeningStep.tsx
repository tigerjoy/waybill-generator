import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { formatRateSubtitle } from '../../../i18n/labels.ts';
import {
  hasDuplicatePrice,
  isDuplicateRatePrice,
  isEmptyRate,
  rateIssued,
} from '../../../calculations.ts';
import { parseOptionalDigits } from '../../../format.ts';
import { isEnterKey } from '../../../keyboard.ts';
import { createRatesFromSaved } from '../../../storage.ts';
import type { Rate, Step } from '../../../types.ts';
import type { UiMode } from '../../../uiMode.ts';
import DateRow from '../../shell/DateRow.tsx';
import RateSummaryPills, {
  useRateCardScroll,
} from '../../shell/RateSummaryPills.tsx';
import StepHeader from '../../shell/StepHeader.tsx';
import Icon from '../../ui/Icon.tsx';
import StatusPill from '../../ui/StatusPill.tsx';
import OpeningTabularView from './OpeningTabularView.tsx';
import RateIssuedEditor from './RateIssuedEditor.tsx';

type OpeningStepProps = {
  dateDisplay: string;
  rates: Rate[];
  savedRates: number[];
  uiMode: UiMode;
  onChangeRates: (next: Rate[]) => void;
  onSaveRate: (price: number) => void;
  onNavigate: (step: Step) => void;
  onOpenMenu: () => void;
};

export default function OpeningStep({
  dateDisplay,
  rates,
  savedRates,
  uiMode,
  onChangeRates,
  onSaveRate,
  onNavigate,
  onOpenMenu,
}: OpeningStepProps) {
  const { t } = useTranslation();
  const [activeId, setActiveId] = useState<string | null>(
    rates[0]?.id ?? null,
  );
  const [editingPriceId, setEditingPriceId] = useState<string | null>(null);
  const priceInputRef = useRef<HTMLInputElement | null>(null);
  const didPrefillRef = useRef(false);

  // Prefill from savedRates once if arriving at Opening with no rates yet.
  useEffect(() => {
    if (didPrefillRef.current) return;
    didPrefillRef.current = true;

    const nonEmpty = rates.filter((r) => !isEmptyRate(r));
    if (nonEmpty.length === 0 && savedRates.length > 0) {
      const prefilled = createRatesFromSaved(savedRates);
      if (prefilled.length > 0) {
        onChangeRates(prefilled);
        setActiveId((prev) => prev ?? prefilled[0].id);
      }
    }
  }, [rates, savedRates, onChangeRates]);

  useEffect(() => {
    if (editingPriceId) {
      priceInputRef.current?.focus();
      priceInputRef.current?.select();
    }
  }, [editingPriceId]);

  const nonEmptyRates = rates.filter((r) => !isEmptyRate(r));
  const totalIssued = rates.reduce((sum, r) => sum + rateIssued(r), 0);
  const hasAnyDuplicate = hasDuplicatePrice(nonEmptyRates);
  const { registerCard, requestScrollTo } = useRateCardScroll(activeId);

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
  };

  return (
    <>
      <StepHeader
        title={t('opening.title')}
        currentStep="opening"
        onNavigate={onNavigate}
        onOpenMenu={onOpenMenu}
        badges={
          <StatusPill
            variant="secondary"
            icon={<Icon name="confirmation_number" className="text-[16px]" />}
          >
            {t('shell.opening')}
          </StatusPill>
        }
      >
        <DateRow compact dateDisplay={dateDisplay} />

        {uiMode === 'present' && (
          <RateSummaryPills
            items={rates.map((rate) => ({
              id: rate.id,
              price: rate.price,
              count: rateIssued(rate),
              isError: isDuplicateRatePrice(rates, rate.id, rate.price),
            }))}
            activeId={activeId}
            ariaLabel={t('opening.ticketSummary')}
            onSelect={(id) => {
              setActiveId(id);
              setEditingPriceId(null);
              requestScrollTo(id);
            }}
          />
        )}
      </StepHeader>

      <main className="flex-1 px-page-margin py-gutter-lg flex flex-col gap-gutter-md pb-8">
        {uiMode === 'tabular' ? (
          <OpeningTabularView
            rates={rates}
            onChangeRates={onChangeRates}
            onSaveRate={onSaveRate}
          />
        ) : (
          <>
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
              const isDuplicate = isDuplicateRatePrice(rates, rate.id, rate.price);
              const isEditingPrice =
                editingPriceId === rate.id || rate.price === '' || isDuplicate;
              const availableSavedRates = savedRates.filter(
                (saved) =>
                  !rates.some((other) => other.id !== rate.id && other.price === saved),
              );

              if (rate.id !== activeId) {
                return (
                  <button
                    key={rate.id}
                    type="button"
                    aria-expanded={false}
                    onClick={() => {
                      setActiveId(rate.id);
                      setEditingPriceId(null);
                    }}
                    className={`w-full text-left rounded-md bg-light-surface-container-lowest border px-gutter-md py-gutter-md flex items-center justify-between gap-gutter-sm hover:bg-light-surface-container-low transition-colors duration-state-change ease-state-change cursor-pointer ${
                      isDuplicate ? 'border-light-error' : 'border-light-outline-variant'
                    }`}
                  >
                    <div className="flex flex-col gap-0.5 min-w-0">
                      <span
                        data-design-text-token="mono-md"
                        className={`font-mono text-mono-md tabular-nums font-bold ${
                          isDuplicate ? 'text-light-error' : 'text-light-primary'
                        }`}
                      >
                        ₹{priceText === '' ? '—' : priceText}
                      </span>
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

                    <Icon
                      name="expand_more"
                      className="text-light-outline text-[20px] shrink-0"
                    />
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
                            enterKeyHint="done"
                            value={rate.price}
                            aria-label={t('opening.ticketPriceAria')}
                            aria-invalid={isDuplicate}
                            placeholder="0"
                            onChange={(e) => {
                              const price = parseOptionalDigits(e.target.value);
                              updateRate(rate.id, (r) => ({ ...r, price }));
                            }}
                            onKeyDown={(e) => {
                              if (isEnterKey(e)) {
                                e.preventDefault();
                                e.currentTarget.blur();
                              }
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

                    <RateIssuedEditor
                      rate={rate}
                      onChange={(updater) => updateRate(rate.id, updater)}
                    />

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
                        <span data-design-text-token="label-lg">
                          {t('common.save')}
                        </span>
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </>
        )}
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
