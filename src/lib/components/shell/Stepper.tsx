import { STEP_KEYS, type Step } from '../../types.ts';

const STEP_LABELS: Record<Step, string> = {
  trip: 'Step 1: Bus & Trip Details',
  opening: 'Step 2: Morning Opening',
  closing: 'Step 3: Evening Closing',
  expenses: 'Step 4: Daily Expenses',
  final: 'Step 5: Final Way Bill',
};

type StepperProps = {
  currentStep: Step;
  onNavigate: (step: Step) => void;
};

export default function Stepper({ currentStep, onNavigate }: StepperProps) {
  const currentIdx = STEP_KEYS.indexOf(currentStep);
  const allComplete = currentStep === 'final';

  return (
    <nav
      className="grid grid-cols-5 gap-gutter-xs"
      aria-label={
        allComplete
          ? 'Step 5 of 5 complete'
          : `Step ${currentIdx + 1} of 5 progress`
      }
    >
      {STEP_KEYS.map((key, idx) => {
        const isCurrent = idx === currentIdx;
        const isDoneOrActive = idx <= currentIdx;

        const barClass = allComplete
          ? 'bg-success'
          : isDoneOrActive
            ? 'bg-light-primary'
            : 'bg-light-surface-container-high';

        const numClass = allComplete
          ? isCurrent
            ? 'font-bold text-success'
            : 'font-semibold text-success/80'
          : isCurrent
            ? 'font-bold text-light-primary'
            : isDoneOrActive
              ? 'font-semibold text-light-primary/80'
              : 'text-light-on-surface-variant/60';

        return (
          <button
            key={key}
            type="button"
            onClick={() => onNavigate(key)}
            aria-label={STEP_LABELS[key]}
            aria-current={isCurrent ? 'step' : undefined}
            className={`block w-full py-1 -my-1 cursor-pointer transition-opacity ${
              isCurrent ? '' : 'hover:opacity-80'
            }`}
          >
            <div className={`h-1.5 rounded-full ${barClass}`} />
            <span
              className={`mt-1 block text-center font-mono text-[10px] leading-none tabular-nums ${numClass}`}
            >
              {idx + 1}
            </span>
          </button>
        );
      })}
    </nav>
  );
}
