import { useEffect, useRef, useState, type InputHTMLAttributes } from 'react';
import { isEnterKey } from '../../../keyboard.ts';
import Icon from '../../ui/Icon.tsx';

export type SavedOption = { value: string; detail?: string };

type SavedValueComboboxProps = {
  id: string;
  label: string;
  placeholder: string;
  hint: string;
  listLabel: string;
  showSavedLabel: string;
  savedLabel: string;
  saveLabel: string;
  value: string;
  options: readonly SavedOption[];
  showSave: boolean;
  uppercase?: boolean;
  enterKeyHint?: InputHTMLAttributes<HTMLInputElement>['enterKeyHint'];
  onChange: (next: string) => void;
  onSelect: (option: SavedOption) => void;
  onSave: () => void;
};

/**
 * Text field with a saved-value dropdown. Values are only ever stored through
 * the explicit "Save …" row — typing alone changes just the current waybill.
 */
export default function SavedValueCombobox({
  id,
  label,
  placeholder,
  hint,
  listLabel,
  showSavedLabel,
  savedLabel,
  saveLabel,
  value,
  options,
  showSave,
  uppercase = false,
  enterKeyHint = 'next',
  onChange,
  onSelect,
  onSave,
}: SavedValueComboboxProps) {
  const [open, setOpen] = useState(false);
  const [filterText, setFilterText] = useState('');
  const wrapperRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('click', onDocClick);
    return () => document.removeEventListener('click', onDocClick);
  }, []);

  const query = filterText.trim().toLocaleUpperCase();
  const typedQuery = value.trim().toLocaleUpperCase();
  const matches = options.filter(
    (option) => !query || option.value.toLocaleUpperCase().includes(query),
  );
  const hasExactMatch = options.some(
    (option) => option.value.toLocaleUpperCase() === typedQuery,
  );
  const canSave = showSave && typedQuery.length > 0 && !hasExactMatch;

  return (
    <div
      ref={wrapperRef}
      id={`${id}-wrapper`}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
          setOpen(false);
        }
      }}
      className="relative flex flex-col gap-gutter-xs w-full"
    >
      <label htmlFor={id} className="font-label text-label-md text-light-on-surface-variant">
        {label}
      </label>
      <div className="relative flex items-center">
        <input
          ref={inputRef}
          id={id}
          type="text"
          enterKeyHint={enterKeyHint}
          role="combobox"
          aria-autocomplete="list"
          aria-expanded={open}
          aria-controls={`${id}-listbox`}
          value={value}
          placeholder={placeholder}
          autoComplete="off"
          onFocus={() => {
            setFilterText('');
            setOpen(true);
          }}
          onChange={(e) => {
            onChange(e.target.value);
            setFilterText(e.target.value);
            setOpen(true);
          }}
          onKeyDown={(e) => {
            if (e.key === 'Escape' || isEnterKey(e)) setOpen(false);
          }}
          className={`w-full min-h-[48px] pl-gutter-md pr-12 py-gutter-sm rounded bg-light-surface-container-lowest border border-light-outline-variant font-body text-body-lg text-light-on-surface placeholder:text-light-outline focus:border-light-primary focus:ring-2 focus:ring-light-primary/20 focus:outline-none ${
            uppercase ? 'font-mono text-mono-md uppercase' : ''
          }`}
        />
        <button
          id={`${id}-toggle`}
          type="button"
          tabIndex={-1}
          aria-label={showSavedLabel}
          aria-expanded={open}
          aria-controls={`${id}-listbox`}
          onClick={() => {
            if (open) {
              setOpen(false);
            } else {
              setFilterText('');
              setOpen(true);
              inputRef.current?.focus();
            }
          }}
          className="absolute right-1 inline-flex items-center justify-center w-10 h-10 rounded text-light-on-surface-variant hover:bg-light-surface-container transition-colors"
        >
          <Icon name={open ? 'expand_less' : 'expand_more'} className="text-[20px]" />
        </button>
      </div>
      <span className="font-label text-label-sm text-light-on-surface-variant">
        {hint}
      </span>

      {open && (
        <ul
          id={`${id}-listbox`}
          role="listbox"
          aria-label={listLabel}
          className="absolute left-0 right-0 top-[76px] z-30 rounded-md bg-light-surface-container-lowest border border-light-outline-variant shadow-lg py-gutter-xs max-h-56 overflow-y-auto"
        >
          {matches.map((option) => (
            <li
              key={option.value}
              role="option"
              aria-selected={option.value === value}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => {
                onSelect(option);
                setOpen(false);
              }}
              className="px-gutter-md py-gutter-sm min-h-[44px] flex items-center justify-between gap-gutter-sm cursor-pointer hover:bg-light-surface-container font-body text-body-md text-light-on-surface"
            >
              <span className="min-w-0">
                <span className="block truncate">{option.value}</span>
                {option.detail && (
                  <span className="block truncate font-mono text-label-sm text-light-on-surface-variant">
                    {option.detail}
                  </span>
                )}
              </span>
              <span className="font-label text-label-sm text-light-on-surface-variant shrink-0">
                {savedLabel}
              </span>
            </li>
          ))}

          {canSave && (
            <li
              role="option"
              aria-selected={false}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => {
                onSave();
                setOpen(false);
              }}
              className="px-gutter-md py-gutter-sm min-h-[44px] flex items-center gap-gutter-sm cursor-pointer hover:bg-light-surface-container text-light-primary font-label text-label-md border-t border-light-outline-variant"
            >
              <Icon name="add_circle_outline" className="text-[18px]" />
              <span className="truncate">{saveLabel}</span>
            </li>
          )}
        </ul>
      )}
    </div>
  );
}
