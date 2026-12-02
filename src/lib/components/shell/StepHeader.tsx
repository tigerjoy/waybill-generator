import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { STEP_KEYS, type Step } from '../../types.ts';
import StatusPill from '../ui/StatusPill.tsx';
import Stepper from './Stepper.tsx';
import TopHeaderBar from './TopHeaderBar.tsx';

type StepHeaderProps = {
  title: string;
  currentStep: Step;
  onNavigate: (step: Step) => void;
  onOpenMenu: () => void;
  badges?: ReactNode;
  children?: ReactNode;
};

export default function StepHeader({
  title,
  currentStep,
  onNavigate,
  onOpenMenu,
  badges,
  children,
}: StepHeaderProps) {
  const { t } = useTranslation();
  const stepNumber = STEP_KEYS.indexOf(currentStep) + 1;
  const isFinal = currentStep === 'final';

  return (
    <header className="sticky top-0 z-20 bg-light-surface border-b border-light-outline-variant px-page-margin pt-gutter-lg pb-gutter-md flex flex-col gap-gutter-md">
      <TopHeaderBar
        title={title}
        onOpenMenu={onOpenMenu}
        badges={
          <>
            <StatusPill variant={isFinal ? 'success' : 'surface'}>
              {t('step.progress', {
                current: stepNumber,
                total: STEP_KEYS.length,
              })}
            </StatusPill>
            {badges}
          </>
        }
      />

      <Stepper currentStep={currentStep} onNavigate={onNavigate} />
      {children}
    </header>
  );
}
