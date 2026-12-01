import { useTranslation } from 'react-i18next';
import { formatWaybillDate } from '../../../format.ts';
import type { Step, Trip } from '../../../types.ts';
import DateRow from '../../shell/DateRow.tsx';
import StepHeader from '../../shell/StepHeader.tsx';
import Icon from '../../ui/Icon.tsx';
import BusCombobox from './BusCombobox.tsx';

type TripDetailsStepProps = {
  trip: Trip;
  dateDisplay: string;
  savedBuses: string[];
  onChangeTrip: (next: Trip) => void;
  onSaveBus: (bus: string) => void;
  onNavigate: (step: Step) => void;
};

export default function TripDetailsStep({
  trip,
  dateDisplay,
  savedBuses,
  onChangeTrip,
  onSaveBus,
  onNavigate,
}: TripDetailsStepProps) {
  const { t } = useTranslation();
  const updateField = <K extends keyof Trip>(key: K, value: Trip[K]) => {
    onChangeTrip({ ...trip, [key]: value });
  };

  return (
    <>
      <StepHeader
        title={t('trip.title')}
        currentStep="trip"
        onNavigate={onNavigate}
      />

      <main className="flex-1 px-page-margin py-gutter-lg flex flex-col gap-gutter-lg pb-28">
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
              const iso = nextISO || '2026-11-24';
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
              {t('trip.driverName')}
            </span>
            <input
              id="driver-name-input"
              type="text"
              value={trip.driverName}
              placeholder={t('trip.driverNamePlaceholder')}
              onChange={(e) => updateField('driverName', e.target.value)}
              className="w-full min-h-[48px] px-gutter-md py-gutter-sm rounded bg-light-surface-container-lowest border border-light-outline-variant font-body text-body-lg text-light-on-surface placeholder:text-light-outline focus:border-light-primary focus:ring-2 focus:ring-light-primary/20 focus:outline-none"
            />
          </label>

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
              value={trip.driverLicense}
              placeholder={t('trip.driverLicensePlaceholder')}
              onChange={(e) => updateField('driverLicense', e.target.value)}
              className="w-full min-h-[48px] px-gutter-md py-gutter-sm rounded bg-light-surface-container-lowest border border-light-outline-variant font-mono text-mono-md text-light-on-surface uppercase placeholder:text-light-outline focus:border-light-primary focus:ring-2 focus:ring-light-primary/20 focus:outline-none"
            />
          </label>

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
              {t('trip.conductorName')}
            </span>
            <input
              id="conductor-name-input"
              type="text"
              value={trip.conductorName}
              placeholder={t('trip.conductorNamePlaceholder')}
              onChange={(e) => updateField('conductorName', e.target.value)}
              className="w-full min-h-[48px] px-gutter-md py-gutter-sm rounded bg-light-surface-container-lowest border border-light-outline-variant font-body text-body-lg text-light-on-surface placeholder:text-light-outline focus:border-light-primary focus:ring-2 focus:ring-light-primary/20 focus:outline-none"
            />
          </label>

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
