import { usePortfolioStore } from '../store/usePortfolioStore';
import { TRANSLATIONS } from './translations';
import type { PortfolioTranslations } from './translations';

export function useTranslations(): PortfolioTranslations {
  const locale = usePortfolioStore((state) => state.locale);
  return TRANSLATIONS[locale];
}
