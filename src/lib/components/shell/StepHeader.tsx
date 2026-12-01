import type { ReactNode } from 'react';
import { STEP_KEYS, type Step } from '../../types.ts';
import StatusPill from '../ui/StatusPill.tsx';
import Stepper from './Stepper.tsx';

type StepHeaderProps = {
  title: string;
  currentStep: Step;
  onNavigate: (step: Step) => void;
  badges?: ReactNode;
  children?: ReactNode;
};

export default function StepHeader({
  title,
  currentStep,
  onNavigate,
  badges,
  children,
}: StepHeaderProps) {
  const stepNumber = STEP_KEYS.indexOf(currentStep) + 1;
  const isFinal = currentStep === 'final';

  return (
    <header className="sticky top-0 z-20 bg-light-surface border-b border-light-outline-variant px-page-margin pt-gutter-lg pb-gutter-md flex flex-col gap-gutter-md">
      <div className="flex items-center justify-between gap-gutter-sm">
        <div className="flex flex-col gap-gutter-xs">
          <span
            data-design-text-token="label-sm"
            className="font-label text-label-sm text-light-primary tracking-wider uppercase"
          >
            JOY MAA TRAVELS
          </span>
          <h1
            data-design-text-token="headline-md"
            className="font-headline text-headline-md text-light-on-surface"
          >
            {title}
          </h1>
        </div>
        <div className="flex items-center gap-gutter-xs">
          <StatusPill variant={isFinal ? 'success' : 'surface'}>
            Step {stepNumber} of 5
          </StatusPill>
          {badges}
        </div>
      </div>

      <Stepper currentStep={currentStep} onNavigate={onNavigate} />
      {children}
    </header>
  );
}
