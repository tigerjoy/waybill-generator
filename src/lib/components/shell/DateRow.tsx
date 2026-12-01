import { useRef, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import Icon from '../ui/Icon.tsx';

type DateRowProps = {
  dateDisplay: string;
  editable?: boolean;
  compact?: boolean;
  dateISO?: string;
  onDateChange?: (nextISO: string) => void;
  trailing?: ReactNode;
};

export default function DateRow({
  dateDisplay,
  editable = false,
  compact = false,
  dateISO = '',
  onDateChange,
  trailing,
}: DateRowProps) {
  const { t } = useTranslation();
  const inputRef = useRef<HTMLInputElement>(null);

  if (editable) {
    return (
      <div
        data-component-id="card-interactive-2"
        data-component-type="card"
        data-component-variant="interactive"
        className="relative w-full rounded-md bg-light-surface-container-lowest border border-light-outline-variant px-gutter-md py-gutter-sm flex items-center justify-between gap-gutter-md hover:bg-light-surface-container-low transition-colors duration-state-change ease-state-change cursor-pointer"
      >
        <input
          ref={inputRef}
          id="waybill-date-input"
          type="date"
          value={dateISO}
          aria-label={t('shell.wayBillDate')}
          onClick={() => {
            try {
              inputRef.current?.showPicker?.();
            } catch {
              // ignore unsupported showPicker
            }
          }}
          onChange={(e) => onDateChange?.(e.target.value)}
          className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
        />
        <div className="flex items-center gap-gutter-md">
          <Icon name="calendar_today" className="text-light-primary text-[20px]" />
          <div className="flex flex-col">
            <span
              data-design-text-token="label-sm"
              className="font-label text-label-sm text-light-on-surface-variant"
            >
              {t('shell.wayBillDate')}
            </span>
            <span
              id="waybill-date-display"
              data-design-text-token="title-md"
              className="font-title text-title-md text-light-on-surface tabular-nums"
            >
              {dateDisplay}
            </span>
          </div>
        </div>
        {trailing ?? (
          <Icon name="expand_more" className="text-light-outline text-[20px]" />
        )}
      </div>
    );
  }

  if (compact) {
    return (
      <div className="flex items-center justify-between gap-gutter-sm">
        <span className="inline-flex items-center gap-gutter-xs font-label text-label-sm text-light-on-surface-variant tabular-nums">
          <Icon name="calendar_today" className="text-[14px] text-light-primary" />
          <span>{dateDisplay}</span>
        </span>
        {trailing}
      </div>
    );
  }

  return (
    <div
      data-component-id="card-interactive-2"
      data-component-type="card"
      data-component-variant="interactive"
      className="w-full rounded-md bg-light-surface-container-lowest border border-light-outline-variant px-gutter-md py-gutter-sm flex items-center justify-between gap-gutter-md"
    >
      <div className="flex items-center gap-gutter-md">
        <Icon name="calendar_today" className="text-light-primary text-[20px]" />
        <div className="flex flex-col">
          <span
            data-design-text-token="label-sm"
            className="font-label text-label-sm text-light-on-surface-variant"
          >
            {t('shell.wayBillDate')}
          </span>
          <span
            data-design-text-token="title-md"
            className="font-title text-title-md text-light-on-surface tabular-nums"
          >
            {dateDisplay}
          </span>
        </div>
      </div>
      {trailing}
    </div>
  );
}
