import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { computeClosingSummary, hasMissingPrice } from './lib/calculations.ts';
import { formatWaybillDate } from './lib/format.ts';
import { useLanguage } from './lib/i18n/useLanguage.ts';
import { useUiMode } from './lib/uiMode.ts';
import AppShell from './lib/components/shell/AppShell.tsx';
import ClosingStep from './lib/components/steps/closing/ClosingStep.tsx';
import ExpensesStep from './lib/components/steps/expenses/ExpensesStep.tsx';
import FinalWaybillStep from './lib/components/steps/final/FinalWaybillStep.tsx';
import OpeningStep from './lib/components/steps/opening/OpeningStep.tsx';
import TripDetailsStep from './lib/components/steps/trip/TripDetailsStep.tsx';
import ValidationModal from './lib/components/ui/ValidationModal.tsx';
import { loadWaybill, persistWaybill } from './lib/storage.ts';
import {
  STEP_KEYS,
  type ExpensesInput,
  type Rate,
  type SavedDriver,
  type Step,
  type Trip,
} from './lib/types.ts';

function parseStepFromHash(hash: string): Step {
  const cleaned = hash.replace(/^#\/?/, '').trim() as Step;
  return (STEP_KEYS as readonly string[]).includes(cleaned)
    ? cleaned
    : 'trip';
}

export default function App() {
  const { t } = useTranslation();
  const { language } = useLanguage();
  const { uiMode } = useUiMode();
  const [step, setStep] = useState<Step>(() =>
    parseStepFromHash(window.location.hash),
  );
  const [initial] = useState(loadWaybill);
  const [trip, setTrip] = useState<Trip>(initial.trip);
  const [rates, setRates] = useState<Rate[]>(initial.rates);
  const [expenses, setExpenses] = useState<ExpensesInput>(initial.expenses);
  const [savedBuses, setSavedBuses] = useState<string[]>(initial.savedBuses);
  const [savedDrivers, setSavedDrivers] = useState<SavedDriver[]>(
    initial.savedDrivers,
  );
  const [savedConductors, setSavedConductors] = useState<string[]>(
    initial.savedConductors,
  );
  const [savedRates, setSavedRates] = useState<number[]>(initial.savedRates);
  const [showValidation, setShowValidation] = useState(false);

  /** Every step after opening needs at least one rate with a real price. */
  const needsPricedRate = useCallback(
    (target: Step) =>
      STEP_KEYS.indexOf(target) > STEP_KEYS.indexOf('opening') &&
      hasMissingPrice(rates),
    [rates],
  );

  const blockAndWarn = () => {
    setStep('opening');
    setShowValidation(true);
    if (window.location.hash !== '#/opening') {
      window.location.hash = '#/opening';
    }
  };

  useEffect(() => {
    document.documentElement.lang = language;
    document.title = t('app.title');
  }, [language, t]);

  useEffect(() => {
    const targetHash = `#/${step}`;
    if (window.location.hash !== targetHash) {
      window.location.hash = targetHash;
    }
  }, [step]);

  useEffect(() => {
    const onHashChange = () => {
      const next = parseStepFromHash(window.location.hash);
      if (needsPricedRate(next)) {
        blockAndWarn();
        return;
      }
      setStep(next);
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, [needsPricedRate]);

  useEffect(() => {
    if (needsPricedRate(step)) blockAndWarn();
  }, [needsPricedRate, step]);

  useEffect(() => {
    persistWaybill({
      trip,
      rates,
      expenses,
      savedBuses,
      savedDrivers,
      savedConductors,
      savedRates,
      shares: {
        driverPct: expenses.driverPct,
        conductorPct: expenses.conductorPct,
      },
    });
  }, [
    trip,
    rates,
    expenses,
    savedBuses,
    savedDrivers,
    savedConductors,
    savedRates,
  ]);

  const navigate = (nextStep: Step) => {
    if (needsPricedRate(nextStep)) {
      setShowValidation(true);
      return;
    }
    setStep(nextStep);
    window.scrollTo({ top: 0 });
  };

  const handleSaveBus = (newBus: string) => {
    const normalized = newBus.trim().toLocaleUpperCase();
    if (!normalized) return;
    setSavedBuses((prev) =>
      prev.some((b) => b.toLocaleUpperCase() === normalized)
        ? prev
        : [normalized, ...prev],
    );
  };

  const handleSaveDriver = (driver: SavedDriver) => {
    const name = driver.name.trim();
    if (!name) return;
    const entry = { name, license: driver.license.trim() };
    setSavedDrivers((prev) => [
      entry,
      ...prev.filter((d) => d.name.toLocaleUpperCase() !== name.toLocaleUpperCase()),
    ]);
  };

  const handleSaveConductor = (name: string) => {
    const normalized = name.trim();
    if (!normalized) return;
    setSavedConductors((prev) =>
      prev.some((n) => n.toLocaleUpperCase() === normalized.toLocaleUpperCase())
        ? prev
        : [normalized, ...prev],
    );
  };

  const handleSaveRate = (price: number) => {
    if (!Number.isFinite(price) || price <= 0) return;
    setSavedRates((prev) => (prev.includes(price) ? prev : [price, ...prev]));
  };

  const totalSale = computeClosingSummary(rates).grandTotal;
  const dateDisplay = formatWaybillDate(trip.dateISO, language);

  return (
    <AppShell>
      {step === 'trip' && (
        <TripDetailsStep
          trip={trip}
          dateDisplay={dateDisplay}
          savedBuses={savedBuses}
          savedDrivers={savedDrivers}
          savedConductors={savedConductors}
          onChangeTrip={setTrip}
          onSaveBus={handleSaveBus}
          onSaveDriver={handleSaveDriver}
          onSaveConductor={handleSaveConductor}
          onNavigate={navigate}
        />
      )}

      {step === 'opening' && (
        <OpeningStep
          dateDisplay={dateDisplay}
          rates={rates}
          savedRates={savedRates}
          uiMode={uiMode}
          onChangeRates={setRates}
          onSaveRate={handleSaveRate}
          onNavigate={navigate}
        />
      )}

      {step === 'closing' && (
        <ClosingStep
          dateDisplay={dateDisplay}
          rates={rates}
          uiMode={uiMode}
          onChangeRates={setRates}
          onNavigate={navigate}
        />
      )}

      {step === 'expenses' && (
        <ExpensesStep
          totalSale={totalSale}
          expenses={expenses}
          onChangeExpenses={setExpenses}
          onNavigate={navigate}
        />
      )}

      {step === 'final' && (
        <FinalWaybillStep
          trip={trip}
          rates={rates}
          expenses={expenses}
          onNavigate={navigate}
        />
      )}

      <ValidationModal
        open={showValidation}
        title={t('validation.title')}
        body={t('validation.body')}
        actionLabel={t('validation.action')}
        onClose={() => setShowValidation(false)}
      />
    </AppShell>
  );
}
