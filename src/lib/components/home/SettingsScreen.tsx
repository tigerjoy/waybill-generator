import { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { LANGUAGES } from '../../i18n/languages.ts';
import { useLanguage } from '../../i18n/useLanguage.ts';
import { isEnterKey } from '../../keyboard.ts';
import type { SavedDriver } from '../../types.ts';
import type { UiMode } from '../../uiMode.ts';
import TopHeaderBar from '../shell/TopHeaderBar.tsx';
import Icon from '../ui/Icon.tsx';

type SettingsScreenProps = {
  uiMode: UiMode;
  onChangeUiMode: (next: UiMode) => void;
  onOpenMenu: () => void;
  savedRates: number[];
  onSaveRate: (price: number) => void;
  onDeleteRate: (price: number) => void;
  savedDrivers: SavedDriver[];
  onSaveDriver: (driver: SavedDriver) => void;
  onDeleteDriver: (name: string) => void;
  savedConductors: string[];
  onSaveConductor: (name: string) => void;
  onDeleteConductor: (name: string) => void;
};

/** App settings screen for view mode, language, and saved way bill presets. */
export default function SettingsScreen({
  uiMode,
  onChangeUiMode,
  onOpenMenu,
  savedRates,
  onSaveRate,
  onDeleteRate,
  savedDrivers,
  onSaveDriver,
  onDeleteDriver,
  savedConductors,
  onSaveConductor,
  onDeleteConductor,
}: SettingsScreenProps) {
  const { t } = useTranslation();
  const { language, setLanguage } = useLanguage();

  const [rateDraft, setRateDraft] = useState('');
  const [driverNameDraft, setDriverNameDraft] = useState('');
  const [driverLicenseDraft, setDriverLicenseDraft] = useState('');
  const [conductorDraft, setConductorDraft] = useState('');
  const driverLicenseInputRef = useRef<HTMLInputElement>(null);

  const sortedRates = [...savedRates].sort((a, b) => a - b);

  const handleAddRate = () => {
    const cleaned = rateDraft.replace(/[^\d.]/g, '');
    const parsed = parseFloat(cleaned);
    if (!Number.isFinite(parsed) || parsed <= 0) return;
    onSaveRate(parsed);
    setRateDraft('');
  };

  const handleAddDriver = () => {
    const name = driverNameDraft.trim();
    if (!name) return;
    onSaveDriver({ name, license: driverLicenseDraft.trim() });
    setDriverNameDraft('');
    setDriverLicenseDraft('');
  };

  const handleAddConductor = () => {
    const name = conductorDraft.trim();
    if (!name) return;
    onSaveConductor(name);
    setConductorDraft('');
  };

  const viewOptions: ReadonlyArray<{
    mode: UiMode;
    icon: string;
    label: string;
    description: string;
  }> = [
    {
      mode: 'tabular',
      icon: 'table_chart',
      label: t('settings.tabularLabel'),
      description: t('settings.tabularDescription'),
    },
    {
      mode: 'present',
      icon: 'view_agenda',
      label: t('settings.presentLabel'),
      description: t('settings.presentDescription'),
    },
  ];

  return (
    <>
      <header className="sticky top-0 z-20 bg-light-surface border-b border-light-outline-variant px-page-margin pt-gutter-lg pb-gutter-md">
        <TopHeaderBar title={t('settings.title')} onOpenMenu={onOpenMenu} />
      </header>

      <main className="flex-1 px-page-margin py-gutter-lg flex flex-col gap-gutter-lg pb-12">
        <article className="w-full rounded-md bg-light-surface-container-lowest border border-light-outline-variant p-gutter-lg flex flex-col gap-gutter-md shadow-sm">
          <div className="flex flex-col gap-gutter-xs">
            <h2
              data-design-text-token="title-lg"
              className="font-title text-title-lg text-light-on-surface"
            >
              {t('settings.uiModeTitle')}
            </h2>
            <p
              data-design-text-token="body-md"
              className="font-body text-body-md text-light-on-surface-variant"
            >
              {t('settings.uiModeDescription')}
            </p>
          </div>

          <div
            role="radiogroup"
            aria-label={t('settings.uiModeTitle')}
            className="flex flex-col gap-gutter-sm"
          >
            {viewOptions.map((opt) => {
              const selected = uiMode === opt.mode;
              return (
                <button
                  key={opt.mode}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  onClick={() => onChangeUiMode(opt.mode)}
                  className={`w-full text-left rounded-md border p-gutter-md flex items-start justify-between gap-gutter-md transition-colors ${
                    selected
                      ? 'border-light-primary bg-light-surface-container-low'
                      : 'border-light-outline-variant bg-light-surface-container-lowest hover:bg-light-surface-container-low/60'
                  }`}
                >
                  <div className="flex items-start gap-gutter-md min-w-0">
                    <span
                      className={`inline-flex items-center justify-center w-10 h-10 rounded-md shrink-0 ${
                        selected
                          ? 'bg-light-primary text-light-on-primary'
                          : 'bg-light-surface-container text-light-on-surface-variant'
                      }`}
                    >
                      <Icon name={opt.icon} className="text-[20px]" />
                    </span>
                    <div className="flex flex-col gap-0.5 min-w-0">
                      <span
                        data-design-text-token="label-lg"
                        className="font-label text-label-lg text-light-on-surface"
                      >
                        {opt.label}
                      </span>
                      <span
                        data-design-text-token="body-md"
                        className="font-body text-body-md text-light-on-surface-variant"
                      >
                        {opt.description}
                      </span>
                    </div>
                  </div>
                  <Icon
                    name={selected ? 'radio_button_checked' : 'radio_button_unchecked'}
                    className={`text-[22px] shrink-0 mt-1 ${
                      selected ? 'text-light-primary' : 'text-light-outline'
                    }`}
                  />
                </button>
              );
            })}
          </div>
        </article>

        <article className="w-full rounded-md bg-light-surface-container-lowest border border-light-outline-variant p-gutter-lg flex flex-col gap-gutter-md shadow-sm">
          <div className="flex flex-col gap-gutter-xs">
            <h2
              data-design-text-token="title-lg"
              className="font-title text-title-lg text-light-on-surface"
            >
              {t('settings.languageTitle')}
            </h2>
            <p
              data-design-text-token="body-md"
              className="font-body text-body-md text-light-on-surface-variant"
            >
              {t('settings.languageDescription')}
            </p>
          </div>

          <div
            role="radiogroup"
            aria-label={t('settings.languageTitle')}
            className="grid grid-cols-2 gap-gutter-sm"
          >
            {LANGUAGES.map((item) => {
              const selected = language === item.code;
              return (
                <button
                  key={item.code}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  onClick={() => setLanguage(item.code)}
                  className={`min-h-[48px] px-gutter-md rounded-md border font-label text-label-lg flex items-center justify-center gap-gutter-xs transition-colors ${
                    selected
                      ? 'border-light-primary bg-light-primary text-light-on-primary'
                      : 'border-light-outline-variant bg-light-surface-container-low text-light-on-surface hover:bg-light-surface-container'
                  }`}
                >
                  {selected && <Icon name="check" className="text-[18px]" />}
                  <span>{item.code === 'en' ? 'English' : 'বাংলা'}</span>
                </button>
              );
            })}
          </div>
        </article>

        <article className="w-full rounded-md bg-light-surface-container-lowest border border-light-outline-variant p-gutter-lg flex flex-col gap-gutter-md shadow-sm">
          <div className="flex flex-col gap-gutter-xs">
            <h2
              data-design-text-token="title-lg"
              className="font-title text-title-lg text-light-on-surface"
            >
              {t('settings.savedRatesTitle')}
            </h2>
            <p
              data-design-text-token="body-md"
              className="font-body text-body-md text-light-on-surface-variant"
            >
              {t('settings.savedRatesDescription')}
            </p>
          </div>

          <form
            className="flex gap-gutter-sm"
            onSubmit={(e) => {
              e.preventDefault();
              handleAddRate();
            }}
          >
            <input
              type="text"
              inputMode="decimal"
              enterKeyHint="done"
              value={rateDraft}
              placeholder={t('settings.ratePlaceholder')}
              aria-label={t('settings.savedRatesTitle')}
              onChange={(e) => setRateDraft(e.target.value)}
              className="flex-1 min-w-0 min-h-[44px] px-gutter-md rounded bg-light-surface-container-lowest border border-light-outline-variant font-mono text-mono-md text-light-on-surface tabular-nums placeholder:text-light-outline focus:border-light-primary focus:ring-2 focus:ring-light-primary/20 focus:outline-none"
            />
            <button
              type="submit"
              className="min-h-[44px] px-gutter-lg rounded-md bg-light-primary text-light-on-primary font-label text-label-md inline-flex items-center gap-gutter-xs hover:bg-light-primary-container transition-colors shrink-0"
            >
              <Icon name="add" className="text-[18px]" />
              <span>{t('settings.addRate')}</span>
            </button>
          </form>

          {sortedRates.length === 0 ? (
            <p className="font-body text-body-md text-light-outline">
              {t('list.empty')}
            </p>
          ) : (
            <div className="flex flex-wrap gap-gutter-sm">
              {sortedRates.map((price) => (
                <span
                  key={price}
                  className="inline-flex items-center gap-gutter-xs pl-gutter-md pr-1.5 py-1 rounded-full border border-light-outline-variant bg-light-surface-container-low font-mono text-mono-md text-light-on-surface tabular-nums"
                >
                  <span>₹{price}</span>
                  <button
                    type="button"
                    aria-label={t('settings.removeRateAria', { value: price })}
                    onClick={() => onDeleteRate(price)}
                    className="inline-flex items-center justify-center w-6 h-6 rounded-full text-light-on-surface-variant hover:bg-light-error-container hover:text-light-error transition-colors"
                  >
                    <Icon name="close" className="text-[16px]" />
                  </button>
                </span>
              ))}
            </div>
          )}
        </article>

        <article className="w-full rounded-md bg-light-surface-container-lowest border border-light-outline-variant p-gutter-lg flex flex-col gap-gutter-md shadow-sm">
          <div className="flex flex-col gap-gutter-xs">
            <h2
              data-design-text-token="title-lg"
              className="font-title text-title-lg text-light-on-surface"
            >
              {t('settings.savedDriversTitle')}
            </h2>
            <p
              data-design-text-token="body-md"
              className="font-body text-body-md text-light-on-surface-variant"
            >
              {t('settings.savedDriversDescription')}
            </p>
          </div>

          <form
            className="flex flex-col gap-gutter-sm"
            onSubmit={(e) => {
              e.preventDefault();
              handleAddDriver();
            }}
          >
            <input
              type="text"
              enterKeyHint="next"
              value={driverNameDraft}
              placeholder={t('settings.driverNamePlaceholder')}
              aria-label={t('settings.driverNamePlaceholder')}
              onChange={(e) => setDriverNameDraft(e.target.value)}
              onKeyDown={(e) => {
                if (isEnterKey(e)) {
                  e.preventDefault();
                  driverLicenseInputRef.current?.focus();
                }
              }}
              className="w-full min-h-[44px] px-gutter-md rounded bg-light-surface-container-lowest border border-light-outline-variant font-body text-body-lg text-light-on-surface placeholder:text-light-outline focus:border-light-primary focus:ring-2 focus:ring-light-primary/20 focus:outline-none"
            />
            <div className="flex gap-gutter-sm">
              <input
                ref={driverLicenseInputRef}
                type="text"
                enterKeyHint="done"
                value={driverLicenseDraft}
                placeholder={t('settings.driverLicensePlaceholder')}
                aria-label={t('settings.driverLicensePlaceholder')}
                onChange={(e) => setDriverLicenseDraft(e.target.value)}
                className="flex-1 min-w-0 min-h-[44px] px-gutter-md rounded bg-light-surface-container-lowest border border-light-outline-variant font-mono text-body-md text-light-on-surface placeholder:text-light-outline focus:border-light-primary focus:ring-2 focus:ring-light-primary/20 focus:outline-none"
              />
              <button
                type="submit"
                className="min-h-[44px] px-gutter-md rounded-md bg-light-primary text-light-on-primary font-label text-label-md inline-flex items-center gap-gutter-xs hover:bg-light-primary-container transition-colors shrink-0"
              >
                <Icon name="add" className="text-[18px]" />
                <span>{t('settings.addDriver')}</span>
              </button>
            </div>
          </form>

          {savedDrivers.length === 0 ? (
            <p className="font-body text-body-md text-light-outline">
              {t('list.empty')}
            </p>
          ) : (
            <ul className="flex flex-col gap-gutter-xs">
              {savedDrivers.map((d) => (
                <li
                  key={d.name}
                  className="rounded border border-light-outline-variant bg-light-surface-container-low px-gutter-md py-gutter-sm flex items-center justify-between gap-gutter-sm"
                >
                  <div className="flex flex-col min-w-0">
                    <span className="font-label text-label-lg text-light-on-surface truncate">
                      {d.name}
                    </span>
                    {d.license && (
                      <span className="font-mono text-label-sm text-light-on-surface-variant truncate">
                        {d.license}
                      </span>
                    )}
                  </div>
                  <button
                    type="button"
                    aria-label={t('settings.removeDriverAria', { name: d.name })}
                    onClick={() => onDeleteDriver(d.name)}
                    className="inline-flex items-center justify-center w-8 h-8 rounded-full text-light-error hover:bg-light-error-container transition-colors shrink-0"
                  >
                    <Icon name="delete_outline" className="text-[18px]" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </article>

        <article className="w-full rounded-md bg-light-surface-container-lowest border border-light-outline-variant p-gutter-lg flex flex-col gap-gutter-md shadow-sm">
          <div className="flex flex-col gap-gutter-xs">
            <h2
              data-design-text-token="title-lg"
              className="font-title text-title-lg text-light-on-surface"
            >
              {t('settings.savedConductorsTitle')}
            </h2>
            <p
              data-design-text-token="body-md"
              className="font-body text-body-md text-light-on-surface-variant"
            >
              {t('settings.savedConductorsDescription')}
            </p>
          </div>

          <form
            className="flex gap-gutter-sm"
            onSubmit={(e) => {
              e.preventDefault();
              handleAddConductor();
            }}
          >
            <input
              type="text"
              enterKeyHint="done"
              value={conductorDraft}
              placeholder={t('settings.conductorPlaceholder')}
              aria-label={t('settings.conductorPlaceholder')}
              onChange={(e) => setConductorDraft(e.target.value)}
              className="flex-1 min-w-0 min-h-[44px] px-gutter-md rounded bg-light-surface-container-lowest border border-light-outline-variant font-body text-body-lg text-light-on-surface placeholder:text-light-outline focus:border-light-primary focus:ring-2 focus:ring-light-primary/20 focus:outline-none"
            />
            <button
              type="submit"
              className="min-h-[44px] px-gutter-lg rounded-md bg-light-primary text-light-on-primary font-label text-label-md inline-flex items-center gap-gutter-xs hover:bg-light-primary-container transition-colors shrink-0"
            >
              <Icon name="add" className="text-[18px]" />
              <span>{t('settings.addConductor')}</span>
            </button>
          </form>

          {savedConductors.length === 0 ? (
            <p className="font-body text-body-md text-light-outline">
              {t('list.empty')}
            </p>
          ) : (
            <ul className="flex flex-col gap-gutter-xs">
              {savedConductors.map((name) => (
                <li
                  key={name}
                  className="rounded border border-light-outline-variant bg-light-surface-container-low px-gutter-md py-gutter-sm flex items-center justify-between gap-gutter-sm"
                >
                  <span className="font-label text-label-lg text-light-on-surface truncate">
                    {name}
                  </span>
                  <button
                    type="button"
                    aria-label={t('settings.removeConductorAria', { name })}
                    onClick={() => onDeleteConductor(name)}
                    className="inline-flex items-center justify-center w-8 h-8 rounded-full text-light-error hover:bg-light-error-container transition-colors shrink-0"
                  >
                    <Icon name="delete_outline" className="text-[18px]" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </article>
      </main>
    </>
  );
}
