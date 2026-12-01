import type { TFunction } from 'i18next';
import {
  bundleIssued,
  getChhitBundles,
  getFullBundles,
  rateIssued,
} from '../calculations.ts';
import type { Rate } from '../types.ts';

/** Composes the collapsed rate subtitle from translated pieces. */
export function formatRateSubtitle(rate: Rate, t: TFunction): string {
  const fullCount = getFullBundles(rate).length;
  const chhitCount = getChhitBundles(rate).filter(
    (b) => bundleIssued(b) > 0,
  ).length;
  const issued = t('subtitle.tickets', { value: rateIssued(rate) });

  const parts: string[] = [];
  if (fullCount > 0) {
    parts.push(t('subtitle.full', { value: fullCount }));
  }
  if (chhitCount > 0) {
    parts.push(t('subtitle.chhit', { value: chhitCount }));
  }
  if (parts.length === 0) return issued;

  return t('subtitle.joined', {
    parts: parts.join(t('subtitle.separator')),
    tickets: issued,
  });
}
