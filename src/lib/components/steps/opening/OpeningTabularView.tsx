import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  isDuplicateRatePrice,
  isEmptyRate,
  rateIssued,
  sortRatesByPrice,
} from '../../../calculations.ts';
import type { Rate } from '../../../types.ts';
import Icon from '../../ui/Icon.tsx';
import TicketEntryModal from '../../ui/TicketEntryModal.tsx';
import RateIssuedEditor from './RateIssuedEditor.tsx';

type OpeningTabularViewProps = {
  rates: Rate[];
  savedRates: number[];
  onChangeRates: (next: Rate[]) => void;
  onSaveRate: (price: number) => void;
};

const MIN_ROWS = 12;

function parseRateText(raw: string): number | '' {
  const cleaned = raw.replace(/[^\d.]/g, '');
  if (!cleaned) return '';
  const firstDot = cleaned.indexOf('.');
  const normalized =
    firstDot === -1
      ? cleaned
      : `${cleaned.slice(0, firstDot + 1)}${cleaned.slice(firstDot + 1).replace(/\./g, '')}`;
  const num = parseFloat(normalized);
  return Number.isFinite(num) && num > 0 ? num : '';
}

function formatRateCell(price: number | ''): string {
  if (price === '' || !Number.isFinite(price)) return '';
  return Number(price).toFixed(2);
}

function buildInitialSlots(rates: Rate[]): Array<string | null> {
  const nonEmpty = sortRatesByPrice(rates.filter((r) => !isEmptyRate(r)));
  const count = Math.max(MIN_ROWS, nonEmpty.length);
  const slots: Array<string | null> = nonEmpty.map((r) => r.id);
  while (slots.length < count) slots.push(null);
  return slots;
}

/**
 * Paper-waybill-style tabular view for Morning Opening:
 * 12+ rows with inline rate inputs (persisted onBlur) and modal ticket entry.
 */
