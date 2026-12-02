import { useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { formatWaybillDate, todayISO } from '../../../format.ts';
import { advanceInputFocus, isEnterKey } from '../../../keyboard.ts';
import type { SavedDriver, Step, Trip } from '../../../types.ts';
import DateRow from '../../shell/DateRow.tsx';
import StepHeader from '../../shell/StepHeader.tsx';
import Icon from '../../ui/Icon.tsx';
import BusCombobox from './BusCombobox.tsx';
import SavedValueCombobox from './SavedValueCombobox.tsx';

type TripDetailsStepProps = {
  trip: Trip;
  dateDisplay: string;
  savedBuses: string[];
  savedDrivers: SavedDriver[];
  savedConductors: string[];
  onChangeTrip: (next: Trip) => void;
  onSaveBus: (bus: string) => void;
  onSaveDriver: (driver: SavedDriver) => void;
  onSaveConductor: (name: string) => void;
  onNavigate: (step: Step) => void;
  onOpenMenu: () => void;
};

export default function TripDetailsStep({
  trip,
  dateDisplay,
  savedBuses,
  savedDrivers,
  savedConductors,
  onChangeTrip,
  onSaveBus,
  onSaveDriver,
  onSaveConductor,
  onNavigate,
  onOpenMenu,
}: TripDetailsStepProps) {
  const { t } = useTranslation();
  const mainRef = useRef<HTMLElement>(null);
  const updateField = <K extends keyof Trip>(key: K, value: Trip[K]) => {
    onChangeTrip({ ...trip, [key]: value });
  };

  const driverQuery = trip.driverName.trim().toLocaleUpperCase();
  const conductorQuery = trip.conductorName.trim().toLocaleUpperCase();
  const isSavedDriver =
    driverQuery.length > 0 &&
    savedDrivers.some((d) => d.name.toLocaleUpperCase() === driverQuery);

  return (
    <>
      <StepHeader
        title={t('trip.title')}
        currentStep="trip"
        onNavigate={onNavigate}
        onOpenMenu={onOpenMenu}
      />

      <main
        ref={mainRef}
        onKeyDown={(e) => {
          if (e.target instanceof HTMLInputElement && isEnterKey(e)) {
            e.preventDefault();
            advanceInputFocus(e.target, mainRef.current);
          }
        }}
        className="flex-1 px-page-margin py-gutter-lg flex flex-col gap-gutter-lg pb-28"
      >
        <article
          data-component-id="card-action"
          data-component-type="card"
          data-component-variant="action"
          className="w-full rounded-md bg-light-surface-container-lowest border border-light-outline-variant p-gutter-lg flex flex-col gap-gutter-md"
        >
          <header className="flex items-center justify-between gap-gutter-sm">
            <h2
              data-design-text-token="title-lg"
              className="font-title text-title-lg text-light-on-surface"
            >
              {t('trip.tripInfo')}
            </h2>
          </header>

          <DateRow
            editable
            dateISO={trip.dateISO}
            dateDisplay={dateDisplay}
            onDateChange={(nextISO) => {
              const iso = nextISO || todayISO();
              onChangeTrip({
                ...trip,
                dateISO: iso,
                date: formatWaybillDate(iso),
              });
            }}
          />

          <BusCombobox
            value={trip.busNo}
            savedBuses={savedBuses}
            onChange={(nextBus) => updateField('busNo', nextBus)}
            onSaveBus={onSaveBus}
          />
        </article>

        <article
          data-component-id="card-action"
          data-component-type="card"
          data-component-variant="action"
          className="w-full rounded-md bg-light-surface-container-lowest border border-light-outline-variant p-gutter-lg flex flex-col gap-gutter-md"
        >
          <header>
            <h2
              data-design-text-token="title-lg"
              className="font-title text-title-lg text-light-on-surface"
            >
              {t('trip.staffOnDuty')}
            </h2>
          </header>

          <SavedValueCombobox
            id="driver-name-input"
            label={t('trip.driverName')}
            placeholder={t('trip.driverNamePlaceholder')}
            hint={t('list.hint')}
            listLabel={t('list.savedDrivers')}
            showSavedLabel={t('list.showSaved')}
            savedLabel={t('list.saved')}
            saveLabel={t('list.saveDriver', { value: trip.driverName })}
            value={trip.driverName}
            options={savedDrivers.map((d) => ({
              value: d.name,
              detail: d.license,
            }))}
            showSave={driverQuery.length > 0 && !isSavedDriver}
            onChange={(name) => updateField('driverName', name)}
            onSelect={(option) => {
              const key = option.value.trim().toLocaleUpperCase();
              const match = savedDrivers.find(
                (d) => d.name.toLocaleUpperCase() === key,
              );
              onChangeTrip({
                ...trip,
                driverName: option.value,
                driverLicense: match?.license ?? trip.driverLicense,
              });
            }}
            onSave={() =>
              onSaveDriver({
                name: trip.driverName,
                license: trip.driverLicense,
              })
            }
          />

          <label
            data-component-id="input-field-text"
            data-component-type="input-field"
            data-component-variant="text"
            className="flex flex-col gap-gutter-xs w-full"
          >
            <span
              data-design-text-token="label-md"
              className="font-label text-label-md text-light-on-surface-variant"
            >
              {t('trip.driverLicense')}
            </span>
            <input
              id="driver-license-input"
              type="text"
              enterKeyHint="next"
              value={trip.driverLicense}
              placeholder={t('trip.driverLicensePlaceholder')}
              onChange={(e) => {
                const nextLicense = e.target.value;
                updateField('driverLicense', nextLicense);
                if (isSavedDriver) {
                  onSaveDriver({
                    name: trip.driverName,
                    license: nextLicense,
                  });
                }
              }}
              className="w-full min-h-[48px] px-gutter-md py-gutter-sm rounded bg-light-surface-container-lowest border border-light-outline-variant font-mono text-mono-md text-light-on-surface uppercase placeholder:text-light-outline focus:border-light-primary focus:ring-2 focus:ring-light-primary/20 focus:outline-none"
            />
          </label>

          <SavedValueCombobox
            id="conductor-name-input"
            label={t('trip.conductorName')}
            placeholder={t('trip.conductorNamePlaceholder')}
            hint={t('list.hint')}
            listLabel={t('list.savedConductors')}
            showSavedLabel={t('list.showSaved')}
            savedLabel={t('list.saved')}
            saveLabel={t('list.save', { value: trip.conductorName })}
            value={trip.conductorName}
            options={savedConductors.map((name) => ({ value: name }))}
            showSave={
              conductorQuery.length > 0 &&
              !savedConductors.some(
                (name) => name.toLocaleUpperCase() === conductorQuery,
              )
            }
            onChange={(name) => updateField('conductorName', name)}
            onSelect={(option) => updateField('conductorName', option.value)}
            onSave={() => onSaveConductor(trip.conductorName)}
          />

          <label
            data-component-id="input-field-icon"
            data-component-type="input-field"
            data-component-variant="with-icon"
            className="flex flex-col gap-gutter-xs w-full"
          >
            <span
              data-design-text-token="label-md"
              className="font-label text-label-md text-light-on-surface-variant"
            >
              {t('trip.bagMoney')}
            </span>
            <div className="relative flex items-center">
              <span
                aria-hidden="true"
                className="absolute left-gutter-md font-mono text-mono-md text-light-primary"
              >
                ₹
              </span>
              <input
                id="bag-money-input"
                type="text"
                inputMode="numeric"
                enterKeyHint="done"
                value={trip.bagMoney}
                placeholder="500"
                onChange={(e) =>
                  updateField(
                    'bagMoney',
                    e.target.value.replace(/[^\d.]/g, ''),
                  )
                }
                className="w-full min-h-[48px] pl-8 pr-gutter-md py-gutter-sm rounded bg-light-surface-container-lowest border border-light-outline-variant font-mono text-mono-md text-light-on-surface tabular-nums placeholder:text-light-outline focus:border-light-primary focus:ring-2 focus:ring-light-primary/20 focus:outline-none"
              />
            </div>
            <span
              data-design-text-token="label-sm"
              className="font-label text-label-sm text-light-on-surface-variant"
            >
              {t('trip.bagMoneyNote')}
            </span>
          </label>
        </article>
      </main>

      <footer className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-md z-30 bg-light-surface-container-lowest border-t border-light-outline-variant px-page-margin py-gutter-md shadow-lg">
        <button
          type="button"
          onClick={() => onNavigate('opening')}
          data-component-id="button-primary"
          data-component-type="button"
          data-component-variant="primary"
          className="w-full inline-flex items-center justify-center gap-gutter-sm min-h-[48px] px-gutter-xl py-gutter-md rounded-md bg-light-primary text-light-on-primary font-label text-label-lg hover:bg-light-primary-container active:scale-[0.99] transition-colors duration-state-change ease-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary focus-visible:ring-offset-2"
        >
          <span data-design-text-token="label-lg">{t('trip.next')}</span>
          <Icon name="arrow_forward" className="text-[20px]" />
        </button>
      </footer>
    </>
  );
}
