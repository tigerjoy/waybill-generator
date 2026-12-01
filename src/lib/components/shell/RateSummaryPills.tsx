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
