import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import Icon from '../ui/Icon.tsx';

type TopHeaderBarProps = {
  title: string;
  onOpenMenu: () => void;
  badges?: ReactNode;
};

/**
 * Shared top bar with the top-left hamburger menu button, brand/title,
 * and optional right-side status badges.
 */
export default function TopHeaderBar({
  title,
  onOpenMenu,
  badges,
}: TopHeaderBarProps) {
  const { t } = useTranslation();

  return (
    <div className="flex items-center justify-between gap-gutter-sm">
      <div className="flex items-center gap-gutter-xs min-w-0">
        <button
          type="button"
          onClick={onOpenMenu}
          aria-label={t('nav.openMenu')}
          className="inline-flex items-center justify-center w-10 h-10 -ml-2 rounded-full text-light-on-surface hover:bg-light-surface-container transition-colors shrink-0"
        >
          <Icon name="menu" className="text-[24px]" />
        </button>

        <div className="flex flex-col gap-gutter-xs min-w-0">
          <span
            data-design-text-token="label-sm"
            className="font-label text-label-sm text-light-primary tracking-wider uppercase truncate"
          >
            {t('shell.brand')}
          </span>
          <h1
            data-design-text-token="headline-md"
            className="font-headline text-headline-md text-light-on-surface truncate"
          >
            {title}
          </h1>
        </div>
      </div>

      {badges && (
        <div className="flex items-center gap-gutter-xs shrink-0">
          {badges}
        </div>
      )}
    </div>
  );
}
