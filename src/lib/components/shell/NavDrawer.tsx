import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { useBackHandler } from '../../useBackHandler.ts';
import type { AppRoute, TopRoute } from '../../types.ts';
import Icon from '../ui/Icon.tsx';

type NavDrawerProps = {
  open: boolean;
  activeRoute: AppRoute;
  completedCount: number;
  onClose: () => void;
  onNavigateTop: (route: TopRoute) => void;
};

/** Left slide-over navigation drawer triggered from the top-left hamburger icon. */
export default function NavDrawer({
  open,
  activeRoute,
  completedCount,
  onClose,
  onNavigateTop,
}: NavDrawerProps) {
  const { t } = useTranslation();

  useBackHandler(open, onClose);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const items: ReadonlyArray<{
    route: TopRoute;
    icon: string;
    label: string;
    count?: number;
  }> = [
    { route: 'home', icon: 'home', label: t('nav.home') },
    {
      route: 'past',
      icon: 'receipt_long',
      label: t('nav.pastWaybills'),
      count: completedCount,
    },
    { route: 'settings', icon: 'settings', label: t('nav.settings') },
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex bg-black/40"
      role="presentation"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <aside
        role="dialog"
        aria-modal="true"
        aria-label={t('nav.menuTitle')}
        className="w-72 max-w-[82vw] h-full bg-light-surface-container-lowest border-r border-light-outline-variant shadow-2xl flex flex-col"
      >
        <header className="px-gutter-lg py-gutter-lg border-b border-light-outline-variant bg-light-surface flex items-center justify-between gap-gutter-sm">
          <div className="flex flex-col">
            <span className="font-label text-label-sm text-light-primary tracking-wider uppercase">
              {t('shell.brand')}
            </span>
            <span className="font-title text-title-lg text-light-on-surface">
              {t('nav.menuTitle')}
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('nav.closeMenu')}
            className="inline-flex items-center justify-center w-9 h-9 rounded-full text-light-on-surface-variant hover:bg-light-surface-container transition-colors"
          >
            <Icon name="close" className="text-[20px]" />
          </button>
        </header>

        <nav className="flex-1 p-gutter-md flex flex-col gap-gutter-xs">
          {items.map((item) => {
            const active = activeRoute === item.route;
            return (
              <button
                key={item.route}
                type="button"
                aria-current={active ? 'page' : undefined}
                onClick={() => {
                  onClose();
                  onNavigateTop(item.route);
                }}
                className={`w-full min-h-[48px] px-gutter-md py-gutter-sm rounded-md flex items-center justify-between gap-gutter-sm font-label text-label-lg transition-colors ${
                  active
                    ? 'bg-light-primary text-light-on-primary'
                    : 'text-light-on-surface hover:bg-light-surface-container-low'
                }`}
              >
                <span className="flex items-center gap-gutter-md">
                  <Icon name={item.icon} className="text-[20px]" />
                  <span>{item.label}</span>
                </span>
                {typeof item.count === 'number' && (
                  <span
                    className={`px-2 py-0.5 rounded-full font-mono text-label-sm tabular-nums ${
                      active
                        ? 'bg-light-on-primary/20 text-light-on-primary'
                        : 'bg-light-surface-container text-light-on-surface-variant'
                    }`}
                  >
                    {item.count}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </aside>
    </div>
  );
}
