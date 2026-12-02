import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  computeClosingSummary,
  hasDuplicatePrice,
  hasExceededReturns,
  hasMissingPrice,
  isEmptyRate,
} from './lib/calculations.ts';
import { formatWaybillDate } from './lib/format.ts';
import { useLanguage } from './lib/i18n/useLanguage.ts';
import { useUiMode } from './lib/uiMode.ts';
import HomeScreen from './lib/components/home/HomeScreen.tsx';
import PastWaybillsScreen from './lib/components/home/PastWaybillsScreen.tsx';
import SettingsScreen from './lib/components/home/SettingsScreen.tsx';
import AppShell from './lib/components/shell/AppShell.tsx';
import NavDrawer from './lib/components/shell/NavDrawer.tsx';
import ClosingStep from './lib/components/steps/closing/ClosingStep.tsx';
import ExpensesStep from './lib/components/steps/expenses/ExpensesStep.tsx';
import FinalWaybillStep from './lib/components/steps/final/FinalWaybillStep.tsx';
import OpeningStep from './lib/components/steps/opening/OpeningStep.tsx';
import TripDetailsStep from './lib/components/steps/trip/TripDetailsStep.tsx';
import DraftLeaveModal from './lib/components/ui/DraftLeaveModal.tsx';
import ValidationModal from './lib/components/ui/ValidationModal.tsx';
import {
  createRatesFromSaved,
  createWaybillRecord,
  isWaybillBlank,
  loadStore,
  persistStore,
} from './lib/storage.ts';
import {
  STEP_KEYS,
  TOP_ROUTES,
  type AppRoute,
  type ExpensesInput,
  type Rate,
  type SavedDriver,
  type SavedShares,
  type Step,
  type TopRoute,
  type Trip,
  type WaybillRecord,
} from './lib/types.ts';

function isStepRoute(route: AppRoute): route is Step {
  return (STEP_KEYS as readonly string[]).includes(route);
}