export default function OpeningTabularView({
  rates,
  savedRates,
  onChangeRates,
  onSaveRate,
}: OpeningTabularViewProps) {
  const { t } = useTranslation();
  const didPrefillRef = useRef(false);
  const rateInputRefs = useRef<Array<HTMLInputElement | null>>([]);
  const shakeTimerRef = useRef<number | null>(null);

  const [slots, setSlots] = useState<Array<string | null>>(() =>
    buildInitialSlots(rates),
  );
  const [editingRow, setEditingRow] = useState<number | null>(null);
  const [draftPrice, setDraftPrice] = useState('');
  const [shakeRow, setShakeRow] = useState<number | null>(null);
  const [showRateFirstHint, setShowRateFirstHint] = useState(false);

  const [modalRateId, setModalRateId] = useState<string | null>(null);
  const [draftRate, setDraftRate] = useState<Rate | null>(null);

  // Prefill from savedRates in ascending order once when starting a blank waybill.
  useEffect(() => {
    if (didPrefillRef.current) return;
    didPrefillRef.current = true;

    const nonEmpty = rates.filter((r) => !isEmptyRate(r));
    if (nonEmpty.length === 0 && savedRates.length > 0) {
      const uniqueSorted = [...new Set(savedRates)]
        .filter((p) => Number.isFinite(p) && p > 0)
        .sort((a, b) => a - b);

      if (uniqueSorted.length > 0) {
        const base = Date.now();
        const prefilled: Rate[] = uniqueSorted.map((price, idx) => ({
          id: `r${base}_${idx}`,
          price,
          bundles: [],
          returnedFullCount: 0,
          returnedChhits: [],
        }));
        onChangeRates(prefilled);
        const nextSlots: Array<string | null> = prefilled.map((r) => r.id);
        while (nextSlots.length < Math.max(MIN_ROWS, prefilled.length)) {
          nextSlots.push(null);
        }
        setSlots(nextSlots);
      }
    }
  }, [rates, savedRates, onChangeRates]);

  // Keep slots synced if rates are updated externally (e.g. mode switch).
  useEffect(() => {
    const rateIds = new Set(rates.map((r) => r.id));
    setSlots((prev) => {
      const assigned = new Set(prev.filter((id): id is string => id !== null));
      const missing = sortRatesByPrice(
        rates.filter((r) => !isEmptyRate(r) && !assigned.has(r.id)),
      );
      if (missing.length === 0 && prev.every((id) => id === null || rateIds.has(id))) {
        return prev;
      }
      const cleaned = prev.map((id) => (id && rateIds.has(id) ? id : null));
      for (const m of missing) {
        const emptyIdx = cleaned.indexOf(null);
        if (emptyIdx !== -1) cleaned[emptyIdx] = m.id;
        else cleaned.push(m.id);
      }
      while (cleaned.length < MIN_ROWS) cleaned.push(null);
      return cleaned;
    });
  }, [rates]);

  useEffect(() => {
    return () => {
      if (shakeTimerRef.current !== null) {
        window.clearTimeout(shakeTimerRef.current);
      }
    };
  }, []);

  const rateById = new Map(rates.map((r) => [r.id, r]));

  const triggerShake = (rowIdx: number) => {
    if (shakeTimerRef.current !== null) {
      window.clearTimeout(shakeTimerRef.current);
    }
    setShakeRow(null);
    window.requestAnimationFrame(() => {
      setShakeRow(rowIdx);
      setShowRateFirstHint(true);
      rateInputRefs.current[rowIdx]?.focus();
      shakeTimerRef.current = window.setTimeout(() => {
        setShakeRow(null);
      }, 420);
    });
  };

  const commitRateInput = (rowIdx: number, raw: string): Rate | null => {
    const parsed = parseRateText(raw);
    const existingId = slots[rowIdx];
    const existing = existingId ? rateById.get(existingId) : undefined;

    if (parsed === '') {
      if (existing) {
        if (rateIssued(existing) === 0 && existing.bundles.length === 0) {
          onChangeRates(rates.filter((r) => r.id !== existing.id));
          setSlots((prev) => prev.map((id, i) => (i === rowIdx ? null : id)));
        } else {
          onChangeRates(
            rates.map((r) => (r.id === existing.id ? { ...r, price: '' } : r)),
          );
        }
      }
      return null;
    }

    onSaveRate(parsed);

    if (existing) {
      const updated = { ...existing, price: parsed };
      onChangeRates(rates.map((r) => (r.id === existing.id ? updated : r)));
      return updated;
    }

    const newRate: Rate = {
      id: `r${Date.now()}_${rowIdx}`,
      price: parsed,
      bundles: [],
      returnedFullCount: 0,
      returnedChhits: [],
    };
    onChangeRates([...rates.filter((r) => !isEmptyRate(r)), newRate]);
    setSlots((prev) => prev.map((id, i) => (i === rowIdx ? newRate.id : id)));
    return newRate;
  };

  const handleOpenIssuedModal = (rowIdx: number) => {
    const slotId = slots[rowIdx];
    let targetRate = slotId ? rateById.get(slotId) : undefined;

    // If user typed a rate and immediately tapped Issued before blur finished, commit first.
    if (!targetRate || targetRate.price === '') {
      const liveValue =
        editingRow === rowIdx
          ? draftPrice
          : rateInputRefs.current[rowIdx]?.value ?? '';
      const committed = commitRateInput(rowIdx, liveValue);
      setEditingRow(null);
      if (committed) {
        targetRate = committed;
      }
    }

    if (!targetRate || targetRate.price === '') {
      triggerShake(rowIdx);
      return;
    }

    setShowRateFirstHint(false);
    setModalRateId(targetRate.id);
    setDraftRate({
      ...targetRate,
      bundles: targetRate.bundles.map((b) => ({ ...b })),
      returnedChhits: targetRate.returnedChhits.map((c) => ({ ...c })),
    });
  };

  const handleSaveModal = () => {
    if (!modalRateId || !draftRate) return;
    onChangeRates(
      rates.map((r) => (r.id === modalRateId ? draftRate : r)),
    );
    setModalRateId(null);
    setDraftRate(null);
  };

  const handleAddRow = () => {
    const nextIdx = slots.length;
    setSlots((prev) => [...prev, null]);
    window.requestAnimationFrame(() => {
      rateInputRefs.current[nextIdx]?.focus();
    });
  };

  return (
    <div className="flex flex-col gap-gutter-md">
      {showRateFirstHint && (
        <div
          role="status"
          aria-live="polite"
          className="rounded-md bg-light-error-container border border-light-error/30 px-gutter-md py-gutter-sm flex items-center gap-gutter-sm text-light-on-error-container"
        >
          <Icon name="info" className="text-[18px] shrink-0" />
          <span className="font-label text-label-sm">
            {t('opening.enterRateFirst')}
          </span>
        </div>
      )}

      <div className="w-full rounded-sm bg-light-surface-container-lowest border-2 border-light-secondary/75 shadow-sm overflow-hidden">
        <table className="w-full table-fixed border-collapse">
          <colgroup>
            <col className="w-[42%]" />
            <col className="w-[58%]" />
          </colgroup>
          <thead>
            <tr className="border-b-2 border-light-secondary/75 bg-light-surface-container-low/50">
              <th
                scope="col"
                className="border-r border-light-secondary/60 px-gutter-sm py-2.5 text-center font-title text-label-md text-light-secondary"
              >
                {t('opening.tabularRateHeader')}
              </th>
              <th
                scope="col"
                className="px-gutter-sm py-2.5 text-center font-title text-label-md text-light-secondary"
              >
                {t('opening.tabularIssuedHeader')}
              </th>
            </tr>
          </thead>
          <tbody>
            {slots.map((slotId, idx) => {
              const rate = slotId ? rateById.get(slotId) : undefined;
              const isEditing = editingRow === idx;
              const isShaking = shakeRow === idx;
              const hasPrice =
                rate !== undefined &&
                rate.price !== '' &&
                Number.isFinite(rate.price);
              const isDuplicate =
                rate !== undefined &&
                isDuplicateRatePrice(rates, rate.id, rate.price);
              const issuedCount = rate ? rateIssued(rate) : 0;

              return (
                <tr
                  key={slotId ?? `blank-${idx}`}
                  className="border-b border-light-secondary/45 last:border-b-0 h-11"
                >
                  <td
                    className={`border-r border-light-secondary/60 p-0 align-middle ${
                      isShaking
                        ? 'animate-wb-shake bg-light-error-container/50'
                        : isDuplicate
                          ? 'bg-light-error-container/40'
                          : ''
                    }`}
                  >
                    <input
                      ref={(el) => {
                        rateInputRefs.current[idx] = el;
                      }}
                      type="text"
                      inputMode="decimal"
                      aria-label={`${t('opening.tabularRateHeader')} ${idx + 1}`}
                      aria-invalid={isDuplicate}
                      value={
                        isEditing
                          ? draftPrice
                          : rate
                            ? formatRateCell(rate.price)
                            : ''
                      }
                      onFocus={() => {
                        setEditingRow(idx);
                        setDraftPrice(
                          rate && rate.price !== '' ? String(rate.price) : '',
                        );
                        setShowRateFirstHint(false);
                      }}
                      onChange={(e) => {
                        setDraftPrice(e.target.value);
                      }}
                      onBlur={(e) => {
                        commitRateInput(idx, e.target.value);
                        setEditingRow(null);
                      }}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.currentTarget.blur();
                        }
                      }}
                      className={`w-full h-11 px-gutter-sm bg-transparent border-0 text-center font-mono text-mono-md font-bold tabular-nums focus:outline-none focus:ring-2 focus:ring-inset ${
                        isShaking || isDuplicate
                          ? 'text-light-error focus:ring-light-error'
                          : 'text-light-secondary focus:ring-light-primary/40 focus:bg-light-surface-container-low/50'
                      }`}
                    />
                  </td>
                  <td className="p-0 align-middle">
                    <button
                      type="button"
                      onClick={() => handleOpenIssuedModal(idx)}
                      aria-label={
                        hasPrice
                          ? `${t('opening.tabularIssuedHeader')} ₹${rate.price}`
                          : `${t('opening.tabularIssuedHeader')} ${idx + 1}`
                      }
                      className="w-full h-11 px-gutter-sm flex items-center justify-center font-mono text-mono-md tabular-nums transition-colors hover:bg-light-surface-container-low/70 focus:outline-none focus:ring-2 focus:ring-inset focus:ring-light-primary/40"
                    >
                      {hasPrice ? (
                        issuedCount > 0 ? (
                          <span className="text-light-on-surface font-semibold">
                            {issuedCount}
                          </span>
                        ) : (
                          <span className="font-label text-label-sm text-light-outline">
                            {t('opening.tapToEnter')}
                          </span>
                        )
                      ) : (
                        <span aria-hidden="true" />
                      )}
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <button
        type="button"
        onClick={handleAddRow}
        className="w-full inline-flex items-center justify-center gap-gutter-sm min-h-[44px] px-gutter-lg py-gutter-sm rounded-md border border-dashed border-light-secondary/60 bg-light-surface-container-lowest text-light-secondary font-label text-label-lg hover:bg-light-surface-container-low transition-colors"
      >
        <Icon name="add" className="text-[20px]" />
        <span>{t('opening.addRow')}</span>
      </button>

      <TicketEntryModal
        open={Boolean(draftRate)}
        title={
          draftRate
            ? t('opening.issuedModalTitle', { price: draftRate.price })
            : ''
        }
        badge={
          draftRate ? (
            <span className="font-label text-label-sm text-on-success-container bg-success-container px-2 py-0.5 rounded-full tabular-nums shrink-0">
              {t('opening.issued', { value: rateIssued(draftRate) })}
            </span>
          ) : null
        }
        onCancel={() => {
          setModalRateId(null);
          setDraftRate(null);
        }}
        onSave={handleSaveModal}
      >
        {draftRate && (
          <RateIssuedEditor
            rate={draftRate}
            autoFocusDirect={draftRate.issuedInputMode === 'direct'}
            onChange={(updater) =>
              setDraftRate((prev) => (prev ? updater(prev) : prev))
            }
          />
        )}
      </TicketEntryModal>
    </div>
  );
}
