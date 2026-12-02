import { useCallback, useEffect, useRef, useState } from 'react';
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
import { runTopBackHandler } from './lib/useBackHandler.ts';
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

type AppHistoryState = {
  __waybillApp: true;
  kind: 'guard' | 'route';
  route: AppRoute;
  gen: number;
  idx: number;
};

function readHistoryState(raw: unknown): AppHistoryState | null {
  if (!raw || typeof raw !== 'object') return null;
  const candidate = raw as Partial<AppHistoryState>;
  if (candidate.__waybillApp !== true) return null;
  if (candidate.kind !== 'guard' && candidate.kind !== 'route') return null;
  if (typeof candidate.gen !== 'number' || typeof candidate.idx !== 'number') {
    return null;
  }
  return candidate as AppHistoryState;
}

function buildHistoryState(
  kind: 'guard' | 'route',
  route: AppRoute,
  gen: number,
  idx: number,
): AppHistoryState {
  return { __waybillApp: true, kind, route, gen, idx };
}

function replaceRouteEntry(route: AppRoute, gen: number, idx: number): void {
  window.history.replaceState(
    buildHistoryState('route', route, gen, Math.max(1, idx)),
    '',
    `#/${route}`,
  );
}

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
  const [exitToastOpen, setExitToastOpen] = useState(false);

  const activeWaybill =
    waybills.find((w) => w.id === activeWaybillId) ?? null;

  const initialHistoryState = readHistoryState(window.history.state);
  const historyGenRef = useRef<number>(initialHistoryState?.gen ?? 1);
  const historyIdxRef = useRef<number>(initialHistoryState?.idx ?? 1);
  const exitTimerRef = useRef<number | null>(null);
  const unwindingToGuardRef = useRef(false);
  const routeRef = useRef<AppRoute>(route);
  routeRef.current = route;
  const activeWaybillRef = useRef<WaybillRecord | null>(activeWaybill);
  activeWaybillRef.current = activeWaybill;

  const clearExitToast = useCallback(() => {
    if (exitTimerRef.current !== null) {
      window.clearTimeout(exitTimerRef.current);
      exitTimerRef.current = null;
    }
    setExitToastOpen(false);
  }, []);

  const pushRoute = useCallback(
    (nextRoute: AppRoute, gen: number) => {
      clearExitToast();
      const currentState = readHistoryState(window.history.state);
      if (currentState?.kind === 'guard' && nextRoute !== 'home') {
        window.history.pushState(
          buildHistoryState('route', 'home', gen, 1),
          '',
          '#/home',
        );
        historyIdxRef.current = 1;
      }
      const nextIdx = Math.max(0, historyIdxRef.current) + 1;
      historyIdxRef.current = nextIdx;
      window.history.pushState(
        buildHistoryState('route', nextRoute, gen, nextIdx),
        '',
        `#/${nextRoute}`,
      );
    },
    [clearExitToast],
  );

  const armExitPrompt = useCallback(() => {
    if (exitTimerRef.current !== null) {
      window.clearTimeout(exitTimerRef.current);
    }
    setExitToastOpen(true);
    exitTimerRef.current = window.setTimeout(() => {
      exitTimerRef.current = null;
      setExitToastOpen(false);
      if (
        routeRef.current === 'home' &&
        readHistoryState(window.history.state)?.kind === 'guard'
      ) {
        historyIdxRef.current = 1;
        window.history.pushState(
          buildHistoryState('route', 'home', historyGenRef.current, 1),
          '',
          '#/home',
        );
      }
    }, 2000);
  }, []);

  useEffect(() => {
    return () => {
      if (exitTimerRef.current !== null) {
        window.clearTimeout(exitTimerRef.current);
      }
    };
  }, []);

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
    setRoute(fallbackStep);
    setValidationIssue(issue);
    replaceRouteEntry(fallbackStep, historyGenRef.current, historyIdxRef.current);
  }, []);

  useEffect(() => {
    document.documentElement.lang = language;
    document.title = t('app.title');
  }, [language, t]);

  // Seed a root guard entry beneath the initial route so Back never exits unexpectedly.
  useEffect(() => {
    const existing = readHistoryState(window.history.state);
    if (!existing || existing.kind === 'guard') {
      const gen = historyGenRef.current;
      window.history.replaceState(
        buildHistoryState('guard', 'home', gen, 0),
        '',
        '#/home',
      );
      historyIdxRef.current = 0;
      pushRoute('home', gen);
      if (routeRef.current !== 'home') {
        pushRoute(routeRef.current, gen);
      }
    } else if (existing.route !== routeRef.current) {
      replaceRouteEntry(routeRef.current, historyGenRef.current, existing.idx);
    }
  }, [pushRoute]);

  useEffect(() => {
    const onPopState = (event: PopStateEvent) => {
      const current = routeRef.current;
      const currentGen = historyGenRef.current;
      const incoming = readHistoryState(event.state);

      if (incoming) {
        historyIdxRef.current = incoming.idx;
      }

      if (runTopBackHandler()) {
        pushRoute(current, currentGen);
        return;
      }

      if (incoming?.kind === 'guard') {
        if (unwindingToGuardRef.current) {
          unwindingToGuardRef.current = false;
          armExitPrompt();
          return;
        }
        if (current === 'home') {
          armExitPrompt();
          return;
        }
        const waybill = activeWaybillRef.current;
        if (
          isStepRoute(current) &&
          waybill &&
          waybill.status === 'incomplete' &&
          isWaybillBlank(waybill)
        ) {
          pushRoute(current, currentGen);
          setPendingLeaveRoute('home');
          return;
        }
        if (isStepRoute(current)) {
          setActiveWaybillId(null);
        }
        setRoute('home');
        pushRoute('home', currentGen);
        window.scrollTo({ top: 0 });
        return;
      }

      if (incoming && incoming.gen < currentGen) {
        if (current === 'home') {
          if (!unwindingToGuardRef.current && incoming.idx > 0) {
            unwindingToGuardRef.current = true;
            window.history.go(-incoming.idx);
            return;
          }
          armExitPrompt();
          return;
        }
        if (isStepRoute(current)) {
          setActiveWaybillId(null);
        }
        setRoute('home');
        replaceRouteEntry('home', currentGen, incoming.idx);
        window.scrollTo({ top: 0 });
        return;
      }

      clearExitToast();
      const next: AppRoute = incoming
        ? incoming.route
        : parseRouteFromHash(window.location.hash);
      const waybill = activeWaybillRef.current;

      if (isStepRoute(current) && !isStepRoute(next)) {
        if (
          waybill &&
          waybill.status === 'incomplete' &&
          isWaybillBlank(waybill)
        ) {
          pushRoute(current, currentGen);
          setPendingLeaveRoute(next);
          return;
        }
        setActiveWaybillId(null);
        if (!incoming) replaceRouteEntry(next, currentGen, historyIdxRef.current);
        setRoute(next);
        window.scrollTo({ top: 0 });
        return;
      }

      if (isStepRoute(next)) {
        if (!waybill) {
          setRoute('home');
          replaceRouteEntry('home', currentGen, historyIdxRef.current);
          return;
        }
        const issue = getRateIssue(next, waybill.rates);
        if (issue) {
          blockAndWarn(issue);
          return;
        }
        if (waybill.currentStep !== next) {
          setWaybills((prev) =>
            prev.map((w) =>
              w.id === waybill.id
                ? { ...w, currentStep: next, updatedAt: Date.now() }
                : w,
            ),
          );
        }
        if (!incoming) replaceRouteEntry(next, currentGen, historyIdxRef.current);
        setRoute(next);
        window.scrollTo({ top: 0 });
        return;
      }

      if (!incoming) replaceRouteEntry(next, currentGen, historyIdxRef.current);
      setRoute(next);
      window.scrollTo({ top: 0 });
    };

    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, [armExitPrompt, blockAndWarn, clearExitToast, getRateIssue, pushRoute]);

  useEffect(() => {
    if (!isStepRoute(route)) return;
    if (!activeWaybill) {
      setRoute('home');
      replaceRouteEntry('home', historyGenRef.current, historyIdxRef.current);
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
      replaceRouteEntry('home', historyGenRef.current, historyIdxRef.current);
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
    pushRoute(nextStep, historyGenRef.current);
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
    pushRoute('final', historyGenRef.current);
    window.scrollTo({ top: 0 });
  };

  const goTopRoute = (target: TopRoute, discardBlankId?: string) => {
    if (discardBlankId) {
      setWaybills((prev) => prev.filter((w) => w.id !== discardBlankId));
    }
    const leavingStep = isStepRoute(route);
    setActiveWaybillId(null);
    setPendingLeaveRoute(null);
    if (route === target) return;
    if (leavingStep || target === 'home') {
      historyGenRef.current += 1;
    }
    setRoute(target);
    pushRoute(target, historyGenRef.current);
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
    pushRoute('trip', historyGenRef.current);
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
    pushRoute(found.currentStep, historyGenRef.current);
    window.scrollTo({ top: 0 });
  };

  const handleViewCompleted = (id: string) => {
    const found = waybills.find((w) => w.id === id);
    if (!found) return;
    setActiveWaybillId(found.id);
    setRoute('final');
    pushRoute('final', historyGenRef.current);
    window.scrollTo({ top: 0 });
  };

  const handleEditCompleted = (id: string) => {
    const found = waybills.find((w) => w.id === id);
    if (!found) return;
    setActiveWaybillId(found.id);
    setRoute('trip');
    pushRoute('trip', historyGenRef.current);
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

      {exitToastOpen && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 pointer-events-none rounded-full bg-light-on-surface text-light-surface px-gutter-lg py-gutter-sm shadow-lg font-label text-label-md whitespace-nowrap"
        >
          {t('home.pressBackToExit')}
        </div>
      )}
    </AppShell>
  );
}
