import type { ReactNode } from 'react';

type StatusPillVariant = 'surface' | 'secondary' | 'success';

type StatusPillProps = {
  variant?: StatusPillVariant;
  icon?: ReactNode;
  children: ReactNode;
  id?: string;
  className?: string;
};

const VARIANT_CLASSES: Record<StatusPillVariant, string> = {
  surface: 'bg-light-surface-container text-light-primary',
  secondary: 'bg-light-secondary-container text-light-on-secondary-container',
  success: 'bg-success-container text-on-success-container',
};

export default function StatusPill({
  variant = 'surface',
  icon,
  children,
  id,
  className = '',
}: StatusPillProps) {
  return (
    <span
      id={id}
      data-design-text-token="label-sm"
      className={`inline-flex items-center gap-gutter-xs whitespace-nowrap shrink-0 font-label text-label-sm px-gutter-sm py-gutter-xs rounded-full tabular-nums ${VARIANT_CLASSES[variant]} ${className}`.trim()}
    >
      {icon}
      <span>{children}</span>
    </span>
  );
}
