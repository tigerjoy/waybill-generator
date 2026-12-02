import { useTranslation } from 'react-i18next';
import type { TicketInputMode } from '../../types.ts';

type TicketModeToggleProps = {
  mode: TicketInputMode;
  onChange: (next: TicketInputMode) => void;
};

/** Segmented toggle between bundle-helper entry and direct ticket count entry. */
export default function TicketModeToggle({
  mode,
  onChange,
}: TicketModeToggleProps) {
  const { t } = useTranslation();

  const options: ReadonlyArray<{ value: TicketInputMode; label: string }> = [
    { value: 'bundles', label: t('opening.modeBundles') },
    { value: 'direct', label: t('opening.modeDirect') },
  ];

  return (
    <div
      role="group"
      aria-label={t('opening.inputModeLabel')}
      className="grid grid-cols-2 gap-1 rounded-md bg-light-surface-container-low border border-light-outline-variant p-1"
    >
      {options.map((opt) => {
        const active = mode === opt.value;
        return (
          <button
            key={opt.value}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(opt.value)}
            className={`min-h-[38px] px-gutter-sm rounded-sm font-label text-label-md transition-colors duration-state-change ease-state-change ${
              active
                ? 'bg-light-primary text-light-on-primary shadow-sm'
                : 'text-light-on-surface-variant hover:bg-light-surface-container'
            }`}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}
