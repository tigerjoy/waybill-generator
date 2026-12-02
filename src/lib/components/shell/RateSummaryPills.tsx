import { useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';

export type RateSummaryPillItem = {
  id: string;
  price: number | '';
  count: number;
  isError?: boolean;
};

type RateSummaryPillsProps = {
  items: RateSummaryPillItem[];
  activeId: string | null;
  ariaLabel: string;
  onSelect: (id: string) => void;
};

/**
 * Tracks expanded rate cards and smoothly scrolls the selected card into view
 * just below the sticky StepHeader when triggered from a summary pill.
 */
export function useRateCardScroll(activeId: string | null) {
  const cardRefs = useRef<Record<string, HTMLElement | null>>({});
  const pendingScrollId = useRef<string | null>(null);

  const scrollToCard = (id: string) => {
    const el = cardRefs.current[id];
    if (!el) return;
    const header = document.querySelector('header.sticky');
    const offset = header ? header.getBoundingClientRect().bottom + 12 : 12;
    const top = Math.max(
      0,
      el.getBoundingClientRect().top + window.scrollY - offset,
    );
    window.scrollTo({ top, behavior: 'smooth' });
  };

  useEffect(() => {
    if (pendingScrollId.current && pendingScrollId.current === activeId) {
      const id = pendingScrollId.current;
      pendingScrollId.current = null;
      scrollToCard(id);
    }
  }, [activeId]);

  const requestScrollTo = (id: string) => {
    if (activeId === id) {
      scrollToCard(id);
    } else {
      pendingScrollId.current = id;
    }
  };

  const registerCard = (id: string) => (el: HTMLElement | null) => {
    cardRefs.current[id] = el;
  };

  return { registerCard, requestScrollTo };
}

/** Compact per-rate pill strip shown in the Opening and Closing step headers. */
export default function RateSummaryPills({
  items,
  activeId,
  ariaLabel,
  onSelect,
}: RateSummaryPillsProps) {
  const { t } = useTranslation();

  if (items.length === 0) return null;

  return (
    <div
      role="group"
      aria-label={ariaLabel}
      className="flex flex-wrap items-center gap-gutter-xs"
    >
      {items.map((item) => {
        const isSelected = item.id === activeId;
        return (
          <button
            key={item.id}
            type="button"
            aria-pressed={isSelected}
            onClick={() => onSelect(item.id)}
            className={`inline-flex items-center font-mono text-label-sm px-gutter-sm py-gutter-xs rounded-full border tabular-nums transition-colors duration-state-change ease-state-change ${
              item.isError
                ? 'bg-light-error-container text-light-error border-light-error'
                : isSelected
                  ? 'bg-light-primary text-light-on-primary border-light-primary'
                  : 'bg-light-surface-container-lowest text-light-on-surface border-light-outline-variant hover:bg-light-surface-container'
            }`}
          >
            {t('opening.rateSummaryPill', {
              price: item.price === '' ? '—' : item.price,
              issued: item.count,
            })}
          </button>
        );
      })}
    </div>
  );
}
