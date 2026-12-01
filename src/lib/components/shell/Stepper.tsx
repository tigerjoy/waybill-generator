import { useTranslation } from 'react-i18next';
import { STEP_KEYS, type Step } from '../../types.ts';

type StepperProps = {
  currentStep: Step;
  onNavigate: (step: Step) => void;
};

export default function Stepper({ currentStep, onNavigate }: StepperProps) {
  const { t } = useTranslation();
  const stepLabels: Record<Step, string> = {
    trip: t('step.labels.trip'),
    opening: t('step.labels.opening'),
    closing: t('step.labels.closing'),
    expenses: t('step.labels.expenses'),
    final: t('step.labels.final'),
  };
  const currentIdx = STEP_KEYS.indexOf(currentStep);
  const allComplete = currentStep === 'final';

  return (
    <nav
      className="grid grid-cols-5 gap-gutter-xs"
      aria-label={
        allComplete
          ? t('step.complete', { total: STEP_KEYS.length })
          : t('step.progressAria', {
              current: currentIdx + 1,
              total: STEP_KEYS.length,
            })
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
            aria-label={stepLabels[key]}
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
