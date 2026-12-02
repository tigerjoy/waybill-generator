import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { LANGUAGES } from '../../i18n/languages.ts';
import { useLanguage } from '../../i18n/useLanguage.ts';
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
  const { t } = useTranslation();
  const { language, setLanguage } = useLanguage();
  const stepNumber = STEP_KEYS.indexOf(currentStep) + 1;
  const isFinal = currentStep === 'final';

  return (
    <header className="sticky top-0 z-20 bg-light-surface border-b border-light-outline-variant px-page-margin pt-gutter-lg pb-gutter-md flex flex-col gap-gutter-md">
      <div className="flex items-center justify-between gap-gutter-sm">
        <div className="flex flex-col gap-gutter-xs min-w-0">
          <span
            data-design-text-token="label-sm"
            className="font-label text-label-sm text-light-primary tracking-wider uppercase"
          >
            {t('shell.brand')}
          </span>
          <h1
            data-design-text-token="headline-md"
            className="font-headline text-headline-md text-light-on-surface"
          >
            {title}
          </h1>
        </div>
        <div className="flex items-center gap-gutter-xs shrink-0">
          <div
            role="group"
            aria-label={t('language.label')}
            className="inline-flex items-center rounded-full border border-light-outline-variant bg-light-surface-container-low p-0.5"
          >
            {LANGUAGES.map((item) => (
              <button
                key={item.code}
                type="button"
                aria-pressed={language === item.code}
                aria-label={
                  item.code === 'en'
                    ? t('language.switchToEnglish')
                    : t('language.switchToBengali')
                }
                onClick={() => setLanguage(item.code)}
                className={`min-w-[34px] rounded-full px-1.5 py-0.5 font-label text-[10px] leading-none transition-colors ${
                  language === item.code
                    ? 'bg-light-primary text-light-on-primary'
                    : 'text-light-on-surface-variant'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
          <StatusPill variant={isFinal ? 'success' : 'surface'}>
            {t('step.progress', {
              current: stepNumber,
              total: STEP_KEYS.length,
            })}
          </StatusPill>
          {badges}
        </div>
      </div>

      <Stepper currentStep={currentStep} onNavigate={onNavigate} />
      {children}
    </header>
  );
}
