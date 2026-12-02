import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  computeClosingSummary,
  hasDuplicatePrice,
  hasExceededReturns,
  hasMissingPrice,
} from './lib/calculations.ts';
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
import {
  createEmptyWaybill,
  createRatesFromSaved,
  loadWaybill,
  persistWaybill,
} from './lib/storage.ts';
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
  const [validationIssue, setValidationIssue] = useState<
    'missing' | 'duplicate' | 'exceeded' | null
  >(null);

  /** Block advancing past Opening with invalid rates, or past Closing with exceeded returns. */
  const getRateIssue = useCallback(
    (target: Step): 'missing' | 'duplicate' | 'exceeded' | null => {
      const targetIdx = STEP_KEYS.indexOf(target);
      if (targetIdx > STEP_KEYS.indexOf('opening')) {
        if (hasMissingPrice(rates)) return 'missing';
        if (hasDuplicatePrice(rates)) return 'duplicate';
      }
      if (targetIdx > STEP_KEYS.indexOf('closing')) {
        if (hasExceededReturns(rates)) return 'exceeded';
      }
      return null;
    },
    [rates],
  );

  const blockAndWarn = (issue: 'missing' | 'duplicate' | 'exceeded') => {
    const fallbackStep: Step = issue === 'exceeded' ? 'closing' : 'opening';
    const fallbackHash = `#/${fallbackStep}`;
    setStep(fallbackStep);
    setValidationIssue(issue);
    if (window.location.hash !== fallbackHash) {
      window.location.hash = fallbackHash;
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
      const issue = getRateIssue(next);
      if (issue) {
        blockAndWarn(issue);
        return;
      }
      setStep(next);
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, [getRateIssue]);

  useEffect(() => {
    const issue = getRateIssue(step);
    if (issue) blockAndWarn(issue);
  }, [getRateIssue, step]);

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
    const issue = getRateIssue(nextStep);
    if (issue) {
      setValidationIssue(issue);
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
    const key = name.toLocaleUpperCase();
    setSavedDrivers((prev) =>
      prev.some((d) => d.name.toLocaleUpperCase() === key)
        ? prev.map((d) => (d.name.toLocaleUpperCase() === key ? entry : d))
        : [entry, ...prev],
    );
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

  /** Reset current waybill entries and calculations while keeping saved lists and shares. */
  const handleResetWaybill = () => {
    const empty = createEmptyWaybill();
    setTrip(empty.trip);
    setRates(createRatesFromSaved(savedRates));
    setExpenses({
      ...empty.expenses,
      driverPct: expenses.driverPct,
      conductorPct: expenses.conductorPct,
    });
    navigate('trip');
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
          rates={rates}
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
          onResetWaybill={handleResetWaybill}
        />
      )}

      <ValidationModal
        open={validationIssue !== null}
        title={
          validationIssue === 'duplicate'
            ? t('validation.duplicateTitle')
            : validationIssue === 'exceeded'
              ? t('validation.exceededTitle')
              : t('validation.title')
        }
        body={
          validationIssue === 'duplicate'
            ? t('validation.duplicateBody')
            : validationIssue === 'exceeded'
              ? t('validation.exceededBody')
              : t('validation.body')
        }
        actionLabel={
          validationIssue === 'exceeded'
            ? t('validation.exceededAction')
            : t('validation.action')
        }
        onClose={() => setValidationIssue(null)}
      />
    </AppShell>
  );
}
