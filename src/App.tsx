import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { computeClosingSummary } from './lib/calculations.ts';
import { formatWaybillDate } from './lib/format.ts';
import { useLanguage } from './lib/i18n/useLanguage.ts';
import AppShell from './lib/components/shell/AppShell.tsx';
import ClosingStep from './lib/components/steps/closing/ClosingStep.tsx';
import ExpensesStep from './lib/components/steps/expenses/ExpensesStep.tsx';
import FinalWaybillStep from './lib/components/steps/final/FinalWaybillStep.tsx';
import OpeningStep from './lib/components/steps/opening/OpeningStep.tsx';
import TripDetailsStep from './lib/components/steps/trip/TripDetailsStep.tsx';
import {
  loadSavedBuses,
  loadWaybillState,
  persistSavedBuses,
  persistTrip,
  persistV2,
} from './lib/storage.ts';
import {
  STEP_KEYS,
  type ExpensesInput,
  type Rate,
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
  const [step, setStep] = useState<Step>(() =>
    parseStepFromHash(window.location.hash),
  );
  const [initialState] = useState(() => loadWaybillState());
  const [trip, setTrip] = useState<Trip>(initialState.trip);
  const [rates, setRates] = useState<Rate[]>(initialState.rates);
  const [expenses, setExpenses] = useState<ExpensesInput>(
    initialState.expenses,
  );
  const [savedBuses, setSavedBuses] = useState<string[]>(() =>
    loadSavedBuses(),
  );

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
      setStep(parseStepFromHash(window.location.hash));
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  useEffect(() => {
    persistTrip(trip);
  }, [trip]);

  useEffect(() => {
    persistV2(rates, expenses);
  }, [rates, expenses]);

  useEffect(() => {
    persistSavedBuses(savedBuses);
  }, [savedBuses]);

  const navigate = (nextStep: Step) => {
    setStep(nextStep);
    window.scrollTo({ top: 0 });
  };

  const handleSaveBus = (newBus: string) => {
    const normalized = newBus.trim().toUpperCase();
    if (!normalized) return;
    setSavedBuses((prev) =>
      prev.some((b) => b.toUpperCase() === normalized)
        ? prev
        : [normalized, ...prev],
    );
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
          onChangeTrip={setTrip}
          onSaveBus={handleSaveBus}
          onNavigate={navigate}
        />
      )}

      {step === 'opening' && (
        <OpeningStep
          dateDisplay={dateDisplay}
          rates={rates}
          onChangeRates={setRates}
          onNavigate={navigate}
        />
      )}

      {step === 'closing' && (
        <ClosingStep
          dateDisplay={dateDisplay}
          rates={rates}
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
    </AppShell>
  );
}