function parseRouteFromHash(hash: string): AppRoute {
  const cleaned = hash.replace(/^#\/?/, '').trim() as AppRoute;
  if ((TOP_ROUTES as readonly string[]).includes(cleaned)) return cleaned;
  if ((STEP_KEYS as readonly string[]).includes(cleaned)) return cleaned;
  return 'home';
}

export default function App() {
  const { t } = useTranslation();
  const { language } = useLanguage();
  const { uiMode, setUiMode } = useUiMode();

  const [initial] = useState(loadStore);
  const [waybills, setWaybills] = useState<WaybillRecord[]>(initial.waybills);
  const [activeWaybillId, setActiveWaybillId] = useState<string | null>(
    initial.activeWaybillId,
  );
  const [savedBuses, setSavedBuses] = useState<string[]>(initial.savedBuses);
  const [savedDrivers, setSavedDrivers] = useState<SavedDriver[]>(
    initial.savedDrivers,
  );
  const [savedConductors, setSavedConductors] = useState<string[]>(
    initial.savedConductors,
  );
  const [savedRates, setSavedRates] = useState<number[]>(initial.savedRates);
  const [shares, setShares] = useState<SavedShares>(initial.shares);

  const [route, setRoute] = useState<AppRoute>(() => {
    const parsed = parseRouteFromHash(window.location.hash);
    if (
      isStepRoute(parsed) &&
      (!initial.activeWaybillId ||
        !initial.waybills.some((w) => w.id === initial.activeWaybillId))
    ) {
      return 'home';
    }
    return parsed;
  });

  const [menuOpen, setMenuOpen] = useState(false);
  const [pendingLeaveRoute, setPendingLeaveRoute] = useState<TopRoute | null>(
    null,
  );
  const [validationIssue, setValidationIssue] = useState<
    'missing' | 'duplicate' | 'exceeded' | null
  >(null);

  const activeWaybill =
    waybills.find((w) => w.id === activeWaybillId) ?? null;

  /** Block advancing past Opening with invalid rates, or past Closing with exceeded returns. */
  const getRateIssue = useCallback(
    (target: Step, targetRates: Rate[]): 'missing' | 'duplicate' | 'exceeded' | null => {
      const targetIdx = STEP_KEYS.indexOf(target);
      if (targetIdx > STEP_KEYS.indexOf('opening')) {
        if (hasMissingPrice(targetRates)) return 'missing';
        if (hasDuplicatePrice(targetRates)) return 'duplicate';
      }
      if (targetIdx > STEP_KEYS.indexOf('closing')) {
        if (hasExceededReturns(targetRates)) return 'exceeded';
      }
      return null;
    },
    [],
  );

  const blockAndWarn = useCallback((issue: 'missing' | 'duplicate' | 'exceeded') => {
    const fallbackStep: Step = issue === 'exceeded' ? 'closing' : 'opening';
    const fallbackHash = `#/${fallbackStep}`;
    setRoute(fallbackStep);
    setValidationIssue(issue);
    if (window.location.hash !== fallbackHash) {
      window.location.hash = fallbackHash;
    }
  }, []);

  useEffect(() => {
    document.documentElement.lang = language;
    document.title = t('app.title');
  }, [language, t]);

  useEffect(() => {
    const targetHash = `#/${route}`;
    if (window.location.hash !== targetHash) {
      window.location.hash = targetHash;
    }
  }, [route]);

  useEffect(() => {
    const onHashChange = () => {
      const next = parseRouteFromHash(window.location.hash);
      if (isStepRoute(next)) {
        if (!activeWaybill) {
          setRoute('home');
          return;
        }
        const issue = getRateIssue(next, activeWaybill.rates);
        if (issue) {
          blockAndWarn(issue);
          return;
        }
        if (activeWaybill.currentStep !== next) {
          setWaybills((prev) =>
            prev.map((w) =>
              w.id === activeWaybill.id
                ? { ...w, currentStep: next, updatedAt: Date.now() }
                : w,
            ),
          );
        }
      } else {
        setActiveWaybillId(null);
      }
      setRoute(next);
      window.scrollTo({ top: 0 });
    };

    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, [activeWaybill, blockAndWarn, getRateIssue]);

  useEffect(() => {
    if (!isStepRoute(route)) return;
    if (!activeWaybill) {
      setRoute('home');
      return;
    }
    const issue = getRateIssue(route, activeWaybill.rates);
    if (issue) blockAndWarn(issue);
  }, [activeWaybill, blockAndWarn, getRateIssue, route]);

  useEffect(() => {
    persistStore({
      waybills,
      activeWaybillId,
      savedBuses,
      savedDrivers,
      savedConductors,
      savedRates,
      shares,
    });
  }, [
    waybills,
    activeWaybillId,
    savedBuses,
    savedDrivers,
    savedConductors,
    savedRates,
    shares,
  ]);

  const updateActiveWaybill = useCallback(
    (updater: (w: WaybillRecord) => WaybillRecord) => {
      if (!activeWaybillId) return;
      setWaybills((prev) =>
        prev.map((w) => (w.id === activeWaybillId ? updater(w) : w)),
      );
    },
    [activeWaybillId],
  );

  const navigateStep = (nextStep: Step) => {
    if (!activeWaybill) {
      setRoute('home');
      return;
    }
    if (route === nextStep) return;
    const issue = getRateIssue(nextStep, activeWaybill.rates);
    if (issue) {
      setValidationIssue(issue);
      return;
    }
    updateActiveWaybill((w) => ({
      ...w,
      currentStep: nextStep,
      updatedAt: Date.now(),
    }));
    setRoute(nextStep);
    window.scrollTo({ top: 0 });
  };

  const handleGenerateWaybill = () => {
    if (!activeWaybill) return;
    const issue = getRateIssue('final', activeWaybill.rates);
    if (issue) {
      setValidationIssue(issue);
      return;
    }
    const now = Date.now();
    updateActiveWaybill((w) => ({
      ...w,
      status: 'completed',
      currentStep: 'final',
      updatedAt: now,
      completedAt: now,
    }));
    setRoute('final');
    window.scrollTo({ top: 0 });
  };

  const goTopRoute = (target: TopRoute, discardBlankId?: string) => {
    if (discardBlankId) {
      setWaybills((prev) => prev.filter((w) => w.id !== discardBlankId));
    }
    setActiveWaybillId(null);
    setPendingLeaveRoute(null);
    setRoute(target);
    window.scrollTo({ top: 0 });
  };

  const requestLeaveTo = (target: TopRoute) => {
    if (
      isStepRoute(route) &&
      activeWaybill &&
      activeWaybill.status === 'incomplete' &&
      isWaybillBlank(activeWaybill)
    ) {
      setPendingLeaveRoute(target);
      return;
    }
    goTopRoute(target);
  };

  const handleCreateWaybill = () => {
    const fresh = createWaybillRecord(shares, savedRates);
    setWaybills((prev) => [fresh, ...prev]);
    setActiveWaybillId(fresh.id);
    setRoute('trip');
    window.scrollTo({ top: 0 });
  };

  const handleResumeWaybill = (id: string) => {
    const found = waybills.find((w) => w.id === id);
    if (!found) return;
    if (
      found.rates.every((r) => isEmptyRate(r)) &&
      savedRates.length > 0
    ) {
      const prefilled = createRatesFromSaved(savedRates);
      setWaybills((prev) =>
        prev.map((w) => (w.id === id ? { ...w, rates: prefilled } : w)),
      );
    }
    setActiveWaybillId(found.id);
    setRoute(found.currentStep);
    window.scrollTo({ top: 0 });
  };

  const handleViewCompleted = (id: string) => {
    const found = waybills.find((w) => w.id === id);
    if (!found) return;
    setActiveWaybillId(found.id);
    setRoute('final');
    window.scrollTo({ top: 0 });
  };

  const handleEditCompleted = (id: string) => {
    const found = waybills.find((w) => w.id === id);
    if (!found) return;
    setActiveWaybillId(found.id);
    setRoute('trip');
    window.scrollTo({ top: 0 });
  };

  const handleDeleteWaybill = (id: string) => {
    setWaybills((prev) => prev.filter((w) => w.id !== id));
    if (activeWaybillId === id) {
      setActiveWaybillId(null);
    }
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

  const handleDeleteRate = (price: number) => {
    setSavedRates((prev) => prev.filter((p) => p !== price));
  };

  const handleDeleteDriver = (name: string) => {
    const key = name.toLocaleUpperCase();
    setSavedDrivers((prev) =>
      prev.filter((d) => d.name.toLocaleUpperCase() !== key),
    );
  };

  const handleDeleteConductor = (name: string) => {
    const key = name.toLocaleUpperCase();
    setSavedConductors((prev) =>
      prev.filter((n) => n.toLocaleUpperCase() !== key),
    );
  };

  const handleChangeTrip = (nextTrip: Trip) => {
    updateActiveWaybill((w) => ({
      ...w,
      trip: nextTrip,
      updatedAt: Date.now(),
    }));
  };

  const handleChangeRates = (nextRates: Rate[]) => {
    updateActiveWaybill((w) => ({
      ...w,
      rates: nextRates,
      updatedAt: Date.now(),
    }));
  };

  const handleChangeExpenses = (nextExpenses: ExpensesInput) => {
    setShares({
      driverPct: nextExpenses.driverPct,
      conductorPct: nextExpenses.conductorPct,
    });
    updateActiveWaybill((w) => ({
      ...w,
      expenses: nextExpenses,
      updatedAt: Date.now(),
    }));
  };

  const incompleteWaybills = waybills.filter((w) => w.status === 'incomplete');
  const completedWaybills = waybills.filter((w) => w.status === 'completed');

  const validActiveRates = activeWaybill
    ? activeWaybill.rates.filter((r) => !isEmptyRate(r))
    : [];
  const totalSale = computeClosingSummary(validActiveRates).grandTotal;
  const dateDisplay = activeWaybill
    ? formatWaybillDate(activeWaybill.trip.dateISO, language)
    : '';

  return (
    <AppShell>
      {route === 'home' && (
        <HomeScreen
          incompleteWaybills={incompleteWaybills}
          onOpenMenu={() => setMenuOpen(true)}
          onCreateWaybill={handleCreateWaybill}
          onResumeWaybill={handleResumeWaybill}
          onDeleteWaybill={handleDeleteWaybill}
        />
      )}

      {route === 'past' && (
        <PastWaybillsScreen
          completedWaybills={completedWaybills}
          onOpenMenu={() => setMenuOpen(true)}
          onViewWaybill={handleViewCompleted}
          onEditWaybill={handleEditCompleted}
          onDeleteWaybill={handleDeleteWaybill}
        />
      )}

      {route === 'settings' && (
        <SettingsScreen
          uiMode={uiMode}
          onChangeUiMode={setUiMode}
          onOpenMenu={() => setMenuOpen(true)}
          savedRates={savedRates}
          onSaveRate={handleSaveRate}
          onDeleteRate={handleDeleteRate}
          savedDrivers={savedDrivers}
          onSaveDriver={handleSaveDriver}
          onDeleteDriver={handleDeleteDriver}
          savedConductors={savedConductors}
          onSaveConductor={handleSaveConductor}
          onDeleteConductor={handleDeleteConductor}
        />
      )}

      {route === 'trip' && activeWaybill && (
        <TripDetailsStep
          trip={activeWaybill.trip}
          dateDisplay={dateDisplay}
          savedBuses={savedBuses}
          savedDrivers={savedDrivers}
          savedConductors={savedConductors}
          onChangeTrip={handleChangeTrip}
          onSaveBus={handleSaveBus}
          onSaveDriver={handleSaveDriver}
          onSaveConductor={handleSaveConductor}
          onNavigate={navigateStep}
          onOpenMenu={() => setMenuOpen(true)}
        />
      )}

      {route === 'opening' && activeWaybill && (
        <OpeningStep
          dateDisplay={dateDisplay}
          rates={activeWaybill.rates}
          savedRates={savedRates}
          uiMode={uiMode}
          onChangeRates={handleChangeRates}
          onSaveRate={handleSaveRate}
          onNavigate={navigateStep}
          onOpenMenu={() => setMenuOpen(true)}
        />
      )}

      {route === 'closing' && activeWaybill && (
        <ClosingStep
          dateDisplay={dateDisplay}
          rates={activeWaybill.rates}
          uiMode={uiMode}
          onChangeRates={handleChangeRates}
          onNavigate={navigateStep}
          onOpenMenu={() => setMenuOpen(true)}
        />
      )}

      {route === 'expenses' && activeWaybill && (
        <ExpensesStep
          totalSale={totalSale}
          rates={activeWaybill.rates}
          expenses={activeWaybill.expenses}
          onChangeExpenses={handleChangeExpenses}
          onNavigate={navigateStep}
          onGenerateWaybill={handleGenerateWaybill}
          onOpenMenu={() => setMenuOpen(true)}
        />
      )}

      {route === 'final' && activeWaybill && (
        <FinalWaybillStep
          trip={activeWaybill.trip}
          rates={activeWaybill.rates}
          expenses={activeWaybill.expenses}
          onNavigate={navigateStep}
          onDone={() => goTopRoute('home')}
          onOpenMenu={() => setMenuOpen(true)}
        />
      )}

      <NavDrawer
        open={menuOpen}
        activeRoute={route}
        completedCount={completedWaybills.length}
        onClose={() => setMenuOpen(false)}
        onNavigateTop={requestLeaveTo}
      />

      <DraftLeaveModal
        open={pendingLeaveRoute !== null}
        onCancel={() => setPendingLeaveRoute(null)}
        onDiscard={() => {
          if (pendingLeaveRoute) {
            goTopRoute(pendingLeaveRoute, activeWaybill?.id);
          }
        }}
        onSaveDraft={() => {
          if (pendingLeaveRoute) {
            goTopRoute(pendingLeaveRoute);
          }
        }}
      />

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
