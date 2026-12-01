import { useTranslation } from 'react-i18next';
import Icon from '../ui/Icon.tsx';

type StageTabsProps = {
  active: 'opening' | 'closing';
  onSelect: (stage: 'opening' | 'closing') => void;
};

export default function StageTabs({ active, onSelect }: StageTabsProps) {
  const { t } = useTranslation();
  const isOpening = active === 'opening';

  return (
    <div
      data-component-id="tabs-with-icon"
      data-component-type="tabs"
      data-component-variant="with-icon"
      className="w-full"
    >
      <div
        role="tablist"
        aria-label={t('shell.wayBillStage')}
        className="grid grid-cols-2 p-gutter-xs rounded-full bg-light-surface-container border border-light-outline-variant"
      >
        <button
          role="tab"
          id="tab-morning"
          type="button"
          aria-selected={isOpening}
          tabIndex={isOpening ? 0 : -1}
          onClick={() => onSelect('opening')}
          className={`min-h-[44px] px-gutter-sm rounded-full font-label text-label-md inline-flex items-center justify-center gap-gutter-xs transition-colors duration-state-change ease-state-change ${
            isOpening
              ? 'bg-light-primary text-light-on-primary'
              : 'text-light-on-surface-variant hover:text-light-on-surface'
          }`}
        >
          <Icon name="confirmation_number" className="text-[18px]" />
          <span data-design-text-token="label-md">{t('shell.opening')}</span>
        </button>

        <button
          role="tab"
          id="tab-evening"
          type="button"
          aria-selected={!isOpening}
          tabIndex={!isOpening ? 0 : -1}
          onClick={() => onSelect('closing')}
          className={`min-h-[44px] px-gutter-sm rounded-full font-label text-label-md inline-flex items-center justify-center gap-gutter-xs transition-colors duration-state-change ease-state-change ${
            !isOpening
              ? 'bg-light-primary text-light-on-primary'
              : 'text-light-on-surface-variant hover:text-light-on-surface'
          }`}
        >
          <Icon name="receipt_long" className="text-[18px]" />
          <span data-design-text-token="label-md">{t('shell.closing')}</span>
        </button>
      </div>
    </div>
  );
}
