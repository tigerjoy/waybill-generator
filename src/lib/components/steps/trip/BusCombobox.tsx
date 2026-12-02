import { useEffect, useRef, useState, type InputHTMLAttributes } from 'react';
import { useTranslation } from 'react-i18next';
import { isEnterKey } from '../../../keyboard.ts';
import Icon from '../../ui/Icon.tsx';

type BusComboboxProps = {
  value: string;
  savedBuses: string[];
  enterKeyHint?: InputHTMLAttributes<HTMLInputElement>['enterKeyHint'];
  onChange: (nextBus: string) => void;
  onSaveBus: (newBus: string) => void;
};

export default function BusCombobox({
  value,
  savedBuses,
  enterKeyHint = 'next',
  onChange,
  onSaveBus,
}: BusComboboxProps) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const [filterText, setFilterText] = useState('');
  const wrapperRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const handleDocClick = (e: MouseEvent) => {
      if (
        wrapperRef.current &&
        !wrapperRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    };
    document.addEventListener('click', handleDocClick);
    return () => document.removeEventListener('click', handleDocClick);
  }, []);

  const query = filterText.trim().toUpperCase();
  const typedQuery = value.trim().toUpperCase();
  const matches = savedBuses.filter(
    (bus) => !query || bus.toUpperCase().includes(query),
  );
  const showSaveOption =
    typedQuery.length > 0 &&
    savedBuses.every((b) => b.toUpperCase() !== typedQuery);

  return (
    <div
      ref={wrapperRef}
      id="bus-combobox-wrapper"
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
          setOpen(false);
        }
      }}
      className="relative flex flex-col gap-gutter-xs w-full"
    >
      <label
        htmlFor="bus-number-input"
        data-design-text-token="label-md"
        className="font-label text-label-md text-light-on-surface-variant"
      >
        {t('bus.label')}
      </label>
      <div className="relative flex items-center">
        <input
          ref={inputRef}
          id="bus-number-input"
          type="text"
          enterKeyHint={enterKeyHint}
          role="combobox"
          aria-autocomplete="list"
          aria-expanded={open}
          aria-controls="bus-number-listbox"
          value={value}
          placeholder={t('bus.placeholder')}
          autoComplete="off"
          onFocus={() => {
            setFilterText('');
            setOpen(true);
          }}
          onChange={(e) => {
            const next = e.target.value;
            onChange(next);
            setFilterText(next);
            setOpen(true);
          }}
          onKeyDown={(e) => {
            if (e.key === 'Escape' || isEnterKey(e)) {
              setOpen(false);
            }
          }}
          className="w-full min-h-[48px] pl-gutter-md pr-12 py-gutter-sm rounded bg-light-surface-container-lowest border border-light-outline-variant font-mono text-mono-md text-light-on-surface uppercase placeholder:text-light-outline focus:border-light-primary focus:ring-2 focus:ring-light-primary/20 focus:outline-none"
        />
        <button
          id="bus-dropdown-toggle"
          type="button"
          tabIndex={-1}
          aria-label={t('bus.showSaved')}
          aria-expanded={open}
          aria-controls="bus-number-listbox"
          onClick={() => {
            if (open) {
              setOpen(false);
            } else {
              setFilterText('');
              setOpen(true);
              inputRef.current?.focus();
            }
          }}
          className="absolute right-1 inline-flex items-center justify-center w-10 h-10 rounded text-light-on-surface-variant hover:bg-light-surface-container transition-colors duration-state-change ease-state-change"
        >
          <Icon name={open ? 'expand_less' : 'expand_more'} className="text-[20px]" />
        </button>
      </div>
      <span
        data-design-text-token="label-sm"
        className="font-label text-label-sm text-light-on-surface-variant"
      >
        {t('bus.hint')}
      </span>

      {open && (
        <ul
          id="bus-number-listbox"
          role="listbox"
          aria-label={t('bus.savedList')}
          className="absolute left-0 right-0 top-[76px] z-30 rounded-md bg-light-surface-container-lowest border border-light-outline-variant shadow-lg py-gutter-xs max-h-56 overflow-y-auto"
        >
          {matches.map((bus) => {
            const selected =
              bus.toUpperCase() === value.trim().toUpperCase();
            return (
              <li
                key={bus}
                role="option"
                aria-selected={selected}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => {
                  onChange(bus);
                  setOpen(false);
                }}
                className="px-gutter-md py-gutter-sm min-h-[44px] flex items-center justify-between gap-gutter-sm cursor-pointer hover:bg-light-surface-container-low font-mono text-mono-md text-light-on-surface"
              >
                <span>{bus}</span>
                <span className="font-label text-label-sm text-light-on-surface-variant">
                  {t('bus.saved')}
                </span>
              </li>
            );
          })}

          {showSaveOption && (
            <li
              role="option"
              aria-selected={false}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => {
                onSaveBus(typedQuery);
                onChange(typedQuery);
                setOpen(false);
              }}
              className="px-gutter-md py-gutter-sm min-h-[44px] flex items-center gap-gutter-sm cursor-pointer hover:bg-light-surface-container-low text-light-primary font-label text-label-md border-t border-light-outline-variant"
            >
              <Icon name="add_circle_outline" className="text-[18px]" />
              <span>{t('bus.save', { value: typedQuery })}</span>
            </li>
          )}
        </ul>
      )}
    </div>
  );
}
